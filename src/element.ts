// SPDX-License-Identifier: MIT
// <user-reactions> web component. Every entry point is guarded: errors surface only
// as `user-reactions:error` events and never reach the host page.
// Colours come from the host text colour, --ur-* variables or system colours, so the
// element reads on light and dark pages without configuration.

import { type ErrorCode, type FeedbackPayload, type FeedbackType, type Meta, type RatingType, MAX_COMMENT, VERSION, clean, post, uuid } from './client.js';
import { type Strings, language, merge, strings } from './strings.js';

export const TAG = 'user-reactions';

export interface RatedDetail {
  id: string;
  type: FeedbackType;
  score: number;
  feature: string;
  subject?: string;
}
export interface CommentedDetail {
  id: string;
  comment: string;
}
export interface DismissedDetail {
  reason: 'close' | 'done';
}
export interface ErrorDetail {
  code: ErrorCode;
  message: string;
}

type CommentMode = 'off' | 'optional' | 'on-negative';

interface Config {
  type: FeedbackType;
  feature: string;
  subject?: string;
  meta?: Meta;
  mode: CommentMode;
  locale: string;
  s: Strings;
}

/** Parses the `meta` attribute: a JSON object of at most 20 string values (≤ 200 chars each). */
export function parseMeta(raw: string): Meta | undefined {
  try {
    const m = JSON.parse(raw);
    if (m && typeof m == 'object' && !Array.isArray(m)) {
      const v = Object.values(m);
      if (v.length <= 20 && v.every((x) => typeof x == 'string' && x.length <= 200)) return m;
    }
  } catch {
    /* invalid JSON */
  }
}

/** Highest score of each scale (also the list of supported types), and the highest score that counts as negative for comment="on-negative". NPS runs 0–10, the other scales from 1. */
const MAX: Record<FeedbackType, number> = { thumbs: 2, csat: 5, ces: 7, nps: 10, open: 0 };
const NEG: Record<RatingType, number> = { thumbs: 0, csat: 2, ces: 3, nps: 6 };
/** Default comment length; the `maxlength` attribute changes it, up to the API's MAX_COMMENT. */
const DEFAULT_MAX = 500;

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

// Own thumb glyph; the "down" button rotates it.
const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const ICON =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h4v11H3zM7 10l4-8c1.7 0 3 1.3 3 3v4h5.5c1.4 0 2.4 1.3 2.1 2.6l-1.6 7.5c-.2 1.1-1.2 1.9-2.3 1.9H7"/></svg>';

// 50% of the text colour keeps borders at ≥ 3:1 on light and dark pages; GrayText where color-mix is unsupported.
const LINE = 'border:1px solid GrayText;border:1px solid color-mix(in srgb,currentColor 50%,transparent);border-radius:var(--ur-radius,6px);background:var(--ur-bg,transparent);color:inherit;font:inherit';

// Floating card: fixed to the inline-end bottom corner, opaque Canvas/CanvasText unless --ur-* is set.
const F = ':host([placement=floating])';
const OFF = 'var(--ur-offset,16px)';
const SAFE = `calc(${OFF} + max(env(safe-area-inset-left,0px),env(safe-area-inset-right,0px)))`;

