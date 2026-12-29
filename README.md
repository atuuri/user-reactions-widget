# user-reactions

`<user-reactions>` is a feedback element you place in a user flow, such as a knowledge base answer or an AI chat response. Built to measure changes in user experience with light setup.

The element captures a rating (thumbs up/down, CSAT, CES or NPS), an optional comment and the context you pass in (`feature`, `subject`, `meta`), counts impressions so the response rate is measurable, and sends it to your feedback API.

- Vanilla Web Component, no runtime dependencies, under 8.5 kB min+gzip.
- No cookies, no storage, no fingerprinting. Only the ids you pass in.
- Never breaks the host page: problems surface as a `user-reactions:error` event.

Status: `0.9.0` (thumbs, CSAT/CES/NPS scales, seven languages (en, fi, sv, de, es, fr, pt), thanks replacement, open feedback, floating placement; `surface` renamed to `feature` in 0.3.0; `impressions="off"` in 0.4.0; `surface` alias removed in 0.5.0; `setStrings` and strict-CSP styling in 0.6.0; `type="nps"` in 0.7.0; a view is one request, without a CORS preflight, in 0.8.0; signed feedback with a `token` in 0.9.0). Full reference: attributes, behaviour, events, headless client and styling in the [widget spec](https://github.com/atuuri/user-reactions-widget/blob/main/docs/widget.md); API contract in [`openapi.yaml`](https://github.com/atuuri/user-reactions-widget/blob/main/docs/api/openapi.yaml).

## Install

```html
<script src="https://cdn.jsdelivr.net/npm/@user-reactions/widget@0.9.0/dist/user-reactions.js" defer></script>
<user-reactions project-key="pk_live_xxx" type="thumbs"
  feature="assistant-answer" subject="msg_8f2c" comment="on-negative"
  endpoint="https://your-api.example">
</user-reactions>
```

Or `npm install @user-reactions/widget`, then `import "@user-reactions/widget";` (registers `<user-reactions>`; also exports `sendFeedback`, which sends a rating from JavaScript without the element).

- `endpoint` is required: the address your dashboard shows with the snippet, your own server, or the dev mock below.
- Upgrading from 0.1: once feedback is final, the element is now replaced by the thanks text. Add `after-send="keep"` to keep the question and buttons as before.
- For a card in the bottom-right corner instead of inline, add `placement="floating"` and put the element at the end of `<body>` (from 0.2.0).
- Upgrading from 0.2: requests now send `feature` instead of `surface`, so your server must accept `feature` (API contract 0.2.0) first. Rename any `surface` attribute to `feature`: the old name is no longer read from 0.5.0. Comments are now limited to 500 characters by default; add `maxlength="2000"` for the old limit.
- Upgrading from 0.4: impressions now carry the element's `meta`, so your server must accept `meta` on `/v1/impressions` first (see the API contract), or impressions from elements with `meta` fail with HTTP 400. `surface` is no longer read: use `feature`.
- Upgrading from 0.7: an impression is now sent as `text/plain` with the project key in its body, so your server must accept that form on `/v1/impressions` first (API contract 0.4.0), or every impression fails with HTTP 415 or 401. Nothing changes on the page.
- Pin the version in the script tag. For a fixed file, add the `integrity` hash from the [release notes](https://github.com/atuuri/user-reactions-widget/releases).
- Strict Content Security Policy: from 0.6.0 the element needs no `'unsafe-inline'`, hash or nonce in `style-src` (it uses a constructed stylesheet). Allow the script's origin in `script-src` and your `endpoint` in `connect-src`.
- Your server must allow CORS preflight from the page origin with the `Content-Type` and `X-Project-Key` headers (feedback), and answer impressions with `Access-Control-Allow-Origin`. From 0.8.0 an impression is a `text/plain` POST with the project key in its body, which browsers send without a preflight: your server must accept that form first (see the API contract).

```js
document.addEventListener("user-reactions:rated", (e) => {
  if (e.detail.score === 0) offerRegenerate(e.detail.subject);
});
```

## Install with a coding assistant

[`skills/user-reactions`](skills/user-reactions) is an [Agent Skill](https://agentskills.io): instructions that a coding assistant such as Claude Code, Codex, Cursor or GitHub Copilot follows to add the element to your site. It helps you choose the `feature`, `type`, `subject` and `meta`, fits the element to your framework (React and Next.js, Vue and Nuxt, Svelte, Angular, server-rendered templates), adds it to a Content Security Policy, and checks for setup mistakes. When you ask for it, it also sets up [signed ratings](skills/user-reactions/references/signed-ratings.md) on your server. It is a few Markdown files and no scripts, so you can read all of it first.

```sh
npx skills add atuuri/user-reactions-widget
```

Or copy the `skills/user-reactions` folder into your project's skills folder (`.claude/skills/` for Claude Code, `.agents/skills/` for most others). Then ask your assistant, for example: "Add a User Reactions thumbs rating under the search results." It asks for your project key and endpoint, and for no other key. For signed ratings you save the signing secret on your server yourself, and the assistant never needs to see it.

## Languages and custom strings

Built in: English (default), Finnish, Swedish, German, Spanish, French and Portuguese. Set `lang="fi"` (or a regional form such as `pt-BR`) on the element. From 0.6.0 you can supply any other language yourself, or change the built-in wording, with `setStrings`. Call it at page load, once for each language you add or change, before or after the elements are rendered and in any order:

```html
<script src="https://cdn.jsdelivr.net/npm/@user-reactions/widget@0.9.0/dist/user-reactions.js"></script>
<script>
  // Supply a language the element does not ship. Strings you leave out stay English.
  UserReactions.setStrings("nl", {
    thumbs: "Was dit nuttig?",          // question for type="thumbs"
    csat: "Hoe tevreden bent u?",       // question for type="csat"
    ces: "Hoe makkelijk was dit?",      // question for type="ces"
    nps: "Hoe waarschijnlijk is het dat u ons zou aanbevelen aan een vriend of collega?", // type="nps"
    open: "Feedback geven",             // toggle for type="open"
    up: "Nuttig",
    down: "Niet nuttig",
    of: "van",                          // "1 van 5" in scale button labels
    csatPoints: ["zeer ontevreden", "ontevreden", "neutraal", "tevreden", "zeer tevreden"],
    cesPoints: ["zeer moeilijk", "moeilijk", "enigszins moeilijk", "niet makkelijk, niet moeilijk",
      "enigszins makkelijk", "makkelijk", "zeer makkelijk"],
    npsPoints: ["zeer onwaarschijnlijk", "zeer waarschijnlijk"], // the ends of 0–10
    placeholder: "Vertel ons meer (optioneel)",
    openPlaceholder: "Wat wilt u ons vertellen?",
    send: "Verzenden",
    thanks: "Bedankt voor uw feedback",
    close: "Sluiten",                   // close button of the floating card
  });

  // Change single strings of a built-in language ("en" also covers elements without lang).
  UserReactions.setStrings("en", { thumbs: "Did this answer your question?", send: "Submit" });

  // A regional form starts from its base language: give only what differs.
  UserReactions.setStrings("pt-PT", { thumbs: "Isto foi útil?" });
</script>

<user-reactions lang="nl" project-key="pk_live_xxx" type="thumbs" feature="help-article"
  endpoint="https://your-api.example"></user-reactions>
```

With npm: `import { setStrings } from "@user-reactions/widget";` and the same calls; the `Strings` type lists the keys.

- `csatPoints` needs exactly 5 labels, `cesPoints` exactly 7 and `npsPoints` exactly 2 (for 0 and 10), lowest score first. Entries of the wrong kind are ignored.
- The `question` and `thanks` attributes still override the text for a single element.
- Nothing is stored or sent: the strings stay in the page. Details in [Custom strings](https://github.com/atuuri/user-reactions-widget/blob/main/docs/widget.md#custom-strings-setstrings).

## Development

Node 22.12+ (`nvm use` reads `.nvmrc`).

```sh
npm install
npm run dev         # http://localhost:5173/demo/ with a mock API that logs payloads
npm test            # Vitest + happy-dom, payloads checked against docs/api/openapi.yaml
npm run build       # dist/ (ESM, IIFE, types); fails over the size budget
npm run size        # IIFE size check (≤ 8.5 kB min+gzip)
npm run pack:check  # after build: the npm tarball installs and works for consumers
```

The mock answers `POST /mock/v1/feedback` and `/mock/v1/impressions` with 202 (400 if the body breaks the contract); `/mock/fail/v1/*` answers 503 ("Simulate API outage" in the demo). For your own test page, put it in `demo/` and set `endpoint="/mock"`. After a build, `/demo/embed.html` tests the built bundle on a plain page.

CI runs typecheck, tests, build, size and package checks on every PR, on Node 22 and 24. Releases: [`docs/releasing.md`](docs/releasing.md). Changes: [`CHANGELOG.md`](CHANGELOG.md).

## License

MIT. See [LICENSE](LICENSE).
