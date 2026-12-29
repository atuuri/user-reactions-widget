# The widget in a framework

`<user-reactions>` is a standard custom element: it works wherever HTML does. Three things hold in every framework:

- The script (or the `import`) runs once, in the browser, from the root layout or the entry file.
- Every value is an attribute, so a string. `meta` is `JSON.stringify(...)` of an object whose values are strings.
- Changing `subject`, `meta`, `type`, `lang`, `question` or `comment` on a live element resets it as a new instance: a new rating and one new view. That is what a reused node needs. Changing `feature` does **not** reset it, so `feature` is a fixed string in the markup, never a value that changes on a live element.

Read only the section for the user's stack.

## Lists, chats and client-side navigation

- **A rating for each item** (chat messages, search results): render one element for each item with the item's id as `subject`, in a list keyed by that id (`key` in React and Vue, a keyed `{#each}` in Svelte, `track` in Angular). A key on the item's own component is enough. The framework then keeps an element with its item, and a rating never moves to another message.
- **A streaming answer**: render the element when the answer is complete, not while it streams and not for an answer that failed, so the view is counted when there is something to rate.
- **Development double mounts** (React Strict Mode) count two views in development only. Leave them.
- **Route changes**: an element inside a page component is removed and added with the page, which is right: a new page view is a new view. An element in a layout that stays across routes keeps its state; if it should ask again on each page, set `subject` to the route's item, or key it by the path.
- **Keep `meta` stable**: build the string from values that do not change between renders. A timestamp or a random value in `meta` resets the element on every render. A value that belongs to the item (the model that wrote an answer) is stored on the item when it is made, so a later change of the setting does not reset the elements of older items. Leave out a key whose value is not known.
- **Floating card**: put the one `placement="floating"` element last in the root layout component (`App.vue`, the root `layout.tsx`), not in a page component. It is fixed to the corner wherever it sits in the markup; last keeps it last in the Tab order. It stays as one instance across routes, which suits open feedback.

## React

React 19 passes attributes to custom elements as written. Earlier versions do too for string values, which is all this element takes. Write the attribute names as in HTML (`project-key`, `after-send`), and use `class`, not `className`, before React 19.

```tsx
export function AnswerFeedback({ messageId, release }: { messageId: string; release: string }) {
  return (
    <user-reactions
      project-key="pk_live_xxx"
      type="thumbs"
      feature="assistant-answer"
      subject={messageId}
      meta={JSON.stringify({ release })}
      comment="on-negative"
      endpoint="https://your-api.example"
    />
  );
}
```

TypeScript needs the element declared once, in a `.d.ts` file the project includes, such as `user-reactions.d.ts` next to the other type declarations:

```ts
import type { HTMLAttributes } from "react";

type UserReactionsAttributes = HTMLAttributes<HTMLElement> & {
  "project-key": string;
  type: "thumbs" | "csat" | "ces" | "nps" | "open";
  feature: string;
  endpoint: string;
  subject?: string;
  meta?: string;
  token?: string;
  comment?: "off" | "optional" | "on-negative";
  question?: string;
  thanks?: string;
  lang?: string;
  placement?: "inline" | "floating";
  "after-send"?: "replace" | "keep";
  maxlength?: number | string;
  impressions?: "on" | "off";
  class?: string;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "user-reactions": UserReactionsAttributes;
    }
  }
}
```

With React 18 and `"jsx": "react-jsx"`, declare it in the global `JSX` namespace instead if the module form is not picked up.

Events: the element's events bubble, so listen on `document` (or a wrapper's `ref`) in an effect, and remove the listener in its cleanup:

```ts
useEffect(() => {
  const onRated = (e: Event) => { /* (e as CustomEvent).detail: { id, type, score, feature, subject } */ };
  document.addEventListener("user-reactions:rated", onRated);
  return () => document.removeEventListener("user-reactions:rated", onRated);
}, []);
```

Loading: with Vite or another single-page setup, put the script tag in `index.html`, or `import "@user-reactions/widget";` once in the entry file (`main.tsx`).

## Next.js

The element is plain markup, so it can be rendered by a server component. Only the script must reach the browser.

