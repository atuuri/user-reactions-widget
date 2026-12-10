// SPDX-License-Identifier: MIT
// Built-in strings for every visible text and label. Every language but en awaits native-speaker review.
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
  thumbs: 'Did this work?',
  csat: 'How satisfied are you?',
  ces: 'How easy was this?',
  open: 'Give feedback',
  up: 'It worked',
  down: 'It didn\'t work',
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
  thumbs: 'Toimiko tämä?',
  csat: 'Kuinka tyytyväinen olet?',
  ces: 'Kuinka helppoa tämä oli?',
  open: 'Anna palautetta',
  up: 'Toimi',
  down: 'Ei toiminut',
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
  thumbs: 'Fungerade det här?',
  csat: 'Hur nöjd är du?',
  ces: 'Hur enkelt var detta?',
  open: 'Ge feedback',
  up: 'Det fungerade',
  down: 'Det fungerade inte',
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
  thumbs: 'Hat das funktioniert?',
  csat: 'Wie zufrieden sind Sie?',
  ces: 'Wie einfach war das?',
  open: 'Feedback geben',
  up: 'Hat funktioniert',
  down: 'Hat nicht funktioniert',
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
  thumbs: '¿Te funcionó?',
  csat: '¿Cuál es tu nivel de satisfacción?',
  ces: '¿Qué tan fácil te resultó?',
  open: 'Danos tu opinión',
  up: 'Funcionó',
  down: 'No funcionó',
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
  thumbs: 'Cela a-t-il fonctionné\u202f?',
  csat: 'Quel est votre niveau de satisfaction\u202f?',
  ces: 'À quel point était-ce facile\u202f?',
  open: 'Donnez votre avis',
  up: 'Ça a fonctionné',
  down: 'Ça n\'a pas fonctionné',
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
  thumbs: 'Isso funcionou?',
  csat: 'Qual é o seu nível de satisfação?',
  ces: 'O quanto isso foi fácil?',
  open: 'Enviar feedback',
  up: 'Funcionou',
  down: 'Não funcionou',
  of: 'de',
  csatPoints: ['muito insatisfeito', 'insatisfeito', 'neutro', 'satisfeito', 'muito satisfeito'],
  cesPoints: ['muito difícil', 'difícil', 'um pouco difícil', 'nem fácil nem difícil', 'um pouco fácil', 'fácil', 'muito fácil'],
  placeholder: 'Conte mais (opcional)',
  openPlaceholder: 'O que você gostaria de nos contar?',
  send: 'Enviar',
  thanks: 'Agradecemos o seu feedback',
  close: 'Fechar',
};

export const LANGS: Record<string, Strings> = { en, fi, sv, de, es, fr, pt };

/** Built-in language for a `lang` value by its primary subtag (fi-FI → fi, pt-BR → pt); unknown languages fall back to English. */
export const language = (lang?: string): string => {
  const p = (lang || '').trim().toLowerCase().split(/[-_]/)[0];
  return Object.hasOwn(LANGS, p) ? p : 'en';
};

/** Strings for a `lang` value; unknown languages fall back to English. */
export const strings = (lang?: string): Strings => LANGS[language(lang)];
