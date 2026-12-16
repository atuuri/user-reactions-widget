// SPDX-License-Identifier: MIT
// Strict CSP: styles come from one constructed stylesheet adopted into each shadow root, never a <style> element,
// so `style-src 'self'` without 'unsafe-inline' does not block them. The <style> fallback is in csp-fallback.test.ts.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import '../src/index';
import { FakeIO, flush, mount, mockFetch } from './helpers';

beforeEach(() => {
  FakeIO.all = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

const text = (s: CSSStyleSheet) => [...s.cssRules].map((r) => r.cssText).join('');

it('adopts a constructed stylesheet and renders no <style> element', () => {
  mockFetch();
  const m = mount();
  expect(m.sr.querySelector('style')).toBeNull();
  expect(m.sr.adoptedStyleSheets).toHaveLength(1);
  expect(text(m.sr.adoptedStyleSheets[0])).toContain(':host');
  expect(m.sr.adoptedStyleSheets[0].cssRules.length).toBeGreaterThan(10);
});

it('every element shares the one sheet', () => {
  mockFetch();
  const a = mount();
  const b = mount({ type: 'csat' });
  const c = mount({ type: 'open' });
  expect(b.sr.adoptedStyleSheets[0]).toBe(a.sr.adoptedStyleSheets[0]);
  expect(c.sr.adoptedStyleSheets[0]).toBe(a.sr.adoptedStyleSheets[0]);
  expect(c.sr.querySelector('style')).toBeNull();
});

it('the sheet stays after a reset, thanks and a re-render', async () => {
  mockFetch();
  const m = mount({ 'after-send': null });
  const sheet = m.sr.adoptedStyleSheets[0];
  m.el.setAttribute('subject', 'msg_2');
  m.btn(1).click();
  await flush();
  expect(m.thanks().textContent).not.toBe('');
  m.el.setAttribute('type', 'ces');
  expect(m.sr.adoptedStyleSheets).toEqual([sheet]);
  expect(m.sr.querySelector('style')).toBeNull();
});
