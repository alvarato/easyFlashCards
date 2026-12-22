import { OptionSelect } from "@/components/Clases";
import {
  BookLanguage,
  BookLength,
  BookLevel,
  BookOptions,
  BookStyle,
  buildBookPrompt,
  DEFAULT_BOOK_OPTIONS,
  LANGUAGES,
  LENGTHS,
  LEVELS,
  STYLES,
} from "@/components/books/bookPrompt";
import { parseBookJson } from "@/components/books/bookValidation";
import { getAiConfig, saveAiConfig } from "@/components/db/aiConfigDB";
import { createBook } from "@/components/db/booksDB";
import CustomButton from "@/components/shared/utils/CustomButton";
import CustomSelect from "@/components/shared/utils/CustomSelect";
import { OptionRow } from "@/components/shared/utils/OptionRow";
import { copyPromptAndOpenAi } from "@/components/shared/utils/aiProvider";
import { globalStyles } from "@/styles/Styles";
import { theme } from "@/styles/Theme";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

const LANGUAGE_OPTIONS: OptionSelect[] = LANGUAGES.map((l) => ({
  label: l.label,
  value: l.value,
}));

export default function NewBookScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [options, setOptions] = useState<BookOptions>(() => ({
    ...getAiConfig("book", DEFAULT_BOOK_OPTIONS),
    topic: "",
  }));
  const [json, setJson] = useState("");

  const setOption = <K extends keyof BookOptions>(
    key: K,
    value: BookOptions[K],
  ) => {
    const next = { ...options, [key]: value };
    setOptions(next);
    if (key !== "topic") {
      saveAiConfig("book", { ...next, topic: "" });
    }
  };

  // Swap languages automatically if the user picks the same one on both sides
  const handleLanguage = (
    key: "targetLang" | "nativeLang",
    v: string | number,
  ) => {
    const lang = v as BookLanguage;
    const otherKey = key === "targetLang" ? "nativeLang" : "targetLang";
    const next =
      options[otherKey] === lang
        ? { ...options, [key]: lang, [otherKey]: options[key] }
        : { ...options, [key]: lang };
    setOptions(next);
    saveAiConfig("book", { ...next, topic: "" });
  };

  const inputStyle = {
    borderWidth: 1,
    borderColor: theme.colors.textSecondary,
    borderRadius: 12,
    padding: 12,
    color: theme.colors.textSecondary,
    marginBottom: 12,
  };

  const handleCopyPrompt = async () => {
    const result = await copyPromptAndOpenAi(buildBookPrompt(options));
    if (result === "copied") {
      Alert.alert(t("books.newBook.promptCopied"));
    }
  };

  const handlePaste = async () => {
    const text = await Clipboard.getStringAsync();
    if (text.trim()) setJson(text);
  };

  const handleSave = () => {
    const result = parseBookJson(json);
    if (!result.ok) {
      Alert.alert(t("books.newBook.invalidJson"), result.error);
      setJson("");
      return;
    }

    createBook(result.content);

    if (result.missingWords.length > 0) {
      Alert.alert(
        t("books.newBook.savedWithMissing"),
        `${result.missingWords.length}: ${result.missingWords.slice(0, 10).join(", ")}`,
      );
    }
    router.back();
  };

  return (
    <View style={globalStyles.container}>
      <ScrollView keyboardShouldPersistTaps="handled">
        {/* Step 1: options + copy prompt */}
        <Text
          style={{
            color: theme.colors.textSecondary,
            marginBottom: 12,
            fontWeight: "600",
          }}
        >
          {t("books.newBook.step1")}
        </Text>

        {/* Languages */}
        <View style={{ marginBottom: 14 }}>
          <Text style={{ color: theme.colors.textSecondary }}>
            {t("books.newBook.targetLang")}
          </Text>
          <CustomSelect
            text={t("books.newBook.targetLang")}
            value={options.targetLang}
            setValue={(v) => handleLanguage("targetLang", v)}
            options={LANGUAGE_OPTIONS}
          />
        </View>

        <View style={{ marginBottom: 14 }}>
          <Text style={{ color: theme.colors.textSecondary }}>
            {t("books.newBook.nativeLang")}
          </Text>
          <CustomSelect
            text={t("books.newBook.nativeLang")}
            value={options.nativeLang}
            setValue={(v) => handleLanguage("nativeLang", v)}
            options={LANGUAGE_OPTIONS}
          />
        </View>

        <OptionRow<BookLevel>
          label={t("books.newBook.optionLevel")}
          options={LEVELS}
          value={options.level}
          onChange={(v) => setOption("level", v)}
          getLabel={(v) => v}
        />

        <OptionRow<BookStyle>
          label={t("books.newBook.optionStyle")}
          options={STYLES}
          value={options.style}
          onChange={(v) => setOption("style", v)}
          getLabel={(v) => t(`books.newBook.style.${v}`)}
        />

        <OptionRow<BookLength>
          label={t("books.newBook.optionLength")}
          options={LENGTHS}
          value={options.length}
          onChange={(v) => setOption("length", v)}
          getLabel={(v) => t(`books.newBook.length.${v}`)}
        />

        <Pressable
          onPress={() => setOption("everyday", !options.everyday)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <Ionicons
            name={options.everyday ? "checkbox" : "square-outline"}
            size={24}
            color={theme.colors.primary}
          />
          <Text style={{ color: theme.colors.textSecondary, flex: 1 }}>
            {t("books.newBook.everydayVocab")}
          </Text>
        </Pressable>

        <TextInput
          style={inputStyle}
          value={options.topic}
          onChangeText={(v) => setOption("topic", v)}
          placeholder={t("books.newBook.topicPlaceholder")}
          placeholderTextColor={theme.colors.textSecondary}
        />

        <CustomButton
          text={t("books.newBook.copyPrompt")}
          onPress={handleCopyPrompt}
        />

        {/* Step 2: paste the AI response */}
        <Text
          style={{
            color: theme.colors.textSecondary,
            marginTop: 20,
            marginBottom: 8,
            fontWeight: "600",
          }}
        >
          {t("books.newBook.step2")}
        </Text>

        {json ? (
          <CustomButton text={t("books.newBook.save")} onPress={handleSave} />
        ) : (
          <CustomButton text={t("books.newBook.paste")} onPress={handlePaste} />
        )}
      </ScrollView>
    </View>
  );
}