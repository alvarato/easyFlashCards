import {
  getTopTrainerErrors,
  getTrainerSessionById,
  recordTrainerErrors,
  recordTrainerProgress,
} from "@/components/db/trainerDB";
import CustomButton from "@/components/shared/utils/CustomButton";
import {
  ExerciseSection,
  ExerciseSectionHandle,
  GradableModule,
} from "@/components/trainer/ExerciseSection";
import { ReadingSection } from "@/components/trainer/ReadingSection";
import { TRAINER_LANG_CONFIG } from "@/components/trainer/trainerLangs";
import {
  checkVoiceAvailability,
  clearVoiceCache,
  openSystemSettings,
  openVoiceDownloadSettings,
  stopSpeech,
} from "@/components/trainer/trainerSpeech";
import {
  TrainerErrorInput,
  TrainerErrorRecord,
  TrainerSessionFull,
} from "@/components/trainer/trainerTypes";
import { VocabularySection } from "@/components/trainer/VocabularySection";
import { globalStyles } from "@/styles/Styles";
import { theme } from "@/styles/Theme";
import * as Clipboard from "expo-clipboard";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function PracticeSessionScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [session] = useState<TrainerSessionFull | null>(() =>
    getTrainerSessionById(Number(id)),
  );
  const [recurringErrors] = useState<TrainerErrorRecord[]>(() => {
    const loaded = getTrainerSessionById(Number(id));
    return loaded ? getTopTrainerErrors(loaded.targetLang, 4) : [];
  });
  const [revealedErrors, setRevealedErrors] = useState<Record<number, boolean>>(
    {},
  );
  const [scoreSummary, setScoreSummary] = useState<string>("");
  const [voiceAvailable, setVoiceAvailable] = useState<boolean | null>(null);

  const sectionRefs = useRef<Record<number, ExerciseSectionHandle | null>>({});

  useEffect(() => {
    if (!session) return;
    let active = true;

    const refreshVoice = () => {
      clearVoiceCache();
      checkVoiceAvailability(session.targetLang).then((available) => {
        if (active) setVoiceAvailable(available);
      });
    };

    refreshVoice();

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refreshVoice();
      }
    });

    return () => {
      active = false;
      sub.remove();
      stopSpeech();
    };
  }, [session]);

  const screenOptions = {
    headerShown: true,
    title: session?.topic ?? t("practice.navigation"),
    headerStyle: { backgroundColor: theme.colors.background },
    headerShadowVisible: false,
    headerTintColor: theme.colors.textSecondary,
    headerTitleStyle: { color: theme.colors.textSecondary },
  };

  if (!session) {
    return (
      <View style={globalStyles.container}>
        <Stack.Screen options={screenOptions} />
        <Text style={styles.emptyText}>{t("practice.session.notFound")}</Text>
      </View>
    );
  }

  const targetCfg = TRAINER_LANG_CONFIG[session.targetLang];
  const nativeCfg = TRAINER_LANG_CONFIG[session.nativeLang];

  const handleOpenVoiceSettings = async () => {
    const result = await openVoiceDownloadSettings();
    if (result === "ios_guide") {
      Alert.alert(
        t("practice.runner.iosVoiceTitle"),
        t("practice.runner.iosVoiceGuide", { lang: targetCfg.label }),
        [
          { text: t("general.cancel"), style: "cancel" },
          {
            text: t("practice.runner.openSettings"),
            onPress: () => {
              openSystemSettings();
            },
          },
        ],
      );
    }
  };

  const handleSectionErrors = (errors: TrainerErrorInput[]) => {
    recordTrainerErrors(session.targetLang, errors, session.id);
  };

  const handleCheckAll = () => {
    let totalScore = 0;
    let totalItems = 0;
    const allErrors: TrainerErrorInput[] = [];
    const breakdown: string[] = [];

    session.content.modules.forEach((_, idx) => {
      const handle = sectionRefs.current[idx];
      if (!handle) return;
      const result = handle.checkAll();
      totalScore += result.score;
      totalItems += result.total;
      allErrors.push(...result.errors);
      breakdown.push(
        `${result.title.replace(/^\d+\s*·\s*/, "")} ${result.score}/${result.total}`,
      );
    });

    if (allErrors.length > 0) {
      recordTrainerErrors(session.targetLang, allErrors, session.id);
    }

    if (totalItems > 0) {
      recordTrainerProgress(
        session.id,
        session.targetLang,
        session.topic,
        totalScore,
        totalItems,
      );
    }

    const pct = totalItems > 0 ? Math.round((100 * totalScore) / totalItems) : 0;
    setScoreSummary(
      `${t("general.total")} ${totalScore}/${totalItems} (${pct}%) · ${breakdown.join(" · ")}`,
    );
  };

  const handleCopyAnswers = async () => {
    const blocks: string[] = [
      `${t("practice.runner.myAnswersHeader")} — ${session.topic} (${targetCfg.label})`,
    ];

    session.content.modules.forEach((_, idx) => {
      const handle = sectionRefs.current[idx];
      if (!handle) return;
      const collected = handle.collectAnswers();
      blocks.push(
        `\n${collected.title}\n` +
          collected.items
            .map(
              (item, i) =>
                `${i + 1}. ${item.question} → ${item.answer || t("practice.runner.noAnswer")}`,
            )
            .join("\n"),
      );
    });

    await Clipboard.setStringAsync(blocks.join("\n"));
    Alert.alert(t("practice.runner.answersCopied"));
  };

  return (
    <View style={globalStyles.container}>
      <Stack.Screen options={screenOptions} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.headerRow}>
          <Text style={styles.langHeader}>
            {targetCfg.label} ↔ {nativeCfg.label}
          </Text>
          <Pressable
            style={styles.voiceSettingsChip}
            onPress={handleOpenVoiceSettings}
          >
            <Text style={styles.voiceSettingsText}>
              🔊 {t("practice.runner.voiceSettings")}
            </Text>
          </Pressable>
        </View>

        {voiceAvailable === false && (
          <View style={styles.voiceWarningCard}>
            <Text style={styles.voiceWarningText}>
              {t("practice.runner.voiceMissing", { lang: targetCfg.label })}
            </Text>
            <Pressable
              style={styles.downloadVoiceBtn}
              onPress={handleOpenVoiceSettings}
            >
              <Text style={styles.downloadVoiceBtnText}>
                {t("practice.runner.downloadVoice")}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Section 0: Review recurring errors */}
        {recurringErrors.length > 0 && (
          <View style={styles.errorReviewCard}>
            <Text style={styles.sectionTitle}>
              {t("practice.runner.recurringReviewTitle")}
            </Text>
            <Text style={styles.subtitle}>
              {t("practice.runner.tapToReveal")}
            </Text>
            {recurringErrors.map((err) => {
              const isOpen = !!revealedErrors[err.id];
              return (
                <Pressable
                  key={err.id}
                  style={styles.errorRow}
                  onPress={() =>
                    setRevealedErrors((prev) => ({
                      ...prev,
                      [err.id]: !prev[err.id],
                    }))
                  }
                >
                  <Text style={styles.errorQuestion}>
                    ({err.count}×) {err.question}
                  </Text>
                  {isOpen && (
                    <Text style={styles.errorAnswer}>
                      → {err.solution}
                      {err.rule ? ` — ${err.rule}` : ""}
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Session modules */}
        {session.content.modules.map((mod, idx) => {
          const sectionTitle = `${idx + 1} · ${mod.title || t(`practice.modules.${mod.type}`)}`;

          if (mod.type === "reading") {
            return (
              <ReadingSection
                key={`reading-${idx}`}
                title={sectionTitle}
                module={mod}
                targetLang={session.targetLang}
                glossary={session.content.glossary}
              />
            );
          }

          if (mod.type === "vocabulary") {
            return (
              <VocabularySection
                key={`vocab-${idx}`}
                title={sectionTitle}
                module={mod}
                targetLang={session.targetLang}
              />
            );
          }

          return (
            <ExerciseSection
              key={`${mod.type}-${idx}`}
              ref={(el) => {
                sectionRefs.current[idx] = el;
              }}
              title={sectionTitle}
              module={mod as GradableModule}
              targetLang={session.targetLang}
              onSectionErrors={handleSectionErrors}
            />
          );
        })}

        {/* Final Results card */}
        <View style={styles.resultCard}>
          <Text style={styles.sectionTitle}>
            {t("practice.runner.resultTitle")}
          </Text>
          {scoreSummary ? (
            <Text style={styles.scoreSummary}>{scoreSummary}</Text>
          ) : null}
          <CustomButton
            text={t("practice.runner.checkAll")}
            onPress={handleCheckAll}
          />
          <CustomButton
            text={t("practice.runner.copyAnswers")}
            onPress={handleCopyAnswers}
            secondary
          />
          <Text style={styles.pasteBackHint}>
            {t("practice.runner.pasteBackHint")}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 28,
  },
  emptyText: {
    color: theme.colors.textSecondary,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    gap: 8,
  },
  langHeader: {
    color: theme.colors.primary,
    fontWeight: "600",
  },
  voiceSettingsChip: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  voiceSettingsText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  voiceWarningCard: {
    backgroundColor: "#332611",
    borderWidth: 1,
    borderColor: "#d49b35",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    gap: 10,
  },
  voiceWarningText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    lineHeight: 19,
  },
  downloadVoiceBtn: {
    alignSelf: "flex-start",
    backgroundColor: theme.colors.primary,
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  downloadVoiceBtnText: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
    fontSize: 13,
  },
  errorReviewCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.error,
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
  errorRow: {
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  errorQuestion: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "600",
  },
  errorAnswer: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  resultCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 14,
    marginTop: 4,
  },
  scoreSummary: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
    fontSize: 15,
    marginVertical: 8,
    lineHeight: 22,
  },
  pasteBackHint: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
  },
});