/** The element's styles; exported for tests only (not from the package entry). */
export const CSS =
  `:host{display:block;font-family:var(--ur-font,inherit);color:var(--ur-text,inherit)}:host([hidden]){display:none}` +
  `${F}{position:fixed;z-index:var(--ur-z,2147483000);inset-block-end:calc(${OFF} + env(safe-area-inset-bottom,0px));inset-inline-end:${SAFE};` +
  `box-sizing:border-box;max-width:min(30em,calc(100vw - 2*${OFF}));max-height:calc(100vh - 2*${OFF});overflow:auto;padding:1em 2.6em 1em 1em;` +
  `background:var(--ur-bg,Canvas);color:var(--ur-text,CanvasText);border:1px solid GrayText;border:1px solid color-mix(in srgb,currentColor 50%,transparent);` +
  `border-radius:min(var(--ur-radius,6px),12px);box-shadow:0 .25em 1em color-mix(in srgb,currentColor 20%,transparent)}` +
  `@media (max-width:480px){${F}{inset-inline-start:${SAFE};padding:2.4em .75em 1em}}` +
  `.x{position:absolute;inset-block-start:.4em;inset-inline-end:.4em;padding:.25em;border-color:transparent}` +
  `.r{display:flex;flex-wrap:wrap;align-items:center;gap:var(--ur-gap,.5em)}` +
  `[part=question],[part=scale-label]{color:var(--ur-muted,inherit)}` +
  `.s{align-items:baseline}.g{display:inline-flex;flex-direction:column;gap:.25em}.g>.r{flex-wrap:nowrap;gap:.3em}.n{min-width:2.2em;padding:.3em 0;justify-content:center}.p{flex:1 1 20em;max-width:30em}.p .n{flex:1;min-width:0}` +
  `[part=scale-label]{display:flex;justify-content:space-between;gap:1em;font-size:.8em}` +
  `button{${LINE};display:inline-flex;align-items:center;padding:.3em .55em;line-height:1;cursor:pointer}` +
  `button:hover{border-color:currentColor}[aria-disabled=true]{cursor:default;opacity:.7}` +
  `[aria-pressed=true]{border-color:var(--ur-accent,currentColor);box-shadow:inset 0 0 0 1px var(--ur-accent,currentColor);color:var(--ur-accent,inherit)}` +
  `svg{width:1.15em;height:1.15em;fill:none;stroke:currentColor;stroke-width:2;stroke-linejoin:round}` +
  `[aria-pressed=true] svg{fill:currentColor;fill-opacity:.25}[data-s="0"] svg{transform:rotate(180deg)}` +
  `button:focus-visible,textarea:focus-visible{outline:2px solid var(--ur-accent,currentColor);outline-offset:2px}` +
  `form{display:flex;flex-direction:column;align-items:flex-start;gap:var(--ur-gap,.5em);margin-top:var(--ur-gap,.5em);max-width:36em}` +
  `form[hidden]{display:none}textarea{${LINE};border-radius:min(var(--ur-radius,6px),12px);box-sizing:border-box;width:100%;min-height:4.5em;padding:.5em;resize:vertical}` +
  `textarea::placeholder{color:inherit;opacity:.7}[part=count]{color:var(--ur-muted,inherit);font-size:.8em}` +
  `[part=thanks]:focus{outline:none}` +
  `@media (prefers-reduced-motion:no-preference){button{transition:border-color .15s,box-shadow .15s,color .15s}.d{animation:f .25s}${F}{animation:u .25s}` +
  `@keyframes f{from{opacity:0}}@keyframes u{from{opacity:0;transform:translateY(1em)}}}`;

/**
 * One constructed stylesheet shared by every element, adopted into each shadow root, so the element works under a strict
 * CSP (`style-src 'self'`, no 'unsafe-inline'). Browsers without constructed stylesheets get a <style> element instead,
 * which a strict CSP blocks. `null` once creating the sheet failed.
 */
let sheet: CSSStyleSheet | null | undefined;

/** Adopts the shared sheet into `sr`; returns the <style> markup to render where that is not supported, else ''. */
function adopt(sr: ShadowRoot): string {
  try {
    if (sheet === undefined) {
      sheet = null;
      const s = new CSSStyleSheet();
      s.replaceSync(CSS);
      sheet = s;
    }
    if (sheet && 'adoptedStyleSheets' in sr) {
      sr.adoptedStyleSheets = [sheet];
      return '';
    }
  } catch {
    /* fall back to <style> */
  }
  return `<style>${CSS}</style>`;
}

/** Connected elements, re-rendered when a site changes strings with setStrings(). */
const live = new Set<UserReactionsElement>();

/**
 * Site-supplied strings: overrides any built-in string of a language, or adds a language the element does not ship.
 * `setStrings('en', { send: 'Submit' })`, `setStrings('nl', { thumbs: 'Was dit nuttig?', … })`. Strings left out keep
 * the built-in text (English for a new language). Elements already on the page whose strings changed pick the change
 * up unless they are in use (rated, typed into, focused or open). Invalid input is ignored; this never throws.
 */
