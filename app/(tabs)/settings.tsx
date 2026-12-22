import AnimatedFeedback, {
  AnimatedFeedbackHandle,
} from "@/components/AnimatedFeedbackHandle";
import { OptionSelect } from "@/components/Clases";
import {
  getSettings,
  saveConfig,
  Settings,
} from "@/components/db/settingsDB";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import {
  AI_PROVIDER_URLS,
  AiProviderConfig,
  AiProviderId,
  getPreferredAiConfig,
  openConfiguredAi,
  resolveAiUrl,
  savePreferredAiConfig,
} from "@/components/shared/utils/aiProvider";
import CustomButton from "@/components/shared/utils/CustomButton";
import CustomListCheckBox from "@/components/shared/utils/CustomListCheckbox";
import CustomSelect from "@/components/shared/utils/CustomSelect";
import { globalStyles } from "@/styles/Styles";
import { textStyles } from "@/styles/Texts";
import { theme } from "@/styles/Theme";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

// Helper to filter only the boolean properties of Settings
const getCheckboxValues = (settings: Settings): Record<string, boolean> => {
  const result: Record<string, boolean> = {};

  (Object.keys(settings) as (keyof Settings)[]).forEach((key) => {
    if (typeof settings[key] === "boolean") {
      result[key] = settings[key] as boolean;
    }
  });

  return result;
};

export default function SettingsScreen() {
  const { t } = useTranslation();
  const feedbackRef = useRef<AnimatedFeedbackHandle>(null);

  const [settings, setSettings] = useState<Settings>(() => getSettings());
  const [aiConfig, setAiConfig] = useState<AiProviderConfig>(() =>
    getPreferredAiConfig(),
  );

  const handleChange = (key: string, newValue: boolean) => {
    const settingsKey = key as keyof Settings;

    setSettings((prev) => {
      const updated = { ...prev, [settingsKey]: newValue };

      saveConfig({
        random: updated.random,
        read: updated.read,
        advance: updated.advance,
      });
      feedbackRef.current?.success();

      return updated;
    });
  };

  const handleAiProviderChange = (value: string | number) => {
    const next: AiProviderConfig = {
      ...aiConfig,
      provider: value as AiProviderId,
    };
    setAiConfig(next);
    savePreferredAiConfig(next);
    feedbackRef.current?.success();
  };

  const handleCustomUrlChange = (url: string) => {
    const next: AiProviderConfig = { ...aiConfig, customUrl: url };
    setAiConfig(next);
    savePreferredAiConfig(next);
  };

  const handleTestAiLink = async () => {
    const opened = await openConfiguredAi(aiConfig);
    if (!opened) {
      Alert.alert(t("settings.ai.invalidUrl"));
    }
  };

  const aiOptions: OptionSelect[] = [
    { label: t("settings.ai.none"), value: "none" },
    ...(
      Object.entries(AI_PROVIDER_URLS) as [
        keyof typeof AI_PROVIDER_URLS,
        { label: string; url: string },
      ][]
    ).map(([value, info]) => ({ label: info.label, value })),
    { label: t("settings.ai.custom"), value: "custom" },
  ];

  const checkboxValues = getCheckboxValues(settings);
  const canTestLink = resolveAiUrl(aiConfig) !== null;

  return (
    <AnimatedFeedback ref={feedbackRef} style={globalStyles.container}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {settings && (
          <>
            <Text style={textStyles.textPrimaryL}>
              {t("settings.cards.title")}
            </Text>
            <CustomListCheckBox
              values={checkboxValues}
              onChange={handleChange}
              labels={{
                random: t("settings.cards.random"),
                read: t("settings.cards.read"),
                advance: t("settings.cards.advance"),
              }}
            />
          </>
        )}

        <Text style={textStyles.textPrimaryL}>{t("settings.languages")}</Text>
        <LanguageSwitcher />

        <View style={styles.section}>
          <Text style={textStyles.textPrimaryL}>{t("settings.ai.title")}</Text>
          <Text style={styles.hint}>{t("settings.ai.hint")}</Text>
          <CustomSelect
            text={t("settings.ai.title")}
            value={aiConfig.provider}
            setValue={handleAiProviderChange}
            options={aiOptions}
          />

          {aiConfig.provider === "custom" && (
            <TextInput
              style={styles.input}
              value={aiConfig.customUrl}
              onChangeText={handleCustomUrlChange}
              placeholder={t("settings.ai.customUrlPlaceholder")}
              placeholderTextColor={theme.colors.textSecondary}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          )}

          {canTestLink && (
            <CustomButton
              text={t("settings.ai.testLink")}
              onPress={handleTestAiLink}
              secondary
            />
          )}
        </View>
      </ScrollView>
    </AnimatedFeedback>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 24,
  },
  section: {
    marginTop: 16,
  },
  hint: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 4,
  },
  input: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: theme.colors.textSecondary,
    borderRadius: 12,
    padding: 12,
    color: theme.colors.textPrimary,
  },
});
