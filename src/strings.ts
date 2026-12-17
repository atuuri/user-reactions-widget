// SPDX-License-Identifier: MIT
// Built-in strings for every visible text and label, and the strings a site adds with setStrings().
// Every built-in language but en awaits native-speaker review.
// de and fr use the formal address (Sie, vous), es uses tú; pt is Brazilian Portuguese and also serves pt-PT.

export interface Strings {
  thumbs: string;
  csat: string;
  ces: string;
  nps: string;
  /** Toggle label for type="open". */
  open: string;
  up: string;
  down: string;
  /** Word between a scale value and its maximum in button labels: "1 of 5 – …". */
  of: string;
  /** Point labels for each scale, lowest score first. */
  csatPoints: string[];
  cesPoints: string[];
  /** NPS names only its ends: 0, then 10. */
  npsPoints: string[];
  placeholder: string;
  /** Text box placeholder and label for type="open". */
  openPlaceholder: string;
  send: string;
  thanks: string;
  /** Close button of the floating card. */
  close: string;
}

/** Keys in the order of the lines of each language below; a point list takes as many lines as its number. */
const KEYS = 'thumbs csat ces nps open up down of csatPoints5 cesPoints7 npsPoints2 placeholder openPlaceholder send thanks close'.split(' ');

/**
 * Each language is one string, a line per string in the order of KEYS, so the bundle does not repeat the key names
 * for every language (the 8 kB budget). Lines start at the left edge: indentation would become part of the text.
 */
const unpack = (t: string): Strings => {
  const l = t.split('\n');
  const o: Record<string, string | string[]> = {};
  let i = 0;
  for (const k of KEYS) {
    const n = +k.replace(/\D/g, '');
    o[k.replace(/\d/g, '')] = n ? l.slice(i, (i += n)) : l[i++];
  }
  return o as unknown as Strings;
};

const en = unpack(`Was this helpful?
How satisfied are you?
How easy was this?
How likely are you to recommend us to a friend or colleague?
Give feedback
Helpful
Not helpful
of
very dissatisfied
dissatisfied
neutral
satisfied
very satisfied
very difficult
difficult
somewhat difficult
neither easy nor difficult
somewhat easy
easy
very easy
not at all likely
extremely likely
Tell us more (optional)
What would you like to tell us?
Send
Thanks for your feedback
Close`);

const fi = unpack(`Oliko tästä apua?
Kuinka tyytyväinen olet?
Kuinka helppoa tämä oli?
Kuinka todennäköisesti suosittelisit meitä ystävälle tai kollegalle?
Anna palautetta
Hyödyllinen
Ei hyödyllinen
/
erittäin tyytymätön
tyytymätön
neutraali
tyytyväinen
erittäin tyytyväinen
erittäin vaikeaa
vaikeaa
melko vaikeaa
ei helppoa eikä vaikeaa
melko helppoa
helppoa
erittäin helppoa
erittäin epätodennäköisesti
erittäin todennäköisesti
Kerro lisää (vapaaehtoinen)
Mitä haluaisit kertoa meille?
Lähetä
Kiitos palautteestasi
Sulje`);

const sv = unpack(`Var detta till hjälp?
Hur nöjd är du?
Hur enkelt var detta?
Hur troligt är det att du skulle rekommendera oss till en vän eller kollega?
Ge feedback
Till hjälp
Inte till hjälp
av
mycket missnöjd
missnöjd
neutral
nöjd
mycket nöjd
mycket svårt
svårt
ganska svårt
varken lätt eller svårt
ganska lätt
lätt
mycket lätt
inte alls troligt
mycket troligt
Berätta mer (valfritt)
Vad vill du berätta för oss?
Skicka
Tack för din feedback
Stäng`);

const de = unpack(`War das hilfreich?
Wie zufrieden sind Sie?
Wie einfach war das?
Wie wahrscheinlich ist es, dass Sie uns einem Freund oder Kollegen empfehlen?
Feedback geben
Hilfreich
Nicht hilfreich
von
sehr unzufrieden
unzufrieden
neutral
zufrieden
sehr zufrieden
sehr schwierig
schwierig
eher schwierig
weder einfach noch schwierig
eher einfach
einfach
sehr einfach
sehr unwahrscheinlich
sehr wahrscheinlich
Erzählen Sie uns mehr (optional)
Was möchten Sie uns mitteilen?
Senden
Vielen Dank für Ihr Feedback
Schließen`);

