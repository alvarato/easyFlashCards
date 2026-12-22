import { theme } from "@/styles/Theme";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { speakText } from "./trainerSpeech";
import { TrainerLanguage, VocabularyModule } from "./trainerTypes";

interface VocabularySectionProps {
  title: string;
  module: VocabularyModule;
  targetLang: TrainerLanguage;
}

export function VocabularySection({
  title,
  module,
  targetLang,
}: VocabularySectionProps) {
  const { t } = useTranslation();
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  const toggleCard = (idx: number) => {
    setFlipped((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <Text style={styles.subtitle}>
        {module.instruction || t("practice.runner.flipHint")}
      </Text>

      <View style={styles.grid}>
        {module.items.map((item, idx) => {
          const isFlipped = !!flipped[idx];
          return (
            <Pressable
              key={idx}
              style={styles.card}
              onPress={() => toggleCard(idx)}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.term}>{item.term}</Text>
                <Pressable
                  hitSlop={8}
                  style={styles.audioBtn}
                  onPress={() => speakText(item.term, targetLang, 1.0)}
                >
                  <Text style={styles.audioIcon}>🔊</Text>
                </Pressable>
              </View>

              {isFlipped && (
                <View style={styles.backBox}>
                  <Text style={styles.translation}>{item.translation}</Text>
                  {item.extra ? (
                    <Text style={styles.extra}>{item.extra}</Text>
                  ) : null}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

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
    marginBottom: 10,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  card: {
    width: "48%",
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    padding: 10,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 6,
  },
  term: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
    fontSize: 15,
    flex: 1,
  },
  audioBtn: {
    paddingHorizontal: 4,
  },
  audioIcon: {
    fontSize: 14,
  },
  backBox: {
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  translation: {
    color: theme.colors.primary,
    fontSize: 14,
    fontWeight: "600",
  },
  extra: {
    color: theme.colors.textSecondary,
    fontStyle: "italic",
    fontSize: 12,
    marginTop: 2,
  },
});