export function setStrings(lang: string, custom: Partial<Strings>) {
  try {
    if (merge(lang, custom)) for (const e of live) e.refresh();
  } catch {
    /* never break the host page */
  }
}

// Lets `import "user-reactions"` succeed outside a browser (Node, SSR) for the headless client.
const Base = (typeof HTMLElement == 'undefined' ? class {} : HTMLElement) as typeof HTMLElement;

export class UserReactionsElement extends Base {
  /** Behaviour 8: a change to any of these starts a new instance (new id, new impression). `placement`, `maxlength` and `impressions` are observed but do not reset. */
  static observedAttributes = ['subject', 'meta', 'type', 'lang', 'question', 'comment', 'placement', 'maxlength', 'impressions'];

  private c?: Config;
  private fid = '';
  /** The item the API last accepted and the token it was sent with: later writes of that item carry the same one. */
  private tid = '';
  private tok?: string;
  private score: number | null = null;
  private failed = false;
  private done = false;
  private seen = false;
  private io?: IntersectionObserver;
  private q: Promise<unknown> = Promise.resolve();
  private sr?: ShadowRoot;
  /** '' when the shared sheet is adopted, else the <style> fallback rendered with each instance. */
  private st = '';
  /** Instance generation; responses for an earlier generation no longer touch the UI. */
  private gen = 0;
  /** Floating: the thanks replaced the element (auto-hide applies), the pointer is over the card, the card was dismissed. */
  private thanked = false;
  private hover = false;
  /** Last interaction with the card was a pointer: focus left there by a click does not hold off the auto-hide. */
  private ptr = false;
  private gone = false;
  private timer?: ReturnType<typeof setTimeout>;

  connectedCallback() {
    this.guard(() => {
      live.add(this);
      if (!this.sr) {
        const sr = (this.sr = this.attachShadow({ mode: 'open' }));
        this.st = adopt(sr);
        // Floating card: Escape closes it (Escape in an open feedback box closes the box first);
        // hover and focus hold off the auto-hide after thanks.
        sr.addEventListener('keydown', (e) =>
          this.guard(() => {
            if ((e as KeyboardEvent).key != 'Escape') return;
            const f = this.$('form');
            if (this.c?.type == 'open' && f && !f.hidden && f.contains(e.target as Node)) this.expand(false);
            else if (this.floating()) this.dismiss('close');
          }),
        );
        const on = (t: string, fn: () => void) => this.addEventListener(t, () => this.guard(fn));
        on('pointerenter', () => ((this.hover = true), this.arm()));
        on('pointerleave', () => ((this.hover = false), this.arm()));
        on('focusin', () => this.arm());
        on('pointerdown', () => (this.ptr = true));
        on('keydown', () => ((this.ptr = false), this.arm()));
        on('focusout', () => setTimeout(() => this.guard(() => this.arm())));
        this.init();
      } else if (this.gone) this.init(); // re-added after a dismissal: a new instance
      else this.refresh(); // strings may have changed while it was detached
      this.arm();
      this.watch();
    });
  }

  attributeChangedCallback(name: string, old: string | null, value: string | null) {
    // Before the first connect, connectedCallback renders with the final attributes.
    if (old === value || !this.sr) return;
    this.guard(() => {
      if (name == 'placement') return this.closer(), this.arm();
      if (name == 'maxlength') return this.count();
      if (name == 'impressions') return this.unwatch(), this.isConnected && this.watch();
      this.init();
      if (this.isConnected) this.watch();
    });
  }

  disconnectedCallback() {
    this.guard(() => {
      live.delete(this);
      this.unwatch();
      clearTimeout(this.timer);
    });
  }

  /**
   * @internal setStrings() was called: render again if this element's strings changed and it is not in use
   * (rated, typed into, focused, or its text box open), so focus and typed text are never lost. The impression is not sent twice.
   */
  refresh() {
    this.guard(() => {
      const c = this.c;
      const f = this.$<HTMLFormElement>('form');
      if (!c || this.score != null || this.done || this.gone || this.sr!.activeElement || (c.type == 'open' && !f.hidden) || this.$<HTMLTextAreaElement>('textarea').value) return;
      if (JSON.stringify(strings(this.attr('lang'))) == JSON.stringify(c.s)) return;
      const seen = this.seen;
      this.init();
      this.seen = seen;
      if (this.isConnected) this.watch();
    });
  }

