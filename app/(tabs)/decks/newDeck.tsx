import { csvToDeck, stripCodeFences } from "@/components/csv/Csvtodeck";
import { useAlert } from "@/components/shared/alerts/AlertProvider";
import CustomButton from "@/components/shared/utils/CustomButton";
import QuickForm from "@/components/shared/utils/QuickForm";
import ScanQR from "@/components/shared/utils/ScanQR";
import { globalStyles } from "@/styles/Styles";
import { textStyles } from "@/styles/Texts";
import * as DocumentPicker from "expo-document-picker";
import { useRouter } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";

type ImportMode = "menu" | "scanning" | "form";

export default function NewDeckScreen() {
  const [qr, setQr] = useState<string | null>(null);
  const [flag, setFlag] = useState<boolean>(false);
  const [mode, setMode] = useState<ImportMode>("menu");

  const { t } = useTranslation();
  const router = useRouter();
  const showAlert = useAlert();

  const createDeck = (data: string[]) => {
    if (qr != null) {
      csvToDeck(qr, data[0]);
      setFlag(true);
    }
  };

  const createDeckWithTitleDefault = async (title: string, csv: string) => {
    setQr(csv);
    const confirm = await showAlert(`${t("newDeck.createDeck")} ${title}`);
    if (confirm) {
      csvToDeck(csv, title);
      setFlag(true);
      setMode("form"); // muestra la vista de "deck creado"
    } else {
      cleanVars(); // vuelve al menú inicial
    }
  };

  const cancelDeck = async () => {
    await showAlert(`${t("newDeck.askCancelDeck")}`);
    setFlag(true);
  };

  const cleanVars = () => {
    setQr(null);
    setFlag(false);
    setMode("menu");
  };

  // Generic CSV parsing used by QR and CSV file import
  const readQR = (text: string) => {
    const trimmedText = stripCodeFences(text);
    if (!trimmedText) return;

    const firstColumn = trimmedText.indexOf("\n");

    const firstLine =
      firstColumn !== -1 ? trimmedText.substring(0, firstColumn) : trimmedText;
    const restLines =
      firstColumn !== -1 ? trimmedText.substring(firstColumn + 1) : "";

    if (firstLine.split(",")[0]?.trim().toLowerCase() === "title") {
      createDeckWithTitleDefault(firstLine.split(",")[1]?.trim() ?? "", restLines);
    } else {
      setQr(trimmedText);
      setMode("form");
    }
  };

  const readCsv = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "text/comma-separated-values", "text/plain"],
      copyToCacheDirectory: true,
    });

    if (result.canceled) return;

    const { uri } = result.assets[0];
    const response = await fetch(uri);
    const csvContent = await response.text();

    readQR(csvContent);
  };

  const handleScanQR = () => {
    setMode("scanning");
  };

  // --- Initial screen: pick import/creation method ---
  if (mode === "menu") {
    return (
      <View style={[globalStyles.container, globalStyles.centerContent]}>
        <CustomButton
          text={t("newDeck.generateWithAI")}
          onPress={() => router.push("/decks/aiDeck")}
        />
        <CustomButton text={t("newDeck.scanQR")} onPress={handleScanQR} />
        <CustomButton text={t("newDeck.readCsv")} onPress={readCsv} />
      </View>
    );
  }

  // --- QR Scanner ---
  if (mode === "scanning") {
    return (
      <View style={globalStyles.container}>
        <View style={globalStyles.flex1}>
          <ScanQR onScan={readQR} t={t} />
        </View>
        <CustomButton text={t("general.back")} onPress={cleanVars} />
      </View>
    );
  }

  // --- Form / Result after QR, CSV, or AI ---
  return (
    <View style={globalStyles.container}>
      {!flag ? (
        <QuickForm
          fields={["nameDeck"]}
          title={t("newDeck.form.title")}
          onSubmit={createDeck}
          onCancel={cancelDeck}
          t={t}
        />
      ) : (
        <View>
          <Text style={textStyles.textPrimaryXL}>
            {t("newDeck.deckCreated")}
          </Text>
          <CustomButton text={t("newDeck.newDeck")} onPress={cleanVars} />
        </View>
      )}
    </View>
  );
}
