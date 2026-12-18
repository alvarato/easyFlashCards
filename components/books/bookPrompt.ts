export type BookLevel = "A1" | "A2" | "B1" | "B2" | "C1";
export type BookStyle = "casual" | "formal" | "mixed";
export type BookLength = "short" | "medium" | "long";
export type BookLanguage = "de" | "en" | "es" | "it" | "fr" | "pt" | "ru";

export type BookOptions = {
  targetLang: BookLanguage; // idioma que se estudia (texto de la historia)
  nativeLang: BookLanguage; // idioma de la traducción
  level: BookLevel;
  style: BookStyle;
  length: BookLength;
  everyday: boolean;
  topic: string;
};

export const DEFAULT_BOOK_OPTIONS: BookOptions = {
  targetLang: "de",
  nativeLang: "es",
  level: "A2",
  style: "mixed",
  length: "medium",
  everyday: true,
  topic: "",
};

export const LEVELS: BookLevel[] = ["A1", "A2", "B1", "B2", "C1"];
export const STYLES: BookStyle[] = ["casual", "formal", "mixed"];
export const LENGTHS: BookLength[] = ["short", "medium", "long"];

// Reader shows 4 paragraphs per page; the maximum is 10 pages = 40 paragraphs
const LENGTH_PARAGRAPHS: Record<BookLength, number> = {
  short: 16,
  medium: 28,
  long: 40,
};

type LangConfig = {
  label: string; // nombre nativo (para el select)
  promptName: string; // nombre en español (para el prompt)
  levels: Record<BookLevel, string>;
  styles: Record<BookStyle, string>;
  baseForm: string; // cómo debe ser la forma base en "vocabulario"
  keyExample: string; // ejemplo de clave en minúsculas sin puntuación
  keyNote?: string; // regla extra para claves (apóstrofos, etc.)
};