const es = unpack(`¿Te resultó útil?
¿Cuál es tu nivel de satisfacción?
¿Qué tan fácil te resultó?
¿Qué probabilidad hay de que nos recomiendes a un amigo o colega?
Danos tu opinión
Útil
No me resultó útil
de
muy insatisfecho
insatisfecho
neutral
satisfecho
muy satisfecho
muy difícil
difícil
algo difícil
ni fácil ni difícil
algo fácil
fácil
muy fácil
nada probable
muy probable
Cuéntanos más (opcional)
¿Qué te gustaría contarnos?
Enviar
Gracias por tu opinión
Cerrar`);

// French puts a narrow no-break space (\u202f) before a question mark.
const fr = unpack(`Cela vous a-t-il été utile\u202f?
Quel est votre niveau de satisfaction\u202f?
À quel point était-ce facile\u202f?
Quelle est la probabilité que vous nous recommandiez à un ami ou à un collègue\u202f?
Donnez votre avis
Utile
Pas utile
sur
très insatisfait
insatisfait
neutre
satisfait
très satisfait
très difficile
difficile
plutôt difficile
ni facile ni difficile
plutôt facile
facile
très facile
pas du tout probable
très probable
Dites-nous-en plus (facultatif)
Que souhaitez-vous nous dire\u202f?
Envoyer
Merci pour votre avis
Fermer`);

const pt = unpack(`Isso foi útil?
Qual é o seu nível de satisfação?
O quanto isso foi fácil?
Qual a probabilidade de você nos recomendar a um amigo ou colega?
Enviar feedback
Útil
Não foi útil
de
muito insatisfeito
insatisfeito
neutro
satisfeito
muito satisfeito
muito difícil
difícil
um pouco difícil
nem fácil nem difícil
um pouco fácil
fácil
muito fácil
nada provável
muito provável
Conte mais (opcional)
O que você gostaria de nos contar?
Enviar
Agradecemos o seu feedback
Fechar`);

// No prototype, so a lang such as "constructor" finds nothing.
export const LANGS = { __proto__: null, en, fi, sv, de, es, fr, pt } as unknown as Record<string, Strings>;

/** Strings a site set with setStrings(), by language tag. Only what the site gave: the rest is resolved at lookup time. */
export const CUSTOM = { __proto__: null } as unknown as Record<string, Partial<Strings>>;

const tag = (lang?: string) => (lang || '').trim().toLowerCase().replace(/_/g, '-');

/**
 * The language a `lang` value shows: the full tag when a site registered it (pt-PT), else its primary subtag when
 * built in or registered (fi-FI → fi, pt-BR → pt, nl-BE → nl); unknown languages fall back to English.
 */
export const language = (lang?: string): string => {
  const t = tag(lang);
  const p = t.split('-')[0];
  return CUSTOM[t] ? t : LANGS[p] || CUSTOM[p] ? p : 'en';
};

/**
 * Strings for a `lang` value, resolved now, so the order of setStrings() calls does not matter: the built-in
 * language (for a language that is not built in: English with the site's English strings), then the site's strings
 * for the primary subtag, then for the full tag. Unknown languages fall back to English.
 */
export const strings = (lang?: string): Strings => {
  const t = tag(lang);
  const p = language(t.split('-')[0]);
  return { ...LANGS.en, ...(LANGS[p] || CUSTOM.en), ...CUSTOM[p], ...CUSTOM[t] };
};

/**
 * Adds a site's strings for `lang` to the ones it gave before. Entries that are not a non-empty string, or not a
 * list of the built-in length for the point labels, are ignored. Returns false when `lang` is not a language tag.
 */
export const merge = (lang: string, custom: Partial<Strings>): boolean => {
  const t = tag(lang);
  if (!/^[a-z\d-]+$/.test(t)) return false;
  const next: Record<string, string | string[]> = { ...CUSTOM[t] };
  for (const [k, b] of Object.entries(LANGS.en)) {
    const v = (custom as Record<string, unknown>)[k];
    // Lists are copied, so a later change to the site's own array cannot reach the element.
    if (typeof b == 'string' ? v && typeof v == 'string' : Array.isArray(v) && v.length == b.length && v.every((x) => x && typeof x == 'string')) next[k] = typeof b == 'string' ? (v as string) : [...(v as string[])];
  }
  CUSTOM[t] = next as Partial<Strings>;
  return true;
};
