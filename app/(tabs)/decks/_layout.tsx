import { theme } from "@/styles/Theme";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

export default function MazosLayout() {
  const { t } = useTranslation();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.background },
        headerShadowVisible: false,
        headerTintColor: theme.colors.textSecondary,
        headerTitleStyle: { color: theme.colors.textSecondary },
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: t("home.navigation") }} />
      <Stack.Screen name="newDeck" options={{ title: t("newDeck.navigation") }} />
      <Stack.Screen name="aiDeck" options={{ title: t("newDeck.generateWithAI") }} />
    </Stack>
  );
}