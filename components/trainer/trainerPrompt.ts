import { TRAINER_LANG_CONFIG } from "./trainerLangs";
import {
  TRAINER_SCHEMA_VERSION,
  TrainerErrorRecord,
  TrainerLanguage,
  TrainerProfileConfig,
  TrainerProgressRecord,
} from "./trainerTypes";

export type BuildTrainerPromptInput = {
  targetLang: TrainerLanguage;
  nativeLang: TrainerLanguage;
  profile: TrainerProfileConfig;
  topic: string;
  grammarFocus: string;
  recentErrors: TrainerErrorRecord[];
  lastProgress: TrainerProgressRecord | null;
};

export function buildTrainerPrompt({
  targetLang,
  nativeLang,
  profile,
  topic,
  grammarFocus,
  recentErrors,
  lastProgress,
}: BuildTrainerPromptInput): string {
  const targetCfg = TRAINER_LANG_CONFIG[targetLang];
  const nativeCfg = TRAINER_LANG_CONFIG[nativeLang];
  const targetName = targetCfg.englishName;
  const nativeName = nativeCfg.englishName;

  const errorsSection =
    recentErrors.length > 0
      ? "\n" +
        recentErrors
          .map(
            (e) =>
              `  - (${e.count}x) [${e.section || "general"}] ${e.question} -> correct: ${e.solution}${e.rule ? ` (${e.rule})` : ""}`,
          )
          .join("\n")
      : "none";

  const lastResultText =
    lastProgress && lastProgress.total > 0
      ? `${Math.round((100 * lastProgress.score) / lastProgress.total)}% (${lastProgress.topic})`
      : "no previous session data";

  const profileLines: string[] = [`- CEFR level: ${profile.level}`];
  if (profile.knownVocab.trim()) {
    profileLines.push(
      `- Known verbs / vocabulary (use mostly these): ${profile.knownVocab.trim()}`,
    );
  }
  if (profile.newVocab.trim()) {
    profileLines.push(
      `- Introduce at most 3 to 5 new words/verbs from: ${profile.newVocab.trim()}`,
    );
  }
  if (profile.grammarTopics.trim()) {
    profileLines.push(
      `- Grammar topics to combine (pick 2–3 per session): ${profile.grammarTopics.trim()}`,
    );
  }
  if (profile.extraNotes.trim()) {
    profileLines.push(`- Additional notes: ${profile.extraNotes.trim()}`);
  }

  const glossaryArticleNote = targetCfg.articles.length
    ? " (include its grammatical article when applicable)"
    : "";

  const defaultCatsFormatted = targetCfg.defaultCategories
    .map((c, i) => `${i} = ${c}`)
    .join("; ");

  return `Act as my private ${targetName} tutor. Generate my daily ~30-minute practice session as a single valid JSON code block (\`\`\`json ... \`\`\`), with NO extra text before or after the code block.

TODAY'S PARAMETERS
- Target language (language being studied): ${targetName} (code "${targetLang}")
- Native language (explanations, rules, hints, glossary & translations): ${nativeName} (code "${nativeLang}")
- Central topic: ${topic.trim() || `(choose a practical everyday topic suitable for CEFR ${profile.level})`}
- Grammar focus: ${grammarFocus.trim() || "mixed"}
- My recent recurring errors: ${errorsSection}
- Last session result: ${lastResultText}

LEARNER PROFILE
${profileLines.join("\n")}

LANGUAGE RULES
- All exercise content (reading, statements, questions, blocks, sentences, dictation, vocabulary terms) MUST be in ${targetName}.
- All rules ("rule"), hints ("hint"), glossary translations, module instructions, and "translate" prompts MUST be in ${nativeName}.
- Every uncommon noun or key word in the reading must appear in "glossary"${glossaryArticleNote} with its ${nativeName} translation.
${recentErrors.length > 0 ? "- Include at least 2 exercises that specifically drill my recent recurring errors above.\n" : ""}
JSON SCHEMA (STRICT)
Return ONE JSON object with this exact top-level structure:
{
  "version": ${TRAINER_SCHEMA_VERSION},
  "targetLang": "${targetLang}",
  "nativeLang": "${nativeLang}",
  "topic": "Short session title in ${nativeName}",
  "glossary": { "word_or_article_noun_in_${targetLang}": "translation in ${nativeName}" },
  "modules": [ ... ]
}

Choose between 5 and 8 modules in the best pedagogical order for the topic and errors (you may repeat module types). Aim for 3 to 8 items per module (~30 minutes total).
Each module has the shape: { "type": "...", "title": "optional title in ${targetName}", "instruction": "optional instruction in ${nativeName}", "items": [...] }.

SUPPORTED MODULE TYPES & ITEM FORMATS:
1. "reading": items = ["paragraph 1 in ${targetName}", "paragraph 2", ...] (2–3 paragraphs or short dialogue)
2. "trueFalse": items = [{"statement": "...", "answer": true, "rule": "explanation in ${nativeName}", "hint": "optional hint"}]
3. "questions": items = [{"question": "... in ${targetName}", "modelAnswer": "... in ${targetName}", "keywords": ["key1", "key2"], "rule": "...", "hint": "..."}]
4. "grammar": optional "categories": ["Cat 0", "Cat 1", "Cat 2"] (in ${nativeName}; defaults to ${defaultCatsFormatted}). Mix of 4 item kinds:
   - {"kind": "choose", "prompt": "... ___ ...", "options": ["opt1", "opt2"], "solution": "opt1", "rule": "...", "hint": "..."}
   - {"kind": "classify", "word": "...", "category": 0, "rule": "...", "hint": "..."}
   - {"kind": "combine", "sentences": ["sentence A", "sentence B"], "connector": "optional connector", "solution": "...", "accepted": [], "rule": "...", "hint": "..."}
   - {"kind": "correct", "sentence": "incorrect sentence in ${targetName}", "solution": "corrected sentence", "accepted": [], "rule": "...", "hint": "..."}
5. "order": items = [{"blocks": ["word1", "word2", ...], "solution": "full sentence", "accepted": [], "rule": "...", "hint": "..."}]
6. "gapFill": items = [{"sentence": "... ___ ... (grammar clue)", "solution": "full sentence or missing part", "accepted": [], "rule": "...", "hint": "..."}]
7. "transform": items = [{"targetForm": "tense or form tag e.g. Perfekt / Past Simple / Subjunctive", "sentence": "...", "solution": "...", "accepted": [], "rule": "...", "hint": "..."}]
8. "translate": items = [{"sentence": "sentence in ${nativeName}", "solution": "translation in ${targetName}", "accepted": [], "tag": "optional tag", "rule": "...", "hint": "..."}]
9. "dictation": items = ["sentence 1 in ${targetName}", "sentence 2", ...]
10. "vocabulary": items = [{"term": "term in ${targetName}", "translation": "meaning in ${nativeName}", "extra": "optional plural / gender / conjugation"}]`;
}
