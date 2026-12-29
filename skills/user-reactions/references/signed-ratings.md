# Signed ratings

The project key is public, so anyone can send a rating with it. With signed ratings, the user's own server approves each rating: it signs a short-lived token with a secret, the page gives the token to the widget, and the service checks it.

Set this up only when the user asks for it, or when their project already requires it (ratings fail with `HTTP 403`). A normal install does not need it. The widget must work without it first.

Tell the user what it does and does not do:

- It is strongest where people sign in: a fake rating then needs an account, and the server decides who gets a token. One account can still ask for many tokens, unless the server limits it. Check that the sign-in really checks who someone is.
- On a public page anyone who loads the page gets a token, so it adds little unless the user puts their own bot check or rate limit in front of the token.
- It covers ratings, comments and open feedback, not views.
- It needs a server. A site of static files only cannot sign: say so, and do not work around it in the page.

## Public pages in the same project

A token is good for **any** feature of the project, and the dashboard's setting is for the whole project. So if some elements are on pages that need sign-in and others on public pages, tokens given to everyone on the public page let anyone rate the other features too. Give tokens to signed-in people only, and ask the user which they want for the public elements:

- no token for signed-out visitors: their ratings are refused once tokens are required (suggest this when the ratings behind the sign-in matter most);
- tokens for everyone, which gives most of the protection up;
- stay at monitoring: every rating is still stored, and the dashboard says how many had no valid token.

## The secret

- The user makes it in their dashboard (**Signed ratings → New secret**) and saves it on their server themselves. It starts with `urs_` and is shown once.
- Never ask the user to paste it to you, and never print it or open a file that holds its value. If the user pastes it anyway, do not write it anywhere, and tell them to make a new one.
- The code reads it from an environment variable, `USER_REACTIONS_SIGNING_SECRET` unless the project names its settings another way. Add only the name, with an empty value, to the project's example file (`.env.example`) or its settings documentation, and check that the real `.env` file is ignored by git.
- It never reaches the browser: no `NEXT_PUBLIC_`, `VITE_` or `PUBLIC_` variable, no client component, no value printed into a page.

## The token

A JWT signed with HS256 that holds two claims and nothing else:

- `exp`: when it ends, in whole **seconds** since 1970, at most 24 hours ahead. Use 12 hours, so that a page can stay open.
- `jti`: a new random id for every token. Never a user id, an email address or anything else that names a person.

The key is the secret's text exactly as shown, `urs_` included, as UTF-8 bytes. Do not decode it as base64.

If the project already has a JWT library, use it with these claims (`jose`: `new TextEncoder().encode(secret)` as the key; PyJWT and `firebase/php-jwt`: the secret as a string). Otherwise do not add one: a few lines are enough. Without a secret the function returns nothing, so a development machine without one still shows the widget.

Node (18 or later; in TypeScript, write `(value: unknown)`):

```js
import { createHmac, randomUUID } from "node:crypto";

export function signRatingToken() {
  const secret = process.env.USER_REACTIONS_SIGNING_SECRET;
  if (!secret) return undefined;
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 12 * 60 * 60;
  const text = `${part({ alg: "HS256", typ: "JWT" })}.${part({ exp, jti: randomUUID() })}`;
  return `${text}.${createHmac("sha256", secret).update(text).digest("base64url")}`;
}
```

Python:

```python
import base64, hashlib, hmac, json, os, time, uuid


def sign_rating_token():
    secret = os.environ.get("USER_REACTIONS_SIGNING_SECRET")
    if not secret:
        return None

    def part(data):
        return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

    claims = {"exp": int(time.time()) + 12 * 60 * 60, "jti": str(uuid.uuid4())}
    text = part(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()) + "." + part(json.dumps(claims).encode())
    return text + "." + part(hmac.new(secret.encode(), text.encode(), hashlib.sha256).digest())
```

PHP:

```php
function sign_rating_token(): ?string
{
    $secret = getenv('USER_REACTIONS_SIGNING_SECRET');
    if (!$secret) {
        return null;
    }
    $part = fn (string $data): string => rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    $claims = ['exp' => time() + 12 * 60 * 60, 'jti' => bin2hex(random_bytes(16))];
    $text = $part(json_encode(['alg' => 'HS256', 'typ' => 'JWT'])) . '.' . $part(json_encode($claims));
    return $text . '.' . $part(hash_hmac('sha256', $text, $secret, true));
}
```

