import { TrainerLanguage } from "./trainerTypes";

export type DiagnosticRule = (
  normalizedAnswer: string,
  normalizedSolution: string,
) => string | false;

export type TrainerLanguageConfig = {
  code: TrainerLanguage;
  label: string;
  englishName: string;
  voice: string;
  articles: string[];
  caseSensitiveDictation: boolean;
  defaultCategories: string[];
  grammarFocusExample: string;
  rules: DiagnosticRule[];
};

export const TRAINER_LANG_CONFIG: Record<
  TrainerLanguage,
  TrainerLanguageConfig
> = {
  de: {
    code: "de",
    label: "Deutsch",
    englishName: "German",
    voice: "de-DE",
    articles: ["der", "die", "das", "ein", "eine"],
    caseSensitiveDictation: true,
    defaultCategories: [
      "Position 0 (normal word order)",
      "Inversion (verb in 2nd position)",
      "Verb at the end (subordinate)",
    ],
    grammarFocusExample: "weil / dass / wenn, Akkusativ / Dativ, Perfekt",
    rules: [
      (x, y) => /\bzu\b/.test(y) && !/\bzu\b/.test(x) && "Check missing 'zu'.",
      (x, y) =>
        ((/\b(hat|haben|habe|hatten)\b/.test(y) &&
          /\b(ist|sind|bin|war)\b/.test(x)) ||
          (/\b(ist|sind|bin)\b/.test(y) &&
            /\b(hat|haben|habe)\b/.test(x))) &&
        "Check auxiliary verb (haben / sein).",
    ],
  },
  en: {
    code: "en",
    label: "English",
    englishName: "English",
    voice: "en-GB",
    articles: ["a", "an", "the"],
    caseSensitiveDictation: false,
    defaultCategories: [
      "Statement (subject + verb)",
      "Question (auxiliary first)",
      "Subordinate clause",
    ],
    grammarFocusExample: "Present Perfect, phrasal verbs, conditionals",
    rules: [
      (x, y) => /\bto\b/.test(y) && !/\bto\b/.test(x) && "Check missing 'to'.",
      (x, y) =>
        /\bdid\b/.test(y) && !/\bdid\b/.test(x) && "Check auxiliary 'did'.",
      (x, y) =>
        ((/\b(has|have|had)\b/.test(y) &&
          /\b(is|are|am|was|were)\b/.test(x)) ||
          (/\b(is|are|am)\b/.test(y) &&
            /\b(has|have)\b/.test(x))) &&
        "Check auxiliary verb (have / be).",
    ],
  },
  es: {
    code: "es",
    label: "Español",
    englishName: "Spanish",
    voice: "es-ES",
    articles: ["el", "la", "los", "las", "un", "una"],
    caseSensitiveDictation: false,
    defaultCategories: ["Indicative", "Subjunctive", "Imperative"],
    grammarFocusExample: "ser / estar, por / para, subjuntivo",
    rules: [
      (x, y) =>
        ((/\b(es|son|soy|eres|era|fue)\b/.test(y) &&
          /\b(está|están|estoy|estás|estaba)\b/.test(x)) ||
          (/\b(está|están|estoy|estás)\b/.test(y) &&
            /\b(es|son|soy|eres)\b/.test(x))) &&
        "Check ser vs. estar.",
      (x, y) =>
        ((/\bpor\b/.test(y) && /\bpara\b/.test(x)) ||
          (/\bpara\b/.test(y) && /\bpor\b/.test(x))) &&
        "Check por vs. para.",
    ],
  },
  fr: {
    code: "fr",
    label: "Français",
    englishName: "French",
    voice: "fr-FR",
    articles: ["le", "la", "les", "un", "une", "des"],
    caseSensitiveDictation: false,
    defaultCategories: [
      "Passé composé (avoir)",
      "Passé composé (être)",
      "Imparfait",
    ],
    grammarFocusExample: "passé composé / imparfait, pronoms y/en, subjonctif",
    rules: [
      (x, y) =>
        ((/\b(ai|as|a|avons|avez|ont)\b/.test(y) &&
          /\b(suis|es|est|sommes|êtes|sont)\b/.test(x)) ||
          (/\b(suis|es|est|sommes|êtes|sont)\b/.test(y) &&
            /\b(ai|as|a|avons|avez|ont)\b/.test(x))) &&
        "Check auxiliary verb (avoir / être).",
    ],
  },
  it: {
    code: "it",
    label: "Italiano",
    englishName: "Italian",
    voice: "it-IT",
    articles: ["il", "lo", "la", "i", "gli", "le", "un", "una"],
    caseSensitiveDictation: false,
    defaultCategories: [
      "Passato prossimo (avere)",
      "Passato prossimo (essere)",
      "Imperfetto",
    ],
    grammarFocusExample: "avere / essere, preposizioni articolate, congiuntivo",
    rules: [
      (x, y) =>
        ((/\b(ho|hai|ha|abbiamo|avete|hanno)\b/.test(y) &&
          /\b(sono|sei|è|siamo|siete)\b/.test(x)) ||
          (/\b(sono|sei|è|siamo|siete)\b/.test(y) &&
            /\b(ho|hai|ha|abbiamo|avete|hanno)\b/.test(x))) &&
        "Check auxiliary verb (avere / essere).",
    ],
  },
  pt: {
    code: "pt",
    label: "Português",
    englishName: "Portuguese",
    voice: "pt-BR",
    articles: ["o", "a", "os", "as", "um", "uma"],
    caseSensitiveDictation: false,
    defaultCategories: ["Indicative", "Subjunctive", "Personal infinitive"],
    grammarFocusExample: "ser / estar, pretérito perfeito / imperfeito, conjuntivo",
    rules: [
      (x, y) =>
        ((/\b(é|são|sou|era|foi)\b/.test(y) &&
          /\b(está|estão|estou|estava)\b/.test(x)) ||
          (/\b(está|estão|estou)\b/.test(y) &&
            /\b(é|são|sou)\b/.test(x))) &&
        "Check ser vs. estar.",
    ],
  },
  ru: {
    code: "ru",
    label: "Русский",
    englishName: "Russian",
    voice: "ru-RU",
    articles: [],
    caseSensitiveDictation: false,
    defaultCategories: [
      "Nominative / Accusative",
      "Genitive / Dative",
      "Instrumental / Prepositional",
    ],
    grammarFocusExample: "cases (genitive / dative), verb aspects, motion verbs",
    rules: [],
  },
};

export const TRAINER_LANGUAGES: {
  value: TrainerLanguage;
  label: string;
  englishName: string;
}[] = (Object.keys(TRAINER_LANG_CONFIG) as TrainerLanguage[]).map((code) => ({
  value: code,
  label: TRAINER_LANG_CONFIG[code].label,
  englishName: TRAINER_LANG_CONFIG[code].englishName,
}));

export function isTrainerLanguage(value: unknown): value is TrainerLanguage {
  return typeof value === "string" && value in TRAINER_LANG_CONFIG;
}
