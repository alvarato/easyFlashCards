import { normalizeKey } from "@/components/books/bookValidation";
import {
  BookFull,
  getBookById,
  saveLastPage,
} from "@/components/db/booksDB";
import { globalStyles } from "@/styles/Styles";
import { theme } from "@/styles/Theme";
import { Stack, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const PARAGRAPHS_PER_PAGE = 4;

type ActiveWord = {
  key: string; // "paragraphIndex-wordIndex"
  text: string;
  sentence: string;
};

export default function BookReaderScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [book, setBook] = useState<BookFull | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState(0);
  const [showSpanish, setShowSpanish] = useState(false);
  const [active, setActive] = useState<ActiveWord | null>(null);

  useEffect(() => {
    const found = getBookById(Number(id));
    setBook(found);
    setPage(found?.lastPage ?? 0);
    setLoaded(true);
  }, [id]);

  const paragraphs = book?.content.parrafos ?? [];
  const totalPages = Math.max(
    1,
    Math.ceil(paragraphs.length / PARAGRAPHS_PER_PAGE),
  );
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * PARAGRAPHS_PER_PAGE;
  const pageParagraphs = paragraphs.slice(start, start + PARAGRAPHS_PER_PAGE);

  const goToPage = (newPage: number) => {
    if (!book || newPage < 0 || newPage >= totalPages) return;
    setActive(null);
    setPage(newPage);
    saveLastPage(book.id, newPage);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  // Same lookup as the original app: normalized key first, raw word second
  const lookup = (wordText: string) => {
    const vocab = book?.content.vocabulario ?? {};
    const entry = vocab[normalizeKey(wordText)] || vocab[wordText];
    if (Array.isArray(entry) && entry.length > 0) {
      const [base, ...translations] = entry;
      return { base: base || "", translations };
    }
    return { base: "", translations: [] as string[] };
  };

  const headerRight = () => (
    <Pressable onPress={() => setShowSpanish((v) => !v)} hitSlop={8}>
      <Text style={{ color: theme.colors.primary, fontWeight: "600" }}>
        {showSpanish
          ? t("books.reading.hideTranslation")
          : t("books.reading.showTranslation")}
      </Text>
    </Pressable>
  );

  const screenOptions = {
    headerShown: true,
    title: book?.content.titulo ?? "",
    headerStyle: { backgroundColor: theme.colors.background },
    headerShadowVisible: false,
    headerTintColor: theme.colors.textSecondary,
    headerTitleStyle: { color: theme.colors.textSecondary },
    headerRight: book ? headerRight : undefined,
  };

  if (loaded && !book) {
    return (
      <View style={globalStyles.container}>
        <Stack.Screen options={screenOptions} />
        <Text style={{ color: theme.colors.textSecondary }}>
          {t("books.reading.notFound")}
        </Text>
      </View>
    );
  }

  const info = active ? lookup(active.text) : null;

  return (
    <View style={globalStyles.container}>
      <Stack.Screen options={screenOptions} />

      {/* Texto: ocupa el espacio libre y es lo único que se desplaza */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 24 }}
        onScrollBeginDrag={() => setActive(null)}
      >
        {pageParagraphs.map((paragraph, pIndex) => {
          const words = paragraph.de.trim().split(/\s+/).filter(Boolean);
          return (
            <View key={`${safePage}-${pIndex}`} style={{ marginBottom: 20 }}>
              <Text
                style={{
                  fontSize: 20,
                  lineHeight: 34,
                  color: theme.colors.textSecondary,
                }}
              >
                {words.map((w, wIndex) => {
                  const key = `${pIndex}-${wIndex}`;
                  const isActive = active?.key === key;
                  return (
                    <Text
                      key={key}
                      onPress={() =>
                        setActive({ key, text: w, sentence: paragraph.es })
                      }
                      style={
                        isActive
                          ? { color: theme.colors.primary, fontWeight: "700" }
                          : undefined
                      }
                    >
                      {w}{" "}
                    </Text>
                  );
                })}
              </Text>

              {showSpanish && !!paragraph.es && (
                <Text
                  style={{
                    marginTop: 6,
                    fontSize: 16,
                    fontStyle: "italic",
                    color: theme.colors.primary,
                  }}
                >
                  {paragraph.es}
                </Text>
              )}
            </View>
          );
        })}
      </ScrollView>

      {/* Panel de la palabra: va encima de la paginación */}
      {active && info && (
        <View
          style={{
            padding: 16,
            backgroundColor: theme.colors.background,
            borderTopWidth: 1,
            borderTopColor: theme.colors.primary,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
            }}
          >
            <Text
              style={{
                flex: 1,
                fontSize: 22,
                fontWeight: "700",
                color: theme.colors.textSecondary,
              }}
            >
              {active.text}
              {info.base ? (
                <Text style={{ fontWeight: "400", color: theme.colors.primary }}>
                  {"  "}({info.base})
                </Text>
              ) : null}
            </Text>
            <Pressable onPress={() => setActive(null)} hitSlop={10}>
              <Text style={{ fontSize: 20, color: theme.colors.textSecondary }}>
                ✕
              </Text>
            </Pressable>
          </View>

          <Text
            style={{
              fontSize: 18,
              marginTop: 8,
              color: theme.colors.textSecondary,
            }}
          >
            {info.translations.length
              ? info.translations.join(" · ")
              : t("books.reading.notRegistered")}
          </Text>

          {!!active.sentence && (
            <Text
              style={{
                marginTop: 10,
                fontSize: 15,
                fontStyle: "italic",
                color: theme.colors.primary,
              }}
            >
              {active.sentence}
            </Text>
          )}
        </View>
      )}

      {/* Paginación fija al final */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: 8,
          paddingBottom: 8 + insets.bottom,
          borderTopWidth: 1,
          borderTopColor: theme.colors.primary,
          backgroundColor: theme.colors.background,
        }}
      >
        <Pressable
          onPress={() => goToPage(safePage - 1)}
          disabled={safePage <= 0}
          style={{ opacity: safePage <= 0 ? 0.3 : 1, padding: 10 }}
        >
          <Text style={{ color: theme.colors.primary, fontSize: 16 }}>
            {t("general.prev")}
          </Text>
        </Pressable>

        <Text style={{ color: theme.colors.textSecondary }}>
          {t("books.reading.page")} {safePage + 1} / {totalPages}
        </Text>

        <Pressable
          onPress={() => goToPage(safePage + 1)}
          disabled={safePage >= totalPages - 1}
          style={{
            opacity: safePage >= totalPages - 1 ? 0.3 : 1,
            padding: 10,
          }}
        >
          <Text style={{ color: theme.colors.primary, fontSize: 16 }}>
            {t("general.next")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}