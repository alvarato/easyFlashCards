export type TrainerLanguage = "de" | "en" | "es" | "it" | "fr" | "pt" | "ru";
export type TrainerLevel = "A1" | "A2" | "B1" | "B2" | "C1";

export type TrainerModuleType =
  | "reading"
  | "trueFalse"
  | "questions"
  | "grammar"
  | "order"
  | "gapFill"
  | "transform"
  | "translate"
  | "dictation"
  | "vocabulary";

export const TRAINER_MODULE_TYPES: TrainerModuleType[] = [
  "reading",
  "trueFalse",
  "questions",
  "grammar",
  "order",
  "gapFill",
  "transform",
  "translate",
  "dictation",
  "vocabulary",
];

export const TRAINER_LEVELS: TrainerLevel[] = ["A1", "A2", "B1", "B2", "C1"];
export const TRAINER_SCHEMA_VERSION = 1;

export type TrueFalseItem = {
  statement: string;
  answer: boolean;
  rule?: string;
  hint?: string;
};

export type QuestionItem = {
  question: string;
  modelAnswer: string;
  keywords?: string[];
  rule?: string;
  hint?: string;
};

export type GrammarChooseItem = {
  kind: "choose";
  prompt: string;
  options: string[];
  solution: string;
  rule?: string;
  hint?: string;
};

export type GrammarClassifyItem = {
  kind: "classify";
  word: string;
  category: number;
  rule?: string;
  hint?: string;
};

export type GrammarCombineItem = {
  kind: "combine";
  sentences: string[];
  connector?: string;
  solution: string;
  accepted?: string[];
  rule?: string;
  hint?: string;
};

export type GrammarCorrectItem = {
  kind: "correct";
  sentence: string;
  solution: string;
  accepted?: string[];
  rule?: string;
  hint?: string;
};

export type GrammarItem =
  | GrammarChooseItem
  | GrammarClassifyItem
  | GrammarCombineItem
  | GrammarCorrectItem;

export type OrderItem = {
  blocks: string[];
  solution: string;
  accepted?: string[];
  rule?: string;
  hint?: string;
};

export type GapFillItem = {
  sentence: string;
  solution: string;
  accepted?: string[];
  rule?: string;
  hint?: string;
};

export type TransformItem = {
  targetForm: string;
  sentence: string;
  solution: string;
  accepted?: string[];
  rule?: string;
  hint?: string;
};

export type TranslateItem = {
  sentence: string;
  solution: string;
  accepted?: string[];
  tag?: string;
  rule?: string;
  hint?: string;
};

export type VocabularyItem = {
  term: string;
  translation: string;
  extra?: string;
};

type BaseModule<T extends TrainerModuleType, I> = {
  type: T;
  title?: string;
  instruction?: string;
  items: I[];
};

export type ReadingModule = BaseModule<"reading", string>;
export type TrueFalseModule = BaseModule<"trueFalse", TrueFalseItem>;
export type QuestionsModule = BaseModule<"questions", QuestionItem>;
export type GrammarModule = BaseModule<"grammar", GrammarItem> & {
  categories?: string[];
};
export type OrderModule = BaseModule<"order", OrderItem>;
export type GapFillModule = BaseModule<"gapFill", GapFillItem>;
export type TransformModule = BaseModule<"transform", TransformItem>;
export type TranslateModule = BaseModule<"translate", TranslateItem>;
export type DictationModule = BaseModule<"dictation", string>;
export type VocabularyModule = BaseModule<"vocabulary", VocabularyItem>;

export type TrainerModule =
  | ReadingModule
  | TrueFalseModule
  | QuestionsModule
  | GrammarModule
  | OrderModule
  | GapFillModule
  | TransformModule
  | TranslateModule
  | DictationModule
  | VocabularyModule;

export type TrainerSessionContent = {
  version: number;
  targetLang: TrainerLanguage;
  nativeLang: TrainerLanguage;
  topic: string;
  glossary: Record<string, string>;
  modules: TrainerModule[];
};

// Persisted per target language in ai_configs (block: "trainer_<lang>")
export type TrainerProfileConfig = {
  level: TrainerLevel;
  knownVocab: string;
  newVocab: string;
  grammarTopics: string;
  extraNotes: string;
};

// Persisted in ai_configs (block: "trainer_langs")
export type TrainerLanguagePair = {
  targetLang: TrainerLanguage;
  nativeLang: TrainerLanguage;
};

export const DEFAULT_TRAINER_LANGUAGE_PAIR: TrainerLanguagePair = {
  targetLang: "de",
  nativeLang: "es",
};

export const DEFAULT_TRAINER_PROFILE: TrainerProfileConfig = {
  level: "A2",
  knownVocab: "",
  newVocab: "",
  grammarTopics: "",
  extraNotes: "",
};

// Recurring error entry stored in SQLite
export type TrainerErrorRecord = {
  id: number;
  targetLang: TrainerLanguage;
  errorKey: string;
  question: string;
  solution: string;
  rule: string;
  section: string;
  count: number;
  lastSessionId: number;
  updatedAt: string;
};

export type TrainerErrorInput = {
  question: string;
  solution: string;
  rule?: string;
  section?: string;
};

export type TrainerProgressRecord = {
  id: number;
  sessionId: number;
  targetLang: TrainerLanguage;
  topic: string;
  score: number;
  total: number;
  completedAt: string;
};

// Lightweight row for session list (excludes heavy JSON content)
export type TrainerSessionSummary = {
  id: number;
  targetLang: TrainerLanguage;
  nativeLang: TrainerLanguage;
  topic: string;
  lastScore: number | null;
  lastTotal: number | null;
  createdAt: string;
};

export type TrainerSessionFull = TrainerSessionSummary & {
  content: TrainerSessionContent;
};
