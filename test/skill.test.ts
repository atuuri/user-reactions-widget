// SPDX-License-Identifier: MIT
// @vitest-environment node
// The integration skill (skills/user-reactions/) must say what the README and the spec say:
// the same snippet, the current version, and only attributes and types that exist.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { expect, it } from 'vitest';
import { LANGS } from '../src/strings';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

const NAME = 'user-reactions';
const dir = `skills/${NAME}`;
const skill = read(`${dir}/SKILL.md`);
const files = [`${dir}/SKILL.md`, ...readdirSync(join(root, dir, 'references')).map((f) => `${dir}/references/${f}`)];
const spec = read('docs/widget.md');
const version: string = JSON.parse(read('package.json')).version;
const minor = version.split('.').slice(0, 2).join('.');

/** The cells of one column of the spec's Attributes table. */
function attributeTable(): { name: string; values: string }[] {
  const table = spec.split('### Attributes')[1]!.split('\n### ')[0]!;
  return [...table.matchAll(/^\| `([a-z-]+)` \| [^|]* \| ([^|]*) \|/gm)].map((m) => ({ name: m[1]!, values: m[2]! }));
}

it('has frontmatter that follows the Agent Skills format', () => {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(skill);
  expect(m, 'SKILL.md starts with YAML frontmatter').not.toBeNull();
  const front = parse(m![1]!) as { name: string; description: string; metadata: Record<string, string> };
  expect(front.name).toBe(NAME); // must match the folder's name
  expect(front.name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  expect(front.name.length).toBeLessThanOrEqual(64);
  expect(front.description.length).toBeGreaterThan(0);
  expect(front.description.length).toBeLessThanOrEqual(1024);
  expect(front.metadata['widget-version']).toBe(minor);
  expect(skill.split('\n').length).toBeLessThan(500);
});

it('holds no scripts and links only to files that exist', () => {
  expect(readdirSync(join(root, dir)).sort()).toEqual(['SKILL.md', 'references']);
  for (const file of files) expect(file).toMatch(/\.md$/);
  for (const [, target] of skill.matchAll(/\]\((?!https?:)([^)#]+)/g)) {
    expect(existsSync(join(root, dir, target!)), target).toBe(true);
  }
});

it('loads the current minor version in every script address', () => {
  for (const file of files) {
    const versions = [...read(file).matchAll(/@user-reactions\/widget@([0-9][^/"'\s]*)/g)].map((m) => m[1]);
    for (const v of versions) expect(v, file).toBe(minor);
  }
  expect(skill).toContain(`@user-reactions/widget@${minor}/dist/user-reactions.js`);
});

it('shows the install snippet of the README, with the version as a range', () => {
  const snippet = (text: string) => /```html\n(<script src="https:\/\/cdn\.jsdelivr[\s\S]*?<\/user-reactions>)\n```/.exec(text)?.[1];
  const readme = snippet(read('README.md'));
  expect(readme).toBeDefined();
  expect(snippet(skill)).toBe(readme!.replace(`@${version}/`, `@${minor}/`));
});

it('uses only attributes the spec lists', () => {
  const known = new Set(attributeTable().map((a) => a.name));
  expect(known.size).toBeGreaterThan(10);
  // What a framework adds to a tag: a list key, and class in the type declaration.
  const framework = new Set(['key']);
  let seen = 0;
  for (const file of files) {
    for (const [tag] of read(file).matchAll(/<user-reactions\s[^>]*>/g)) {
      for (const [, raw] of tag.matchAll(/\s([:[@]?[A-Za-z][A-Za-z.-]*\]?)=/g)) {
        const name = raw!.replace(/^:|^\[attr\.|\]$/g, '');
        if (framework.has(name)) continue;
        expect(known.has(name), `${name} in ${file}`).toBe(true);
        seen++;
      }
    }
  }
  expect(seen).toBeGreaterThan(20);
  // Attributes named in the text.
  for (const [, name] of skill.matchAll(/\*\*`([a-z-]+)`\*\*/g)) expect(known.has(name!), name).toBe(true);
});

it('lists the types and comment modes of the spec', () => {
  const values = (attribute: string) =>
    [...attributeTable().find((a) => a.name === attribute)!.values.matchAll(/`([a-z-]+)`/g)].map((m) => m[1]).sort();
  const table = skill.split('The user wants to know')[1]!.split('\n\n')[0]!;
  const types = [...table.matchAll(/^\|[^|]*\| `([a-z]+)` \|/gm)].map((m) => m[1]).sort();
  expect(types).toEqual(values('type'));
  const line = skill.split('**`comment`**')[1]!.split('\n')[0]!;
  const modes = [...line.matchAll(/`(off|optional|on-negative)`/g)].map((m) => m[1]);
  expect([...new Set(modes)].sort()).toEqual(values('comment'));
  // The TypeScript declaration for React names the same types.
  const declared = /type: ([^;]+);/.exec(read(`${dir}/references/frameworks.md`))![1]!;
  expect([...declared.matchAll(/"([a-z]+)"/g)].map((m) => m[1]).sort()).toEqual(values('type'));
});

it('says what resets an element, the languages and the limits as the code and the spec do', () => {
  // Every observed attribute resets, except the three that apply at once.
  const observed = /static observedAttributes = \[([^\]]+)\]/.exec(read('src/element.ts'))![1]!;
  const resets = [...observed.matchAll(/'([a-z]+)'/g)].map((m) => m[1]!).filter((a) => !['placement', 'maxlength', 'impressions'].includes(a));
  const line = /Changing ([^.]*?) on a live element resets it/.exec(read(`${dir}/references/frameworks.md`))![1]!;
  expect([...line.matchAll(/`([a-z]+)`/g)].map((m) => m[1]).sort()).toEqual(resets.sort());

  const langs = /`lang` \(([^)]+)\)/.exec(skill)![1]!;
  expect([...langs.matchAll(/`([a-z]+)`/g)].map((m) => m[1]).sort()).toEqual(Object.keys(LANGS).sort());

  const row = (name: string) => new RegExp(`^\\| \`${name}\` \\|.*$`, 'm').exec(spec)![0];
  expect(row('feature')).toContain('string ≤ 100');
  expect(skill).toContain('**`feature`** (required, up to 100 characters)');
  expect(row('subject')).toContain('string ≤ 200');
  expect(skill).toContain('**`subject`** (optional, up to 200 characters)');
  expect(row('meta')).toContain('≤ 20 keys');
  expect(spec).toContain('≤ 20 string values (≤ 200 chars)');
  expect(skill).toContain('at most 20 keys and 200 characters a value');
});

it('declares every attribute of the spec for React, and no other', () => {
  const block = /type UserReactionsAttributes = [^{]*\{([\s\S]*?)\n\};/.exec(read(`${dir}/references/frameworks.md`))![1]!;
  const declared = [...block.matchAll(/^ {2}"?([a-z-]+)"?\??:/gm)].map((m) => m[1]!).filter((name) => name !== 'class');
  expect(declared.sort()).toEqual(attributeTable().map((a) => a.name).sort());
});

it('signs a token as the spec says: HS256, exp within 24 hours, a new jti each time, and nothing else', async () => {
  const guide = read(`${dir}/references/signed-ratings.md`);
  const code = /```js\n(import \{ createHmac[\s\S]*?)\n```/.exec(guide)![1]!;
  const { signRatingToken } = (await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(code)}`)) as { signRatingToken: () => string | undefined };
  const secret = 'urs_made-up-for-this-test';
  const before = process.env.USER_REACTIONS_SIGNING_SECRET;
  try {
    delete process.env.USER_REACTIONS_SIGNING_SECRET;
    expect(signRatingToken()).toBeUndefined();
    process.env.USER_REACTIONS_SIGNING_SECRET = secret;
    const ids = [signRatingToken()!, signRatingToken()!].map((token) => {
      expect(token.length).toBeLessThanOrEqual(1000);
      const [head, body, signature] = token.split('.') as [string, string, string];
      const json = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString()) as Record<string, unknown>;
      expect(json(head)).toEqual({ alg: 'HS256', typ: 'JWT' });
      expect(signature).toBe(createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url'));
      const claims = json(body);
      expect(Object.keys(claims).sort()).toEqual(['exp', 'jti']);
      const ahead = (claims.exp as number) - Date.now() / 1000;
      expect(Number.isInteger(claims.exp)).toBe(true);
      expect(ahead).toBeGreaterThan(0);
      expect(ahead).toBeLessThan(24 * 60 * 60);
      return claims.jti;
    });
    expect(ids[0]).not.toBe(ids[1]);
  } finally {
    if (before === undefined) delete process.env.USER_REACTIONS_SIGNING_SECRET;
    else process.env.USER_REACTIONS_SIGNING_SECRET = before;
  }
});
