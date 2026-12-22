import { theme } from "@/styles/Theme";
import { forwardRef, useImperativeHandle, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import {
  diagnoseAnswer,
  diffDictation,
  matchesAccepted,
  matchesDictation,
  normalizeText,
  shuffleArray,
} from "./trainerCore";
import { TRAINER_LANG_CONFIG } from "./trainerLangs";
import { speakText } from "./trainerSpeech";
import {
  DictationModule,
  GapFillModule,
  GrammarModule,
  OrderModule,
  QuestionsModule,
  TrainerErrorInput,
  TrainerLanguage,
  TransformModule,
  TranslateModule,
  TrueFalseModule,
} from "./trainerTypes";

export type GradableModule =
  | TrueFalseModule
  | QuestionsModule
  | GrammarModule
  | OrderModule
  | GapFillModule
  | TransformModule
  | TranslateModule
  | DictationModule;

export type ExerciseSectionCheckResult = {
  title: string;
  score: number;
  total: number;
  errors: TrainerErrorInput[];
};

export type ExerciseSectionHandle = {
  checkAll: () => ExerciseSectionCheckResult;
  collectAnswers: () => {
    title: string;
    items: { question: string; answer: string }[];
  };
};

type WordBlock = { id: number; text: string };
type OrderState = { pool: WordBlock[]; placed: WordBlock[] };
type ItemFeedback = { kind: "ok" | "no" | "sol"; message: string };

interface ExerciseSectionProps {
  title: string;
  module: GradableModule;
  targetLang: TrainerLanguage;
  onSectionErrors?: (errors: TrainerErrorInput[]) => void;
}

function buildInitialOrderStates(
  module: GradableModule,
): Record<number, OrderState> {
  if (module.type !== "order") return {};
  const result: Record<number, OrderState> = {};
  module.items.forEach((item, idx) => {
    const blocks: WordBlock[] = item.blocks.map((text, bIdx) => ({
      id: bIdx,
      text,
    }));
    result[idx] = { pool: shuffleArray(blocks), placed: [] };
  });
  return result;
}

export const ExerciseSection = forwardRef<
  ExerciseSectionHandle,
  ExerciseSectionProps
>(function ExerciseSection(
  { title, module, targetLang, onSectionErrors },
  ref,
) {
  const { t } = useTranslation();
  const langCfg = TRAINER_LANG_CONFIG[targetLang];

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [orderStates, setOrderStates] = useState<Record<number, OrderState>>(
    () => buildInitialOrderStates(module),
  );
  const [feedback, setFeedback] = useState<Record<number, ItemFeedback>>({});
  const [showHints, setShowHints] = useState<boolean>(false);
  const [scoreText, setScoreText] = useState<string>("");

  const grammarCategories =
    module.type === "grammar" && module.categories?.length
      ? module.categories
      : langCfg.defaultCategories;

  const defaultInstructionKey = (): string | null => {
    switch (module.type) {
      case "questions":
        return "practice.runner.instructions.questions";
      case "grammar":
        return "practice.runner.instructions.grammar";
      case "order":
        return "practice.runner.instructions.order";
      case "gapFill":
        return "practice.runner.instructions.gapFill";
      case "transform":
        return "practice.runner.instructions.transform";
      case "translate":
        return "practice.runner.instructions.translate";
      case "dictation":
        return langCfg.caseSensitiveDictation
          ? "practice.runner.instructions.dictationCase"
          : "practice.runner.instructions.dictation";
      default:
        return null;
    }
  };

  const getItemMetadata = (idx: number) => {
    switch (module.type) {
      case "trueFalse": {
        const it = module.items[idx];
        return {
          question: it.statement,
          solution: it.answer
            ? t("practice.runner.trueLabel")
            : t("practice.runner.falseLabel"),
          rule: it.rule,
          hint: it.hint,
        };
      }
      case "questions": {
        const it = module.items[idx];
        return {
          question: it.question,
          solution: it.modelAnswer,
          rule: it.rule,
          hint: it.hint,
        };
      }
      case "grammar": {
        const it = module.items[idx];
        if (it.kind === "choose") {
          return {
            question: it.prompt,
            solution: it.solution,
            rule: it.rule,
            hint: it.hint,
          };
        }
        if (it.kind === "classify") {
          return {
            question: `${t("practice.runner.classifyLabel")} ${it.word}`,
            solution: grammarCategories[it.category] ?? String(it.category),
            rule: it.rule,
            hint: it.hint,
          };
        }
        if (it.kind === "combine") {
          return {
            question: it.sentences.join(" + "),
            solution: it.solution,
            rule: it.rule,
            hint: it.hint,
          };
        }
        return {
          question: it.sentence,
          solution: it.solution,
          rule: it.rule,
          hint: it.hint,
        };
      }
      case "order": {
        const it = module.items[idx];
        return {
          question: it.blocks.join(" | "),
          solution: it.solution,
          rule: it.rule,
          hint: it.hint,
        };
      }
      case "gapFill":
      case "transform":
      case "translate": {
        const it = module.items[idx];
        return {
          question: it.sentence,
          solution: it.solution,
          rule: it.rule,
          hint: it.hint,
        };
      }
      case "dictation": {
        const sentence = module.items[idx];
        return {
          question: sentence,
          solution: sentence,
          rule: langCfg.caseSensitiveDictation
            ? t("practice.runner.dictationCaseRule")
            : t("practice.runner.dictationRule"),
          hint: undefined,
        };
      }
    }
  };

  const getUserAnswer = (idx: number): string => {
    if (module.type === "order") {
      const state = orderStates[idx];
      return state ? state.placed.map((b) => b.text).join(" ").trim() : "";
    }
    return (answers[idx] ?? "").trim();
  };

  const getReadableAnswer = (idx: number): string => {
    const raw = getUserAnswer(idx);
    if (!raw) return "";
    if (module.type === "trueFalse") {
      return raw === "true"
        ? t("practice.runner.trueLabel")
        : t("practice.runner.falseLabel");
    }
    if (module.type === "grammar" && module.items[idx].kind === "classify") {
      return grammarCategories[Number(raw)] ?? raw;
    }
    return raw;
  };

  const isAnswerCorrect = (idx: number, answer: string): boolean => {
    switch (module.type) {
      case "trueFalse":
        return answer === (module.items[idx].answer ? "true" : "false");
      case "questions": {
        const it = module.items[idx];
        if (it.keywords && it.keywords.length > 0) {
          const normA = normalizeText(answer);
          return it.keywords.every((kw) => normA.includes(normalizeText(kw)));
        }
        return matchesAccepted(it.modelAnswer, undefined, answer);
      }
      case "grammar": {
        const it = module.items[idx];
        if (it.kind === "choose") {
          return normalizeText(answer) === normalizeText(it.solution);
        }
        if (it.kind === "classify") {
          return Number(answer) === it.category;
        }
        return matchesAccepted(it.solution, it.accepted, answer);
      }
      case "order": {
        const it = module.items[idx];
        return matchesAccepted(it.solution, it.accepted, answer);
      }
      case "gapFill":
      case "transform":
      case "translate": {
        const it = module.items[idx];
        return matchesAccepted(it.solution, it.accepted, answer);
      }
      case "dictation":
        return matchesDictation(module.items[idx], answer, targetLang);
    }
  };

  const formatWrongFeedback = (
    idx: number,
    answer: string,
    solution: string,
    rule?: string,
  ): string => {
    let reason = "";
    if (module.type === "dictation") {
      reason = t("practice.runner.shouldBe", {
        diff: diffDictation(answer, solution),
      });
    } else if (
      module.type === "trueFalse" ||
      (module.type === "grammar" &&
        (module.items[idx].kind === "choose" ||
          module.items[idx].kind === "classify"))
    ) {
      reason = t("practice.runner.wrong");
    } else {
      const diag = diagnoseAnswer(answer, solution, targetLang);
      if (diag.code === "order") reason = t("practice.runner.wrongOrder");
      else if (diag.code === "rule") reason = diag.message;
      else if (diag.code === "wrong") reason = t("practice.runner.wrong");
      else reason = t("practice.runner.noMatch");
    }

    return rule
      ? `✗ ${reason} ${t("practice.runner.ruleLabel")}: ${rule}`
      : `✗ ${reason}`;
  };

  const runCheck = (notifyParent: boolean): ExerciseSectionCheckResult => {
    let score = 0;
    const total = module.items.length;
    const nextFeedback: Record<number, ItemFeedback> = {};
    const errors: TrainerErrorInput[] = [];

    for (let idx = 0; idx < total; idx++) {
      const answer = getUserAnswer(idx);
      if (!answer) continue;

      const meta = getItemMetadata(idx);
      if (isAnswerCorrect(idx, answer)) {
        score++;
        nextFeedback[idx] = { kind: "ok", message: t("practice.runner.correct") };
      } else {
        nextFeedback[idx] = {
          kind: "no",
          message: formatWrongFeedback(idx, answer, meta.solution, meta.rule),
        };
        errors.push({
          question: meta.question,
          solution: meta.solution,
          rule: meta.rule,
          section: title,
        });
      }
    }

    setFeedback(nextFeedback);
    setScoreText(`${score}/${total}`);
    if (notifyParent && errors.length > 0) {
      onSectionErrors?.(errors);
    }
    return { title, score, total, errors };
  };

  const handleShowSolutions = () => {
    const nextFeedback: Record<number, ItemFeedback> = {};
    for (let idx = 0; idx < module.items.length; idx++) {
      const meta = getItemMetadata(idx);
      nextFeedback[idx] = {
        kind: "sol",
        message: `${t("practice.runner.solutionLabel")}: ${meta.solution}${meta.rule ? ` — ${meta.rule}` : ""}`,
      };
    }
    setFeedback(nextFeedback);
  };

  useImperativeHandle(ref, () => ({
    checkAll: () => runCheck(false),
    collectAnswers: () => ({
      title,
      items: module.items.map((_, idx) => ({
        question: getItemMetadata(idx).question,
        answer: getReadableAnswer(idx),
      })),
    }),
  }));

  const setAnswer = (idx: number, val: string) => {
    setAnswers((prev) => ({ ...prev, [idx]: val }));
  };

  const moveBlockToPlaced = (idx: number, block: WordBlock) => {
    setOrderStates((prev) => {
      const curr = prev[idx];
      if (!curr) return prev;
      return {
        ...prev,
        [idx]: {
          pool: curr.pool.filter((b) => b.id !== block.id),
          placed: [...curr.placed, block],
        },
      };
    });
  };

  const moveBlockToPool = (idx: number, block: WordBlock) => {
    setOrderStates((prev) => {
      const curr = prev[idx];
      if (!curr) return prev;
      return {
        ...prev,
        [idx]: {
          pool: [...curr.pool, block],
          placed: curr.placed.filter((b) => b.id !== block.id),
        },
      };
    });
  };

  const renderItemBody = (idx: number) => {
    switch (module.type) {
      case "trueFalse": {
        const it = module.items[idx];
        const val = answers[idx];
        return (
          <View>
            <Text style={styles.itemPrompt}>
              {idx + 1}. {it.statement}
            </Text>
            <View style={styles.choicesRow}>
              {(["true", "false"] as const).map((opt) => {
                const selected = val === opt;
                return (
                  <Pressable
                    key={opt}
                    style={[styles.choicePill, selected && styles.choiceSelected]}
                    onPress={() => setAnswer(idx, opt)}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        selected && styles.choiceTextSelected,
                      ]}
                    >
                      {opt === "true"
                        ? t("practice.runner.trueLabel")
                        : t("practice.runner.falseLabel")}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      }

      case "questions": {
        const it = module.items[idx];
        return (
          <View>
            <Text style={styles.itemPrompt}>
              {idx + 1}. {it.question}
            </Text>
            <TextInput
              style={styles.input}
              value={answers[idx] ?? ""}
              onChangeText={(v) => setAnswer(idx, v)}
              placeholder={t("practice.runner.typeAnswer")}
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        );
      }

      case "grammar": {
        const it = module.items[idx];
        if (it.kind === "choose") {
          const val = answers[idx];
          return (
            <View>
              <Text style={styles.itemPrompt}>
                {idx + 1}. {it.prompt}
              </Text>
              <View style={styles.choicesRow}>
                {it.options.map((opt) => {
                  const selected = val === opt;
                  return (
                    <Pressable
                      key={opt}
                      style={[
                        styles.choicePill,
                        selected && styles.choiceSelected,
                      ]}
                      onPress={() => setAnswer(idx, opt)}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          selected && styles.choiceTextSelected,
                        ]}
                      >
                        {opt}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        }

        if (it.kind === "classify") {
          const val = answers[idx];
          return (
            <View>
              <Text style={styles.itemPrompt}>
                {idx + 1}. <Text style={styles.bold}>{it.word}</Text>
              </Text>
              <View style={styles.choicesRow}>
                {grammarCategories.map((cat, catIdx) => {
                  const selected = val === String(catIdx);
                  return (
                    <Pressable
                      key={catIdx}
                      style={[
                        styles.choicePill,
                        selected && styles.choiceSelected,
                      ]}
                      onPress={() => setAnswer(idx, String(catIdx))}
                    >
                      <Text
                        style={[
                          styles.choiceText,
                          selected && styles.choiceTextSelected,
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        }

        const promptText =
          it.kind === "combine" ? it.sentences.join(" + ") : it.sentence;
        const badgeText =
          it.kind === "combine"
            ? it.connector
            : t("practice.runner.correctBadge");

        return (
          <View>
            <View style={styles.promptWithBadge}>
              <Text style={styles.itemPrompt}>
                {idx + 1}. {promptText}
              </Text>
              {badgeText ? (
                <Text style={styles.tag}>{badgeText}</Text>
              ) : null}
            </View>
            <TextInput
              style={styles.input}
              value={answers[idx] ?? ""}
              onChangeText={(v) => setAnswer(idx, v)}
              placeholder={t("practice.runner.typeAnswer")}
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        );
      }

      case "order": {
        const state = orderStates[idx] ?? { pool: [], placed: [] };
        return (
          <View>
            <Text style={styles.itemPrompt}>{idx + 1}.</Text>
            <View style={styles.poolBox}>
              {state.pool.map((block) => (
                <Pressable
                  key={block.id}
                  style={styles.wordBlock}
                  onPress={() => moveBlockToPlaced(idx, block)}
                >
                  <Text style={styles.wordBlockText}>{block.text}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.answerBox}>
              {state.placed.length === 0 ? (
                <Text style={styles.placeholderText}>
                  {t("practice.runner.tapBlocksHere")}
                </Text>
              ) : (
                state.placed.map((block) => (
                  <Pressable
                    key={block.id}
                    style={[styles.wordBlock, styles.wordBlockPlaced]}
                    onPress={() => moveBlockToPool(idx, block)}
                  >
                    <Text style={styles.wordBlockText}>{block.text}</Text>
                  </Pressable>
                ))
              )}
            </View>
          </View>
        );
      }

      case "gapFill":
      case "transform":
      case "translate": {
        const it = module.items[idx];
        const badge =
          module.type === "transform"
            ? module.items[idx].targetForm
            : module.type === "translate"
              ? module.items[idx].tag
              : undefined;
        return (
          <View>
            <View style={styles.promptWithBadge}>
              <Text style={styles.itemPrompt}>
                {idx + 1}. {it.sentence}
              </Text>
              {badge ? <Text style={styles.tag}>{badge}</Text> : null}
            </View>
            <TextInput
              style={styles.input}
              value={answers[idx] ?? ""}
              onChangeText={(v) => setAnswer(idx, v)}
              placeholder={t("practice.runner.typeAnswer")}
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>
        );
      }

      case "dictation": {
        const sentence = module.items[idx];
        return (
          <View>
            <View style={styles.dictationRow}>
              <Text style={styles.itemPrompt}>{idx + 1}.</Text>
              <Pressable
                style={styles.audioPill}
                onPress={() => speakText(sentence, targetLang, 1.0)}
              >
                <Text style={styles.audioPillText}>
                  🔊 {t("practice.runner.speedNormal")}
                </Text>
              </Pressable>
              <Pressable
                style={styles.audioPill}
                onPress={() => speakText(sentence, targetLang, 0.6)}
              >
                <Text style={styles.audioPillText}>
                  🐢 {t("practice.runner.speedSlow")}
                </Text>
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              value={answers[idx] ?? ""}
              onChangeText={(v) => setAnswer(idx, v)}
              placeholder={t("practice.runner.typeWhatYouHear")}
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize={langCfg.caseSensitiveDictation ? "sentences" : "none"}
              autoCorrect={false}
            />
          </View>
        );
      }
    }
  };

  const fallbackKey = defaultInstructionKey();
  const instructionText =
    module.instruction ?? (fallbackKey ? t(fallbackKey) : "");

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {instructionText ? (
        <Text style={styles.subtitle}>{instructionText}</Text>
      ) : null}

      {module.items.map((_, idx) => {
        const meta = getItemMetadata(idx);
        const fb = feedback[idx];
        return (
          <View
            key={idx}
            style={[styles.itemBlock, idx === 0 && styles.itemBlockFirst]}
          >
            {renderItemBody(idx)}

            {showHints && (
              <Text style={styles.hintText}>
                💡 {meta.hint || t("practice.runner.defaultHint")}
              </Text>
            )}

            {fb && (
              <View
                style={[
                  styles.feedbackBox,
                  fb.kind === "ok" && styles.feedbackOk,
                  fb.kind === "no" && styles.feedbackNo,
                  fb.kind === "sol" && styles.feedbackSol,
                ]}
              >
                <Text
                  style={[
                    styles.feedbackText,
                    fb.kind === "ok" && styles.feedbackTextOk,
                    fb.kind === "no" && styles.feedbackTextNo,
                  ]}
                >
                  {fb.message}
                </Text>
              </View>
            )}
          </View>
        );
      })}

      {/* Section footer actions */}
      <View style={styles.actionsRow}>
        <Pressable
          style={[styles.actionBtn, styles.actionPrimary]}
          onPress={() => runCheck(true)}
        >
          <Text style={styles.actionPrimaryText}>
            {t("practice.runner.check")}
          </Text>
        </Pressable>

        <Pressable
          style={styles.actionBtn}
          onPress={() => setShowHints((prev) => !prev)}
        >
          <Text style={styles.actionText}>💡 {t("practice.runner.hint")}</Text>
        </Pressable>

        <Pressable style={styles.actionBtn} onPress={handleShowSolutions}>
          <Text style={styles.actionText}>
            {t("practice.runner.showSolution")}
          </Text>
        </Pressable>

        {scoreText ? <Text style={styles.scoreBadge}>{scoreText}</Text> : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  sectionCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    color: theme.colors.primary,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 4,
  },
  subtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginBottom: 8,
  },
  itemBlock: {
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  itemBlockFirst: {
    paddingTop: 4,
    marginTop: 4,
    borderTopWidth: 0,
  },
  itemPrompt: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    lineHeight: 22,
  },
  bold: {
    fontWeight: "700",
  },
  promptWithBadge: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  tag: {
    backgroundColor: theme.colors.primary,
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    overflow: "hidden",
  },
  input: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 10,
    backgroundColor: theme.colors.background,
    color: theme.colors.textPrimary,
    fontSize: 15,
  },
  choicesRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  choicePill: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  choiceSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  choiceText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
  },
  choiceTextSelected: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
  },
  poolBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    minHeight: 42,
    padding: 8,
    borderRadius: 8,
    backgroundColor: theme.colors.secondary,
    marginTop: 6,
  },
  answerBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    minHeight: 44,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.background,
    marginTop: 6,
  },
  placeholderText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontStyle: "italic",
  },
  wordBlock: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  wordBlockPlaced: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  wordBlockText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  dictationRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
  },
  audioPill: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  audioPillText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
  },
  hintText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 6,
  },
  feedbackBox: {
    marginTop: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  feedbackOk: {
    backgroundColor: "#16351f",
  },
  feedbackNo: {
    backgroundColor: "#3c1919",
  },
  feedbackSol: {
    backgroundColor: theme.colors.secondary,
  },
  feedbackText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
  },
  feedbackTextOk: {
    color: "#6fd08c",
    fontWeight: "600",
  },
  feedbackTextNo: {
    color: "#ff8f87",
  },
  actionsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  actionBtn: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: theme.colors.secondary,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  actionPrimary: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  actionText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  actionPrimaryText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  scoreBadge: {
    color: theme.colors.primary,
    fontWeight: "700",
    fontSize: 14,
    marginLeft: "auto",
  },
});