  /** The close button exists only while floating, last in the Tab order. */
  private closer() {
    const x = this.$('[part=close]');
    if (!this.c || !this.floating()) return x?.remove();
    if (x) return;
    const b = document.createElement('button');
    b.setAttribute('part', 'close');
    b.className = 'x';
    b.innerHTML = X;
    b.title = this.c.s.close;
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', () => this.guard(() => this.dismiss('close')));
    this.sr!.append(b);
  }

  private floating() {
    return this.getAttribute('placement')?.trim() == 'floating';
  }

  /** Floating, after thanks replaced the element: hide about 4 s later, but not while hovered or keyboard-focused (the wait restarts after). */
  private arm() {
    clearTimeout(this.timer);
    if (this.thanked && !this.gone && this.isConnected && this.floating() && !this.hover && !(this.sr!.activeElement && !this.ptr))
      this.timer = setTimeout(() => this.guard(() => this.dismiss('done')), 4000);
  }

  /** Hides the floating card for this page view (fading out when motion is allowed) and fires `dismissed`. Nothing is stored. */
  private dismiss(reason: DismissedDetail['reason']) {
    if (this.gone) return;
    this.gone = true;
    clearTimeout(this.timer);
    const hide = () => {
      if (!this.gone) return; // reset while fading
      this.hidden = true;
      this.emit<DismissedDetail>('dismissed', { reason });
    };
    const a = typeof matchMedia == 'function' && matchMedia('(prefers-reduced-motion:no-preference)').matches && this.animate?.([{ opacity: 1 }, { opacity: 0 }], 200);
    if (a) a.onfinish = hide;
    else hide();
  }

  private attr(name: string) {
    return this.getAttribute(name)?.trim() || undefined;
  }

  /** `after-send="keep"` keeps the buttons after thanks; anything else replaces the element. Read when feedback is final. */
  private keep() {
    return this.attr('after-send') == 'keep';
  }

  /** The `thanks` attribute, shown as given, else the built-in string. */
  private thx() {
    return this.attr('thanks') || this.c!.s.thanks;
  }

  /** Feedback is final: only the thanks text stays, and focus follows it if it was inside the element. */
  private replace() {
    const sr = this.sr!;
    const focused = sr.activeElement;
    this.done = this.thanked = true;
    for (const n of sr.querySelectorAll('[part=question],[part=toggle],.g,form')) n.remove();
    const t = this.$('[part=thanks]');
    t.textContent = this.thx();
    t.parentElement!.classList.add('d');
    if (focused) {
      t.tabIndex = -1;
      t.focus();
    }
    this.arm();
  }

  private guard(fn: () => void) {
    try {
      fn();
    } catch (e) {
      this.fail('internal', String((e as Error)?.message || e));
    }
  }

  private fail(code: ErrorCode, message: string) {
    // Deferred so listeners added right after insertion still receive config errors.
    queueMicrotask(() => this.emit<ErrorDetail>('error', { code, message }));
  }

  private emit<T>(name: string, detail: T) {
    this.dispatchEvent(new CustomEvent(`${TAG}:${name}`, { detail, bubbles: true, composed: true }));
  }

