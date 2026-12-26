import { theme } from "@/styles/Theme";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";

export const unstable_settings = {
  initialRouteName: "decks",
};

export default function TabLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        sceneStyle: {
          backgroundColor: theme.colors.background,
        },
        // 1. Estilos para la barra superior (Header)
        headerStyle: {
          backgroundColor: theme.colors.background, // Fondo del header
          shadowColor: "transparent", // Quita sombra/línea en iOS
          elevation: 0, // Quita sombra en Android
        },
        headerTintColor: theme.colors.textSecondary, // Color del texto del título
        headerTitleStyle: {
          color: theme.colors.textSecondary, // Asegura el color en el título
        },

        // 2. Estilos para la barra inferior (Tab Bar)
        tabBarStyle: {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.primary,
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textSecondary,
      }}
    >
      <Tabs.Screen
        name="decks"
        options={{
          title: t("home.navigation"),
          headerShown: false, // la cabecera la pone la pila de mazos
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "card" : "card-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="books"
        options={{
          title: t("books.navigation"),
          headerShown: false, // la cabecera la pone la pila de mazos
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "book" : "book-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="practice"
        options={{
          title: t("practice.navigation"),
          headerShown: false,
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "school" : "school-outline"}
              size={24}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("settings.navigation"),
          tabBarIcon: ({ color, focused }) => (
            <Ionicons
              name={focused ? "settings" : "settings-outline"}
              size={24}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