const LANG_CONFIG: Record<BookLanguage, LangConfig> = {
  // ───────────────────────── ALEMÁN ─────────────────────────
  de: {
    label: "Deutsch",
    promptName: "alemán",
    levels: {
      A1: `Nivel A1. Usa solo presente, frases muy cortas (5 a 8 palabras), verbos básicos (sein, haben, gehen, machen, kommen), los modales können y möchten, artículos der/die/das, números y horas, y los conectores und, aber, oder. No uses Perfekt ni subordinadas.`,
      A2: `Nivel A2. Incluye de forma natural: verbos comunes (regulares, irregulares, separables y modales), preposiciones habituales (in, an, auf, mit, für, nach, von, zu, über, bei, seit, vor), Perfekt (haben/sein + Partizip II), Futur I (werden + infinitivo) y presente con marcadores de futuro (morgen, nächste Woche, bald, am Montag), adjetivos cotidianos declinados en nominativo, acusativo y dativo, comparativos y superlativos frecuentes (besser, schneller, günstiger, teurer, größer, kleiner, am besten, mehr, weniger, genauso ... wie, als) y los conectores weil, deshalb, danach, zuerst, trotzdem, obwohl, wenn, dass.`,
      B1: `Nivel B1. Usa Perfekt y Präteritum de los verbos más frecuentes (war, hatte, modales), oraciones subordinadas (weil, dass, wenn, obwohl, damit), oraciones de relativo sencillas, infinitivo con zu y Konjunktiv II básico (würde, hätte, wäre, könnte) para peticiones y deseos.`,
      B2: `Nivel B2. Usa Passiv (también con modales), Konjunktiv II, oraciones de relativo, oraciones largas con varias subordinadas, Plusquamperfekt y conectores como jedoch, außerdem, dennoch, trotzdem, deshalb, während, nachdem.`,
      C1: `Nivel C1. Usa estructuras complejas, Konjunktiv I en estilo indirecto, participios como adjetivo, nominalizaciones y conectores avanzados, con matices de opinión y argumentación.`,
    },
    styles: {
      casual: `Registro informal: los personajes se tutean (du) y hablan como amigos o compañeros cercanos.`,
      formal: `Registro formal: los personajes usan Sie y fórmulas de cortesía, en situaciones con clientes, jefes, bancos, administraciones o consultas médicas.`,
      mixed: `Registro mixto: entre compañeros y amigos se tutean (du), y con jefes, clientes e instituciones usan Sie.`,
    },
    baseForm: `forma base (sustantivo con artículo der/die/das; verbo en infinitivo; comparativo: grado base, ej. gut -> besser; contracción: in + das)`,
    keyExample: `si en "de" aparece "Rechnung,", la clave es "rechnung"`,
  },

  // ───────────────────────── INGLÉS ─────────────────────────
  en: {
    label: "English",
    promptName: "inglés",
    levels: {
      A1: `Nivel A1. Usa solo presente simple, el verbo to be, have got, can y there is/there are, frases muy cortas (5 a 8 palabras), vocabulario básico, posesivos y this/that. Conectores: and, but, or. No uses pasados ni subordinadas.`,
      A2: `Nivel A2. Incluye de forma natural: verbos comunes (regulares e irregulares), past simple, present continuous, futuro con going to y will y presente con marcadores de futuro (tomorrow, next week, soon, on Monday), modales (can, must, should, have to), preposiciones habituales (in, on, at, for, with, to, from, since), adjetivos cotidianos, comparativos y superlativos frecuentes (better, cheaper, faster, more expensive than, the best, as ... as) y los conectores because, so, then, first, after that, but, although, if, that.`,
      B1: `Nivel B1. Usa present perfect (con for/since), past continuous, primer y segundo condicional, oraciones de relativo (who, which, that), voz pasiva sencilla, used to, estilo indirecto básico y phrasal verbs frecuentes del trabajo y la vida diaria.`,
      B2: `Nivel B2. Usa voz pasiva en varios tiempos, tercer condicional, estilo indirecto, oraciones de relativo explicativas, past perfect, phrasal verbs y conectores como however, therefore, although, despite, in addition, as soon as.`,
      C1: `Nivel C1. Usa estructuras complejas (inversión, oraciones hendidas, condicionales mixtos), nominalizaciones, expresiones de matiz y cautela (seem, tend to, arguably) y conectores avanzados, con argumentación y opinión.`,
    },
    styles: {
      casual: `Registro informal: los personajes hablan como amigos o compañeros cercanos, con contracciones y expresiones coloquiales sencillas.`,
      formal: `Registro formal: los personajes usan lenguaje de cortesía (Would you mind..., I would like to..., Could you please...), sin contracciones, en situaciones con clientes, jefes, bancos, administraciones o consultas médicas.`,
      mixed: `Registro mixto: lenguaje coloquial entre compañeros y amigos, y lenguaje formal y cortés con jefes, clientes e instituciones.`,
    },
    baseForm: `forma base (sustantivo en singular; verbo en infinitivo sin "to"; comparativo: grado base, ej. good -> better; contracción: do + not)`,
    keyExample: `si en "de" aparece "Invoice,", la clave es "invoice"`,
    keyNote: `Los apóstrofos forman parte de la palabra: la clave conserva el apóstrofo tal como aparece en el texto (ej. "don't", "it's").`,
  },

  // ───────────────────────── ESPAÑOL ─────────────────────────
  es: {
    label: "Español",
    promptName: "español",
    levels: {
      A1: `Nivel A1. Usa solo presente, ser, estar, tener, ir, hay, gustar, querer y poder, artículos el/la, posesivos y frases muy cortas (5 a 8 palabras). Conectores: y, pero, o. No uses pasados ni subordinadas.`,
      A2: `Nivel A2. Incluye de forma natural: verbos comunes (regulares, irregulares y reflexivos), pretérito perfecto, pretérito indefinido y imperfecto básicos, futuro con ir a + infinitivo y presente con marcadores de futuro (mañana, la semana que viene, pronto, el lunes), ser y estar, por y para básicos, pronombres de objeto directo e indirecto sencillos, adjetivos cotidianos, comparativos y superlativos frecuentes (mejor, más barato que, más rápido, el más grande, tan ... como) y los conectores porque, por eso, después, primero, aunque, si, que.`,
      B1: `Nivel B1. Usa contraste entre indefinido e imperfecto, pretérito perfecto, futuro simple y condicional, presente de subjuntivo básico (quiero que, para que, cuando + subjuntivo), imperativo, oraciones de relativo sencillas y pronombres combinados.`,
      B2: `Nivel B2. Usa subjuntivo en varios tiempos, oraciones condicionales (si + imperfecto de subjuntivo), pluscuamperfecto, voz pasiva, estilo indirecto, oraciones largas con varias subordinadas y conectores como sin embargo, además, a pesar de, por consiguiente.`,
      C1: `Nivel C1. Usa estructuras complejas, matices del subjuntivo, perífrasis verbales, nominalizaciones, estilo indirecto elaborado y conectores avanzados, con argumentación y matices de opinión.`,
    },
    styles: {
      casual: `Registro informal: los personajes se tutean (tú) y hablan como amigos o compañeros cercanos.`,
      formal: `Registro formal: los personajes usan usted y fórmulas de cortesía, en situaciones con clientes, jefes, bancos, administraciones o consultas médicas.`,
      mixed: `Registro mixto: entre compañeros y amigos se tutean (tú), y con jefes, clientes e instituciones usan usted.`,
    },
    baseForm: `forma base (sustantivo en singular con artículo el/la; verbo en infinitivo; adjetivo en masculino singular; contracción: al = a + el)`,
    keyExample: `si en "de" aparece "Factura,", la clave es "factura"`,
  },

  // ───────────────────────── ITALIANO ─────────────────────────
  it: {
    label: "Italiano",
    promptName: "italiano",
    levels: {
      A1: `Nivel A1. Usa solo presente, essere, avere, andare, c'è/ci sono, piacere, volere y potere, artículos il/lo/la/l', frases muy cortas (5 a 8 palabras) y los conectores e, ma, o. No uses pasados ni subordinadas.`,
      A2: `Nivel A2. Incluye de forma natural: verbos comunes (regulares, irregulares, reflexivos y modales), passato prossimo (avere/essere y concordancia del participio), imperfetto básico, futuro semplice y presente con marcadores de futuro (domani, la prossima settimana, presto, lunedì), preposiciones simples y articuladas (nel, sul, alla, dal), pronombres directos (lo, la, li, le) sencillos, adjetivos cotidianos, comparativos y superlativos frecuentes (meglio, più economico di, più veloce, il più grande, così ... come) y los conectores perché, quindi, poi, prima, però, anche se, se, che.`,
      B1: `Nivel B1. Usa contraste entre imperfetto y passato prossimo, condizionale, congiuntivo presente básico (penso che, voglio che), imperativo, pronombres combinados, ci y ne, y oraciones de relativo (che, cui).`,
      B2: `Nivel B2. Usa congiuntivo en varios tiempos, periodo ipotetico, trapassato prossimo, voz pasiva, discurso indirecto, oraciones largas con varias subordinadas y conectores como tuttavia, inoltre, nonostante, perciò.`,
      C1: `Nivel C1. Usa estructuras complejas, matices del congiuntivo, gerundio y participio en oraciones implícitas, nominalizaciones, passato remoto en pasajes narrativos y conectores avanzados, con argumentación y matices de opinión.`,
    },
    styles: {
      casual: `Registro informal: los personajes se tutean (tu) y hablan como amigos o compañeros cercanos.`,
      formal: `Registro formal: los personajes usan Lei y fórmulas de cortesía, en situaciones con clientes, jefes, bancos, administraciones o consultas médicas.`,
      mixed: `Registro mixto: entre compañeros y amigos se tutean (tu), y con jefes, clientes e instituciones usan Lei.`,
    },
    baseForm: `forma base (sustantivo en singular con artículo il/lo/la/l'; verbo en infinitivo; adjetivo en masculino singular; preposición articulada: nel = in + il)`,
    keyExample: `si en "de" aparece "Fattura,", la clave es "fattura"`,
    keyNote: `Los apóstrofos forman parte de la palabra: la clave conserva el apóstrofo tal como aparece en el texto (ej. "l'ufficio", "c'è").`,
  },

  // ───────────────────────── FRANCÉS ─────────────────────────
  fr: {
    label: "Français",
    promptName: "francés",
    levels: {
      A1: `Nivel A1. Usa solo presente, être, avoir, aller, verbos regulares en -er, il y a, vouloir y pouvoir, artículos le/la/les/un/une, frases muy cortas (5 a 8 palabras) y los conectores et, mais, ou. No uses pasados ni subordinadas.`,
      A2: `Nivel A2. Incluye de forma natural: verbos comunes (regulares, irregulares, pronominales y modales), passé composé (avoir/être y concordancia del participio), imparfait básico, futur proche (aller + infinitivo), futur simple y presente con marcadores de futuro (demain, la semaine prochaine, bientôt, lundi), artículos partitivos, pronombres COD y COI sencillos (le, la, lui, y, en), preposiciones habituales, adjetivos cotidianos, comparativos y superlativos frecuentes (meilleur, moins cher que, plus rapide, le plus grand, aussi ... que) y los conectores parce que, donc, ensuite, d'abord, pourtant, si, que.`,
      B1: `Nivel B1. Usa contraste entre imparfait y passé composé, plus-que-parfait, conditionnel, subjonctif présent básico (il faut que, je veux que), pronombres relativos (qui, que, où, dont), y/en y el imperativo con pronombres.`,
      B2: `Nivel B2. Usa subjonctif en varios usos, hipótesis (si + imparfait + conditionnel), voz pasiva, discurso indirecto, gérondif, oraciones largas con varias subordinadas y conectores como cependant, de plus, malgré, par conséquent.`,
      C1: `Nivel C1. Usa estructuras complejas, matices del subjonctif, nominalizaciones, participios y gerundios en oraciones implícitas, registros variados y conectores avanzados, con argumentación y matices de opinión.`,
    },
    styles: {
      casual: `Registro informal: los personajes se tutean (tu) y hablan como amigos o compañeros cercanos, con expresiones coloquiales sencillas.`,
      formal: `Registro formal: los personajes usan vous y fórmulas de cortesía, en situaciones con clientes, jefes, bancos, administraciones o consultas médicas.`,
      mixed: `Registro mixto: entre compañeros y amigos se tutean (tu), y con jefes, clientes e instituciones usan vous.`,
    },
    baseForm: `forma base (sustantivo en singular con artículo le/la/l'; verbo en infinitivo; adjetivo en masculino singular; contracción: du = de + le)`,
    keyExample: `si en "de" aparece "Facture,", la clave es "facture"`,
    keyNote: `Los apóstrofos forman parte de la palabra: la clave conserva el apóstrofo tal como aparece en el texto (ej. "l'ami", "j'ai").`,
  },

  // ───────────────────────── PORTUGUÉS ─────────────────────────
  pt: {
    label: "Português",
    promptName: "portugués",
    levels: {
      A1: `Nivel A1. Usa solo presente, ser, estar, ter, ir, há/tem, gostar, querer y poder, artículos o/a, frases muy cortas (5 a 8 palabras) y los conectores e, mas, ou. No uses pasados ni subordinadas.`,
      A2: `Nivel A2. Incluye de forma natural: verbos comunes (regulares, irregulares y reflexivos), pretérito perfeito, pretérito imperfeito básico, futuro con ir + infinitivo y presente con marcadores de futuro (amanhã, na próxima semana, em breve, na segunda-feira), contracciones de preposición y artículo (no, na, do, da, ao, pelo), ser y estar, pronombres de objeto sencillos, adjetivos cotidianos, comparativos y superlativos frecuentes (melhor, mais barato do que, mais rápido, o maior, tão ... como) y los conectores porque, por isso, depois, primeiro, mas, embora, se, que.`,
      B1: `Nivel B1. Usa contraste entre pretérito perfeito e imperfeito, futuro simple, condicional, presente do conjuntivo básico (quero que, para que, quando + conjuntivo), imperativo y oraciones de relativo sencillas.`,
      B2: `Nivel B2. Usa conjuntivo en varios tiempos, infinitivo pessoal, oraciones condicionais (se + imperfeito do conjuntivo), mais-que-perfeito, voz pasiva, discurso indirecto y conectores como no entanto, além disso, apesar de, portanto.`,
      C1: `Nivel C1. Usa estructuras complejas, futuro do conjuntivo, matices del conjuntivo, infinitivo pessoal, nominalizaciones y conectores avanzados, con argumentación y matices de opinión.`,
    },
    styles: {
      casual: `Registro informal: los personajes se tratan de tu o você (según la variedad elegida) y hablan como amigos o compañeros cercanos.`,
      formal: `Registro formal: los personajes usan o senhor/a senhora y fórmulas de cortesía, en situaciones con clientes, jefes, bancos, administraciones o consultas médicas.`,
      mixed: `Registro mixto: entre compañeros y amigos trato informal (tu o você), y con jefes, clientes e instituciones o senhor/a senhora.`,
    },
    baseForm: `forma base (sustantivo en singular con artículo o/a; verbo en infinitivo; adjetivo en masculino singular; contracción: no = em + o)`,
    keyExample: `si en "de" aparece "Fatura,", la clave es "fatura"`,
    keyNote: `Usa una sola variedad del portugués (europeo o brasileño) de forma coherente en todo el texto.`,
  },

  // ───────────────────────── RUSO ─────────────────────────
  ru: {
    label: "Русский",
    promptName: "ruso",
    levels: {
      A1: `Nivel A1. Usa solo presente, frases muy cortas (5 a 8 palabras), género y número, nominativo y acusativo básico, preposiciones в y на, verbos básicos (быть, жить, работать, хотеть, мочь), números y horas, y los conectores и, но, или. No uses pasado ni subordinadas.`,
      A2: `Nivel A2. Incluye de forma natural: verbos comunes, pasado (con género), futuro compuesto (буду + infinitivo) y presente con marcadores de futuro (завтра, на следующей неделе, скоро, в понедельник), los casos prepositivo, genitivo, dativo e instrumental en usos básicos, verbos de movimiento (идти, ехать), preposiciones habituales (в, на, с, для, к, у, из), adjetivos cotidianos, comparativos y superlativos frecuentes (лучше, дешевле, быстрее, больше, меньше, самый, чем) y los conectores потому что, поэтому, потом, сначала, хотя, если, что.`,
      B1: `Nivel B1. Usa el contraste entre aspecto imperfectivo y perfectivo, todos los casos en singular y plural, condicional con бы, oraciones de relativo con который, imperativo y verbos de movimiento con prefijos.`,
      B2: `Nivel B2. Usa participios y gerundios, voz pasiva y construcciones impersonales, estilo indirecto, oraciones largas con varias subordinadas y conectores como однако, кроме того, несмотря на, поэтому.`,
      C1: `Nivel C1. Usa participios y gerundios complejos, nominalizaciones, matices con partículas modales y conectores avanzados, con argumentación y matices de opinión.`,
    },
    styles: {
      casual: `Registro informal: los personajes se tutean (ты) y hablan como amigos o compañeros cercanos.`,
      formal: `Registro formal: los personajes usan вы y fórmulas de cortesía, en situaciones con clientes, jefes, bancos, administraciones o consultas médicas.`,
      mixed: `Registro mixto: entre compañeros y amigos se tutean (ты), y con jefes, clientes e instituciones usan вы.`,
    },
    baseForm: `forma base (sustantivo en nominativo singular, indicando el género entre paréntesis (м/ж/ср); verbo en infinitivo; adjetivo en masculino nominativo singular; forma declinada o conjugada: su forma base)`,
    keyExample: `si en "de" aparece "Счёт,", la clave es "счёт"`,
    keyNote: `Escribe todo el texto en cirílico, sin transliterar, y las claves en minúsculas.`,
  },
};

