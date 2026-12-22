import { theme } from "@/styles/Theme";
import { Stack } from "expo-router";
import { useTranslation } from "react-i18next";

export default function PracticeLayout() {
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
      <Stack.Screen name="index" options={{ title: t("practice.navigation") }} />
      <Stack.Screen
        name="newSession"
        options={{ title: t("practice.newSession.navigation") }}
      />
      <Stack.Screen
        name="stats"
        options={{ title: t("practice.stats.navigation") }}
      />
    </Stack>
  );
}
