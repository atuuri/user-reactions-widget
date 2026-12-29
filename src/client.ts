// SPDX-License-Identifier: MIT
// Headless client and shared transport. Safe to import outside a browser.

declare const __UR_VERSION__: string; // injected from package.json by vite.config.ts

export const VERSION: string = __UR_VERSION__;
export const RETRY_DELAY_MS = 1000;
/** Longest comment the ingest API accepts (docs/api/openapi.yaml, FeedbackRequest.comment.maxLength). */
export const MAX_COMMENT = 2000;

/** Rating types carry a score; `open` is free text with no score. */
export type RatingType = 'thumbs' | 'csat' | 'ces' | 'nps';
export type FeedbackType = RatingType | 'open';
export type Meta = Record<string, string>;
export type ErrorCode = 'invalid-attribute' | 'invalid-meta' | 'network' | 'http' | 'internal';

export interface FeedbackPayload {
  id: string;
  type: FeedbackType;
  /** Ratings only; never sent for `open`. */
  score?: number;
  feature: string;
  subject?: string;
  meta?: Meta;
  comment?: string;
  locale?: string;
  client?: string;
  /** A token the site's server signed for this item, for a project that asks for signed feedback. */
  token?: string;
}

export interface ImpressionPayload {
  /** The project key: an impression is sent as text/plain and carries it in the body. */
  key?: string;
  type: FeedbackType;
  feature: string;
  subject?: string;
  meta?: Record<string, string>;
  client?: string;
}

type SendCommon = Omit<FeedbackPayload, 'id' | 'client' | 'type' | 'score' | 'comment'> & {
  projectKey: string;
  /** Re-use an id to update an earlier item (server upserts). Generated when omitted. */
  id?: string;
  /** API base URL. Required. */
  endpoint?: string;
};

/** A rating with a score and optional comment, or open feedback: a comment and no score. */
export type SendFeedbackOptions = SendCommon &
  ({ type: RatingType; score: number; comment?: string } | { type: 'open'; score?: never; comment: string });

/** Error raised by the transport. `code` matches the element's `user-reactions:error` codes. */
export class ReactionsError extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    public status?: number,
  ) {
    super(message);
  }
}

/** RFC 4122 v4 UUID. Uses crypto.randomUUID where available (secure contexts only). */
export function uuid(): string {
  const c = globalThis.crypto;
  if (c.randomUUID) {
    try {
      return c.randomUUID();
    } catch {
      /* insecure context: fall through */
    }
  }
  const b = c.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (x) => (x + 256).toString(16).slice(1)).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Drops undefined and empty-string fields so payloads only carry what was set. */
export function clean<T extends object>(o: T): T {
  for (const k in o) if (o[k] === undefined || o[k] === ('' as never)) delete o[k];
  return o;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Retry only what could succeed on a second try: network errors, 429 and 5xx. */
const retryable = (e: ReactionsError) => e.code == 'network' || e.status == 429 || (e.status ?? 0) >= 500;

/**
 * POST JSON to `${endpoint}${path}`. Retries once after 1 s on retryable failures.
 * Rejects with ReactionsError. No cookies are sent. Without an endpoint nothing is sent:
 * the package names no server of its own, so there is no built-in default.
 *
 * `projectKey` null (impressions only, docs/api/openapi.yaml): the caller put the key in the body
 * as `key`, and the body is sent as text/plain, with no header set. A browser sends such a request to another
 * origin without a CORS preflight, so a view is one request and not two.
 */
export async function post(endpoint: string | undefined, path: string, projectKey: string | null, body: object): Promise<Response> {
  if (!endpoint) throw new ReactionsError('invalid-attribute', 'endpoint is required until the hosted API launches');
  const url = endpoint.replace(/\/+$/, '') + path;
  const attempt = async () => {
    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        // A string body with no header is sent as text/plain, by the fetch standard.
        headers: projectKey == null ? {} : { 'Content-Type': 'application/json', 'X-Project-Key': projectKey },
        body: JSON.stringify(body),
        credentials: 'omit',
      });
    } catch (e) {
      throw new ReactionsError('network', (e as Error)?.message || 'Network error');
    }
    if (!res.ok) throw new ReactionsError('http', `HTTP ${res.status} from ${path}`, res.status);
    return res;
  };
  try {
    return await attempt();
  } catch (e) {
    if (!retryable(e as ReactionsError)) throw e;
    await wait(RETRY_DELAY_MS);
    return attempt();
  }
}

/**
 * Send one feedback item from JavaScript without rendering the element.
 * Same payload and endpoint as the element. `open` sends no score and needs a comment. Resolves with the item id; rejects with ReactionsError.
 */
export async function sendFeedback(options: SendFeedbackOptions): Promise<{ id: string }> {
  const { projectKey, endpoint, id = uuid(), type, feature, subject, meta, comment, locale, token } = options;
  const open = type == 'open';
  if (!feature?.trim() || feature.length > 100) throw new ReactionsError('invalid-attribute', 'feature is required (max 100 characters)');
  if (open && !comment?.trim()) throw new ReactionsError('invalid-attribute', 'comment is required for type "open"');
  // Counted like the textarea's maxlength (UTF-16 code units), never more than the API accepts.
  if (comment && comment.length > MAX_COMMENT) throw new ReactionsError('invalid-attribute', `comment is longer than ${MAX_COMMENT} characters`);
  const score = open ? undefined : options.score;
  const payload: FeedbackPayload = clean({ id, type, score, feature, subject, meta, comment, locale, client: `headless@${VERSION}`, token });
  await post(endpoint, '/v1/feedback', projectKey, payload);
  return { id };
}