// Lista para los selects de la pantalla
export const LANGUAGES: {
  value: BookLanguage;
  label: string;
  promptName: string;
}[] = (Object.keys(LANG_CONFIG) as BookLanguage[]).map((value) => ({
  value,
  label: LANG_CONFIG[value].label,
  promptName: LANG_CONFIG[value].promptName,
}));

const EVERYDAY_TEXT = `Vocabulario cotidiano: usa palabras de uso frecuente en la vida diaria y en el trabajo, sin términos literarios, técnicos ni poco comunes. Reutiliza las palabras clave a lo largo del texto para que el lector las vea varias veces, sin que suene forzado. Evita expresiones idiomáticas y frases hechas que no se entiendan palabra por palabra.`;

const DEFAULT_TOPIC = `varias situaciones reales del trabajo y del día a día (oficina, llamadas, correos, reuniones, compañeros, transporte, compras y trámites administrativos, bancarios o médicos), enlazadas en una misma historia con los mismos personajes.`;

export function buildBookPrompt(options: BookOptions): string {
  const { targetLang, nativeLang, level, style, length, everyday, topic } =
    options;
  const paragraphs = LENGTH_PARAGRAPHS[length];
  const cfg = LANG_CONFIG[targetLang];
  const target = cfg.promptName;
  const native = LANG_CONFIG[nativeLang].promptName;

  const topicText = topic.trim()
    ? `Tema de esta historia: ${topic.trim()}`
    : `Tema de esta historia: ${DEFAULT_TOPIC}`;

  return `Actúa como un profesor nativo de ${target} experto en enseñanza comunicativa para adultos que hablan ${native}.

Escribe una historia larga en ${target} para practicar lectura, con situaciones reales del trabajo y del día a día y diálogos naturales.

${cfg.levels[level]}

${cfg.styles[style]}

${everyday ? EVERYDAY_TEXT + "\n\n" : ""}Longitud: escribe exactamente ${paragraphs} párrafos. No superes ${paragraphs} párrafos bajo ningún concepto.

Devuelve ÚNICAMENTE un bloque de código JSON válido (sin texto antes ni después) con exactamente esta estructura:

{
  "titulo": "Título en ${target} de la historia",
  "vocabulario": {
    "palabra_en_minusculas_sin_puntuacion": [
      "${cfg.baseForm}",
      "traducción principal en ${native} en este contexto",
      "segundo significado o uso común en ${native} si tiene más de uno"
    ]
  },
  "parrafos": [
    { "de": "Párrafo en ${target} natural, de 3 a 5 oraciones.", "es": "Traducción natural al ${native}." }
  ]
}

Reglas estrictas:
1. Cada objeto de "parrafos" es un párrafo de 3 a 5 oraciones (nunca menos de 3), que puede mezclar narración y diálogo.
2. En "vocabulario", el primer elemento del array es SIEMPRE la forma base (en ${target}) y los siguientes son traducciones al ${native}.
3. TODAS las palabras distintas que aparezcan en los textos "de" deben tener su entrada en "vocabulario", con la clave en minúsculas y sin signos de puntuación (${cfg.keyExample}).${cfg.keyNote ? " " + cfg.keyNote : ""}
4. Desarrolla escenas completas, diálogos realistas (en la oficina, en tiendas, en bancos o administraciones) y detalles cotidianos, sin resumir.
5. Mantén siempre los nombres de campo "de" (texto en ${target}) y "es" (traducción al ${native}), aunque los idiomas sean otros.

${topicText}`;
}