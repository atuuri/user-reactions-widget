// SPDX-License-Identifier: MIT
// Payloads must match docs/api/openapi.yaml: its schemas and its request examples.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/index';
import { MAX_COMMENT, VERSION, sendFeedback } from '../src/client';
import { parseKeyed, plainExample, requestBody, spec, validateRequest } from '../tools/openapi';
import { FakeIO, comment, flush, mount, mockFetch } from './helpers';

const feedback = requestBody('/v1/feedback');
const impressions = requestBody('/v1/impressions');
const thumbsDown = feedback.examples.thumbsDown as Record<string, any>;

beforeEach(() => {
  FakeIO.all = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('the validator', () => {
  it('accepts every example in the spec', () => {
    for (const [path, body] of [
      ...Object.values(feedback.examples).map((b) => ['/v1/feedback', b] as const),
      ...Object.values(impressions.examples).map((b) => ['/v1/impressions', b] as const),
    ])
      expect(validateRequest(path, body)).toEqual([]);
  });

  it.each([
    [{ extra: 1 }, 'unexpected property "extra"'],
    [{ id: 'not-a-uuid' }, 'not a uuid'],
    [{ type: 'stars' }, 'not one of thumbs, csat, ces, nps, open'],
    [{ score: 11 }, 'above 10'],
    [{ score: 0.5 }, 'expected integer'],
    [{ feature: '' }, 'shorter than 1'],
    [{ feature: ' \t ' }, 'does not match'],
    [{ subject: 'x'.repeat(201) }, 'longer than 200'],
    [{ comment: 'x'.repeat(2001) }, 'longer than 2000'],
    [{ meta: { n: 1 } }, 'expected string'],
    [{ meta: Object.fromEntries(Array.from({ length: 21 }, (_, i) => [`k${i}`, 'v'])) }, 'more than 20 properties'],
  ])('rejects a thumbsDown example with %o', (patch, error) => {
    const errors = validateRequest('/v1/feedback', { ...thumbsDown, ...patch });
    expect(errors.join('\n')).toContain(error);
  });

  it('rejects missing required fields', () => {
    const { feature: _, ...rest } = thumbsDown;
    expect(validateRequest('/v1/feedback', rest)).toEqual(['body: missing required "feature"']);
  });

  it('rejects a rating without a score', () => {
    const { score: _, ...rest } = thumbsDown;
    expect(validateRequest('/v1/feedback', rest)).toEqual(['body: missing required "score"']);
  });

  it('MAX_COMMENT is the comment maxLength in the spec', () => {
    expect(spec.components.schemas.Feedback.properties.comment.maxLength).toBe(MAX_COMMENT);
  });

  it('rejects an empty comment', () => {
    expect(validateRequest('/v1/feedback', { ...thumbsDown, comment: '' })).toEqual(['body.comment: shorter than 1']);
  });
});

describe('open feedback (M4 contract)', () => {
  const openEx = feedback.examples.open as Record<string, any>;

  it('the example is open feedback with a comment and no score', () => {
    expect(openEx.type).toBe('open');
    expect(openEx).not.toHaveProperty('score');
    expect(validateRequest('/v1/feedback', openEx)).toEqual([]);
  });

  it('rejects open feedback with a score', () => {
    expect(validateRequest('/v1/feedback', { ...openEx, score: 1 })).toEqual(['body.score: not allowed']);
  });

  it('rejects open feedback without a comment', () => {
    const { comment: _, ...rest } = openEx;
    expect(validateRequest('/v1/feedback', rest)).toEqual(['body: missing required "comment"']);
  });

  it('rejects an impression whose feature is only whitespace', () => {
    expect(validateRequest('/v1/impressions', { type: 'thumbs', feature: '   ' }).join('\n')).toContain('does not match');
  });

  it('accepts an open feedback impression', () => {
    expect(validateRequest('/v1/impressions', { type: 'open', feature: 'billing', client: 'widget@0.2.0' })).toEqual([]);
  });
});

describe('payloads match the spec examples', () => {
  it('element: thumbs down + comment produces the thumbsDown example (apart from the random id)', async () => {
    const net = mockFetch();
    const m = mount({
      feature: thumbsDown.feature,
      subject: thumbsDown.subject,
      meta: JSON.stringify(thumbsDown.meta),
      lang: thumbsDown.locale,
      comment: 'on-negative',
    });
    m.btn(0).click();
    comment(m, thumbsDown.comment);
    await flush();
    const body = net.feedback()[1].body;
    expect(validateRequest('/v1/feedback', body)).toEqual([]);
    // The examples carry widget@0.1.0; compare the rest and check the client tag separately.
    expect(body.client).toBe(`widget@${VERSION}`);
    expect({ ...body, id: thumbsDown.id, client: thumbsDown.client }).toEqual(thumbsDown);
  });

  it('element: the impression equals the withMeta example', async () => {
    const ex = impressions.examples.withMeta as Record<string, any>;
    const net = mockFetch();
    const m = mount({ feature: ex.feature, subject: null, meta: JSON.stringify(ex.meta) });
    FakeIO.show(m.el);
    await flush();
    const body = net.impressions()[0].body;
    expect({ ...body, client: ex.client }).toEqual(ex);
  });

  it('the text/plain example is an Impression with the key added', () => {
    const keyed = parseKeyed(plainExample('/v1/impressions'));
    expect(keyed?.key).toBe('pk_live_xxx');
    expect(validateRequest('/v1/impressions', keyed?.body)).toEqual([]);
  });

  it('a text/plain body without a string key is not an impression', () => {
    for (const text of ['', 'not json', '[]', 'null', '{"type":"thumbs","feature":"f"}', '{"key":"","type":"thumbs","feature":"f"}', '{"key":7,"type":"thumbs","feature":"f"}'])
      expect(parseKeyed(text)).toBeNull();
  });

  it('element: the impression is the text/plain form, and equals the example without its key', async () => {
    const ex = parseKeyed(plainExample('/v1/impressions'))!;
    const net = mockFetch();
    const m = mount({ feature: ex.body.feature as string, subject: ex.body.subject as string });
    FakeIO.show(m.el);
    await flush();
    const [imp] = net.impressions();
    expect(imp.headers).toEqual({});
    expect(imp.key).toBe('pk_test_123');
    expect({ ...imp.body, client: ex.body.client }).toEqual(ex.body);
  });

  it('rejects impression meta that breaks the Feedback rules', () => {
    expect(validateRequest('/v1/impressions', { type: 'thumbs', feature: 'f', meta: { n: 1 } }).join('\n')).toContain('expected string');
  });

  it('element: the impression equals the basic example', async () => {
    const ex = impressions.examples.basic as Record<string, any>;
    const net = mockFetch();
    const m = mount({ feature: ex.feature, subject: ex.subject });
    FakeIO.show(m.el);
    await flush();
    const body = net.impressions()[0].body;
    expect(body.client).toBe(`widget@${VERSION}`);
    expect({ ...body, client: ex.client }).toEqual(ex);
  });

  it('sendFeedback: produces the thumbsDown example, with a headless client tag', async () => {
    const net = mockFetch();
    const { id, type, score, feature, subject, meta, comment, locale } = thumbsDown;
    await sendFeedback({ projectKey: 'pk', id, type, score, feature, subject, meta, comment, locale, endpoint: 'https://api.test' });
    expect(net.calls[0].body).toEqual({ ...thumbsDown, client: `headless@${VERSION}` });
    expect(validateRequest('/v1/feedback', net.calls[0].body)).toEqual([]);
  });

  it('element: type="open" produces the open example (apart from the random id)', async () => {
    const ex = feedback.examples.open as Record<string, any>;
    const net = mockFetch();
    const m = mount({ type: 'open', feature: ex.feature, subject: ex.subject, lang: ex.locale });
    m.q<HTMLButtonElement>('[part=toggle]').click();
    comment(m, ex.comment);
    await flush();
    const body = net.feedback()[0].body;
    expect(validateRequest('/v1/feedback', body)).toEqual([]);
    expect({ ...body, id: ex.id, client: ex.client }).toEqual(ex);
  });

  it('sendFeedback: produces the open example', async () => {
    const ex = feedback.examples.open as Record<string, any>;
    const net = mockFetch();
    await sendFeedback({ projectKey: 'pk', id: ex.id, type: 'open', comment: ex.comment, feature: ex.feature, subject: ex.subject, locale: ex.locale, endpoint: 'https://api.test' });
    expect(net.calls[0].body).toEqual({ ...ex, client: `headless@${VERSION}` });
  });

  it('sendFeedback: produces the ces example', async () => {
    const ex = feedback.examples.ces as Record<string, any>;
    const net = mockFetch();
    await sendFeedback({ projectKey: 'pk', id: ex.id, type: ex.type, score: ex.score, feature: ex.feature, locale: ex.locale, endpoint: 'https://api.test' });
    expect(net.calls[0].body).toEqual({ ...ex, client: `headless@${VERSION}` });
  });
});
