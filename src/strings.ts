// SPDX-License-Identifier: MIT
// Built-in strings for every visible text and label, and the strings a site adds with setStrings().
// Every built-in language but en awaits native-speaker review.
// de and fr use the formal address (Sie, vous), es and it use tu; pt is Brazilian Portuguese and also serves pt-PT.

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

/**
 * One language as 24 lines in the order of `Strings`: the thumbs, csat and ces questions, open, up, down, of,
 * 5 csat points, 7 ces points, placeholder, openPlaceholder, send, thanks, close.
 * A packed string instead of an object per language saves bundle bytes.
 */
const pack = (t: string): Strings => {
  const a = t.split('\n');
  return { thumbs: a[0], csat: a[1], ces: a[2], open: a[3], up: a[4], down: a[5], of: a[6], csatPoints: a.slice(7, 12), cesPoints: a.slice(12, 19), placeholder: a[19], openPlaceholder: a[20], send: a[21], thanks: a[22], close: a[23] };
};

const en = pack(`Was this helpful?
How satisfied are you?
How easy was this?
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
Tell us more (optional)
What would you like to tell us?
Send
Thanks for your feedback
Close`);

const fi = pack(`Oliko tästä apua?
Kuinka tyytyväinen olet?
Kuinka helppoa tämä oli?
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
Kerro lisää (vapaaehtoinen)
Mitä haluaisit kertoa meille?
Lähetä
Kiitos palautteestasi
Sulje`);

const sv = pack(`Var detta till hjälp?
Hur nöjd är du?
Hur enkelt var detta?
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
Berätta mer (valfritt)
Vad vill du berätta för oss?
Skicka
Tack för din feedback
Stäng`);

const de = pack(`War das hilfreich?
Wie zufrieden sind Sie?
Wie einfach war das?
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
Erzählen Sie uns mehr (optional)
Was möchten Sie uns mitteilen?
Senden
Vielen Dank für Ihr Feedback
Schließen`);

const es = pack(`¿Te resultó útil?
¿Cuál es tu nivel de satisfacción?
¿Qué tan fácil te resultó?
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
Cuéntanos más (opcional)
¿Qué te gustaría contarnos?
Enviar
Gracias por tu opinión
Cerrar`);

// French puts a narrow no-break space (\u202f) before a question mark.
const fr = pack(`Cela vous a-t-il été utile\u202f?
Quel est votre niveau de satisfaction\u202f?
À quel point était-ce facile\u202f?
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
Dites-nous-en plus (facultatif)
Que souhaitez-vous nous dire\u202f?
Envoyer
Merci pour votre avis
Fermer`);

const pt = pack(`Isso foi útil?
Qual é o seu nível de satisfação?
O quanto isso foi fácil?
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
Conte mais (opcional)
O que você gostaria de nos contar?
Enviar
Agradecemos o seu feedback
Fechar`);

const it = pack(`Ti è stato utile?
Qual è il tuo livello di soddisfazione?
Quanto è stato facile?
Lascia un feedback
Utile
Non utile
su
molto insoddisfatto
insoddisfatto
neutrale
soddisfatto
molto soddisfatto
molto difficile
difficile
abbastanza difficile
né facile né difficile
abbastanza facile
facile
molto facile
Raccontaci di più (facoltativo)
Cosa vorresti dirci?
Invia
Grazie per il tuo feedback
Chiudi`);

// Japanese uses the polite form (です/ます) and full-width punctuation.
const ja = pack(`お役に立ちましたか？
満足度を教えてください
どのくらい簡単でしたか？
フィードバックを送る
役に立った
役に立たなかった
/
非常に不満
不満
どちらでもない
満足
非常に満足
非常に難しい
難しい
やや難しい
どちらでもない
やや簡単
簡単
非常に簡単
詳しくお聞かせください（任意）
ご意見をお聞かせください
送信
フィードバックをありがとうございます
閉じる`);

// No prototype, so a lang such as "constructor" finds nothing.
export const LANGS = { __proto__: null, en, fi, sv, de, es, fr, pt, it, ja } as unknown as Record<string, Strings>;

const tag = (lang?: string) => (lang || '').trim().toLowerCase().replace('_', '-');

/** Key in LANGS for a `lang` value: the full tag when a site registered it (pt-PT), else its primary subtag (fi-FI → fi, pt-BR → pt); unknown languages fall back to English. */
export const language = (lang?: string): string => {
  const t = tag(lang);
  const p = t.split('-')[0];
  return LANGS[t] ? t : LANGS[p] ? p : 'en';
};

/** Strings for a `lang` value; unknown languages fall back to English. */
export const strings = (lang?: string): Strings => LANGS[language(lang)];

/**
 * Merges a site's strings for `lang` over what that language shows now (a new language starts from English,
 * a regional tag such as pt-PT from its base language). Entries that are not a non-empty string, or not a
 * list of the built-in length for the point labels, are ignored. Returns false when `lang` is not a language tag.
 */
export const merge = (lang: string, custom: Partial<Strings>): boolean => {
  const t = tag(lang);
  if (!/^[a-z\d-]+$/.test(t)) return false;
  const next: Record<string, string | string[]> = { ...strings(t) };
  for (const k in next) {
    const b = next[k];
    const v = (custom as Record<string, unknown>)[k];
    if (typeof b == 'string' ? v && typeof v == 'string' : Array.isArray(v) && v.length == b.length && v.every((x) => x && typeof x == 'string')) next[k] = v as string;
  }
  LANGS[t] = next as unknown as Strings;
  return true;
};