- **App Router**, script tag: in `app/layout.tsx`
  ```tsx
  import Script from "next/script";
  // inside <body>, after {children}:
  <Script src="https://cdn.jsdelivr.net/npm/@user-reactions/widget@0.9/dist/user-reactions.js" strategy="afterInteractive" />
  ```
- **App Router**, npm package: a small client component that the root layout renders once.
  ```tsx
  "use client";
  import "@user-reactions/widget";
  export function UserReactionsScript() { return null; }
  ```
  The import is safe on the server: it registers the element only in a browser.
- **Pages Router**: the same `<Script>` in `pages/_app.tsx`.
- With a nonce-based Content Security Policy, pass the nonce to `<Script nonce={nonce}>` as for the site's other scripts.
- Write the project key and endpoint in the markup, or in `NEXT_PUBLIC_` variables if the project keeps its other public settings there. They are public and are not secrets.

## Vue and Nuxt

Tell the compiler that the tag is a custom element, or Vue warns that it cannot resolve the component.

- **Vite** (`vite.config.ts` or `.js`):
  ```ts
  vue({ template: { compilerOptions: { isCustomElement: (tag) => tag === "user-reactions" } } })
  ```
- **Nuxt** (`nuxt.config.ts` or `.js`):
  ```ts
  export default defineNuxtConfig({
    vue: { compilerOptions: { isCustomElement: (tag) => tag === "user-reactions" } },
    app: { head: { script: [{ src: "https://cdn.jsdelivr.net/npm/@user-reactions/widget@0.9/dist/user-reactions.js", defer: true }] } },
  });
  ```

```vue
<user-reactions
  :key="message.id"
  project-key="pk_live_xxx"
  type="thumbs"
  feature="assistant-answer"
  :subject="message.id"
  :meta="JSON.stringify({ release })"
  comment="on-negative"
  endpoint="https://your-api.example"
/>
```

The self-closing tag is fine in a single-file component; in a template written in an HTML file, write `</user-reactions>`. The bindings above become attributes, since the element has no properties of those names. Without Nuxt, the script tag goes in `index.html`, or the import in `main.ts`. Events: `@user-reactions:rated="onRated"` on the element or on any ancestor.

## Svelte and SvelteKit

Svelte renders custom elements without configuration.

```svelte
{#each messages as message (message.id)}
  <user-reactions
    project-key="pk_live_xxx"
    type="thumbs"
    feature="assistant-answer"
    subject={message.id}
    meta={JSON.stringify({ release })}
    comment="on-negative"
    endpoint="https://your-api.example"
  ></user-reactions>
{/each}
```

Write the closing tag: custom elements are not self-closing in HTML. In SvelteKit, put the script tag in `src/app.html` before `%sveltekit.head%`, or `import "@user-reactions/widget";` in the root `+layout.svelte` (safe during server rendering). In plain Svelte, `index.html` or `main.ts`.

## Angular

Add `CUSTOM_ELEMENTS_SCHEMA` to the component (or module) that uses the tag, and bind values as attributes:

```ts
@Component({ /* … */ schemas: [CUSTOM_ELEMENTS_SCHEMA] })
```

```html
@for (message of messages; track message.id) {
  <user-reactions project-key="pk_live_xxx" type="thumbs" feature="assistant-answer"
    [attr.subject]="message.id" [attr.meta]="metaJson" comment="on-negative"
    endpoint="https://your-api.example"></user-reactions>
}
```

Compute `metaJson` once (a field or a `computed`), not in the template. The script tag goes in `src/index.html`; with the npm package, `import "@user-reactions/widget";` in `src/main.ts` instead.

## Server-rendered templates

Django, Rails, Laravel, Jinja, Go templates, PHP, Astro and the like: the script tag goes in the base layout's `<head>`, the element in the page's template.

- Let the template engine escape every value it prints into an attribute, as it does by default. Do not mark `subject` or `meta` as safe or raw.
- Build `meta` with the language's JSON encoder and print it into a quoted attribute with escaping on: `meta="{{ meta_json }}"`. The browser undoes the escaping before the element reads it. Do not build the JSON by joining strings.
- With Turbo, htmx or another library that swaps parts of the page, nothing more is needed: an element added to the page later starts itself, and the script in the head stays loaded.
- Astro: the element needs no `client:` directive. Put the script tag in the layout with `is:inline`, so Astro leaves its address alone.
