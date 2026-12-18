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
      <Stack.Screen name="index" options={{ title: t("books.navigation") }} />
      <Stack.Screen name="newBook" options={{ title: t("books.newBook.navigation") }} />
    </Stack>
  );
}