// SPDX-License-Identifier: MIT
// Counts, in real browsers, the requests the built element sends to an API on another origin.
// A view must be one request: a text/plain POST that carries `Origin` and the key in its body,
// with no CORS preflight (docs/widget.md → Impression without a preflight). A change that brings
// the preflight back doubles what every view costs a server, and no happy-dom test can see it,
// because only a browser decides whether to ask first.
//
//   npm run build && npm run test:browsers                 (Chromium, Firefox and WebKit)
//   npm run test:browsers -- chromium                      (only the engines named)
//
// Browsers come from `npx playwright install --with-deps chromium firefox webkit`.
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import * as playwright from 'playwright';

const ENGINES = ['chromium', 'firefox', 'webkit'];
const engines = process.argv.slice(2).length ? process.argv.slice(2) : ENGINES;
for (const e of engines) if (!ENGINES.includes(e)) throw new Error(`unknown engine "${e}"`);

let bundle;
try {
  bundle = readFileSync('dist/user-reactions.js');
} catch {
  console.error('browser-check: dist/user-reactions.js not found; run npm run build first');
  process.exit(1);
}

const listen = (server, host) => new Promise((r) => server.listen(0, host, () => r(server.address().port)));

/** The API, answering as an ingest server does. It records every request it gets. */
let seen = [];
const api = createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    seen.push({ method: req.method, path: req.url, origin: req.headers.origin, type: req.headers['content-type'], keyHeader: req.headers['x-project-key'], body });
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Project-Key',
      'Access-Control-Max-Age': '86400',
    };
    if (req.method == 'OPTIONS') return void res.writeHead(204, cors).end();
    res.writeHead(202, { ...cors, 'Content-Type': 'application/json' }).end(req.url.endsWith('feedback') ? body : '');
  });
});
const apiPort = await listen(api, '127.0.0.1');

const element = (feature) =>
  `<user-reactions project-key="pk_test_123" type="thumbs" feature="${feature}" subject="msg_1" endpoint="http://127.0.0.1:${apiPort}"></user-reactions>`;
const pages = { '/one': element('one'), '/two': element('first') + '<p>Text between.</p>' + element('second') };
/** The page, on another origin than the API (another host name and port). */
const site = createServer((req, res) => {
  if (req.url == '/user-reactions.js') return void res.writeHead(200, { 'Content-Type': 'text/javascript' }).end(bundle);
  if (!pages[req.url]) return void res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(
    `<!doctype html><title>t</title><script>window.errors=[];document.addEventListener('user-reactions:error',(e)=>errors.push(e.detail.code))</script>` +
      `<script src="/user-reactions.js"></script>${pages[req.url]}`,
  );
});
const sitePort = await listen(site, 'localhost');
const origin = `http://localhost:${sitePort}`;

const failures = [];
const expectEqual = (what, got, want) => {
  const [g, w] = [JSON.stringify(got), JSON.stringify(want)];
  if (g != w) failures.push(`${what}: got ${g}, expected ${w}`);
};
const until = async (done) => {
  for (let i = 0; i < 100 && !done(); i++) await new Promise((r) => setTimeout(r, 50));
  await new Promise((r) => setTimeout(r, 300)); // anything sent late still lands in `seen`
};
const views = () => seen.filter((r) => r.path == '/v1/impressions');
const methods = (requests) => requests.map((r) => r.method).sort();

for (const name of engines) {
  const browser = await playwright[name].launch();
  /** Each case is a visitor who was never here: a new context has no remembered preflight. */
  const visit = async (path, act) => {
    seen = [];
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(origin + path);
    await act(page);
    const errors = await page.evaluate(() => window.errors);
    await context.close();
    return errors;
  };

  let errors = await visit('/one', () => until(() => views().some((r) => r.method == 'POST')));
  expectEqual(`${name}, one element: requests for a view`, methods(views()), ['POST']);
  const [view] = views().filter((r) => r.method == 'POST');
  expectEqual(`${name}, one element: Origin`, view?.origin, origin);
  expectEqual(`${name}, one element: content type`, view?.type?.split(';')[0], 'text/plain');
  expectEqual(`${name}, one element: X-Project-Key header`, view?.keyHeader, undefined);
  let sent = {};
  try {
    sent = JSON.parse(view?.body ?? '');
  } catch {
    failures.push(`${name}, one element: body is not JSON: ${view?.body}`);
  }
  expectEqual(`${name}, one element: body`, { ...sent, client: 'x' }, { key: 'pk_test_123', type: 'thumbs', feature: 'one', subject: 'msg_1', client: 'x' });
  expectEqual(`${name}, one element: error events`, errors, []);

  errors = await visit('/two', () => until(() => views().filter((r) => r.method == 'POST').length >= 2));
  expectEqual(`${name}, two elements: requests for the views`, methods(views()), ['POST', 'POST']);
  expectEqual(`${name}, two elements: error events`, errors, []);

  // A rating is unchanged: JSON with the key in a header, which the browser asks about first.
  errors = await visit('/one', async (page) => {
    await page.locator('user-reactions button').first().click();
    await until(() => seen.some((r) => r.path == '/v1/feedback' && r.method == 'POST'));
  });
  const rating = seen.find((r) => r.path == '/v1/feedback' && r.method == 'POST');
  expectEqual(`${name}, rating: key header`, rating?.keyHeader, 'pk_test_123');
  expectEqual(`${name}, rating: content type`, rating?.type?.split(';')[0], 'application/json');
  expectEqual(`${name}, rating: requests for the view before it`, methods(views()), ['POST']);
  expectEqual(`${name}, rating: error events`, errors, []);

  console.log(`${failures.some((f) => f.startsWith(name)) ? '✗' : '✓'} ${name} ${browser.version()}`);
  await browser.close();
}

api.close();
site.close();
if (failures.length) {
  console.error(failures.map((f) => `  ${f}`).join('\n'));
  process.exit(1);
}
