// SPDX-License-Identifier: MIT
// type="nps": Net Promoter Score, 0–10, "How likely are you to recommend us…".
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/index';
import { sendFeedback, setStrings } from '../src/index';
import { CUSTOM, LANGS } from '../src/strings';
import { requestBody, validateRequest } from '../tools/openapi';
import { FakeIO, comment, flush, mount, mockFetch, type Mounted } from './helpers';

beforeEach(() => {
  FakeIO.all = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  for (const k of Object.keys(CUSTOM)) delete CUSTOM[k];
});

const buttons = (m: Mounted) => [...m.sr.querySelectorAll<HTMLButtonElement>('button[data-s]')];
const press = (m: Mounted, key: string) => (m.sr.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }));

describe('type="nps"', () => {
  it('renders 11 buttons, 0 to 10, with the ends named in labels and captions', async () => {
    const net = mockFetch();
    const m = mount({ type: 'nps' });
    await flush();
    const bs = buttons(m);
    expect(bs.map((b) => b.textContent)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10']);
    expect(bs.map((b) => b.getAttribute('aria-label'))).toEqual([
      '0 of 10 – not at all likely',
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => `${v} of 10`),
      '10 of 10 – extremely likely',
    ]);
    for (const b of bs) expect(b.title).toBe(b.getAttribute('aria-label'));
    expect(m.q('[part=question]').textContent).toBe('How likely are you to recommend us to a friend or colleague?');
    expect([...m.q('[part=scale-label]').children].map((c) => c.textContent)).toEqual(['Not at all likely', 'Extremely likely']);
    expect(m.q('.g').classList.contains('p')).toBe(true);
    expect(net.calls).toHaveLength(0);
  });

  it('other scales do not get the NPS layout', () => {
    mockFetch();
    expect(mount({ type: 'csat' }).q('.g').classList.contains('p')).toBe(false);
  });

  it('sends 0 and 10 inside the API range, and a change keeps the id', async () => {
    const net = mockFetch();
    const m = mount({ type: 'nps', subject: 'settings' });
    m.btn(0).click();
    m.btn(10).click();
    await flush();
    const f = net.feedback();
    expect(f.map((c) => c.body.score)).toEqual([0, 10]);
    expect(f[0].body.id).toBe(f[1].body.id);
    for (const c of f) expect(validateRequest('/v1/feedback', c.body)).toEqual([]);
    expect(m.events.map((e) => e.detail.score)).toEqual([0, 10]);
    expect(m.events[0].detail).toMatchObject({ type: 'nps', subject: 'settings' });
  });

  it('every score is valid against the contract', async () => {
    const net = mockFetch();
    const m = mount({ type: 'nps' });
    for (const b of buttons(m)) b.click();
    await flush();
    expect(net.feedback().map((c) => c.body.score)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const c of net.feedback()) expect(validateRequest('/v1/feedback', c.body)).toEqual([]);
  });

  it('matches the nps example in the API contract', async () => {
    const ex = requestBody('/v1/feedback').examples.nps as Record<string, any>;
    const net = mockFetch();
    const m = mount({ type: ex.type, feature: ex.feature, lang: ex.locale, comment: 'on-negative' });
    m.btn(ex.score).click();
    comment(m, ex.comment);
    await flush();
    const body = net.feedback()[1].body;
    expect({ ...body, id: ex.id, client: ex.client }).toEqual(ex);
  });

  it('on-negative: the comment box opens for detractors (0–6), not for 7–10', () => {
    mockFetch();
    for (let score = 0; score <= 10; score++) {
      const m = mount({ type: 'nps', comment: 'on-negative' });
      m.btn(score).click();
      expect(m.form().hidden, `score ${score}`).toBe(score > 6);
    }
  });

  it('sends its impression with type nps', async () => {
    const net = mockFetch();
    const m = mount({ type: 'nps' });
    FakeIO.show(m.el);
    await flush();
    expect(net.impressions().map((c) => c.body)).toEqual([{ type: 'nps', feature: 'assistant-answer', client: expect.stringMatching(/^widget@/) }]);
    expect(validateRequest('/v1/impressions', net.impressions()[0].body)).toEqual([]);
  });

  it('keyboard: one Tab stop on 0, arrows and Home/End move focus without selecting', () => {
    const net = mockFetch();
    const m = mount({ type: 'nps' });
    expect(buttons(m).filter((b) => b.tabIndex == 0)).toEqual([m.btn(0)]);
    m.btn(0).focus();
    press(m, 'End');
    expect(m.sr.activeElement).toBe(m.btn(10));
    press(m, 'ArrowLeft');
    expect(m.sr.activeElement).toBe(m.btn(9));
    press(m, 'Home');
    expect(m.sr.activeElement).toBe(m.btn(0));
    expect(net.calls).toHaveLength(0);
  });

  it('every built-in language names both ends', () => {
    mockFetch();
    for (const lang of Object.keys(LANGS)) {
      const m = mount({ type: 'nps', lang });
      expect(m.btn(0).getAttribute('aria-label'), lang).toContain(LANGS[lang].npsPoints[0]);
      expect(m.btn(10).getAttribute('aria-label'), lang).toContain(LANGS[lang].npsPoints[1]);
      expect(m.q('[part=question]').textContent, lang).toBe(LANGS[lang].nps);
    }
  });

  it('setStrings changes the question and the two end labels; a list of the wrong length is ignored', () => {
    mockFetch();
    setStrings('en', { nps: 'Would you recommend Acme?', npsPoints: ['never', 'certainly'] });
    setStrings('en', { npsPoints: ['a', 'b', 'c'] });
    const m = mount({ type: 'nps' });
    expect(m.q('[part=question]').textContent).toBe('Would you recommend Acme?');
    expect(m.btn(0).getAttribute('aria-label')).toBe('0 of 10 – never');
    expect([...m.q('[part=scale-label]').children].map((c) => c.textContent)).toEqual(['Never', 'Certainly']);
  });

  it('the headless client sends nps scores', async () => {
    const net = mockFetch();
    await sendFeedback({ projectKey: 'pk', type: 'nps', score: 9, feature: 'app', endpoint: 'https://api.test' });
    const body = net.feedback()[0].body;
    expect(body).toMatchObject({ type: 'nps', score: 9, client: expect.stringMatching(/^headless@/) });
    expect(validateRequest('/v1/feedback', body)).toEqual([]);
  });
});
