import { OptionSelect } from "@/components/Clases";
import { getAiConfig, saveAiConfig } from "@/components/db/aiConfigDB";
import {
  createTrainerSession,
  getLastTrainerProgress,
  getTopTrainerErrors,
} from "@/components/db/trainerDB";
import CustomButton from "@/components/shared/utils/CustomButton";
import CustomSelect from "@/components/shared/utils/CustomSelect";
import { OptionRow } from "@/components/shared/utils/OptionRow";
import { copyPromptAndOpenAi } from "@/components/shared/utils/aiProvider";
import { parseTrainerSessionJson } from "@/components/trainer/trainerCore";
import {
  TRAINER_LANG_CONFIG,
  TRAINER_LANGUAGES,
} from "@/components/trainer/trainerLangs";
import { buildTrainerPrompt } from "@/components/trainer/trainerPrompt";
import {
  DEFAULT_TRAINER_LANGUAGE_PAIR,
  DEFAULT_TRAINER_PROFILE,
  TRAINER_LEVELS,
  TrainerLanguage,
  TrainerLanguagePair,
  TrainerLevel,
  TrainerProfileConfig,
  TrainerSessionContent,
} from "@/components/trainer/trainerTypes";
import { globalStyles } from "@/styles/Styles";
import { theme } from "@/styles/Theme";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const LANGUAGE_OPTIONS: OptionSelect[] = TRAINER_LANGUAGES.map((lang) => ({
  label: lang.label,
  value: lang.value,
}));

function profileBlockKey(lang: TrainerLanguage): string {
  return `trainer_${lang}`;
}

