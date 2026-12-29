---
name: user-reactions
description: Adds the <user-reactions> feedback widget (thumbs, CSAT, CES, NPS or open feedback) to a website or web app and sets its feature, subject and meta correctly. Also sets up signed ratings, where the site's own server signs a token for each rating. Use when the user asks to add, install, move or fix a User Reactions widget, to sign its ratings or fix refused ones (HTTP 403), a rating or feedback element from @user-reactions/widget, or mentions a user-reactions project key.
license: MIT
metadata:
  widget-version: "0.9"
  source: https://github.com/atuuri/user-reactions-widget
---

# Add the User Reactions widget

`<user-reactions>` is a custom element that asks one question next to the thing it measures and sends the answer to a feedback API. This skill installs it in the user's code. It has no scripts: everything it does is an edit to the user's own files.

The full reference is the [widget spec](https://github.com/atuuri/user-reactions-widget/blob/main/docs/widget.md). Read it only for something this file does not cover (events, styling, custom strings, the headless client).

## Rules

- The only credentials you need are the **project key** and the **endpoint**. The project key is public and write-only, so it belongs in the page's HTML. Never ask for a password, a session, a cookie or any other key, and never put one in the page. Signed ratings use a secret that the user saves on their own server: never ask to see it.
- Never call the feedback API yourself, and never send test ratings or views with a script or `curl`: they would be counted as real results. Only the widget on the user's page sends requests.
- Never try to allow a source or change a setting of the service. That is the user's step, in their dashboard.
- Keep personal data out of `feature`, `subject` and `meta`: no names, email addresses, user ids or free text a person typed. Use opaque ids such as a message id.
- Do not name plan limits or prices. A plan limits how many features and sources a project has; if the user asks how many, send them to Plan and usage in their dashboard.

## 1. Get the snippet

If the user has not given a project key and an endpoint, ask for the install snippet their dashboard shows (the Install step), which holds both. It looks like this:

```html
<script src="https://cdn.jsdelivr.net/npm/@user-reactions/widget@0.9/dist/user-reactions.js" defer></script>
<user-reactions project-key="pk_live_xxx" type="thumbs"
  feature="assistant-answer" subject="msg_8f2c" comment="on-negative"
  endpoint="https://your-api.example">
</user-reactions>
```

- Keep `project-key`, `endpoint` and the script's address as the user's snippet gives them. If the user has only a key and an endpoint, use the snippet above with their values.
- `@0.9` loads the newest 0.9.x release, so the page gets fixes without a change. If the user wants one fixed file, use an exact version with the `integrity` hash from its [release notes](https://github.com/atuuri/user-reactions-widget/releases) and `crossorigin="anonymous"`.
- The script tag is the default. Only if the user asks for a package: `npm install @user-reactions/widget` and `import "@user-reactions/widget";` once, in code that runs in the browser, instead of the script tag.
- A user who runs their own server sets `endpoint` to its base address; the element adds `/v1/feedback` and `/v1/impressions`.

## 2. Decide what to measure, with the user

Settle these before writing code. Propose values from what the user asked for and what the page does, and confirm them with the user, since a feature name is hard to change later.

**`feature`** (required, up to 100 characters): what is measured, such as `assistant-answer`, `search-results` or `checkout`. Use few, stable, lowercase names. A renamed feature starts its results again from nothing, and a plan limits how many features a project has. Look in the code for features already in use and reuse the name when the new widget measures the same thing.

**`type`** (required): one measure per element. A feature can have each of them once.

| The user wants to know | `type` | Scale |
|---|---|---|
| Is it working? | `thumbs` | up or down |
| Is it efficient? | `ces` | 1 to 7, how easy it was |
| Is the user satisfied? | `csat` | 1 to 5 |
| Would they recommend it? | `nps` | 0 to 10 |
| What did we forget to ask? | `open` | free text, no rating |

**`subject`** (optional, up to 200 characters): which item of the feature was rated, such as a message id, an article slug or a search query id. Every subject of one feature must be the same kind of item. Take it from the data that renders the item, and never make one up. Never use text a person typed, such as the words of a search: use the query's id, or leave `subject` out. Leave it out too when the feature has no items (a checkout, a settings page).

**`meta`** (optional): the context of the rating, as a JSON object with string values, at most 20 keys and 200 characters a value. Use it for a release, a model or prompt version, an experiment's variant, or where the element sits: `meta='{"release":"2026.11.2","placement":"footer"}'`. Results can be compared between the values of a key, so keep the keys few and the values a short fixed set. A value that belongs to an item, such as the model that wrote an answer, is stored with the item when it is made, not read from a current setting at render time.

**`token`** (optional): only for signed ratings, where the site's own server approves each rating. When the user asks for them, or the project already requires them, read [references/signed-ratings.md](references/signed-ratings.md). Do not add them unasked: they need work on the user's server, and an install is complete without them.

**`comment`**: `off` (the default), `optional`, or `on-negative`, which asks for a comment only after a low rating. Use `on-negative` for a rating unless the user says otherwise. `type="open"` always has its text box and ignores `comment`. If the user rewords the question or the placeholder, do not invite personal details.

Other attributes, used only when the user asks for what they do: `question` and `thanks` (wording for one element), `lang` (`en`, `fi`, `sv`, `de`, `es`, `fr`, `pt`), `placement="floating"` (a card in the bottom corner: at most one a page, placed last in the page or in the root layout, so that it comes last in the Tab order), `after-send="keep"`, `maxlength`, `impressions="off"`.

## 3. Put it in the code

- Load the script **once for the whole site**: in the document head, the root layout or the base template, not in the component that renders the element. A site of separate HTML files with no shared layout gets the tag in the head of each page that has an element.
- Put the element where the user finishes with the thing it measures: under an answer, after the results, on the confirmation page.
- Attribute values are strings. `meta` is a JSON **string**, not an object. Written by hand in HTML, put it in single quotes: `meta='{"release":"2026.11.2"}'`.
- For anything but plain HTML files, read [references/frameworks.md](references/frameworks.md) first: React and Next.js, Vue and Nuxt, Svelte and SvelteKit, Angular, server-rendered templates, and lists or routes that reuse elements.

## 4. Check these mistakes

Nothing in a request says which element sent it, so the service cannot see these. Check the whole codebase for other `<user-reactions>` elements, not only the one you add.

- **Elements that measure different things share a feature.** Each thing measured needs its own `feature`. Two elements may share a feature and `type` only when they ask the same question about the same thing, for example at the top and at the foot of one article; then give each a `meta` value for where it sits, such as `{"placement":"top"}` and `{"placement":"footer"}`.
- **One feature has subjects of different kinds**, such as search queries and products. Make them two features.
- **`impressions` is on for some elements of a feature and off for others.** The views then leave out some of the widgets the ratings came from, and the response rate is wrong. Use one setting for every element of a feature.
- **The same element shows twice on one page**, for example because both a layout and a page render it. Each copy counts its own view. One floating card in the root layout is not this mistake.
- **`feature` is built from data**, such as `"article-" + slug`. That makes a feature per item. The item goes in `subject`.

## 5. Content Security Policy

If the site sends a `Content-Security-Policy` (a header in server or hosting config, or a `<meta http-equiv>` tag), add to it and change nothing else:

- `script-src`: `https://cdn.jsdelivr.net` (not needed with the npm package);
- `connect-src`: the origin of `endpoint`.

If the policy has only `default-src`, add the two directives, each with `default-src`'s values and the new origin. In a framework the policy is often in the framework's config or middleware (`next.config` headers, a `helmet` call, a `_headers` file). If the policy already blocked a widget that was on the site, tell the user that it was not working before. If you find no policy in the code, say so: hosting may still add one.

The element needs nothing in `style-src`: no `'unsafe-inline'`, hash or nonce. If the policy uses nonces for scripts, give the widget's script tag the nonce like the site's other scripts.

## 6. Finish

1. Run the project's own checks (type check, lint, build) if it has them. If they cannot run, tell the user which ones to run.
2. If you can open the page in a browser yourself, check that the element shows and that no `user-reactions:error` event fires. Do not rate with it. To see errors, add this in the browser's console, not in the code:
   ```js
   document.addEventListener("user-reactions:error", (e) => console.warn(e.detail.code, e.detail.message));
   ```
   If you cannot open the page, read the result once more instead: the script is loaded once, each element has `project-key`, `type`, `feature` and `endpoint`, and the policy allows both origins.

   `invalid-attribute` means `project-key`, `feature`, `type` or `endpoint` is missing or wrong; `invalid-meta` means `meta` is not a JSON object of strings; `network` usually means the Content Security Policy blocks the request, or the endpoint is wrong; `http` means the server refused the request, with the status in the message (401 is a wrong project key; 403 usually means that the project requires signed ratings and the token is missing or not good: [references/signed-ratings.md](references/signed-ratings.md)).
3. Tell the user what you added: where the script is loaded, each element's file, `feature`, `type`, `subject`, `meta` and `comment`, and any change to the Content Security Policy. Say which names you chose for them, since a feature name is hard to change later.
4. Tell the user the two steps that are theirs:
   - **Open the page** where the widget is, in a browser, so that it sends its first view.
   - **Allow it as a source** in the dashboard. A source is the origin the page is served from, such as `https://www.example.com`, and it must be allowed before its results are shown. That goes for every origin the widget runs on. Name the ones you can see in the project, such as the development server's (`http://localhost:3000`), and say that a plan limits how many a project has.
