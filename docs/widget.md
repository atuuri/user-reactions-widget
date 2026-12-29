# Widget spec

Status: draft v1 (2026-11-12). The single source for behaviour, attributes, events and styling; the README only links here.

## Purpose
A feedback element that teams drop next to an AI answer or a key flow, inline by default or as a [floating card](#floating-placement-placementfloating) in the corner of the page. It captures a rating (thumbs, CSAT, CES or NPS), an optional comment (or, with `type="open"`, open feedback with no rating) and the context of what was rated (`feature`, `subject`, `meta`), and sends it to the ingest API (`docs/api/openapi.yaml`). The value is the context, not the buttons.

## Feature, measures, subject and meta

A **feature** is what you measure: an AI answer, search results, checkout. It has up to five measures, one per `type`:

| Measure | `type` |
|---|---|
| Is it working? | `thumbs` |
| Is it efficient? | `ces` (how easy it was) |
| Is the user satisfied? | `csat` |
| Would they recommend it? | `nps` (Net Promoter Score) |
| What did we forget to ask? | `open` |

Two attributes describe each rating within its feature:

- **`subject`**: which item of the feature was measured, such as a message id, a product or a query. Reports rank subjects within the feature, so every subject of a feature should be the same kind of item.
- **`meta`**: the context it was measured in, such as a release, where the element sits, or an experiment's variant. Reports can show the results for each value side by side.

The rule: **measuring a different thing is a different feature.** Several elements can share a feature when they measure the same thing, for example in different places on a page; tell them apart with `meta` ([Several elements on one feature](#several-elements-on-one-feature)). When two elements rate different kinds of item, such as a search query and a product, give each its own `feature`.

## Element

```html
<script src="https://cdn.jsdelivr.net/npm/@user-reactions/widget@0.8.0/dist/user-reactions.js" defer></script>

<user-reactions project-key="pk_live_xxx" type="thumbs" feature="assistant-answer" subject="msg_8f2c"
  meta='{"model":"gpt-x","release":"2026.11.2"}' comment="on-negative" lang="fi"
  endpoint="https://your-api.example"></user-reactions>
```

Package `@user-reactions/widget`, served from npm by jsDelivr and unpkg. Pin the version; pre-releases (for example `0.2.0-beta.1`) are published under the npm `next` tag and are not matched by ranges such as `@0.2`.

### Attributes

| Attribute | Required | Values | Notes |
|---|---|---|---|
| `project-key` | yes | string | Public, write-only project key. Sent as `X-Project-Key` with feedback, and as `key` in the body of an impression. |
| `type` | yes | `thumbs`, `csat`, `ces`, `nps`, `open` | Scale to render, or `open` for free text with no rating ([Open feedback](#open-feedback-typeopen)). |
| `feature` | yes | string ≤ 100 | What is measured, e.g. `assistant-answer`, `checkout` ([Feature, measures, subject and meta](#feature-measures-subject-and-meta)). Only whitespace counts as missing. |
| `subject` | no | string ≤ 200 | Which item was rated, e.g. message id, order step; one kind of item per feature. |
| `meta` | no | JSON object, string values, ≤ 20 keys | Model, prompt version, release, experiment, or where the element sits when one feature has several ([Several elements on one feature](#several-elements-on-one-feature)). Invalid → ignored, `invalid-meta` fired. |
| `comment` | no | `off` (default), `optional`, `on-negative` | `on-negative`: comment box only for thumbs down, CSAT 1–2, CES 1–3, NPS 0–6 (detractors). Ignored for `open`, which always has a text box. |
| `question` | no | string | Overrides the question for this element (for every element, see [Custom strings](#custom-strings-setstrings)). `question=""` hides it; the default text still labels the button group for screen readers. For `open` it relabels the toggle, and an empty value keeps the default. |
| `maxlength` | no | whole number, default `500` | Longest comment or open feedback, in characters. Capped at the API limit of 2000 (`MAX_COMMENT`); invalid values act as `500`. Changing it applies at once and does not reset. |
| `after-send` | no | `replace` (default), `keep` | After the final send, `replace` leaves only the thanks text; `keep` keeps the question and buttons (0.1 behaviour). Unknown values act as `replace`. Read when feedback becomes final; changing it does not reset. |
| `thanks` | no | string | Overrides the thanks text in both modes, shown as given and not translated. An empty value keeps the default. Changing it does not reset. |
| `placement` | no | `inline` (default), `floating` | `floating` shows the element as a card fixed to the bottom-right corner ([Floating placement](#floating-placement-placementfloating)). Unknown values act as `inline`. Changing it does not reset. |
| `lang` | no | `en` (default), `fi`, `sv`, `de`, `es`, `fr`, `pt`, or a language added with `setStrings` | Built-in strings, matched by primary subtag (`fi-FI` → `fi`, `pt-BR` → `pt`); a tag registered with [`setStrings`](#custom-strings-setstrings) matches in full first (`pt-PT`). Other languages show English. Sent as `locale` as given. |
| `impressions` | no | `on` (default), `off` | `off` sends no `POST /v1/impressions`; feedback is sent as usual ([Impressions opt-out](#impressions-opt-out-impressionsoff)). Case and surrounding spaces are ignored; other values act as `on`. Changing it does not reset. |
| `token` | no | string ≤ 1000 | A token the site's own server signed for one feedback item, for a project that asks for signed feedback ([Signed feedback](#signed-feedback-token)). Sent as `token` with feedback, never with an impression. Read each time feedback is sent; changing it does not reset. |
| `endpoint` | yes | URL | API base URL; the element appends `/v1/impressions` and `/v1/feedback`. Without it the element renders, but each request it would send fires `invalid-attribute` instead. |

### Several elements on one feature

Elements with the same `type` and `feature` are counted together: the request carries no instance id, and `placement` is not sent. Share a feature only between elements that measure the same thing ([Feature, measures, subject and meta](#feature-measures-subject-and-meta)), and give each a `meta` value for where it sits, such as `meta='{"widget":"top"}'` and `meta='{"widget":"footer"}'`. Elements that rate different kinds of item need a `feature` each. Each element sends its own impression, with its `meta`, so ten elements on one page add ten views per page load, and a report can count the views of each `meta` value apart. The same works for variants of an experiment: `meta='{"variant":"B"}'` on the elements that show variant B. Which visitor sees which variant is up to the host page. Use the same `impressions` setting on every element of a feature ([Impressions opt-out](#impressions-opt-out-impressionsoff)).

### Scales and stored scores

| Type | Buttons | Score sent |
|---|---|---|
| `thumbs` | 👍 / 👎 (icons, labelled) | 1 = up, 0 = down |
| `csat` | 1–5 | 5 = very satisfied |
| `ces` | 1–7 | 7 = very easy |
| `nps` | 0–10 | 10 = extremely likely to recommend |
| `open` | none: a toggle and a text box | no score; `comment` is required |

Scale buttons show the number and are labelled "`n` of `max` – `point`" (also the tooltip). Points, lowest first:
- `csat`: very dissatisfied, dissatisfied, neutral, satisfied, very satisfied.
- `ces`: very difficult, difficult, somewhat difficult, neither easy nor difficult, somewhat easy, easy, very easy.
- `nps`: only the ends are named, as in the standard NPS question: "0 of 10 – not at all likely", "5 of 10", "10 of 10 – extremely likely". The default question is the standard one, "How likely are you to recommend us to a friend or colleague?"; most sites name the product with `question` ("How likely are you to recommend Acme to a friend or colleague?").

The 11 NPS buttons share the width of the line (up to about 30em) and shrink together on narrow screens, so the scale stays on one line down to a 320 px wide phone. There, inline and in the floating card, their centres stay at least 24 px apart (WCAG 2.2 target size, spacing exception).

The widget sends the raw score. The Net Promoter Score itself (the percentage of promoters, 9–10, minus the percentage of detractors, 0–6) is worked out by the reports.

Captions under the first and last button name the ends; they are `aria-hidden`, since the button labels already say it.

### Default strings

`src/strings.ts` is the source for every built-in string in en, fi, sv, de, es, fr and pt: questions, "Helpful" / "Not helpful", scale labels, end captions, placeholder, Send and thanks, and for `open` the toggle label ("Give feedback") and its placeholder ("What would you like to tell us?"). `open` uses the same Send and thanks strings as ratings. A custom `question` or `thanks` is shown as given and is not translated. German and French use the formal address (Sie, vous) and Spanish the informal tú; `pt` is written in Brazilian Portuguese and also serves `pt-PT`; Spanish is kept neutral between Spain and Latin America where possible. All languages ship in the one bundle. A site changes any of these strings, or adds a language, with [`setStrings`](#custom-strings-setstrings).

## Behaviour

1. **Render**: question and buttons. No network calls.
2. **Impression**: the first time ≥ 50% is visible (IntersectionObserver), one `POST /v1/impressions` per element instance, so the response rate is measurable. It carries `type`, `feature`, `subject` and, when valid, the same `meta` as the element's feedback, so views can be counted per meta value. None with `impressions="off"`. It is sent as `text/plain` with the project key in the body and no header of its own, so a browser sends it to another origin without a CORS preflight: one request a view, not two ([below](#impression-without-a-preflight)).
3. **Rate**: on click, mark the button selected and `POST /v1/feedback` with a client-generated UUID `id`.
4. **Change rating**: another click re-sends with the **same `id`** (server upserts). Allowed until feedback is final (behaviour 6).
5. **Comment** (if enabled for that score): textarea limited to `maxlength` characters (default 500, at most the API's 2000): typing and pasting stop there, and from 80% of the limit a `used / max` count (part `count`, e.g. `420 / 500`) shows under the box and describes it for screen readers. Send trims text to the limit, and Send, which re-posts the same `id` with `comment`, then shows thanks.
6. **Thanks**: without a comment box, thanks shows right after rating. Feedback is **final**:
   - with no comment box for the chosen score, once the API accepts the rating (the latest one, if the rating changed while a request was in flight);
   - with the comment box shown, once the API accepts the comment. An empty Send posts nothing and is final once the rating has been accepted.

   What happens then depends on `after-send`, read at that moment:
   - **`replace`** (default): the question, buttons, captions and comment box are removed and only the thanks text stays, in the `thanks` part with `role="status"`. If focus was inside the element, it moves to the thanks text (`tabindex="-1"`, no focus ring), so keyboard users are not dropped to the top of the page. A short fade runs only under `prefers-reduced-motion: no-preference`.
   - **`keep`**: as in 0.1. Without a comment box the buttons stay usable; after a comment is sent they are locked (`aria-disabled`) and focus returns to the selected button. Send with an empty box shows thanks right away.
7. **Failure**: on a network error, 429 or 5xx, retry once after 1 s; other 4xx are not retried. If it still fails, fire `error` and keep the UI usable: nothing is replaced, the thanks message is removed, the selection stays and clicking the same button again resends; a failed comment keeps its text. Never throw into the host page.
8. **Attribute changes**: changing `subject`, `meta`, `type`, `lang`, `question` or `comment` resets the element as a new instance: new `id`, nothing selected, comment box and thanks cleared, and one new impression once visible. This also brings back the full element after `replace`. Needed for chat UIs that reuse nodes. Requests already sent keep their old `id` and no longer affect the UI. `endpoint` and `project-key` are read at send time, `after-send` and `thanks` when thanks shows, and `placement`, `maxlength` and `impressions` apply at once; none of them reset. Turning `impressions` on before this instance has sent its impression sends it once visible; turning it off stops a pending one.

### Open feedback (`type="open"`)

A standalone element with no rating: a place for any free-text feedback (ideas, problems, questions), e.g. in a page footer or settings screen. It is not combined with a rating element.

```html
<user-reactions project-key="pk_live_xxx" type="open"
  feature="billing" subject="invoices-page" endpoint="https://api.example.com"></user-reactions>
```

1. **Render**: a text `<button>` (part `toggle`, "Give feedback" or `question`) with `aria-expanded="false"` and `aria-controls` pointing at the text box. No network calls.
2. **Impression**: as for ratings, with `type: "open"`.
3. **Open**: the toggle shows the text box (limited and counted as for comments) and Send, sets `aria-expanded="true"` and focuses the box. The toggle again, or Escape inside the box, closes it, keeps the text and returns focus to the toggle.
4. **Send**: `POST /v1/feedback` with `id`, `type: "open"`, `comment`, and `feature`, `subject`, `meta`, `locale`, `client` as for ratings. No `score`. An empty Send does nothing. The feedback is final once the API accepts it.
5. **Thanks**: `after-send` applies as in behaviour 6. With `replace` (default) the toggle and box are replaced by the thanks text, and focus inside the element moves to it. With `keep` the box closes and clears, thanks shows in the `thanks` part, focus inside the element returns to the toggle, and the next feedback gets a new `id`.
6. **Failure**: same retry rule. On final failure fire `error`, keep the box open with the text and show no thanks; Send again resends with the same `id`.
7. **Attribute changes**: as behaviour 8.

### Floating placement (`placement="floating"`)

The element shows as a small card fixed to the bottom-right corner of the viewport instead of in the page flow. It is opt-in and works with every `type`, including `open`. The card is never triggered: it shows like any element, when the host puts it on the page.

```html
<!-- Put it at the end of <body>, so it comes last in the Tab order -->
<user-reactions project-key="pk_live_xxx" type="csat" feature="checkout" placement="floating"
  endpoint="https://api.example.com"></user-reactions>
```

1. **Position**: `position: fixed` at the bottom-right, using logical properties (`inset-block-end`, `inset-inline-end`), so it sits on the left in right-to-left pages. `--ur-offset` from the viewport edges, plus `env(safe-area-inset-*)`. Under 480 px wide it spans the viewport minus `--ur-offset` on each side, and the close button gets a row of its own above the content, so the content can use the card's full width (the 11 NPS buttons stay at least 24 px apart at 320 px). The host element is the card, so hosts style it with `user-reactions[placement=floating]` and the usual properties.
2. **Look**: opaque `--ur-bg` (system `Canvas` by default) with `--ur-text` (system `CanvasText` by default), so it reads on any page; `--ur-radius` capped at 12 px like the comment box; a light shadow and a 1 px border at 50% of the text colour.
3. **Close**: a labelled close `<button>` (part `close`) in the top inline-end corner, last in the Tab order, and Escape while focus is inside the card. In open feedback, Escape in the text box closes the box first. Closing hides the card for this page view (the element sets `hidden` on itself) and fires `dismissed` with `reason: "close"`. Nothing is stored; hosts that want dismissal to persist store it themselves. Focus is not moved; hosts that want it somewhere specific set it on `dismissed`.
4. **After thanks**: with `after-send="replace"` (default) the card keeps the thanks text and the close button, then hides about 4 s later and fires `dismissed` with `reason: "done"`. The wait does not run while the pointer is over the card or keyboard focus is inside it, and starts again when both leave. Focus left inside by a mouse click (for example on the thanks text after `replace`) does not hold it, so mouse users are not left with a card that never hides. With `keep` it never hides on its own. A failed send hides nothing.
5. **Not a modal**: no backdrop, no focus trap, no auto-focus. It stays at its own place in the Tab order.
6. **Impression**: as for inline elements; a floating card is usually visible at once, so it fires on show. A dismissed card is done: re-adding the element, or a reset attribute change (behaviour 8), shows it again as a new instance with a new impression.
7. **Motion**: slide-in on show and fade-out on hide only under `prefers-reduced-motion: no-preference`.
8. **One per page**: each floating element positions itself independently, so two would overlap. Use one floating element per page.

Feedback is a JSON `POST` with an `X-Project-Key` header, so browsers send a CORS preflight before it: the server must allow the page origin and the `Content-Type` and `X-Project-Key` headers. An impression needs no preflight ([Impression without a preflight](#impression-without-a-preflight)); the server must still answer it with `Access-Control-Allow-Origin`, or the element reports a `network` error.

## Events (CustomEvent, bubbles, composed)

| Event | `detail` | Fires |
|---|---|---|
| `user-reactions:rated` | `{ id, type, score, feature, subject }` | On selection, before the request completes |
| `user-reactions:commented` | `{ id, comment }` | Once the API accepts the comment, or the open feedback for `type="open"` |
| `user-reactions:dismissed` | `{ reason }` | Floating only, when the card hides: `"close"` (close button or Escape) or `"done"` (about 4 s after thanks) |
| `user-reactions:error` | `{ code, message }` | See below |

| `code` | When |
|---|---|
| `invalid-attribute` | `project-key` or `feature` missing (or only whitespace), `feature`/`subject` too long, or unsupported `type`: nothing is rendered. Missing `endpoint`: renders, but fires this per request. |
| `invalid-meta` | `meta` is not a JSON object of ≤ 20 string values (≤ 200 chars). Ignored; the element still works. |
| `network` | Request could not be made (offline, DNS, CORS), after the retry. |
| `http` | Non-2xx response (after the retry for 429/5xx). `message` includes the status. |
| `internal` | Unexpected exception inside the element. |

Configuration errors are dispatched in a microtask, so listeners added right after insertion still receive them. Hosts use events to react, e.g. offer "regenerate" after a thumbs-down.

## Custom strings (`setStrings`)

A site can change any built-in string and add a language the element does not ship. It is a function, not an attribute: strings are set once for the page, not repeated on every element.

```html
<script src="…/user-reactions.js"></script>
<script>
  // Change strings of a built-in language (English is used when an element has no lang).
  UserReactions.setStrings("en", { thumbs: "Did this answer your question?", send: "Submit" });
  // Add a language. Strings left out stay English.
  UserReactions.setStrings("nl", {
    thumbs: "Was dit nuttig?", up: "Nuttig", down: "Niet nuttig",
    placeholder: "Vertel ons meer (optioneel)", send: "Verzenden", thanks: "Bedankt voor uw feedback",
  });
  // A regional form starts from its base language: only the differences are needed.
  UserReactions.setStrings("pt-PT", { thumbs: "Isto foi útil?" });
</script>
<user-reactions lang="nl" …></user-reactions>
```

With npm: `import { setStrings } from "@user-reactions/widget"`; the `Strings` type lists the keys.

| Key | Used for | English |
|---|---|---|
| `thumbs`, `csat`, `ces`, `nps` | Question of each type | "Was this helpful?", "How satisfied are you?", "How easy was this?", "How likely are you to recommend us to a friend or colleague?" |
| `open` | Toggle of `type="open"` | "Give feedback" |
| `up`, `down` | Thumbs button labels | "Helpful", "Not helpful" |
| `of` | Scale button labels, "1 of 5 – …" | "of" |
| `csatPoints` | List of 5 labels, lowest score first; the first and last are also the end captions | "very dissatisfied" … "very satisfied" |
| `cesPoints` | List of 7 labels, lowest score first | "very difficult" … "very easy" |
| `npsPoints` | List of 2 labels: for 0 and for 10; also the end captions | "not at all likely", "extremely likely" |
| `placeholder` | Comment box placeholder and label | "Tell us more (optional)" |
| `openPlaceholder` | Text box placeholder and label for `type="open"` | "What would you like to tell us?" |
| `send` | Send button | "Send" |
| `thanks` | Thanks text | "Thanks for your feedback" |
| `close` | Close button of the floating card | "Close" |

- `setStrings(lang, strings)` adds to what the site gave for that tag before, so later calls add to earlier ones. Only the site's own strings are kept per tag; what an element shows is worked out when it renders: the built-in language, then the site's strings for the primary subtag (`pt`), then for the full tag (`pt-PT`). A regional tag applies only to that exact tag, while `pt-BR` keeps using `pt`. A language that is not built in starts from English, including the site's own English strings.
- So the order of calls does not matter: `setStrings("pt", …)` after `setStrings("pt-PT", …)` still reaches `pt-PT` for the strings `pt-PT` did not set, and a later `setStrings("en", …)` still reaches the untranslated strings of an added language. The site's English strings never replace a built-in language's strings.
- Point lists are copied when set; changing the array afterwards has no effect.
- `lang` is matched without regard to case, and every `_` counts as `-` (`zh_Hant_TW` is `zh-Hant-TW`). It must be made of letters, digits and hyphens, or the call does nothing.
- Entries that are not a non-empty string (or, for the point lists, a list of exactly 5, 7 or 2 non-empty strings) and unknown keys are ignored. The function never throws.
- Strings are shown as text, never as HTML.
- The `question` and `thanks` attributes still win for their element.
- It can be called before or after elements render. An element already on the page is rendered again only if its own strings changed (a call for `nl` does not touch a `de` element) and it is not in use: not rated, typed into, replaced by thanks or dismissed, not holding keyboard focus, and its open feedback box not open. So focus and typed text are never lost. That is not a reset: no second impression is sent. Elements left alone pick the strings up at their next reset (behaviour 8); an element that was detached during the call picks them up when it is attached again. If one element fails to render again, it fires `error` and the others are still updated.
- Nothing is stored or sent: the strings live in the page, and `locale` is still the `lang` attribute as given. No API change.

## Headless client

For JavaScript that cannot render the element. It sends ratings and open feedback and no impressions, so what it sends has no response rate. Sending from native apps and servers is not documented for the hosted service.

```ts
import { sendFeedback } from "@user-reactions/widget";
const { id } = await sendFeedback({ projectKey, type: "thumbs", score: 0, feature, subject, meta, comment, endpoint });
```

For open feedback, pass `type: "open"` and a `comment` and no `score`: `sendFeedback({ projectKey, type: "open", feature, comment, endpoint })`. It never sends a score for `open`, and rejects with `invalid-attribute` and sends nothing when the comment is missing or blank. A missing, blank or too long `feature` rejects the same way, for every type. Any comment longer than `MAX_COMMENT` (2000, exported) also rejects with `invalid-attribute` and sends nothing.

Same payload and endpoint as the element, with `client: "headless@<version>"`. Optional `id` updates an earlier item. Optional `token` is sent as given ([Signed feedback](#signed-feedback-token)); a call that updates an item passes the token the item was sent with. Without `endpoint` it rejects with `invalid-attribute` and sends nothing. Rejects with `ReactionsError` (`code` as above, plus `status` for `http`) after the same retry rule. Importing outside a browser does not register the element.

## Styling

- Custom properties: `--ur-font`, `--ur-text`, `--ur-muted`, `--ur-accent`, `--ur-bg`, `--ur-radius`, `--ur-gap`; for the floating card also `--ur-offset` (distance from the viewport edges, default 16px) and `--ur-z` (stacking order, default 2147483000).
- Parts: `question`, `button`, `button-selected`, `scale-label` (csat/ces end captions), `toggle` (open feedback), `comment`, `count` (characters used, near the limit), `send`, `thanks`, `close` (floating card).
- Inherits font; looks native on light and dark pages. Colours derive from the text colour (borders at 50%, focus ring and selected state at full strength) unless `--ur-*` is set, with system colours (`GrayText`) as fallbacks. Compact: one line for thumbs, scales add a caption line.
- The comment box radius is capped at 12 px, so a pill `--ur-radius` only rounds the buttons.
- Transitions, the fade after `replace` and the floating card's slide-in and fade-out run only under `prefers-reduced-motion: no-preference`.
- **Strict CSP**: the styles are one constructed stylesheet, created once and adopted into every element's shadow root (`adoptedStyleSheets`). The element sets no `style` attribute and renders no `<style>` element, so it is fully styled under `style-src 'self'` without `'unsafe-inline'`, a hash or a nonce. Where constructed stylesheets are missing (Safari before 16.4, Firefox before 101) it falls back to a `<style>` element in the shadow root, which a strict `style-src` blocks.

## Accessibility

- Labelled buttons ("Helpful", "Not helpful", "1 of 5 – very dissatisfied"), `aria-pressed` on the selected one.
- Scales are one Tab stop (selected button, else the first: 1, or 0 for NPS). ←/→ and ↑/↓ move focus without selecting, Home/End jump to the ends, Enter/Space select. Thumbs keep both buttons in the Tab order.
- Open feedback: the toggle is a real `<button>` with `aria-expanded` and `aria-controls`; Escape in the box closes it and returns focus to the toggle.
- Thanks is announced with `role="status"`. After `replace`, focus that was inside the element moves to the thanks text.
- Floating card: a labelled close button ("Close", "Sulje", "Stäng") and Escape; not a modal, so no focus trap and no auto-focus.

## Milestones

1. **M1 Thumbs** – done (0.1.0-beta.1).
2. **M2 Scales** – done (0.1.0-beta.3).
3. **M3 Polish** – done (0.1.0):
   - **fi/sv strings** for every visible string, including scale labels and captions. `lang` matches the primary subtag (`fi-FI` → `fi`); unknown languages fall back to English. Native-speaker review before the first pilot.
   - **Attribute reset** (behaviour 8): new `id`, nothing selected, comment box and thanks cleared, one new impression when visible. Changing `type`, `lang`, `question` or `comment` re-renders the same way.
   - **Dark-mode check** on dark pages, with and without `--ur-*`: borders, focus ring, selected state, captions, comment box. System colours as fallbacks.
   - **Reduced motion**: transitions only under `prefers-reduced-motion: no-preference`, with a test.
   - **Beta findings**: cap the comment box radius (about 12 px) so a pill `--ur-radius` does not round it; after a final failed send, remove the thanks message and keep the selection, so clicking again resends.
   - **0.1.0**: README drops the pre-release notes; the release takes npm `latest`.
4. **M5 Replace with thanks** – done (0.2.0; moved ahead of M4): once feedback is final, the element is replaced by the thanks message by default (`after-send="keep"` opts out); custom `thanks` text. Default change listed in the changelog with the opt-out; README install snippet moves to 0.2.0 at release. Demo examples for both modes.
5. **M4 Open feedback** – done (0.2.0): `type="open"`, a "Give feedback" toggle with a free-text box and no rating ([Open feedback](#open-feedback-typeopen)). Planned as "Suggestions" (`type="suggestion"`); renamed because it takes any open feedback, not only improvement ideas. Needs the ingest server to accept `type: "open"` before release. Demo example.
6. **M6 Floating placement** – done (0.2.0; moved from 0.3.0): `placement="floating"` shows a card in the bottom-right corner; `inline` stays the default ([Floating placement](#floating-placement-placementfloating)). New `close` string in fi/sv for native review. Demo example and README note.
7. **Rename `surface` to `feature`** – done (0.3.0): attribute, `sendFeedback` option, `rated` event detail and the request field (API contract 0.2.0); `surface` was a silent alias through 0.4.0 and is removed in 0.5.0. Needs the ingest server to accept `feature` before release.
8. **Impressions opt-out** – done (0.4.0): `impressions="off"` ([below](#impressions-opt-out-impressionsoff)).
9. **More languages** – done (0.4.0): German, Spanish, French and Brazilian Portuguese (`de`, `es`, `fr`, `pt`) for every built-in string, in the same bundle and within the 8 kB budget. Native-speaker review pending. Demo locale picker lists them.
10. **Custom strings** – done (0.6.0): `setStrings` lets a site change any built-in string and supply a language the element does not ship ([Custom strings](#custom-strings-setstrings)). No new built-in languages. The demo adds Dutch through `setStrings`; the README shows how to supply a language.
11. **Strict CSP** – done (0.6.0): styles from a constructed stylesheet instead of a `<style>` element ([Styling](#styling)).
12. **NPS** – done (0.7.0): `type="nps"`, an 11-point scale from 0 to 10 with the standard question in every built-in language, `comment="on-negative"` for detractors (0–6), and the headless client. API contract 0.3.0 adds `nps` to `type` in feedback and impressions and raises the `score` maximum to 10. Requires an ingest server on API contract 0.3.0. Demo example.
13. **Impression without a preflight** – done (0.8.0): an impression is one request ([below](#impression-without-a-preflight)). API contract 0.4.0 adds the `text/plain` form of `POST /v1/impressions`. Needs the ingest server to accept that form before release.
14. **Signed feedback** – done (unreleased): the `token` attribute and the headless client's `token` option ([below](#signed-feedback-token)). API contract 0.5.0 adds the optional `token` to feedback and the `403` answer. The bundle budget is 8.5 kB from this milestone on.

## Acceptance criteria (NPS)

- `type="nps"` renders 11 buttons, 0 to 10, labelled "`n` of 10", with the ends named ("0 of 10 – not at all likely", "10 of 10 – extremely likely") and captioned; one Tab stop, starting on 0; arrows, Home and End as for the other scales.
- Every score from 0 to 10 is sent as given and matches the contract; `rated` carries it, 0 included. A change re-sends with the same `id`.
- `comment="on-negative"` opens the box for 0–6 and not for 7–10.
- The impression carries `type: "nps"`.
- The question and both end labels exist in every built-in language and can be changed with `setStrings` (`nps`, `npsPoints`).
- `sendFeedback({ type: "nps", score })` sends the same payload with `client: "headless@…"`.
- The scale fits one line on a 320 px wide screen.
- Covered by `test/nps.test.ts` and, for the built bundle, `test/embed.test.ts`.
- IIFE bundle ≤ 8 kB min+gzip.

## Acceptance criteria (strict CSP)

- Every element adopts the same constructed stylesheet and renders no `<style>` element; it stays adopted after a reset, a re-render and the thanks.
- Without `CSSStyleSheet` the element renders one `<style>` element with the same CSS and works as before.
- On a page served with `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'` thumbs, scales and open feedback are styled and the browser reports no CSP violation; on a page without a CSP they look the same as 0.5.0. Checked by hand in Chromium (the tests run in happy-dom, which does not enforce CSP).
- Covered by `test/csp.test.ts` and `test/csp-fallback.test.ts`.
- IIFE bundle ≤ 8 kB min+gzip.

## Acceptance criteria (M6)

- `placement="floating"` renders a fixed card in the bottom-right; `inline` and unknown values render as before, with no close button.
- Readable on a dark page with no `--ur-*` set (WCAG AA for text, borders, focus ring, selected state).
- Close button and Escape hide the card and fire `dismissed` with `reason: "close"`; nothing is stored.
- With the default `after-send`, the card hides about 4 s after thanks with `reason: "done"`, and not while hovered or keyboard-focused.
- One impression on show; changing `placement` does not send another or change the `id`.
- No focus trap: Tab and Shift+Tab move in and out of the card in DOM order.
- With `prefers-reduced-motion: reduce`, nothing animates.
- IIFE bundle ≤ 8 kB min+gzip.

## Acceptance criteria (M4)

- Renders only the toggle; no rating buttons, no score sent.
- The toggle opens and closes the box with `aria-expanded`; Escape closes it and returns focus to the toggle.
- Send matches the `open` example in `docs/api/openapi.yaml` (apart from `id` and `client`); an empty Send posts nothing.
- Default `replace`: after acceptance only the thanks text is left; `keep`: the toggle stays and each new feedback has a new `id`. `commented` fires after acceptance; a final failure keeps the text and fires `error`.
- One impression per element instance, with `type: "open"`.
- `sendFeedback({ type: "open", comment })` sends no score and rejects with `invalid-attribute` without a comment.
- IIFE bundle ≤ 8 kB min+gzip.

## Acceptance criteria (M5)

- Default: after a thumbs rating with no comment box is accepted, only the thanks text is shown, with `role="status"`; no buttons remain.
- With a comment box: the element is replaced only after the comment (or an empty Send) is accepted; the rating can be changed until then.
- A final failed send replaces nothing; the selection and comment text stay and `error` fires.
- If focus was on a button or Send, it ends on the thanks text after the swap.
- Changing `subject` or `meta` after the swap shows the full element again, with a new `id` and one new impression.
- `after-send="keep"` passes the existing M1–M3 tests unchanged.
- `thanks="…"` replaces the default text in both modes; `thanks=""` keeps the default.
- With `prefers-reduced-motion: reduce`, nothing animates.
- IIFE bundle ≤ 8 kB min+gzip.

M1–M3 criteria are covered by the tests in `test/`; M4 by `test/open.test.ts`, M5 by `test/thanks.test.ts`, M6 by `test/floating.test.ts`.

## Impressions opt-out (`impressions="off"`)

`impressions="off"` stops the element from sending `POST /v1/impressions`. Ratings, comments and open feedback are sent as usual. For hosts that do not want a request on every view (strict privacy or security reviews, request budgets, pages that show the element many times, such as a rating on each new item of a live feed) or that count views their own way. No API change: the feedback payload is the same with or without impressions.

**Effect on the response rate.** The response rate is feedback ÷ impressions for a feature, so impressions are its denominator:
- A feature where every element has impressions off has no response rate. Reports should show feedback counts only and say the rate is unavailable, never 0% or 100%.
- A feature that mixes elements with and without impressions overstates its rate: feedback from the opted-out elements counts, their views do not. **Use one setting per feature.**
- The feedback payload does not say whether impressions were sent, so the server cannot tell an opted-out feature from one with a broken impression call.
- Open feedback (`type="open"`) is least affected: its response rate is rarely the point.

Left for later: a feedback flag such as `impressions: false` (an API contract change that needs the platform), and a headless `sendImpression()` for hosts that want to count views themselves.

## Acceptance criteria (impressions opt-out)

- `impressions="off"` (any case, surrounding spaces ignored) sends no impression, also after a reset to a new instance; feedback is still sent.
- Other values and no attribute send impressions as before.
- Changing `impressions` does not reset (same `id`); turning it on before the impression was sent sends it once, when visible.
- IIFE bundle ≤ 8 kB min+gzip.

## Acceptance criteria (custom strings)

- `setStrings("en", { send: "Submit" })` changes that string for every element without a `lang`; other strings and languages are unchanged.
- `setStrings("nl", …)` makes `lang="nl"` and `lang="nl-BE"` use the given strings, with English for the ones left out.
- `setStrings("pt-PT", …)` applies to `pt-PT` only, on top of `pt`.
- Elements rendered before the call show the new strings, without a new impression. Elements whose strings did not change are not rendered again; rated, typed-into, focused and open elements are left alone.
- The order of calls does not matter between a base language and its regional forms, or between English and an added language.
- A point list changed by the site after the call does not affect the element.
- Invalid languages and entries are ignored and nothing throws.
- Covered by `test/strings.test.ts` and, for the built bundle, `test/embed.test.ts`.
- IIFE bundle ≤ 8 kB min+gzip.

## Signed feedback (`token`)

A project key is public, so anyone can send feedback with it. A project can therefore ask that every feedback item carries a token that the site's own server signed with a secret key: proof that the server let this visitor rate. The element only carries the token. It never sees the secret and does not read or check the token.

- **The token** is made on the site's server, not in the page: a JWT signed with HS256, with an expiry (`exp`) and a random id (`jti`), good for one feedback item. It names no user. The secret stays on the server.
- **Into the element**: the page sets it as the `token` attribute, `<user-reactions token="...">`. The element reads the attribute each time it sends feedback, so a page can replace the token at any time without resetting the element.
- **One item, one token**: a changed rating and a comment are writes with the same `id`, and a server accepts them only with the token the item was first sent with. So once the API has accepted an item, the element sends that item's later writes with the same token, whatever the attribute holds by then. The attribute is read for a new item (a new `id`: after a reset, and with `after-send="keep"` after a comment was sent) and for an item the API has not accepted yet. A page may therefore set a fresh token as soon as an item has been accepted: it is used for the next item, never for the accepted one. Note that `rated` fires before the request is sent, so a token set in a `rated` listener of an item's first rating is the one that item is sent with.
- **Keep the token small**: `exp` and `jti` and nothing else. The contract allows 1000 characters, and a longer one is answered `400`.
- **A refused token** (missing, not valid, expired, already used) is answered `403`, which is not retried: the element fires `error` with code `http` and stays usable (behaviour 7). A page can listen for it, fetch a fresh token from its server and set the attribute; the visitor's next press sends with it.
- **Impressions** carry no token.
- A server that does not ask for tokens ignores the field, so setting `token` is harmless there. A server on a contract before 0.5.0 answers `400` to feedback that carries one: do not set it there.

## Acceptance criteria (signed feedback)

- With `token` set, every `POST /v1/feedback` of the element carries it as `token`: the rating, a changed rating and the comment. Without it, or with an empty value, the field is absent.
- The attribute is read when feedback is sent: a value set after the element rendered, or replaced after a failed send, is the one sent, and setting it does not reset the element.
- Once an item is accepted, its changed rating and its comment carry the token it was accepted with, also when the attribute was replaced meanwhile; the next item (a new `id`) carries the attribute's value of that moment.
- An impression never carries `token`.
- `sendFeedback({ ..., token })` sends it, and omits the field when it is not given.
- A `403` fires `error` (`http`) once, without a retry, and the same button sends again.
- Payloads validate against the contract (0.5.0).
- IIFE bundle ≤ 8.5 kB min+gzip.

## Out of scope

Targeting and triggers, triggered pop-ups and modals, multi-question surveys, native iOS/Android SDKs, offline queueing, analytics, any storage of user identity.

## Impression without a preflight

A browser asks a server on another origin for permission (an `OPTIONS` request, the CORS preflight) before a request that has a header of its own or a JSON content type. It remembers the answer only for a while (at most 2 hours in Chromium), per page origin, so the view of a new visitor was two requests to the ingest server, and a page with two elements sent four, since both asked before either answer came back.

An impression is therefore sent in the contract's second form: `POST /v1/impressions` with the JSON as a `text/plain` body, the project key inside it as `key`, and no header set by the element. Browsers send that without asking first. The `Origin` header still comes with it, so a server can check where a view came from as before. Nothing else about the impression changes: when it is sent, what it carries, `impressions="off"`.

- Feedback is unchanged (JSON, `X-Project-Key`, with a preflight): ratings are few next to views.
- `fetch`, not `navigator.sendBeacon`: a beacon gives no answer, so a failure could not fire `error`, and content blockers stop beacons more often.
- A server that implements the contract must accept the `text/plain` form before a page loads this version, or its impressions fail (`http` error events; feedback still works).
- When debugging: a server answers `401` to a `text/plain` body it cannot read as a JSON object with a `key`, so a `401` on an impression can mean a mangled body as well as a wrong key.
- `npm run test:browsers` (after `npm run build`) loads the built element in Chromium, Firefox and WebKit on one origin, with an API on another, and counts what arrives. CI runs it on every pull request and before a release. Happy-dom cannot test this: only a browser decides whether to ask first.

## Acceptance criteria (impression without a preflight)

- In Chromium, Firefox and WebKit, a new visitor's view of one element is exactly one request to the API, a `POST` with no `OPTIONS` before it; a page with two elements sends two.
- That request carries `Origin`, a `text/plain` content type, no `X-Project-Key` header, and a body that is the contract's text/plain form: the impression with `key`.
- Feedback is sent as before, and no `error` event fires on a page whose API accepts both forms.
