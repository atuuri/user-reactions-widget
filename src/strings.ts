// SPDX-License-Identifier: MIT
// Built-in strings for every visible text and label, and the strings a site adds with setStrings().
// Every built-in language but en awaits native-speaker review.
// de and fr use the formal address (Sie, vous), es uses tú; pt is Brazilian Portuguese and also serves pt-PT.

export interface Strings {
  thumbs: string;
  csat: string;
  ces: string;
  /** Toggle label for type="open". */
  open: string;
  up: string;
  down: string;
  /** Word between a scale value and its maximum in button labels: "1 of 5 – …". */
  of: string;
  /** Point labels for each scale, lowest score first. */
  csatPoints: string[];
  cesPoints: string[];
  placeholder: string;
  /** Text box placeholder and label for type="open". */
  openPlaceholder: string;
  send: string;
  thanks: string;
  /** Close button of the floating card. */
  close: string;
}

const en: Strings = {
  thumbs: 'Was this helpful?',
  csat: 'How satisfied are you?',
  ces: 'How easy was this?',
  open: 'Give feedback',
  up: 'Helpful',
  down: 'Not helpful',
  of: 'of',
  csatPoints: ['very dissatisfied', 'dissatisfied', 'neutral', 'satisfied', 'very satisfied'],
  cesPoints: ['very difficult', 'difficult', 'somewhat difficult', 'neither easy nor difficult', 'somewhat easy', 'easy', 'very easy'],
  placeholder: 'Tell us more (optional)',
  openPlaceholder: 'What would you like to tell us?',
  send: 'Send',
  thanks: 'Thanks for your feedback',
  close: 'Close',
};

const fi: Strings = {
  thumbs: 'Oliko tästä apua?',
  csat: 'Kuinka tyytyväinen olet?',
  ces: 'Kuinka helppoa tämä oli?',
  open: 'Anna palautetta',
  up: 'Hyödyllinen',
  down: 'Ei hyödyllinen',
  of: '/',
  csatPoints: ['erittäin tyytymätön', 'tyytymätön', 'neutraali', 'tyytyväinen', 'erittäin tyytyväinen'],
  cesPoints: ['erittäin vaikeaa', 'vaikeaa', 'melko vaikeaa', 'ei helppoa eikä vaikeaa', 'melko helppoa', 'helppoa', 'erittäin helppoa'],
  placeholder: 'Kerro lisää (vapaaehtoinen)',
  openPlaceholder: 'Mitä haluaisit kertoa meille?',
  send: 'Lähetä',
  thanks: 'Kiitos palautteestasi',
  close: 'Sulje',
};

const sv: Strings = {
  thumbs: 'Var detta till hjälp?',
  csat: 'Hur nöjd är du?',
  ces: 'Hur enkelt var detta?',
  open: 'Ge feedback',
  up: 'Till hjälp',
  down: 'Inte till hjälp',
  of: 'av',
  csatPoints: ['mycket missnöjd', 'missnöjd', 'neutral', 'nöjd', 'mycket nöjd'],
  cesPoints: ['mycket svårt', 'svårt', 'ganska svårt', 'varken lätt eller svårt', 'ganska lätt', 'lätt', 'mycket lätt'],
  placeholder: 'Berätta mer (valfritt)',
  openPlaceholder: 'Vad vill du berätta för oss?',
  send: 'Skicka',
  thanks: 'Tack för din feedback',
  close: 'Stäng',
};

const de: Strings = {
  thumbs: 'War das hilfreich?',
  csat: 'Wie zufrieden sind Sie?',
  ces: 'Wie einfach war das?',
  open: 'Feedback geben',
  up: 'Hilfreich',
  down: 'Nicht hilfreich',
  of: 'von',
  csatPoints: ['sehr unzufrieden', 'unzufrieden', 'neutral', 'zufrieden', 'sehr zufrieden'],
  cesPoints: ['sehr schwierig', 'schwierig', 'eher schwierig', 'weder einfach noch schwierig', 'eher einfach', 'einfach', 'sehr einfach'],
  placeholder: 'Erzählen Sie uns mehr (optional)',
  openPlaceholder: 'Was möchten Sie uns mitteilen?',
  send: 'Senden',
  thanks: 'Vielen Dank für Ihr Feedback',
  close: 'Schließen',
};

const es: Strings = {
  thumbs: '¿Te resultó útil?',
  csat: '¿Cuál es tu nivel de satisfacción?',
  ces: '¿Qué tan fácil te resultó?',
  open: 'Danos tu opinión',
  up: 'Útil',
  down: 'No me resultó útil',
  of: 'de',
  csatPoints: ['muy insatisfecho', 'insatisfecho', 'neutral', 'satisfecho', 'muy satisfecho'],
  cesPoints: ['muy difícil', 'difícil', 'algo difícil', 'ni fácil ni difícil', 'algo fácil', 'fácil', 'muy fácil'],
  placeholder: 'Cuéntanos más (opcional)',
  openPlaceholder: '¿Qué te gustaría contarnos?',
  send: 'Enviar',
  thanks: 'Gracias por tu opinión',
  close: 'Cerrar',
};

// French puts a narrow no-break space (\u202f) before a question mark.
const fr: Strings = {
  thumbs: 'Cela vous a-t-il été utile\u202f?',
  csat: 'Quel est votre niveau de satisfaction\u202f?',
  ces: 'À quel point était-ce facile\u202f?',
  open: 'Donnez votre avis',
  up: 'Utile',
  down: 'Pas utile',
  of: 'sur',
  csatPoints: ['très insatisfait', 'insatisfait', 'neutre', 'satisfait', 'très satisfait'],
  cesPoints: ['très difficile', 'difficile', 'plutôt difficile', 'ni facile ni difficile', 'plutôt facile', 'facile', 'très facile'],
  placeholder: 'Dites-nous-en plus (facultatif)',
  openPlaceholder: 'Que souhaitez-vous nous dire\u202f?',
  send: 'Envoyer',
  thanks: 'Merci pour votre avis',
  close: 'Fermer',
};

const pt: Strings = {
  thumbs: 'Isso foi útil?',
  csat: 'Qual é o seu nível de satisfação?',
  ces: 'O quanto isso foi fácil?',
  open: 'Enviar feedback',
  up: 'Útil',
  down: 'Não foi útil',
  of: 'de',
  csatPoints: ['muito insatisfeito', 'insatisfeito', 'neutro', 'satisfeito', 'muito satisfeito'],
  cesPoints: ['muito difícil', 'difícil', 'um pouco difícil', 'nem fácil nem difícil', 'um pouco fácil', 'fácil', 'muito fácil'],
  placeholder: 'Conte mais (opcional)',
  openPlaceholder: 'O que você gostaria de nos contar?',
  send: 'Enviar',
  thanks: 'Agradecemos o seu feedback',
  close: 'Fechar',
};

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
