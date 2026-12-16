// SPDX-License-Identifier: MIT
// Browsers without constructed stylesheets: the element falls back to a <style> element in its shadow root.
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { FakeIO, mount, mockFetch } from './helpers';

beforeAll(async () => {
  vi.stubGlobal('IntersectionObserver', FakeIO);
  vi.stubGlobal('CSSStyleSheet', undefined);
  await import('../src/index');
});
afterAll(() => vi.unstubAllGlobals());

it('renders the CSS in a <style> element when CSSStyleSheet cannot be constructed', async () => {
  const { CSS } = await import('../src/element');
  mockFetch();
  const m = mount();
  expect(m.sr.querySelector('style')!.textContent).toBe(CSS);
  expect(m.sr.adoptedStyleSheets ?? []).toHaveLength(0);
  expect(m.btn(1)).not.toBeNull();
  m.el.setAttribute('type', 'open');
  expect(m.sr.querySelectorAll('style')).toHaveLength(1);
});
