import { OptionSelect } from "@/components/Clases";
import { csvToDeck, parseCSV, ParsedCSV } from "@/components/csv/Csvtodeck";
import { getAiConfig, saveAiConfig } from "@/components/db/aiConfigDB";
import {
  buildDeckPrompt,
  DECK_AMOUNTS,
  DECK_LANGUAGES,
  DECK_LEVELS,
  DeckAmount,
  DeckLanguage,
  DeckLevel,
  DeckPromptOptions,
  DEFAULT_DECK_PROMPT_OPTIONS,
  PARENTHESES_MODES,
  ParenthesesMode,
} from "@/components/decks/deckPrompt";
import CustomButton from "@/components/shared/utils/CustomButton";
import CustomSelect from "@/components/shared/utils/CustomSelect";
import { OptionRow } from "@/components/shared/utils/OptionRow";
import { copyPromptAndOpenAi } from "@/components/shared/utils/aiProvider";
import { globalStyles } from "@/styles/Styles";
import { theme } from "@/styles/Theme";
import * as Clipboard from "expo-clipboard";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

const LANGUAGE_OPTIONS: OptionSelect[] = DECK_LANGUAGES.map((lang) => ({
  label: lang.label,
  value: lang.value,
}));

interface DeckPromptGeneratorProps {
  onDeckCreated: () => void;
  onNeedsTitle: (csvText: string) => void;
}

