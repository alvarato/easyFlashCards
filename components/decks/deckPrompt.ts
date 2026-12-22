export type DeckLanguage = "de" | "en" | "es" | "it" | "fr" | "pt" | "ru";
export type DeckLevel = "A1" | "A2" | "B1" | "B2" | "C1";
export type DeckAmount = "auto" | "10" | "20" | "30";
export type ParenthesesMode = "none" | "mainWord" | "article" | "verb" | "custom";

export type DeckPromptOptions = {
  frontLang: DeckLanguage;
  backLang: DeckLanguage;
  level: DeckLevel;
  amount: DeckAmount;
  parenthesesMode: ParenthesesMode;
  customParentheses: string;
  topic: string;
};

export const DEFAULT_DECK_PROMPT_OPTIONS: DeckPromptOptions = {
  frontLang: "es",
  backLang: "de",
  level: "A2",
  amount: "auto",
  parenthesesMode: "none",
  customParentheses: "",
  topic: "",
};

export const DECK_LEVELS: DeckLevel[] = ["A1", "A2", "B1", "B2", "C1"];
export const DECK_AMOUNTS: DeckAmount[] = ["auto", "10", "20", "30"];
export const PARENTHESES_MODES: ParenthesesMode[] = [
  "none",
  "mainWord",
  "article",
  "verb",
  "custom",
];

type DeckLanguageConfig = {
  label: string;
  englishName: string;
};

const DECK_LANGUAGE_CONFIG: Record<DeckLanguage, DeckLanguageConfig> = {
  de: { label: "Deutsch", englishName: "German" },
  en: { label: "English", englishName: "English" },
  es: { label: "Español", englishName: "Spanish" },
  it: { label: "Italiano", englishName: "Italian" },
  fr: { label: "Français", englishName: "French" },
  pt: { label: "Português", englishName: "Portuguese" },
  ru: { label: "Русский", englishName: "Russian" },
};

export const DECK_LANGUAGES: {
  value: DeckLanguage;
  label: string;
  englishName: string;
}[] = (Object.keys(DECK_LANGUAGE_CONFIG) as DeckLanguage[]).map((value) => ({
  value,
  label: DECK_LANGUAGE_CONFIG[value].label,
  englishName: DECK_LANGUAGE_CONFIG[value].englishName,
}));

function buildAmountRule(amount: DeckAmount): string {
  if (amount === "auto") {
    return `AMOUNT: Decide the appropriate number of cards needed to cover the topic completely and naturally, without repeating or missing relevant terms (e.g. 7 for days of the week, one per pronoun for a verb conjugation, or 15–20 for general topics).`;
  }
  return `AMOUNT: Generate exactly ${amount} cards (plus the title row at the top).`;
}

function buildParenthesesRule(
  mode: ParenthesesMode,
  customInstruction: string,
): string {
  if (mode === "none" || (mode === "custom" && !customInstruction.trim())) {
    return `PARENTHESES (): Do NOT use parentheses () in either column. Both columns must be plain text without ().`;
  }

  let targetRule = "";
  let exampleBlock = "";

  switch (mode) {
    case "mainWord":
      targetRule = `Enclose ONLY the main word / noun (and its plural form if included) in () in BOTH Column 1 and Column 2, leaving articles and extra grammar context outside ().`;
      exampleBlock = `EXAMPLE (Spanish → German):
\`\`\`text
title,Das Obst
la (manzana) - (manzanas),der (Apfel) - (Äpfel)
la (pera) - (peras),die (Birne) - (Birnen)
el (agua),das (Wasser)
\`\`\``;
      break;
    case "article":
      targetRule = `Enclose ONLY the grammatical article in () in BOTH Column 1 and Column 2, leaving the noun outside () (if a language has no article for a given term, enclose the main word in () instead).`;
      exampleBlock = `EXAMPLE (Spanish → German):
\`\`\`text
title,Das Obst
(la) manzana,(der) Apfel
(la) pera,(die) Birne
(el) agua,(das) Wasser
\`\`\``;
      break;
    case "verb":
      targetRule = `Enclose ONLY the conjugated verb or verb form in () in BOTH Column 1 and Column 2, leaving pronouns, subjects, or surrounding words outside ().`;
      exampleBlock = `EXAMPLE (Spanish → German):
\`\`\`text
title,Pronomen + haben
yo (tengo),ich (habe)
tú (tienes),du (hast)
él / ella (tiene),er / sie (hat)
\`\`\``;
      break;
    case "custom":
      targetRule = `Apply this custom rule to BOTH Column 1 and Column 2: ${customInstruction.trim()}.`;
      break;
  }

  return `PARENTHESES () — REVERSIBLE DECKS (BOTH COLUMNS):
Because flashcards in this app are reversible, parentheses () MUST be applied to BOTH Column 1 and Column 2.
The segment inside () is the "guessable" part the user will type; everything outside () stays visible as context.
${targetRule}
Parentheses must NEVER break or partially enclose - or / separators.${exampleBlock ? `\n\n${exampleBlock}` : ""}`;
}

export function buildDeckPrompt(options: DeckPromptOptions): string {
  const {
    frontLang,
    backLang,
    level,
    amount,
    parenthesesMode,
    customParentheses,
    topic,
  } = options;

  const frontName = DECK_LANGUAGE_CONFIG[frontLang].englishName;
  const backName = DECK_LANGUAGE_CONFIG[backLang].englishName;

  const topicLine = topic.trim()
    ? `TOPIC: ${topic.trim()}`
    : `TOPIC: Choose a practical, everyday topic appropriate for CEFR level ${level}.`;

  const amountRule = buildAmountRule(amount);
  const parenthesesRule = buildParenthesesRule(
    parenthesesMode,
    customParentheses,
  );

  return `Generate ONLY the CSV-formatted flashcard deck below, wrapped in a single plain text code block (\`\`\`text ... \`\`\`) so it can be copied with one click. Do NOT add introductions, explanations, greetings, or comments before or after the code block.

PARAMETERS:
- Front language (Column 1): ${frontName}
- Back language (Column 2): ${backName}
- CEFR level: ${level} (adapt vocabulary, grammar, and phrasing strictly to level ${level})
- ${topicLine}

${amountRule}

CSV FORMAT RULES:
1. Row 1 (Header/Title): Must be the topic name translated into ${backName}, with this exact format:
   title,<Topic name in ${backName}>
2. Starting from Row 2, each line represents one flashcard with EXACTLY TWO columns separated by a single comma ,:
   Column 1: Term in ${frontName}
   Column 2: Term in ${backName}
3. Include necessary grammatical details for each language (such as articles, singular/plural, gender, or conjugation) in BOTH Column 1 and Column 2 whenever required by that language.
4. NEVER use commas , inside either column (to avoid creating extra CSV columns). Use dashes - or slashes / to separate additional details.
5. Do NOT add blank lines or extra metadata after the last card.

${parenthesesRule}`;
}
