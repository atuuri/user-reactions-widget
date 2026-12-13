// SPDX-License-Identifier: MIT
// M10 Custom strings: setStrings() overrides built-in strings and adds languages the element does not ship.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setStrings } from '../src/index';
import { CUSTOM, LANGS, type Strings, strings } from '../src/strings';
import { FakeIO, comment, flush, mount, mockFetch } from './helpers';

const BUILT_IN = structuredClone({ ...LANGS });

beforeEach(() => {
  FakeIO.all = [];
  vi.stubGlobal('IntersectionObserver', FakeIO);
});
afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  for (const k of Object.keys(CUSTOM)) delete CUSTOM[k];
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
    expect(strings('en')).toEqual({ ...BUILT_IN.en, close: 'Dismiss' });
    setStrings('en', { csatPoints: ['a', 'b', 'c', 'd', 5] } as unknown as Partial<Strings>);
    expect(strings('en').csatPoints).toEqual(BUILT_IN.en.csatPoints);
    // The built-in table itself is never changed.
    expect({ ...LANGS }).toEqual(BUILT_IN);
  });

  it.each([['', {}], ['<b>', { send: 'x' }], ['nl nl', { send: 'x' }], [null, { send: 'x' }], ['nl', null], ['nl', 'x'], [undefined, undefined]])(
    'never throws and adds nothing for setStrings(%j, %j)',
    (lang, custom) => {
      expect(() => setStrings(lang as string, custom as Partial<Strings>)).not.toThrow();
      expect(Object.keys(CUSTOM).filter((k) => k != 'nl')).toEqual([]);
      expect(strings('nl')).toEqual(BUILT_IN.en);
      expect(strings('en')).toEqual(BUILT_IN.en);
    },
  );

  it('the order of calls does not matter: a base language set later still reaches regional forms and new languages', () => {
    mockFetch();
    setStrings('pt-PT', { thumbs: 'Isto foi útil?' });
    setStrings('pt', { send: 'Mandar' });
    setStrings('nl', { thumbs: 'Was dit nuttig?' });
    setStrings('en', { send: 'Submit', thumbs: 'Useful?' });
    const pt = mount({ lang: 'pt-PT', comment: 'optional' });
    expect(question(pt)).toBe('Isto foi útil?');
    expect(pt.q('[part=send]').textContent).toBe('Mandar');
    const nl = mount({ lang: 'nl', comment: 'optional' });
    expect(question(nl)).toBe('Was dit nuttig?');
    expect(nl.q('[part=send]').textContent).toBe('Submit');
    // The site's English does not leak into other built-in languages.
    expect(mount({ lang: 'fi', comment: 'optional' }).q('[part=send]').textContent).toBe('Lähetä');
  });

  it('every "_" in a tag counts as "-"', () => {
    mockFetch();
    setStrings('zh_Hant_TW', { thumbs: '這有幫助嗎？' });
    expect(question(mount({ lang: 'zh-Hant-TW' }))).toBe('這有幫助嗎？');
    expect(question(mount({ lang: 'ZH_hant_tw' }))).toBe('這有幫助嗎？');
    expect(question(mount({ lang: 'zh' }))).toBe('Was this helpful?');
  });

  it('copies point lists, so a later change to the site\'s array has no effect', () => {
    mockFetch();
    const pts = ['awful', 'bad', 'ok', 'good', 'great'];
    setStrings('en', { csatPoints: pts });
    pts.length = 2;
    pts[0] = 5 as unknown as string;
    const m = mount({ type: 'csat' });
    expect(m.btn(1).title).toBe('1 of 5 – awful');
    expect(m.btn(5).title).toBe('5 of 5 – great');
    expect(m.events.filter((e) => e.type == 'error')).toEqual([]);
  });

  it('re-renders only elements whose strings changed', () => {
    mockFetch();
    const en = mount();
    const de = mount({ lang: 'de' });
    const fi = mount({ lang: 'fi-FI' });
    const nodes = [en, de, fi].map((m) => m.q('[part=question]'));
    setStrings('nl', { thumbs: 'Was dit nuttig?' });
    setStrings('fi', { extra: 'ignored' } as unknown as Partial<Strings>);
    expect([en, de, fi].map((m) => m.q('[part=question]'))).toEqual(nodes);
    expect(nodes.every((n) => n.isConnected)).toBe(true);
    setStrings('de', { thumbs: 'Hat das geholfen?' });
    expect(en.q('[part=question]')).toBe(nodes[0]);
    expect(fi.q('[part=question]')).toBe(nodes[2]);
    expect(nodes[1].isConnected).toBe(false);
    expect(question(de)).toBe('Hat das geholfen?');
  });

  it('leaves a focused element and an open text box alone, also when their strings change', () => {
    mockFetch();
    const box = mount({ type: 'open' });
    box.q<HTMLButtonElement>('[part=toggle]').click();
    const focused = mount();
    focused.btn(1).focus(); // takes focus from the open box, which stays open
    setStrings('en', { thumbs: 'Useful?', open: 'Tell us', up: 'Yes' });
    expect(focused.sr.activeElement).toBe(focused.btn(1));
    expect(focused.btn(1).title).toBe('Helpful');
    expect(box.form().hidden).toBe(false);
    expect(box.q('[part=toggle]').textContent).toBe('Give feedback');
    // The next reset (behaviour 8) shows the new strings.
    focused.el.setAttribute('subject', 'msg_2');
    expect(question(focused)).toBe('Useful?');
  });

  it('an element detached during the call shows the new strings when it is attached again, without a second impression', async () => {
    const net = mockFetch();
    const m = mount();
    FakeIO.show(m.el);
    await flush();
    m.el.remove();
    setStrings('en', { thumbs: 'Useful?' });
    document.body.append(m.el);
    expect(question(m)).toBe('Useful?');
    FakeIO.show(m.el);
    await flush();
    expect(net.impressions()).toHaveLength(1);
  });

  it('one element failing to re-render does not stop the others', async () => {
    mockFetch();
    const bad = mount();
    const good = mount();
    (bad.el as unknown as { init: () => void }).init = () => {
      throw new Error('boom');
    };
    setStrings('en', { thumbs: 'Useful?' });
    expect(question(good)).toBe('Useful?');
    await flush();
    expect(bad.events).toEqual([{ type: 'error', detail: { code: 'internal', message: 'boom' } }]);
  });

  it('does not change the locale sent with feedback', async () => {
    const net = mockFetch();
    setStrings('nl', { thumbs: 'Was dit nuttig?' });
    const m = mount({ lang: 'nl-NL' });
    m.btn(1).click();
    await flush();
    expect(net.feedback()[0].body.locale).toBe('nl-NL');
  });
});
