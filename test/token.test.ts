// SPDX-License-Identifier: MIT
// Signed feedback: the element and the headless client carry a token the site's server signed
// (docs/widget.md → Signed feedback). They never read or check it.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/index';
import { sendFeedback } from '../src/client';
import { requestBody, validateRequest } from '../tools/openapi';
import { FakeIO, comment, flush, mount, mockFetch } from './helpers';

const TOKEN = 'header.payload.signature';
const base = { projectKey: 'pk_test_123', type: 'thumbs', score: 1, feature: 'assistant-answer', endpoint: 'https://api.test' } as const;

beforeEach(() => {
  FakeIO.all = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

describe('the element', () => {
  it('sends the token with the rating, a changed rating and the comment', async () => {
    const net = mockFetch();
    const m = mount({ token: TOKEN, comment: 'optional' });
    m.btn(1).click();
    m.btn(0).click();
    await flush();
    comment(m, 'Too slow');
    await flush();
    const sent = net.feedback();
    expect(sent.length).toBe(3);
    expect(sent.map((c) => c.body.token)).toEqual([TOKEN, TOKEN, TOKEN]);
    expect(new Set(sent.map((c) => c.body.id)).size).toBe(1);
    for (const c of sent) expect(validateRequest('/v1/feedback', c.body)).toEqual([]);
  });

  it('sends no token field without the attribute, or with an empty one', async () => {
    const net = mockFetch();
    mount().btn(1).click();
    mount({ token: '  ' }).btn(1).click();
    await flush();
    expect(net.feedback().length).toBe(2);
    for (const c of net.feedback()) expect('token' in c.body).toBe(false);
  });

  it('reads the attribute when it sends: a token set later is sent, and setting it does not reset', async () => {
    const net = mockFetch();
    const m = mount({ subject: 'a' });
    const before = m.btn(1);
    m.el.setAttribute('token', TOKEN);
    expect(m.btn(1)).toBe(before);
    m.btn(1).click();
    await flush();
    expect(net.feedback().map((c) => c.body.token)).toEqual([TOKEN]);
  });

  it('an accepted item keeps its token: one set afterwards is used for the next item, not for this one', async () => {
    const net = mockFetch();
    const m = mount({ token: 'first.token.value', comment: 'optional' });
    m.btn(1).click();
    await flush();
    m.el.setAttribute('token', TOKEN);
    m.btn(0).click();
    await flush();
    comment(m, 'Too slow');
    await flush();
    // after-send="keep" (the test default): the comment made the item final, so the next rating is a new item.
    m.el.setAttribute('subject', 'next');
    m.btn(1).click();
    await flush();
    const sent = net.feedback();
    expect(sent.map((c) => c.body.token)).toEqual(['first.token.value', 'first.token.value', 'first.token.value', TOKEN]);
    expect(new Set(sent.slice(0, 3).map((c) => c.body.id)).size).toBe(1);
    expect(sent[3].body.id).not.toBe(sent[0].body.id);
  });

  it('a 403 fires one http error without a retry, and the same button sends again with a new token', async () => {
    const net = mockFetch(403);
    const m = mount({ token: 'old.token.value' });
    m.btn(1).click();
    await flush();
    expect(net.feedback().length).toBe(1);
    expect(m.events.filter((e) => e.type == 'error').map((e) => (e.detail as { code: string }).code)).toEqual(['http']);
    m.el.setAttribute('token', TOKEN);
    m.btn(1).click();
    await flush();
    const sent = net.feedback();
    expect(sent.length).toBe(2);
    expect(sent[1].body.token).toBe(TOKEN);
    expect(sent[1].body.id).toBe(sent[0].body.id);
  });

  it('never sends the token with an impression', async () => {
    const net = mockFetch();
    const m = mount({ token: TOKEN });
    FakeIO.show(m.el, 0.6);
    await flush();
    const [view] = net.impressions();
    expect(view).toBeDefined();
    expect('token' in view.body).toBe(false);
    expect(JSON.stringify(view)).not.toContain(TOKEN);
  });
});

describe('sendFeedback', () => {
  it('sends the token as given, and omits it when not given', async () => {
    const net = mockFetch();
    await sendFeedback({ ...base, token: TOKEN });
    await sendFeedback(base);
    expect(net.calls[0].body.token).toBe(TOKEN);
    expect(validateRequest('/v1/feedback', net.calls[0].body)).toEqual([]);
    expect('token' in net.calls[1].body).toBe(false);
  });
});

describe('the contract', () => {
  it('has a signed example, and rejects an empty or too long token', () => {
    const signed = requestBody('/v1/feedback').examples.signed as Record<string, unknown>;
    expect(signed.token).toBe(TOKEN);
    expect(validateRequest('/v1/feedback', signed)).toEqual([]);
    expect(validateRequest('/v1/feedback', { ...signed, token: '' }).join()).toContain('shorter than 1');
    expect(validateRequest('/v1/feedback', { ...signed, token: 'x'.repeat(1001) }).join()).toContain('longer than 1000');
    expect(validateRequest('/v1/impressions', { type: 'thumbs', feature: 'a', token: TOKEN }).join()).toContain('unexpected property "token"');
  });
});