export default function NewPracticeSessionScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const [langs, setLangs] = useState<TrainerLanguagePair>(() =>
    getAiConfig("trainer_langs", DEFAULT_TRAINER_LANGUAGE_PAIR),
  );
  const [profile, setProfile] = useState<TrainerProfileConfig>(() =>
    getAiConfig(
      profileBlockKey(
        getAiConfig("trainer_langs", DEFAULT_TRAINER_LANGUAGE_PAIR).targetLang,
      ),
      DEFAULT_TRAINER_PROFILE,
    ),
  );
  const [topic, setTopic] = useState("");
  const [grammarFocus, setGrammarFocus] = useState("");
  const [profileExpanded, setProfileExpanded] = useState(false);

  const [parsedSession, setParsedSession] =
    useState<TrainerSessionContent | null>(null);
  const [parseWarnings, setParseWarnings] = useState<string[]>([]);

  const recentErrors = getTopTrainerErrors(langs.targetLang, 10);
  const lastProgress = getLastTrainerProgress(langs.targetLang);

  const handleLanguageChange = (
    key: "targetLang" | "nativeLang",
    value: string | number,
  ) => {
    const selected = value as TrainerLanguage;
    const otherKey = key === "targetLang" ? "nativeLang" : "targetLang";
    const nextLangs: TrainerLanguagePair =
      langs[otherKey] === selected
        ? { ...langs, [key]: selected, [otherKey]: langs[key] }
        : { ...langs, [key]: selected };

    setLangs(nextLangs);
    saveAiConfig("trainer_langs", nextLangs);

    // Load the saved learner profile for the newly active target language
    if (nextLangs.targetLang !== langs.targetLang) {
      setProfile(
        getAiConfig(
          profileBlockKey(nextLangs.targetLang),
          DEFAULT_TRAINER_PROFILE,
        ),
      );
    }
  };

  const updateProfile = <K extends keyof TrainerProfileConfig>(
    key: K,
    value: TrainerProfileConfig[K],
  ) => {
    const nextProfile = { ...profile, [key]: value };
    setProfile(nextProfile);
    saveAiConfig(profileBlockKey(langs.targetLang), nextProfile);
  };

  const handleCopyPrompt = async () => {
    const prompt = buildTrainerPrompt({
      targetLang: langs.targetLang,
      nativeLang: langs.nativeLang,
      profile,
      topic,
      grammarFocus,
      recentErrors,
      lastProgress,
    });
    const result = await copyPromptAndOpenAi(prompt);
    if (result === "copied") {
      Alert.alert(t("practice.newSession.promptCopied"));
    }
  };

  const processRawJson = (rawText: string) => {
    const result = parseTrainerSessionJson(
      rawText,
      langs.targetLang,
      langs.nativeLang,
    );
    if (!result.ok) {
      Alert.alert(
        t("practice.newSession.invalidJson"),
        result.errors.slice(0, 5).join("\n"),
      );
      setParsedSession(null);
      setParseWarnings([]);
      return;
    }

    setParsedSession(result.content);
    setParseWarnings(result.warnings);
  };

  const handlePaste = async () => {
    const text = await Clipboard.getStringAsync();
    if (!text.trim()) {
      Alert.alert(t("practice.newSession.invalidJson"));
      return;
    }
    processRawJson(text);
  };

  const handleUploadFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/json", "text/plain"],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    const { uri } = result.assets[0];
    const response = await fetch(uri);
    const content = await response.text();
    processRawJson(content);
  };

  const handleSave = () => {
    if (!parsedSession) return;
    createTrainerSession(parsedSession);
    if (parseWarnings.length > 0) {
      Alert.alert(
        t("practice.newSession.savedWithWarnings"),
        parseWarnings.slice(0, 5).join("\n"),
      );
    }
    router.back();
  };

  const targetCfg = TRAINER_LANG_CONFIG[langs.targetLang];

  return (
    <View style={globalStyles.container}>
      <ScrollView keyboardShouldPersistTaps="handled">
        {/* Step 1: configure options and copy prompt */}
        <Text style={styles.stepTitle}>{t("practice.newSession.step1")}</Text>

        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>
            {t("practice.newSession.targetLang")}
          </Text>
          <CustomSelect
            text={t("practice.newSession.targetLang")}
            value={langs.targetLang}
            setValue={(v) => handleLanguageChange("targetLang", v)}
            options={LANGUAGE_OPTIONS}
          />
        </View>

        <View style={styles.fieldBlock}>
          <Text style={styles.fieldLabel}>
            {t("practice.newSession.nativeLang")}
          </Text>
          <CustomSelect
            text={t("practice.newSession.nativeLang")}
            value={langs.nativeLang}
            setValue={(v) => handleLanguageChange("nativeLang", v)}
            options={LANGUAGE_OPTIONS}
          />
        </View>

        <OptionRow<TrainerLevel>
          label={t("practice.newSession.optionLevel")}
          options={TRAINER_LEVELS}
          value={profile.level}
          onChange={(v) => updateProfile("level", v)}
          getLabel={(v) => v}
        />

        <TextInput
          style={styles.input}
          value={topic}
          onChangeText={setTopic}
          placeholder={t("practice.newSession.topicPlaceholder")}
          placeholderTextColor={theme.colors.textSecondary}
        />

        <TextInput
          style={styles.input}
          value={grammarFocus}
          onChangeText={setGrammarFocus}
          placeholder={`${t("practice.newSession.grammarFocusPlaceholder")} (${targetCfg.grammarFocusExample})`}
          placeholderTextColor={theme.colors.textSecondary}
        />

        {/* Collapsible saved learner profile (per target language) */}
        <Pressable
          style={styles.profileHeader}
          onPress={() => setProfileExpanded((prev) => !prev)}
        >
          <Text style={styles.profileHeaderText}>
            {t("practice.newSession.profileTitle", { lang: targetCfg.label })}
          </Text>
          <Ionicons
            name={profileExpanded ? "chevron-up" : "chevron-down"}
            size={20}
            color={theme.colors.primary}
          />
        </Pressable>

        {profileExpanded && (
          <View style={styles.profileBox}>
            <Text style={styles.profileHint}>
              {t("practice.newSession.profileHint")}
            </Text>

            <Text style={styles.subLabel}>
              {t("practice.newSession.knownVocab")}
            </Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={profile.knownVocab}
              onChangeText={(v) => updateProfile("knownVocab", v)}
              placeholder={t("practice.newSession.knownVocabPlaceholder")}
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />

            <Text style={styles.subLabel}>
              {t("practice.newSession.newVocab")}
            </Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={profile.newVocab}
              onChangeText={(v) => updateProfile("newVocab", v)}
              placeholder={t("practice.newSession.newVocabPlaceholder")}
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />

            <Text style={styles.subLabel}>
              {t("practice.newSession.grammarTopics")}
            </Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={profile.grammarTopics}
              onChangeText={(v) => updateProfile("grammarTopics", v)}
              placeholder={t("practice.newSession.grammarTopicsPlaceholder")}
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />

            <Text style={styles.subLabel}>
              {t("practice.newSession.extraNotes")}
            </Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={profile.extraNotes}
              onChangeText={(v) => updateProfile("extraNotes", v)}
              placeholder={t("practice.newSession.extraNotesPlaceholder")}
              placeholderTextColor={theme.colors.textSecondary}
              multiline
            />
          </View>
        )}

        {/* Auto-injected context indicator */}
        <Text style={styles.contextSummary}>
          {t("practice.newSession.autoContext", {
            errors: recentErrors.length,
            lastScore:
              lastProgress && lastProgress.total > 0
                ? `${Math.round((100 * lastProgress.score) / lastProgress.total)}%`
                : "—",
          })}
        </Text>

        <CustomButton
          text={t("practice.newSession.copyPrompt")}
          onPress={handleCopyPrompt}
        />

        {/* Step 2: paste or upload AI response */}
        <Text style={[styles.stepTitle, styles.step2Title]}>
          {t("practice.newSession.step2")}
        </Text>

        {parsedSession ? (
          <View>
            <View style={styles.previewBox}>
              <Text style={styles.previewTitle}>{parsedSession.topic}</Text>
              <Text style={styles.previewMeta}>
                {t("practice.newSession.modulesDetected", {
                  count: parsedSession.modules.length,
                })}
              </Text>
            </View>
            <CustomButton
              text={t("practice.newSession.save")}
              onPress={handleSave}
            />
            <CustomButton
              text={t("practice.newSession.loadAnother")}
              onPress={() => {
                setParsedSession(null);
                setParseWarnings([]);
              }}
              secondary
            />
          </View>
        ) : (
          <View>
            <CustomButton
              text={t("practice.newSession.paste")}
              onPress={handlePaste}
            />
            <CustomButton
              text={t("practice.newSession.uploadJson")}
              onPress={handleUploadFile}
              secondary
            />
          </View>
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
  subLabel: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.textSecondary,
    borderRadius: 12,
    padding: 12,
    color: theme.colors.textSecondary,
    marginBottom: 12,
  },
  multilineInput: {
    minHeight: 72,
    textAlignVertical: "top",
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    marginBottom: 12,
  },
  profileHeaderText: {
    color: theme.colors.textPrimary,
    fontWeight: "600",
  },
  profileBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    marginBottom: 12,
  },
  profileHint: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginBottom: 10,
  },
  contextSummary: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    marginBottom: 8,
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
  previewMeta: {
    color: theme.colors.textSecondary,
  },
});
