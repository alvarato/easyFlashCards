import { BookContent } from "@/components/db/booksDB";

export type ParseResult =
  | { ok: true; content: BookContent; missingWords: string[] }
  | { ok: false; error: string };

// Same normalization the reader uses to look words up
export function normalizeKey(text: string): string {
  return (text || "")
    .replace(/[.,!?;:()"„“”»«…]+/g, "")
    .trim()
    .toLowerCase();
}

export function parseBookJson(raw: string): ParseResult {
  // Ignore any text or ``` fences before/after the JSON
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end <= start) {
    return { ok: false, error: "No se encontró ningún JSON en el texto pegado." };
  }

  let data: any;
  try {
    data = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return {
      ok: false,
      error:
        "El JSON está cortado o mal copiado. Vuelve a copiar la respuesta completa de la IA.",
    };
  }

  if (typeof data.titulo !== "string" || !data.titulo.trim()) {
    return { ok: false, error: "Falta el título de la historia." };
  }
  if (!Array.isArray(data.parrafos) || data.parrafos.length === 0) {
    return { ok: false, error: "La historia no tiene párrafos." };
  }
  const badParagraph = data.parrafos.findIndex(
    (p: any) => typeof p?.de !== "string" || typeof p?.es !== "string",
  );
  if (badParagraph !== -1) {
    return {
      ok: false,
      error: `El párrafo ${badParagraph + 1} no tiene texto en alemán o en español.`,
    };
  }
  if (typeof data.vocabulario !== "object" || data.vocabulario === null) {
    return { ok: false, error: "Falta el vocabulario." };
  }

  // Words used in the text with no vocabulary entry (the story is still saved)
  const used = new Set<string>(
    data.parrafos.flatMap((p: any) =>
      p.de.split(/\s+/).map(normalizeKey).filter(Boolean),
    ),
  );
  const missingWords = [...used].filter((w) => !data.vocabulario[w]);

  return { ok: true, content: data as BookContent, missingWords };
}