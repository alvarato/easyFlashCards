import {
  clearTrainerHistory,
  getTopTrainerErrors,
  getTrainerProgress,
} from "@/components/db/trainerDB";
import { useAlert } from "@/components/shared/alerts/AlertProvider";
import CustomButton from "@/components/shared/utils/CustomButton";
import { TRAINER_LANGUAGES } from "@/components/trainer/trainerLangs";
import {
  TrainerErrorRecord,
  TrainerLanguage,
  TrainerProgressRecord,
} from "@/components/trainer/trainerTypes";
import { globalStyles } from "@/styles/Styles";
import { theme } from "@/styles/Theme";
import * as Clipboard from "expo-clipboard";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";

type LanguageStats = {
  code: TrainerLanguage;
  label: string;
  progress: TrainerProgressRecord[];
  errors: TrainerErrorRecord[];
};

export default function PracticeStatsScreen() {
  const { t } = useTranslation();
  const showAlert = useAlert();
  const [statsByLang, setStatsByLang] = useState<LanguageStats[]>([]);

  const loadStats = useCallback(() => {
    const list: LanguageStats[] = [];
    for (const lang of TRAINER_LANGUAGES) {
      const progress = getTrainerProgress(lang.value, 10);
      const errors = getTopTrainerErrors(lang.value, 15);
      if (progress.length > 0 || errors.length > 0) {
        list.push({
          code: lang.value,
          label: lang.label,
          progress,
          errors,
        });
      }
    }
    setStatsByLang(list);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadStats();
    }, [loadStats]),
  );

  const handleCopyErrors = async (entry: LanguageStats) => {
    const summary =
      `${t("practice.stats.errorSummaryHeader")} (${entry.label})\n` +
      entry.errors
        .map(
          (e) =>
            `- (${e.count}×) [${e.section || "general"}] ${e.question} → ${e.solution}${e.rule ? ` (${e.rule})` : ""}`,
        )
        .join("\n");
    await Clipboard.setStringAsync(summary);
    Alert.alert(t("practice.stats.errorsCopied"));
  };

  const handleClear = async (entry: LanguageStats) => {
    const confirm = await showAlert(
      t("practice.stats.confirmClear", { lang: entry.label }),
    );
    if (!confirm) return;
    clearTrainerHistory(entry.code);
    loadStats();
  };

  return (
    <View style={globalStyles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {statsByLang.length === 0 ? (
          <Text style={styles.emptyText}>{t("practice.stats.noData")}</Text>
        ) : (
          statsByLang.map((entry) => (
            <View key={entry.code} style={styles.card}>
              <Text style={styles.langTitle}>
                {entry.label} ·{" "}
                {t("practice.stats.sessionsCount", {
                  count: entry.progress.length,
                })}
              </Text>

              {entry.progress.length > 0 && (
                <View style={styles.block}>
                  {entry.progress.slice(0, 5).map((p) => {
                    const pct =
                      p.total > 0 ? Math.round((100 * p.score) / p.total) : 0;
                    return (
                      <Text key={p.id} style={styles.rowText}>
                        • {p.topic} — {p.score}/{p.total} ({pct}%)
                      </Text>
                    );
                  })}
                </View>
              )}

              <Text style={styles.subTitle}>
                {t("practice.stats.recurringErrors")}
              </Text>
              {entry.errors.length === 0 ? (
                <Text style={styles.mutedText}>—</Text>
              ) : (
                <View style={styles.block}>
                  {entry.errors.slice(0, 8).map((err) => (
                    <Text key={err.id} style={styles.rowText}>
                      ({err.count}×) {err.question} → {err.solution}
                    </Text>
                  ))}
                </View>
              )}

              {entry.errors.length > 0 && (
                <CustomButton
                  text={t("practice.stats.copyErrors")}
                  onPress={() => handleCopyErrors(entry)}
                />
              )}
              <CustomButton
                text={t("practice.stats.clearHistory")}
                onPress={() => handleClear(entry)}
                colorDanger
              />
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  emptyText: {
    color: theme.colors.textSecondary,
    fontSize: 15,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  langTitle: {
    color: theme.colors.primary,
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 8,
  },
  subTitle: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 8,
    marginBottom: 4,
  },
  block: {
    gap: 4,
    marginBottom: 6,
  },
  rowText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  mutedText: {
    color: theme.colors.textSecondary,
    marginBottom: 6,
  },
});