  /** Renders a fresh instance: new id, nothing selected, no comment box or thanks, impression pending. */
  private init() {
    const sr = this.sr!;
    this.unwatch();
    clearTimeout(this.timer);
    if (this.gone) this.hidden = false;
    this.gen++;
    this.c = undefined;
    this.score = null;
    this.failed = this.done = this.seen = this.thanked = this.gone = false;
    sr.innerHTML = '';
    const type = this.attr('type') as FeedbackType | undefined;
    const feature = this.attr('feature');
    const subject = this.attr('subject');
    const problem = !this.attr('project-key')
      ? 'project-key is required'
      : !feature?.trim() || feature.length > 100
        ? 'feature is required (max 100 characters)'
        : (subject?.length ?? 0) > 200
          ? 'subject is too long (max 200 characters)'
          : !type || !(type in MAX)
            ? `type "${type ?? ''}" is not supported`
            : '';
    if (problem) return this.fail('invalid-attribute', problem);

    const rawMeta = this.attr('meta');
    const meta = rawMeta ? parseMeta(rawMeta) : undefined;
    if (rawMeta && !meta) this.fail('invalid-meta', 'meta must be a JSON object of at most 20 string values (max 200 characters each); ignored');

    const m = this.attr('comment');
    const lang = this.attr('lang') || 'en';
    const s = strings(lang);
    const ln = `lang="${language(lang)}"`;
    this.c = {
      type: type!,
      feature: feature!,
      subject,
      meta,
      mode: m == 'optional' || m == 'on-negative' ? m : 'off',
      locale: lang.slice(0, 10),
      s,
    };
    this.fid = uuid();

    // novalidate: text over a lowered maxlength must not block Send with a native tooltip; submit() trims it.
    const form = `<form ${ln} novalidate hidden><textarea part="comment" id="t" aria-describedby="n"></textarea><span part="count" id="n" hidden></span><button part="send" type="submit"></button></form>`;
    const ta = () => this.$<HTMLTextAreaElement>('textarea');
    const onSubmit = () => {
      this.closer();
      ta().addEventListener('input', () => this.guard(() => this.count()));
      this.count();
      this.$('form').addEventListener('submit', (e) => {
        e.preventDefault();
        this.submit().catch((err) => this.fail('internal', String(err?.message || err)));
      });
    };

    // Open feedback: a toggle that shows the text box; no rating. The question attribute relabels the toggle.
    if (type == 'open') {
      sr.innerHTML =
        `${this.st}<div ${ln} class="r"><button part="toggle" aria-expanded="false" aria-controls="t"></button>` +
        `<span part="thanks" role="status"></span></div>${form}`;
      this.$('[part=toggle]').textContent = this.attr('question') || s.open;
      this.$('[part=toggle]').addEventListener('click', () => this.guard(() => this.expand(!!this.$('form').hidden)));
      ta().placeholder = s.openPlaceholder;
      ta().setAttribute('aria-label', s.openPlaceholder);
      this.$('[part=send]').textContent = s.send;
      return onSubmit();
    }

    // Thumbs: 👍 (1) then 👎 (0). Scales: 1..max, one Tab stop (roving tabindex) and end captions.
    const scale = type != 'thumbs';
    const nps = type == 'nps';
    const max = MAX[type!];
    const values = scale ? Array.from({ length: max + +nps }, (_, i) => i + +!nps) : [1, 0];
    const buttons = values
      .map((v, i) => `<button part="button" data-s="${v}" aria-pressed="false"${scale ? ` class="n" tabindex="${i ? -1 : 0}">${v}` : `>${ICON}`}</button>`)
      .join('');
    sr.innerHTML =
      `${this.st}<div ${ln} class="r${scale ? ' s' : ''}"><span part="question" id="q"></span>` +
      `<span class="g${nps ? ' p' : ''}" role="group" aria-labelledby="q"><span class="r">${buttons}</span>` +
      (scale ? `<span part="scale-label" aria-hidden="true"><span></span><span></span></span>` : '') +
      `</span><span part="thanks" role="status"></span></div>${form}`;

    // question="" shows only the buttons; the hidden text still labels the group for screen readers.
    const q = this.$('[part=question]');
    q.textContent = this.attr('question') || s[type!];
    q.hidden = this.getAttribute('question')?.trim() === '';
    // NPS names only its ends: "0 of 10 – not at all likely", "5 of 10", "10 of 10 – extremely likely".
    const points = s[`${type as RatingType}Points` as 'csatPoints'] || [];
    const point = (v: number) => (nps ? (v ? (v == max ? points[1] : '') : points[0]) : points[v - 1]);
    if (scale) {
      const [lo, hi] = this.sr!.querySelectorAll('[part=scale-label] span');
      lo.textContent = cap(points[0]);
      hi.textContent = cap(points[points.length - 1]);
      this.$('.g').addEventListener('keydown', (e) => this.guard(() => this.key(e as KeyboardEvent)));
    }
    for (const b of this.buttons()) {
      const v = +b.dataset.s!;
      const label = scale ? `${v} ${s.of} ${max}${point(v) ? ` – ${point(v)}` : ''}` : v ? s.up : s.down;
      b.setAttribute('aria-label', label);
      b.title = label;
      b.addEventListener('click', () => this.guard(() => this.rate(+b.dataset.s!)));
    }
    ta().placeholder = s.placeholder;
    ta().setAttribute('aria-label', s.placeholder);
    this.$('[part=send]').textContent = s.send;
    onSubmit();
  }

