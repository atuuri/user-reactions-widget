# Changelog

All notable changes to `@user-reactions/widget`. Versions follow [Semantic Versioning](https://semver.org/).

## Unreleased

### Added
- The integration skill sets up signed ratings: server code that signs a token (Node, Python, PHP), how each element gets its own token, and what to check ([`references/signed-ratings.md`](skills/user-reactions/references/signed-ratings.md)). The skill is not part of the npm package.

### Changed
- The integration skill no longer says that a plan limits how many sources a project has. No plan does now.

## 0.9.0

### Added
- Signed feedback: a `token` attribute, and a `token` option of `sendFeedback`, carry a token that your server signed to the API with each feedback item, for a project that asks for signed feedback. See [Signed feedback](docs/widget.md#signed-feedback-token). API contract 0.5.0: an optional `token` on `POST /v1/feedback` and a `403` answer. A server on an older contract rejects feedback that carries a token, so set it only where the server accepts it.
- An integration skill, [`skills/user-reactions`](skills/user-reactions): an Agent Skill that a coding assistant follows to add the element to a site. See [Install with a coding assistant](README.md#install-with-a-coding-assistant). It is not part of the npm package.

### Changed
- The bundle budget is 8.5 kB min+gzip (was 8 kB).

## 0.8.0

**Breaking for a server of your own:** an impression is now sent in the contract's `text/plain` form, with the project key in its body. An ingest server that follows contract 0.3.0 answers `415` or `401` to every impression from this version, so its views are lost until it accepts the new form (API contract 0.4.0, `POST /v1/impressions`). Update the server first, then this package. Feedback is unchanged. Nothing changes in how the element is used on a page.

### Changed
- A view is one request instead of two. The impression is sent as `text/plain` with the project key in the body (`key`) and no header of its own, which a browser sends to another origin without a CORS preflight. Before, a new visitor's view was an `OPTIONS` and a `POST`, and a page with two elements sent four requests. The view, when it is sent and what it carries are unchanged, and so is feedback. API contract 0.4.0: `POST /v1/impressions` also accepts that form. An ingest server that does not know it yet answers `415` or `401` to every impression, so update the server before you release this. See [Impression without a preflight](docs/widget.md#impression-without-a-preflight).

### Added
- `npm run test:browsers`: the built element is loaded in Chromium, Firefox and WebKit and the requests it sends to another origin are counted, in CI and before a release (dev dependency `playwright`).

## 0.7.0

### Added
- `type="nps"`: Net Promoter Score, an 11-point scale from 0 to 10 with the standard question ("How likely are you to recommend us to a friend or colleague?") in every built-in language; the ends are named in the button labels and captions. `comment="on-negative"` opens the comment box for detractors (0–6). `sendFeedback` accepts `type: "nps"`. New `setStrings` keys `nps` and `npsPoints`. API contract 0.3.0: `nps` in `type` for feedback and impressions, `score` up to 10. An ingest server that does not know `nps` answers `400`, so update the server before you release this.

### Changed
- `placement="floating"` under 480 px wide: the close button gets a row of its own above the content, so the question and buttons use the card's full width (the 11 NPS buttons stay at least 24 px apart at 320 px). Wider screens are unchanged.

## 0.6.0

### Fixed
- Pages with a strict Content Security Policy (`style-src` without `'unsafe-inline'`) showed the element unstyled, because its CSS was a `<style>` element in the shadow root. The element now uses one constructed stylesheet (`adoptedStyleSheets`) shared by every element on the page, which `style-src` does not restrict, so no CSP change, hash or nonce is needed. Browsers without constructed stylesheets (Safari before 16.4, Firefox before 101) still get a `<style>` element, which a strict CSP blocks there as before. No API change; the look is the same.

### Added
- `setStrings(lang, strings)` (`UserReactions.setStrings` with the script tag): a site can change any built-in string, add a language the element does not ship (strings left out stay English), or adjust a regional form such as `pt-PT`. Calls can come in any order, before or after elements render: elements already on the page pick the change up unless they are in use (rated, typed into, focused or open). The `question` and `thanks` attributes still win for their element. No API change. See [Custom strings](docs/widget.md#custom-strings-setstrings).
- The `Strings` type is exported.

## 0.5.0

**Breaking:** the `surface` alias, deprecated since 0.3.0, is removed. Rename any `surface="…"` attribute or `sendFeedback({ surface })` option to `feature` before you upgrade, or the element fires `invalid-attribute` and sends nothing. Listeners on `rated` must read `detail.feature`. An ingest server that follows the contract no longer has to accept `surface`, so pages still on widget 0.2.x or older should move to 0.3.0 or later.

### Added
- The impression carries the element's `meta` (when valid), so views can be counted per meta value, such as a variant or where the element sits. API contract: `meta` on Impression, defined as on Feedback, and an example `withMeta`. An ingest server that does not know it yet answers `400` to such an impression, so update the server before you release this.

### Fixed
- A `feature` made only of whitespace (`feature=" "`) counts as missing: the element fires `invalid-attribute` and sends nothing, and `sendFeedback` rejects with `invalid-attribute`. Before, it was sent and the server stored it as a feature with a blank name.
- API contract: `feature` must hold a character other than whitespace (`pattern: '\S'`), in feedback and impressions.

### Removed
- The `surface` attribute, the `surface` option of `sendFeedback`, and `surface` in the `rated` event detail. Use `feature`.
- API contract: the `feature` description no longer says the server accepts `surface` in its place. The schema itself is unchanged (it never listed `surface`).

## 0.4.0

### Added
- `impressions="off"` attribute: the element sends no `POST /v1/impressions`; ratings, comments and open feedback are sent as usual. Use one setting per feature, since a feature with impressions off has no response rate. Changing it does not reset the element.
- German, Spanish, French and Brazilian Portuguese for every built-in string: `lang="de"`, `"es"`, `"fr"` and `"pt"` (or any regional form such as `pt-BR`, `es-MX`, `fr-CA`). Pages that already set one of these as `lang` showed English before and now show the translation.

## 0.3.0

**Upgrading from 0.2:** deploy an ingest server that accepts `feature` (API contract 0.2.0) before you upgrade, or every send fails with HTTP 400. Pages that still use `surface="…"` keep working; rename it to `feature` when convenient. Comments and open feedback are now limited to 500 characters by default (was 2000); add `maxlength="2000"` to keep the old limit.

### Changed
- The `surface` attribute is now `feature` (the `sendFeedback` option and the `rated` event detail too). `surface` keeps working, so existing pages need no change.
- Requests to `/v1/feedback` and `/v1/impressions` send `feature` instead of `surface` (API contract 0.2.0). The ingest server must accept `feature` before you upgrade, and keep accepting `surface` from older widgets.
- Comments and open feedback are limited to 500 characters by default (was 2000). Set `maxlength` to change it.

### Added
- `maxlength` attribute: the longest comment or open feedback, default 500, capped at the API's 2000.
- The comment box and the open feedback box show a `used / max` character count (part `count`) from 80% of the limit.
- `MAX_COMMENT` (2000, the API limit) is exported, and `sendFeedback` rejects a longer comment with `invalid-attribute` instead of sending a request the API would refuse.

## 0.2.0

**Upgrading from 0.1:** the element now replaces itself with the thanks text once feedback is final. Add `after-send="keep"` to keep the 0.1 behaviour. The ingest server must accept `type: "open"` before you use `type="open"`.

### Changed
- **Default behaviour:** once feedback is final (the rating is accepted, or the comment when the comment box is shown), the element is replaced by the thanks message: question, buttons and comment box are removed, focus inside the element moves to the thanks text, and a short fade runs only under `prefers-reduced-motion: no-preference`. To keep the 0.1 behaviour, add `after-send="keep"`.
- With the default, an empty Send waits until the rating is accepted.

### Added
- `type="open"`: open feedback with no rating. A "Give feedback" toggle (`aria-expanded`, Escape closes) shows a free-text box; Send posts `type: "open"` with the comment and no score. Works with `after-send` and `thanks` like ratings; fires `commented` once accepted. New part `toggle`; new en/fi/sv strings for the toggle and its placeholder.
- `placement="floating"`: shows the element as a card fixed to the bottom-right corner (bottom-left in right-to-left pages), full width under 480 px. A close button (part `close`) and Escape hide it for the page view; with the default `after-send` it hides about 4 s after thanks, but not while hovered or keyboard-focused. New event `user-reactions:dismissed` with `{ reason: "close" | "done" }`; nothing is stored. New custom properties `--ur-offset` and `--ur-z`; new en/fi/sv string for the close button. `inline` stays the default.
- Demo: a floating card example.
- `sendFeedback({ type: "open", comment })`: sends no score and rejects with `invalid-attribute` without a comment.
- Demo: an open feedback example.
- `after-send="replace|keep"` attribute.
- `thanks` attribute: custom thanks text in both modes, shown as given.
- Demo: a custom `thanks` (with fi/sv) on the help article, and an `after-send="keep"` example.

### Docs
- Roadmap: M5 Replace with thanks moves ahead of Suggestions and ships as 0.2.0. The M5 plan is folded into `docs/widget.md`.
- Roadmap: Suggestions is renamed Open feedback (`type="open"`, was `type="suggestion"`) and ships in 0.2.0 with M5; floating placement moves to 0.3.0. The plan is folded into `docs/widget.md`.
- API contract: the free-text type is `open` instead of `suggestion`.
- Roadmap: floating placement (M6) moves from 0.3.0 into 0.2.0. Its plan is folded into `docs/widget.md`.
- Roadmap: a future, unscheduled option to turn off impressions, with what it does to the response rate.

## 0.1.0

First stable release; npm `latest` and ranges such as `@0.1` now resolve to it.

### Added
- Finnish and Swedish for every built-in string, including scale labels and end captions. `lang` matches the primary subtag (`fi-FI` → `fi`); other languages show English. `locale` is still sent as given.
- Changing `subject`, `meta`, `type`, `lang`, `question` or `comment` resets the element as a new instance: new `id`, nothing selected, comment box and thanks cleared, one new impression once visible. For chat UIs that reuse nodes.
- Demo: a dark page section, a locale picker (None, English, Finnish, Swedish) and a reused-node example.

### Changed
- Readable on dark pages without `--ur-*`: borders at 50% of the text colour (`GrayText` fallback), focus ring falls back to the text colour instead of `Highlight`, a stronger selected state and a readable placeholder.
- The comment box radius is capped at 12 px, so a pill `--ur-radius` only rounds the buttons.

### Fixed
- After a final failed send, the thanks message is removed and the selection kept; clicking the same button resends.
- Late responses for an earlier instance no longer lock or thank a reset element.

### Docs
- Trimmed the docs: `docs/widget.md` is the single reference (README links to it), M4 moved to `docs/m4-suggestions.md`, shorter `docs/releasing.md`.

## 0.1.0-beta.3

### Added
- `type="csat"` (1–5) and `type="ces"` (1–7). Buttons are labelled "1 of 5 – very dissatisfied" and so on, with captions under the ends of the scale (styling part `scale-label`). `comment="on-negative"` opens the comment box for CSAT 1–2 and CES 1–3.
- Keyboard navigation for scales: one Tab stop, arrow keys and Home/End move between buttons, Enter/Space select. Thumbs keep both buttons in the Tab order.
- Demo: CSAT and CES examples on the demo page and on `demo/embed.html`.

## 0.1.0-beta.2

### Added
- `question=""` shows only the thumbs, without question text. Screen readers still hear the default question.

### Changed
- `endpoint` is required until the hosted API launches. Without it the element and `sendFeedback()` send nothing and report `invalid-attribute`, instead of sending to the placeholder `https://api.example.com`.

### Docs
- README: install snippet pins the beta version (`@0.1` does not match pre-releases), documents the impression and feedback requests, and the CORS requirements for test servers.

## 0.1.0-beta.1

### Added
- `<user-reactions type="thumbs">` element: impressions, rating with upsert by id, comment modes `off` / `optional` / `on-negative`, `rated` / `commented` / `error` events, one retry on network errors, 429 and 5xx.
- `sendFeedback()` headless client, importable outside the browser.
- ES module and IIFE builds with TypeScript declarations; 8 kB min+gzip budget for the IIFE.