In another language, write the same thing. In a framework that keeps settings elsewhere (Django settings, Laravel's `config()`), read the secret the way the project reads its other secrets.

## Give each element its token

**One token is good for one rating.** Two elements on a page need two tokens, and so does each message in a chat. Choose one way for each page; a site can use both.

**In the page's HTML**, when the server renders the page for each request:

```html
<user-reactions project-key="pk_live_xxx" type="thumbs" feature="assistant-answer"
  token="{{ rating_token }}" endpoint="https://your-api.example"></user-reactions>
```

Call the function once for each element. Do **not** do this on a page that is cached or built ahead of time (a CDN, a page cache, static generation): every visitor would get the same token, and only the first rating would count. Leave the attribute out when there is no token.

**From an endpoint of the user's own server**, for everything else: single-page apps, cached or static pages, lists that grow. Add `POST /api/rating-token`, or a path that fits the project's routes:

- behind the project's sign-in check, the one that guards the thing being rated; someone signed out gets no token;
- with a rate limit per user and the project's usual CSRF protection. If the project has no rate limit, do not invent one: tell the user that one account can ask for any number of tokens;
- same origin only: add no CORS headers;
- it answers `{"token": "..."}` with `Cache-Control: no-store`, or `{"token": null}` when there is no secret or nobody is signed in.

In Next.js, for example (`app/api/rating-token/route.ts`), with the project's own sign-in check:

```ts
export async function POST() {
  const token = (await currentUserId()) ? signRatingToken() : undefined;
  return Response.json({ token: token ?? null }, { headers: { "Cache-Control": "no-store" } });
}
```

In the browser:

```js
async function ratingToken() {
  try {
    const res = await fetch("/api/rating-token", { method: "POST" });
    return res.ok ? ((await res.json()).token ?? undefined) : undefined;
  } catch {
    return undefined;
  }
}
```

**A page without a framework**: give every element its own token when the page has loaded, in the site's own script file. Setting `token` on a live element does not reset it.

```js
for (const element of document.querySelectorAll("user-reactions:not([token])")) {
  void ratingToken().then((token) => { if (token) element.setAttribute("token", token); });
}
```

**A component**: one component for each item, keyed by the item as in [frameworks.md](frameworks.md), asks for its own token before it shows the element. If there is no token it shows the element without one: a problem with signing must not hide the widget. In React:

```tsx
const box = useRef<HTMLDivElement>(null);
const [token, setToken] = useState<string | null | undefined>(null); // null: not asked yet
useEffect(() => {
  let live = true;
  const renew = () => void ratingToken().then((t) => { if (live) setToken(t); });
  const onError = (e: Event) => {
    const { code, message } = (e as CustomEvent<{ code: string; message: string }>).detail;
    if (code === "http" && message.startsWith("HTTP 403")) renew();
  };
  const node = box.current;
  node?.addEventListener("user-reactions:error", onError);
  renew();
  return () => { live = false; node?.removeEventListener("user-reactions:error", onError); };
}, []);
return <div ref={box}>{token !== null && <user-reactions token={token} /* …the other attributes */ />}</div>;
```

## When a new token is needed

A token can be refused, most often because the page was open longer than the token lasts. The refused rating stays selected, and the visitor's next press sends it with the token the element has then. The React component above already asks for a new one. Elsewhere, add this once, in the script that has `ratingToken`; it also serves pages whose first token is in their HTML:

```js
document.addEventListener("user-reactions:error", async (e) => {
  if (e.detail.code !== "http" || !e.detail.message.startsWith("HTTP 403")) return;
  const element = e.target;
  const token = await ratingToken();
  if (token) element.setAttribute("token", token);
});
```

- With `after-send="keep"` a visitor can send again after a comment: set a new token on `user-reactions:commented` too.
- If code changes `subject` on a live element, it is a new item: set a new token at the same time. A list keyed by its items needs nothing.

A site whose tokens are all in the HTML, with no endpoint, needs none of this: a reload brings a new token.

`sendFeedback` (the headless client, for apps and servers) takes the same token as its `token` option.

## Check before you finish

- **The widget's version is 0.9 or later.** Earlier ones ignore `token`. In a site that already has the widget, raise the script address or the package, and the `integrity` hash with it if it has one.
- Every `<user-reactions>` element of the project has a token, on every page. Once tokens are required, the one that was forgotten stops getting ratings.
- In TypeScript, the project's own declaration of the element has `token?: string`.
- The token code runs only on the server, and no page with a token is cached.
- Run the signing function once with a made-up secret and check that the token has three parts, that `exp` is a whole number of seconds less than 24 hours ahead, and that two calls give different `jti` values. Send nothing to the feedback API.

## The user's steps

Tell the user these, in this order. You cannot do them. When the widget was already installed and working, they replace the two steps at the end of `SKILL.md`.

1. In the dashboard, **Signed ratings → New secret**. Save it as the environment variable on the server, for each environment that shows the widget, and deploy. If a CDN or a page cache holds pages with the widget, clear it: an old page has the old widget and no token.
2. **Start monitoring.** Every rating is still stored, and the dashboard says which had a valid token.
3. Rate once on their own page. The dashboard then says "Last rating: valid token", or what is wrong with it (below).
4. **Require tokens**, when the ratings of real visitors show as valid. Ratings without a valid token are refused from then on. **Back to monitoring** undoes it.

| The dashboard says | Look for |
|---|---|
| no token | an element without `token`, a widget before 0.9, a failing token request, or no secret in that environment |
| a token your secret did not sign | another project's secret, a space or a line break saved with it, the secret decoded as base64, an old secret that was removed in the dashboard, no `jti`, or `exp` that is not a whole number |
| a token that lasts over 24 hours | `exp` in milliseconds, or too far ahead |
| an expired token | a page open longer than the token lasts, or a server clock that is wrong |
| a token already used | two elements with one token, or a cached page |