  /** Open feedback: shows or hides the text box. Opening focuses it; closing keeps the text and returns focus to the toggle. */
  private expand(open: boolean, focus = true) {
    if (this.done) return;
    const t = this.$('[part=toggle]');
    this.$('form').hidden = !open;
    t.setAttribute('aria-expanded', String(open));
    if (open) this.$('[part=thanks]').textContent = '';
    if (focus) (open ? this.$('textarea') : t).focus();
  }

  /** Comment length limit: the `maxlength` attribute (whole number ≥ 1) capped at the API's MAX_COMMENT, else DEFAULT_MAX. */
  private max() {
    const v = Math.floor(+(this.attr('maxlength') ?? ''));
    return v >= 1 ? Math.min(v, MAX_COMMENT) : DEFAULT_MAX;
  }

  /** Applies the limit (the textarea's maxlength stops typing and pasting) and shows "used / max" from 80% of it. */
  private count() {
    const ta = this.$<HTMLTextAreaElement>('textarea');
    if (!ta) return;
    const max = this.max();
    const n = ta.value.length;
    const c = this.$('[part=count]');
    ta.maxLength = max;
    c.hidden = n < max * 0.8;
    c.textContent = c.hidden ? '' : `${n} / ${max}`;
  }

  private $<T extends HTMLElement = HTMLElement>(sel: string): T {
    return this.sr!.querySelector(sel) as T;
  }

  private buttons() {
    return this.sr!.querySelectorAll<HTMLButtonElement>('[data-s]');
  }

  /** Scales only: arrows move between buttons, Home/End jump to the ends. Enter/Space are native. */
  private key(e: KeyboardEvent) {
    const bs = [...this.buttons()];
    const i = bs.indexOf(this.sr!.activeElement as HTMLButtonElement);
    const k = e.key;
    const j = k == 'ArrowRight' || k == 'ArrowDown' ? i + 1 : k == 'ArrowLeft' || k == 'ArrowUp' ? i - 1 : k == 'Home' ? 0 : k == 'End' ? bs.length - 1 : null;
    if (i < 0 || j == null) return;
    e.preventDefault();
    const t = bs[Math.max(0, Math.min(bs.length - 1, j))];
    this.rove(t);
    t.focus();
  }

  /** Scales keep a single Tab stop on the focused or selected button. */
  private rove(target: HTMLButtonElement) {
    if (this.c!.type != 'thumbs') for (const b of this.buttons()) b.tabIndex = b === target ? 0 : -1;
  }

