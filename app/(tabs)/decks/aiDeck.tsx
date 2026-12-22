import { csvToDeck } from "@/components/csv/Csvtodeck";
import { DeckPromptGenerator } from "@/components/decks/DeckPromptGenerator";
import QuickForm from "@/components/shared/utils/QuickForm";
import { globalStyles } from "@/styles/Styles";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";

export default function AiDeckScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const [pendingCsv, setPendingCsv] = useState<string | null>(null);

  const finishAndGoHome = () => {
    Alert.alert(t("newDeck.deckCreated"));
    router.dismissAll();
  };

  const handleSubmitTitle = (data: string[]) => {
    if (!pendingCsv) return;
    csvToDeck(pendingCsv, data[0]);
    finishAndGoHome();
  };

  if (pendingCsv) {
    return (
      <View style={globalStyles.container}>
        <QuickForm
          fields={["nameDeck"]}
          title={t("newDeck.form.title")}
          onSubmit={handleSubmitTitle}
          onCancel={() => setPendingCsv(null)}
          t={t}
        />
      </View>
    );
  }

  return (
    <DeckPromptGenerator
      onDeckCreated={finishAndGoHome}
      onNeedsTitle={(csvText) => setPendingCsv(csvText)}
    />
  );
}
