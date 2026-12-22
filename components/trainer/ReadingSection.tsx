import { theme } from "@/styles/Theme";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { buildGlossaryLookup, normalizeText } from "./trainerCore";
import {
  pauseSpeech,
  resumeSpeech,
  speakText,
  stopSpeech,
  SUPPORTS_SPEECH_PAUSE,
} from "./trainerSpeech";
import { ReadingModule, TrainerLanguage } from "./trainerTypes";

interface ReadingSectionProps {
  title: string;
  module: ReadingModule;
  targetLang: TrainerLanguage;
  glossary: Record<string, string>;
}

export function ReadingSection({
  title,
  module,
  targetLang,
  glossary,
}: ReadingSectionProps) {
  const { t } = useTranslation();
  const [rate, setRate] = useState<number>(1.0);
  const [audioFirst, setAudioFirst] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [selectedTip, setSelectedTip] = useState<string | null>(null);

  const glossaryLookup = useMemo(
    () => buildGlossaryLookup(glossary, targetLang),
    [glossary, targetLang],
  );

  const glossaryEntries = useMemo(() => Object.entries(glossary), [glossary]);

  const handlePlay = (text: string) => {
    setIsPaused(false);
    speakText(text, targetLang, rate, {
      onDone: () => setIsPaused(false),
      onStopped: () => setIsPaused(false),
    });
  };

  const handleStop = () => {
    stopSpeech();
    setIsPaused(false);
  };

  const handleTogglePause = () => {
    if (isPaused) {
      resumeSpeech();
      setIsPaused(false);
    } else {
      pauseSpeech();
      setIsPaused(true);
    }
  };

  const handleWordPress = (word: string) => {
    const meaning = glossaryLookup[normalizeText(word)];
    setSelectedTip(
      `${word} → ${meaning || t("practice.runner.notInGlossary")}`,
    );
  };

  return (
    <View style={styles.sectionCard}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {module.instruction ? (
        <Text style={styles.subtitle}>{module.instruction}</Text>
      ) : null}

      {/* Audio playback toolbar */}
      <View style={styles.controlsRow}>
        <Pressable
          style={[styles.btn, styles.btnPrimary]}
          onPress={() => handlePlay(module.items.join(" "))}
        >
          <Text style={styles.btnPrimaryText}>
            {t("practice.runner.playAll")}
          </Text>
        </Pressable>

        {SUPPORTS_SPEECH_PAUSE && (
          <Pressable style={styles.btn} onPress={handleTogglePause}>
            <Text style={styles.btnText}>
              {isPaused
                ? t("practice.runner.resume")
                : t("practice.runner.pause")}
            </Text>
          </Pressable>
        )}

        <Pressable style={styles.btn} onPress={handleStop}>
          <Text style={styles.btnText}>{t("practice.runner.stop")}</Text>
        </Pressable>
      </View>

      {/* Speed & audio-first toggles */}
      <View style={styles.controlsRow}>
        <Pressable
          style={[styles.chip, rate === 1.0 && styles.chipActive]}
          onPress={() => setRate(1.0)}
        >
          <Text
            style={[styles.chipText, rate === 1.0 && styles.chipTextActive]}
          >
            {t("practice.runner.speedNormal")}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.chip, rate === 0.65 && styles.chipActive]}
          onPress={() => setRate(0.65)}
        >
          <Text
            style={[styles.chipText, rate === 0.65 && styles.chipTextActive]}
          >
            {t("practice.runner.speedSlow")}
          </Text>
        </Pressable>

        <Pressable
          style={[styles.chip, audioFirst && styles.chipActive]}
          onPress={() => setAudioFirst((prev) => !prev)}
        >
          <Text
            style={[styles.chipText, audioFirst && styles.chipTextActive]}
          >
            {t("practice.runner.audioFirst")}
          </Text>
        </Pressable>
      </View>

      {/* Paragraphs */}
      {module.items.map((paragraph, pIdx) => {
        const words = paragraph.trim().split(/\s+/).filter(Boolean);
        return (
          <View key={pIdx} style={styles.paragraphBlock}>
            {audioFirst ? (
              <View style={styles.hiddenTextBox}>
                <Text style={styles.hiddenTextLabel}>
                  {t("practice.runner.textHidden")}
                </Text>
              </View>
            ) : (
              <Text style={styles.paragraphText}>
                {words.map((word, wIdx) => (
                  <Text
                    key={`${pIdx}-${wIdx}`}
                    onPress={() => handleWordPress(word)}
                  >
                    {word}{" "}
                  </Text>
                ))}
              </Text>
            )}

            <Pressable
              style={styles.smallAudioBtn}
              onPress={() => handlePlay(paragraph)}
            >
              <Text style={styles.smallAudioText}>
                🔊 {t("practice.runner.paragraph")} {pIdx + 1}
              </Text>
            </Pressable>
          </View>
        );
      })}

      {/* Word translation tip */}
      {!audioFirst && (
        <View style={styles.tipBox}>
          <Text style={styles.tipText}>
            {selectedTip ?? t("practice.runner.tapWordHint")}
          </Text>
        </View>
      )}

      {/* Glossary footer */}
      {glossaryEntries.length > 0 && (
        <View style={styles.glossaryBox}>
          <Text style={styles.glossaryTitle}>
            {t("practice.runner.glossary")}
          </Text>
          <Text style={styles.glossaryList}>
            {glossaryEntries.map(([k, v]) => `${k} (${v})`).join(" · ")}
          </Text>
        </View>
      )}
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
    marginBottom: 6,
  },
  subtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginBottom: 10,
  },
  controlsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 10,
  },
  btn: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.secondary,
  },
  btnPrimary: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  btnText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "600",
  },
  btnPrimaryText: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "700",
  },
  chip: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  chipTextActive: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
  },
  paragraphBlock: {
    marginBottom: 12,
  },
  paragraphText: {
    color: theme.colors.textPrimary,
    fontSize: 16,
    lineHeight: 26,
  },
  hiddenTextBox: {
    padding: 14,
    borderRadius: 8,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  hiddenTextLabel: {
    color: theme.colors.textSecondary,
    fontStyle: "italic",
    fontSize: 13,
  },
  smallAudioBtn: {
    alignSelf: "flex-start",
    marginTop: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: theme.colors.secondary,
  },
  smallAudioText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  tipBox: {
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.primary,
    backgroundColor: theme.colors.background,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 6,
    marginTop: 4,
  },
  tipText: {
    color: theme.colors.textPrimary,
    fontSize: 14,
  },
  glossaryBox: {
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    marginTop: 12,
    paddingTop: 10,
  },
  glossaryTitle: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
    fontSize: 13,
    marginBottom: 4,
  },
  glossaryList: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
});