  private watch() {
    if (this.seen || this.io || !this.c || this.attr('impressions')?.toLowerCase() == 'off' || typeof IntersectionObserver == 'undefined') return;
    this.io = new IntersectionObserver(
      (entries) =>
        this.guard(() => {
          // 0.499: browsers may report the threshold crossing as a hair below 0.5.
          if (this.seen || !entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0.499)) return;
          this.seen = true;
          this.unwatch();
          const { type, feature, subject, meta } = this.c!;
          post(this.attr('endpoint'), '/v1/impressions', null, clean({ key: this.attr('project-key'), type, feature, subject, meta, client: `widget@${VERSION}` })).catch(
            (e) => this.fail(e.code, e.message),
          );
        }),
      { threshold: 0.5 },
    );
    this.io.observe(this);
  }

  private unwatch() {
    this.io?.disconnect();
    this.io = undefined;
  }

  /** Queues one feedback POST; resolves true on success. Requests stay in click order. */
  private queue(comment?: string): Promise<boolean> {
    const { type, feature, subject, meta, locale } = this.c!;
    const id = this.fid;
    // One item, one token: once the API has accepted an item, its changed rating and its comment carry the token it was
    // accepted with, whatever the page has set since. A new item, or one not accepted yet, reads the attribute.
    const token = this.tid == id ? this.tok : this.attr('token');
    const payload: FeedbackPayload = clean({ id, type, score: this.score ?? undefined, feature, subject, meta, comment, locale, client: `widget@${VERSION}`, token });
    const g = this.gen;
    const run = () =>
      post(this.attr('endpoint'), '/v1/feedback', this.attr('project-key') || '', payload).then(
        () => {
          this.tid = id;
          this.tok = token;
          if (g == this.gen) {
            this.failed = false;
            // A rating with no comment box is final once accepted, unless a newer click is queued.
            if (!comment && !this.done && this.q === p && this.$('form').hidden && !this.keep()) this.replace();
          }
          return true;
        },
        (e) => {
          this.fail(e.code, e.message);
          if (g == this.gen) {
            this.failed = true;
            // The latest send failed for good: no thanks; the selection stays so a click resends.
            if (this.q === p) this.$('[part=thanks]').textContent = '';
          }
          return false;
        },
      );
    const p: Promise<boolean> = this.q.then(run);
    this.q = p;
    return p;
  }

  private rate(score: number) {
    const c = this.c!;
    if (this.done || (score === this.score && !this.failed)) return;
    this.score = score;
    for (const b of this.buttons()) {
      const on = +b.dataset.s! === score;
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('part', on ? 'button button-selected' : 'button');
      if (on) this.rove(b);
    }
    const ask = c.mode == 'optional' || (c.mode == 'on-negative' && score <= NEG[c.type as RatingType]);
    this.$('form').hidden = !ask;
    this.$('[part=thanks]').textContent = ask ? '' : this.thx();
    this.emit<RatedDetail>('rated', { id: this.fid, type: c.type, score, feature: c.feature, subject: c.subject });
    this.queue();
  }

  private async submit() {
    const open = this.c!.type == 'open';
    if (this.done || (this.score == null && !open)) return;
    const ta = this.$<HTMLTextAreaElement>('textarea');
    const btn = this.$<HTMLButtonElement>('[part=send]');
    const comment = ta.value.trim().slice(0, this.max());
    const keep = this.keep();
    if (open) {
      if (!comment) return; // an empty Send does nothing
      const g = this.gen;
      const id = this.fid;
      btn.disabled = true;
      const ok = await this.queue(comment);
      btn.disabled = false;
      if (!ok || g != this.gen || this.done) return; // error already fired: the box stays open with the text
      if (keep) {
        // Each new piece of open feedback is its own item.
        this.fid = uuid();
        ta.value = '';
        this.count();
        this.expand(false, !!this.sr!.activeElement);
        this.$('[part=thanks]').textContent = this.thx();
      } else this.replace();
      return this.emit<CommentedDetail>('commented', { id, comment });
    }
    if (comment || !keep) {
      const g = this.gen;
      btn.disabled = true;
      // An empty Send is final once the rating is accepted, so it waits for the latest rating request.
      const ok = await (comment ? this.queue(comment) : this.q);
      btn.disabled = false;
      if (!ok || g != this.gen || this.done) return; // error already fired, or the element was reset; keep the text so the user can retry
      this.done = true;
      for (const b of this.buttons()) b.setAttribute('aria-disabled', 'true');
    }
    if (keep) {
      const hadFocus = this.sr!.activeElement;
      this.$('form').hidden = true;
      this.$('[part=thanks]').textContent = this.thx();
      if (hadFocus) this.$('[aria-pressed=true]').focus();
    } else this.replace();
    if (comment) this.emit<CommentedDetail>('commented', { id: this.fid, comment });
  }
}

/** Registers <user-reactions> once. No-op outside browsers or if already defined. */
export function define() {
  try {
    if (typeof customElements != 'undefined' && !customElements.get(TAG)) customElements.define(TAG, UserReactionsElement);
  } catch {
    /* never break the host page */
  }
}
