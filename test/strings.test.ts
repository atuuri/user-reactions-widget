// SPDX-License-Identifier: MIT
// M10 Custom strings: setStrings() overrides built-in strings and adds languages the element does not ship.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setStrings } from '../src/index';
import { LANGS, type Strings } from '../src/strings';
import { FakeIO, comment, flush, mount, mockFetch } from './helpers';

const BUILT_IN = { ...LANGS };

beforeEach(() => {
  FakeIO.all = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  for (const k of Object.keys(LANGS)) delete LANGS[k];
  Object.assign(LANGS, BUILT_IN);
});

const question = (m: ReturnType<typeof mount>) => m.q('[part=question]').textContent;

describe('setStrings', () => {
  it('overrides single strings of a built-in language and keeps the rest', () => {
    mockFetch();
    setStrings('en', { thumbs: 'Did this answer your question?', send: 'Submit', up: 'Yes', down: 'No' });
    const m = mount({ comment: 'optional' });
    expect(question(m)).toBe('Did this answer your question?');
    expect(m.btn(1).getAttribute('aria-label')).toBe('Yes');
    expect(m.btn(0).title).toBe('No');
    expect(m.q('[part=send]').textContent).toBe('Submit');
    expect(m.q<HTMLTextAreaElement>('textarea').placeholder).toBe('Tell us more (optional)');
    // Other languages are untouched.
    expect(question(mount({ lang: 'fi' }))).toBe('Oliko tästä apua?');
  });

  it('adds a language the element does not ship; strings left out stay English', () => {
    mockFetch();
    setStrings('nl', {
      thumbs: 'Was dit nuttig?',
      csat: 'Hoe tevreden bent u?',
      of: 'van',
      csatPoints: ['zeer ontevreden', 'ontevreden', 'neutraal', 'tevreden', 'zeer tevreden'],
      thanks: 'Bedankt voor uw feedback',
    });
    const m = mount({ lang: 'nl-BE', comment: 'optional' });
    expect(question(m)).toBe('Was dit nuttig?');
    expect(m.q('div').getAttribute('lang')).toBe('nl');
    expect(m.q('[part=send]').textContent).toBe('Send');
    const c = mount({ type: 'csat', lang: 'nl' });
    expect(c.btn(5).title).toBe('5 van 5 – zeer tevreden');
    expect([...c.sr.querySelectorAll('[part=scale-label] span')].map((e) => e.textContent)).toEqual(['Zeer ontevreden', 'Zeer tevreden']);
    m.btn(1).click();
    comment(m, '');
    expect(m.thanks().textContent).toBe('Bedankt voor uw feedback');
  });

  it('a regional tag starts from its base language and applies only to that region', () => {
    mockFetch();
    setStrings('pt-PT', { thumbs: 'Isto foi útil?' });
    const pt = mount({ lang: 'pt_pt', comment: 'optional' });
    expect(question(pt)).toBe('Isto foi útil?');
    expect(pt.q('[part=send]').textContent).toBe('Enviar');
    expect(pt.q('div').getAttribute('lang')).toBe('pt-pt');
    expect(question(mount({ lang: 'pt-BR' }))).toBe('Isso foi útil?');
    expect(question(mount({ lang: 'pt' }))).toBe('Isso foi útil?');
  });

  it('later calls for the same language add to earlier ones', () => {
    mockFetch();
    setStrings('en', { send: 'Submit' });
    setStrings('en', { thumbs: 'Useful?' });
    const m = mount({ comment: 'optional' });
    expect(question(m)).toBe('Useful?');
    expect(m.q('[part=send]').textContent).toBe('Submit');
  });

  it('the question and thanks attributes still win over custom strings', () => {
    mockFetch();
    setStrings('en', { thumbs: 'Useful?', thanks: 'Cheers' });
    const m = mount({ question: 'Did this fix it?', thanks: 'Noted' });
    expect(question(m)).toBe('Did this fix it?');
    m.btn(1).click();
    expect(m.thanks().textContent).toBe('Noted');
  });

  it('applies to open feedback and the floating close button', () => {
    mockFetch();
    setStrings('en', { open: 'Report a problem', openPlaceholder: 'What went wrong?', close: 'Dismiss' });
    const m = mount({ type: 'open', placement: 'floating' });
    expect(m.q('[part=toggle]').textContent).toBe('Report a problem');
    expect(m.q<HTMLTextAreaElement>('textarea').getAttribute('aria-label')).toBe('What went wrong?');
    expect(m.q('[part=close]').getAttribute('aria-label')).toBe('Dismiss');
  });

  it('updates elements already on the page, without a second impression', async () => {
    const net = mockFetch();
    const m = mount();
    FakeIO.show(m.el);
    await flush();
    expect(net.impressions()).toHaveLength(1);
    setStrings('en', { thumbs: 'Useful?' });
    expect(question(m)).toBe('Useful?');
    FakeIO.show(m.el);
    await flush();
    expect(net.impressions()).toHaveLength(1);
    // Still rateable after the update.
    m.btn(1).click();
    await flush();
    expect(net.feedback()).toHaveLength(1);
  });

  it('an element not yet seen still sends its one impression after the update', async () => {
    const net = mockFetch();
    const m = mount();
    setStrings('en', { thumbs: 'Useful?' });
    FakeIO.show(m.el);
    await flush();
    expect(net.impressions()).toHaveLength(1);
  });

  it('leaves an element alone once it is rated, typed into, or replaced by thanks', async () => {
    mockFetch();
    const rated = mount({ comment: 'optional' });
    rated.btn(0).click();
    const typed = mount({ type: 'open' });
    typed.q<HTMLTextAreaElement>('textarea').value = 'Half a thought';
    const thanked = mount({ 'after-send': null });
    thanked.btn(1).click();
    await vi.waitFor(() => expect(thanked.q('[data-s]')).toBeNull());
    setStrings('en', { thumbs: 'Useful?', open: 'Tell us', thanks: 'Cheers' });
    expect(question(rated)).toBe('Was this helpful?');
    expect(rated.btn(0).getAttribute('aria-pressed')).toBe('true');
    expect(typed.q<HTMLTextAreaElement>('textarea').value).toBe('Half a thought');
    expect(thanked.thanks().textContent).toBe('Thanks for your feedback');
    // A reset (behaviour 8) picks the new strings up.
    rated.el.setAttribute('subject', 'msg_2');
    expect(question(rated)).toBe('Useful?');
  });

  it('removed elements are not touched', () => {
    mockFetch();
    const m = mount();
    m.el.remove();
    setStrings('en', { thumbs: 'Useful?' });
    expect(question(m)).toBe('Was this helpful?');
    document.body.append(m.el);
    m.el.setAttribute('subject', 'x');
    expect(question(m)).toBe('Useful?');
  });

  it('ignores entries of the wrong kind and unknown keys', () => {
    mockFetch();
    setStrings('en', {
      thumbs: '',
      send: 5,
      csatPoints: ['bad', 'good'],
      cesPoints: 'easy',
      up: ['Yes'],
      extra: 'x',
      close: 'Dismiss',
    } as unknown as Partial<Strings>);
    expect(LANGS.en).toEqual({ ...BUILT_IN.en, close: 'Dismiss' });
    setStrings('en', { csatPoints: ['a', 'b', 'c', 'd', 5] } as unknown as Partial<Strings>);
    expect(LANGS.en.csatPoints).toEqual(BUILT_IN.en.csatPoints);
  });

  it.each([['', {}], ['<b>', { send: 'x' }], ['nl nl', { send: 'x' }], [null, { send: 'x' }], ['nl', null], ['nl', 'x'], [undefined, undefined]])(
    'never throws and adds nothing for setStrings(%j, %j)',
    (lang, custom) => {
      const before = Object.keys(LANGS).length;
      expect(() => setStrings(lang as string, custom as Partial<Strings>)).not.toThrow();
      expect(Object.keys(LANGS).filter((k) => k != 'nl')).toHaveLength(before);
      for (const s of Object.values(LANGS)) expect(s).toEqual(expect.objectContaining({ send: expect.any(String) }));
    },
  );

  it('does not change the locale sent with feedback', async () => {
    const net = mockFetch();
    setStrings('nl', { thumbs: 'Was dit nuttig?' });
    const m = mount({ lang: 'nl-NL' });
    m.btn(1).click();
    await flush();
    expect(net.feedback()[0].body.locale).toBe('nl-NL');
  });
});