export function DeckPromptGenerator({
  onDeckCreated,
  onNeedsTitle,
}: DeckPromptGeneratorProps) {
  const { t } = useTranslation();
  const [options, setOptions] = useState<DeckPromptOptions>(() => ({
    ...getAiConfig("deck", DEFAULT_DECK_PROMPT_OPTIONS),
    topic: "",
  }));
  const [pastedCsv, setPastedCsv] = useState("");
  const [preview, setPreview] = useState<ParsedCSV | null>(null);

  const setOption = <K extends keyof DeckPromptOptions>(
    key: K,
    value: DeckPromptOptions[K],
  ) => {
    const next = { ...options, [key]: value };
    setOptions(next);
    if (key !== "topic") {
      saveAiConfig("deck", { ...next, topic: "" });
    }
  };

  // Swap languages automatically if the user picks the same one on both sides
  const handleLanguageChange = (
    key: "frontLang" | "backLang",
    value: string | number,
  ) => {
    const lang = value as DeckLanguage;
    const otherKey = key === "frontLang" ? "backLang" : "frontLang";
    const next =
      options[otherKey] === lang
        ? { ...options, [key]: lang, [otherKey]: options[key] }
        : { ...options, [key]: lang };
    setOptions(next);
    saveAiConfig("deck", { ...next, topic: "" });
  };

  const handleCopyPrompt = async () => {
    const result = await copyPromptAndOpenAi(buildDeckPrompt(options));
    if (result === "copied") {
      Alert.alert(t("newDeck.ai.promptCopied"));
    }
  };

  const handlePaste = async () => {
    const text = await Clipboard.getStringAsync();
    if (!text.trim()) {
      Alert.alert(t("newDeck.ai.invalidCsv"));
      return;
    }

    const parsed = parseCSV(text);
    if (parsed.rows.length === 0) {
      Alert.alert(t("newDeck.ai.invalidCsv"));
      return;
    }

    setPastedCsv(text);
    setPreview(parsed);
  };

  const handleClearPasted = () => {
    setPastedCsv("");
    setPreview(null);
  };

  const handleSave = () => {
    if (!pastedCsv || !preview || preview.rows.length === 0) {
      Alert.alert(t("newDeck.ai.invalidCsv"));
      return;
    }

    if (preview.detectedTitle) {
      csvToDeck(pastedCsv);
      onDeckCreated();
    } else {
      onNeedsTitle(pastedCsv);
    }
  };

  return (
    <View style={globalStyles.container}>
      <ScrollView keyboardShouldPersistTaps="handled">
        {/* Step 1: configure options and copy prompt */}
        <Text style={styles.stepTitle}>{t("newDeck.ai.step1")}</Text>

        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>{t("newDeck.ai.frontLang")}</Text>
          <CustomSelect
            text={t("newDeck.ai.frontLang")}
            value={options.frontLang}
            setValue={(v) => handleLanguageChange("frontLang", v)}
            options={LANGUAGE_OPTIONS}
          />
        </View>

        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>{t("newDeck.ai.backLang")}</Text>
          <CustomSelect
            text={t("newDeck.ai.backLang")}
            value={options.backLang}
            setValue={(v) => handleLanguageChange("backLang", v)}
            options={LANGUAGE_OPTIONS}
          />
        </View>

        <OptionRow<DeckLevel>
          label={t("newDeck.ai.optionLevel")}
          options={DECK_LEVELS}
          value={options.level}
          onChange={(v) => setOption("level", v)}
          getLabel={(v) => v}
        />

        <OptionRow<DeckAmount>
          label={t("newDeck.ai.optionAmount")}
          options={DECK_AMOUNTS}
          value={options.amount}
          onChange={(v) => setOption("amount", v)}
          getLabel={(v) =>
            v === "auto" ? t("newDeck.ai.amountAuto") : v
          }
        />

        <OptionRow<ParenthesesMode>
          label={t("newDeck.ai.optionParentheses")}
          helperText={t("newDeck.ai.optionParenthesesHint")}
          options={PARENTHESES_MODES}
          value={options.parenthesesMode}
          onChange={(v) => setOption("parenthesesMode", v)}
          getLabel={(v) => t(`newDeck.ai.parentheses.${v}`)}
        />

        {options.parenthesesMode === "custom" && (
          <TextInput
            style={styles.input}
            value={options.customParentheses}
            onChangeText={(v) => setOption("customParentheses", v)}
            placeholder={t("newDeck.ai.customParenthesesPlaceholder")}
            placeholderTextColor={theme.colors.textSecondary}
          />
        )}

        <TextInput
          style={styles.input}
          value={options.topic}
          onChangeText={(v) => setOption("topic", v)}
          placeholder={t("newDeck.ai.topicPlaceholder")}
          placeholderTextColor={theme.colors.textSecondary}
        />

        <CustomButton
          text={t("newDeck.ai.copyPrompt")}
          onPress={handleCopyPrompt}
        />

        {/* Step 2: paste AI response and save deck */}
        <Text style={[styles.stepTitle, styles.step2Title]}>
          {t("newDeck.ai.step2")}
        </Text>

        {preview ? (
          <View>
            <View style={styles.previewBox}>
              {preview.detectedTitle && (
                <Text style={styles.previewTitle}>{preview.detectedTitle}</Text>
              )}
              <Text style={styles.previewCount}>
                {t("newDeck.ai.cardsDetected", { count: preview.rows.length })}
              </Text>
            </View>
            <CustomButton text={t("newDeck.ai.save")} onPress={handleSave} />
            <CustomButton
              text={t("newDeck.ai.pasteAgain")}
              onPress={handleClearPasted}
              secondary
            />
          </View>
        ) : (
          <CustomButton text={t("newDeck.ai.paste")} onPress={handlePaste} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  stepTitle: {
    color: theme.colors.textSecondary,
    marginBottom: 12,
    fontWeight: "600",
  },
  step2Title: {
    marginTop: 20,
    marginBottom: 8,
  },
  fieldBlock: {
    marginBottom: 14,
  },
  fieldLabel: {
    color: theme.colors.textSecondary,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.textSecondary,
    borderRadius: 12,
    padding: 12,
    color: theme.colors.textSecondary,
    marginBottom: 12,
  },
  previewBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
    marginBottom: 10,
  },
  previewTitle: {
    color: theme.colors.textPrimary,
    fontWeight: "700",
    fontSize: 16,
    marginBottom: 4,
  },
  previewCount: {
    color: theme.colors.textSecondary,
  },
});
