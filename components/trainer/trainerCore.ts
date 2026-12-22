import { isTrainerLanguage, TRAINER_LANG_CONFIG } from "./trainerLangs";
import {
  GrammarItem,
  TRAINER_MODULE_TYPES,
  TRAINER_SCHEMA_VERSION,
  TrainerLanguage,
  TrainerModule,
  TrainerModuleType,
  TrainerSessionContent,
} from "./trainerTypes";

const PUNCTUATION_REGEX = /[.,!?¿¡;:"„“”«»()]/g;

export function normalizeText(text: string): string {
  return (text || "")
    .toLowerCase()
    .replace(PUNCTUATION_REGEX, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripPunctuation(text: string): string {
  return (text || "")
    .replace(PUNCTUATION_REGEX, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function matchesAccepted(
  solution: string,
  accepted: string[] | undefined,
  answer: string,
): boolean {
  const normalizedAnswer = normalizeText(answer);
  return [solution, ...(accepted ?? [])].some(
    (candidate) => normalizeText(candidate) === normalizedAnswer,
  );
}

export function matchesDictation(
  solution: string,
  answer: string,
  targetLang: TrainerLanguage,
): boolean {
  const cfg = TRAINER_LANG_CONFIG[targetLang];
  return cfg.caseSensitiveDictation
    ? stripPunctuation(answer) === stripPunctuation(solution)
    : normalizeText(answer) === normalizeText(solution);
}

export type DiagnosisResult =
  | { code: "wrong" }
  | { code: "order" }
  | { code: "noMatch" }
  | { code: "rule"; message: string };

export function diagnoseAnswer(
  answer: string,
  solution: string,
  targetLang: TrainerLanguage,
): DiagnosisResult {
  const normA = normalizeText(answer);
  const normS = normalizeText(solution);

  if (normA.split(" ").filter(Boolean).length < 2) {
    return { code: "wrong" };
  }

  if (normA.split(" ").sort().join(" ") === normS.split(" ").sort().join(" ")) {
    return { code: "order" };
  }

  const rules = TRAINER_LANG_CONFIG[targetLang].rules;
  for (const rule of rules) {
    const message = rule(normA, normS);
    if (message) {
      return { code: "rule", message };
    }
  }

  return { code: "noMatch" };
}

/**
 * Highlights mismatched words in dictation using [word] brackets.
 */
export function diffDictation(answer: string, solution: string): string {
  const aWords = stripPunctuation(answer).split(" ");
  const sWords = stripPunctuation(solution).split(" ");
  return sWords
    .map((word, index) => (aWords[index] === word ? word : `[${word}]`))
    .join(" ");
}

/**
 * Builds a case-insensitive glossary map that also matches nouns without leading articles.
 */
export function buildGlossaryLookup(
  glossary: Record<string, string> | undefined,
  targetLang: TrainerLanguage,
): Record<string, string> {
  const lookup: Record<string, string> = {};
  const articles = TRAINER_LANG_CONFIG[targetLang].articles;
  const articleRegex = articles.length
    ? new RegExp(`^(${articles.join("|")})\\s+`, "i")
    : null;

  for (const [key, translation] of Object.entries(glossary ?? {})) {
    const normalizedKey = normalizeText(key);
    if (!normalizedKey) continue;
    lookup[normalizedKey] = translation;
    if (articleRegex) {
      const bare = normalizedKey.replace(articleRegex, "").trim();
      if (bare) lookup[bare] = translation;
    }
  }

  return lookup;
}

// ---------------------------------------------
// Legacy Spanish-keyed HTML format migration + strict validation
// ---------------------------------------------

const LEGACY_TYPE_MAP: Record<string, TrainerModuleType> = {
  lectura: "reading",
  richtigFalsch: "trueFalse",
  preguntas: "questions",
  satzbau: "grammar",
  ordenar: "order",
  huecos: "gapFill",
  pasado: "transform",
  traducir: "translate",
  dictado: "dictation",
  vocabulario: "vocabulary",
};

const LEGACY_GRAMMAR_KIND_MAP: Record<string, GrammarItem["kind"]> = {
  elegir: "choose",
  clasificar: "classify",
  unir: "combine",
  corregir: "correct",
};

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function asString(value: unknown): string | undefined {
  return typeof value === "string" ? value : undefined;
}

function asStringArray(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  return value.every((x) => typeof x === "string") ? value : undefined;
}

function normalizeGrammarItem(raw: Record<string, unknown>): Record<string, unknown> {
  const rawKind = asString(raw.kind) ?? asString(raw.tipo) ?? "correct";
  const kind = LEGACY_GRAMMAR_KIND_MAP[rawKind] ?? rawKind;
  const rule = asString(raw.rule) ?? asString(raw.regla);
  const hint = asString(raw.hint) ?? asString(raw.pista);
  const accepted = asStringArray(raw.accepted) ?? asStringArray(raw.aceptadas);

  if (kind === "choose") {
    return {
      kind: "choose",
      prompt: asString(raw.prompt) ?? asString(raw.frase),
      options: asStringArray(raw.options) ?? asStringArray(raw.opciones),
      solution: asString(raw.solution) ?? asString(raw.solucion),
      rule,
      hint,
    };
  }
  if (kind === "classify") {
    return {
      kind: "classify",
      word: asString(raw.word) ?? asString(raw.palabra),
      category:
        typeof raw.category === "number"
          ? raw.category
          : typeof raw.categoria === "number"
            ? raw.categoria
            : undefined,
      rule,
      hint,
    };
  }
  if (kind === "combine") {
    return {
      kind: "combine",
      sentences: asStringArray(raw.sentences) ?? asStringArray(raw.frases),
      connector: asString(raw.connector) ?? asString(raw.conector),
      solution: asString(raw.solution) ?? asString(raw.solucion),
      accepted,
      rule,
      hint,
    };
  }
  return {
    kind,
    sentence: asString(raw.sentence) ?? asString(raw.frase),
    solution: asString(raw.solution) ?? asString(raw.solucion),
    accepted,
    rule,
    hint,
  };
}

function normalizeModuleItem(
  type: TrainerModuleType,
  rawItem: unknown,
): unknown {
  if (type === "reading" || type === "dictation") {
    return rawItem;
  }
  if (!rawItem || typeof rawItem !== "object" || Array.isArray(rawItem)) {
    return rawItem;
  }
  const r = rawItem as Record<string, unknown>;
  const rule = asString(r.rule) ?? asString(r.regla);
  const hint = asString(r.hint) ?? asString(r.pista);
  const accepted = asStringArray(r.accepted) ?? asStringArray(r.aceptadas);

  switch (type) {
    case "trueFalse":
      return {
        statement: asString(r.statement) ?? asString(r.frase),
        answer:
          typeof r.answer === "boolean"
            ? r.answer
            : typeof r.respuesta === "boolean"
              ? r.respuesta
              : undefined,
        rule,
        hint,
      };
    case "questions":
      return {
        question: asString(r.question) ?? asString(r.pregunta),
        modelAnswer: asString(r.modelAnswer) ?? asString(r.modelo),
        keywords: asStringArray(r.keywords) ?? asStringArray(r.claves),
        rule,
        hint,
      };
    case "grammar":
      return normalizeGrammarItem(r);
    case "order":
      return {
        blocks: asStringArray(r.blocks) ?? asStringArray(r.bloques),
        solution: asString(r.solution) ?? asString(r.solucion),
        accepted,
        rule,
        hint,
      };
    case "gapFill":
      return {
        sentence: asString(r.sentence) ?? asString(r.frase),
        solution: asString(r.solution) ?? asString(r.solucion),
        accepted,
        rule,
        hint,
      };
    case "transform":
      return {
        targetForm: asString(r.targetForm) ?? asString(r.tiempo) ?? "",
        sentence: asString(r.sentence) ?? asString(r.frase),
        solution: asString(r.solution) ?? asString(r.solucion),
        accepted,
        rule,
        hint,
      };
    case "translate":
      return {
        sentence: asString(r.sentence) ?? asString(r.frase),
        solution: asString(r.solution) ?? asString(r.solucion),
        accepted,
        tag: asString(r.tag) ?? asString(r.etiqueta),
        rule,
        hint,
      };
    case "vocabulary":
      return {
        term: asString(r.term) ?? asString(r.termino) ?? asString(r.de),
        translation: asString(r.translation) ?? asString(r.es),
        extra: asString(r.extra) ?? asString(r.plural),
      };
  }
}

export type ParseTrainerSessionResult =
  | { ok: true; content: TrainerSessionContent; warnings: string[] }
  | { ok: false; errors: string[]; warnings: string[] };

export function parseTrainerSessionJson(
  rawText: string,
  fallbackTargetLang: TrainerLanguage = "de",
  fallbackNativeLang: TrainerLanguage = "es",
): ParseTrainerSessionResult {
  const warnings: string[] = [];
  const errors: string[] = [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFences(rawText));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, errors: [`Invalid JSON (${msg})`], warnings };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      errors: ["Session file must be a JSON object."],
      warnings,
    };
  }

  const obj = parsed as Record<string, unknown>;
  const version = typeof obj.version === "number" ? obj.version : 1;
  if (version > TRAINER_SCHEMA_VERSION) {
    errors.push(
      `Schema version ${version} is newer than supported (${TRAINER_SCHEMA_VERSION}).`,
    );
  }

  const rawTarget = obj.targetLang ?? obj.idioma ?? fallbackTargetLang;
  const rawNative = obj.nativeLang ?? fallbackNativeLang;

  if (!isTrainerLanguage(rawTarget)) {
    errors.push(
      `Unsupported target language "${String(rawTarget)}".`,
    );
  }
  const targetLang: TrainerLanguage = isTrainerLanguage(rawTarget)
    ? rawTarget
    : fallbackTargetLang;
  const nativeLang: TrainerLanguage = isTrainerLanguage(rawNative)
    ? rawNative
    : fallbackNativeLang;

  const topic =
    asString(obj.topic)?.trim() ||
    asString(obj.tema)?.trim() ||
    "Practice session";

  const rawGlossary = obj.glossary ?? obj.glosario;
  const glossary: Record<string, string> = {};
  if (rawGlossary && typeof rawGlossary === "object" && !Array.isArray(rawGlossary)) {
    for (const [k, v] of Object.entries(rawGlossary as Record<string, unknown>)) {
      if (typeof v === "string") glossary[k] = v;
    }
  }

  // Support both new `modules`, legacy `modulos`, and flat legacy top-level keys
  let rawModules: unknown = obj.modules ?? obj.modulos;
  if (!Array.isArray(rawModules)) {
    const flatLegacy: Record<string, unknown>[] = [];
    for (const legacyKey of Object.keys(LEGACY_TYPE_MAP)) {
      if (Array.isArray(obj[legacyKey]) && (obj[legacyKey] as unknown[]).length > 0) {
        flatLegacy.push({ type: LEGACY_TYPE_MAP[legacyKey], items: obj[legacyKey] });
      }
    }
    if (flatLegacy.length > 0) {
      rawModules = flatLegacy;
    }
  }

  if (!Array.isArray(rawModules) || rawModules.length === 0) {
    errors.push('Missing or empty "modules" list.');
    return { ok: false, errors, warnings };
  }

  const modules: TrainerModule[] = [];

  rawModules.forEach((entry, index) => {
    const label = `modules[${index + 1}]`;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${label}: must be an object.`);
      return;
    }
    const mod = entry as Record<string, unknown>;
    const rawType = asString(mod.type) ?? asString(mod.tipo);
    if (!rawType) {
      errors.push(`${label}: missing "type".`);
      return;
    }
    const mappedType =
      LEGACY_TYPE_MAP[rawType] ?? (rawType as TrainerModuleType);
    if (!TRAINER_MODULE_TYPES.includes(mappedType)) {
      warnings.push(`${label}: unknown module type "${rawType}" (skipped).`);
      return;
    }

    if (!Array.isArray(mod.items) || mod.items.length === 0) {
      errors.push(`${label} (${mappedType}): "items" is missing or empty.`);
      return;
    }

    const normalizedItems: unknown[] = [];

    mod.items.forEach((rawItem, itemIdx) => {
      const itemLabel = `${label} (${mappedType}) #${itemIdx + 1}`;
      const item = normalizeModuleItem(mappedType, rawItem);

      if (mappedType === "reading" || mappedType === "dictation") {
        if (typeof item !== "string" || !item.trim()) {
          errors.push(`${itemLabel}: must be a non-empty string.`);
          return;
        }
        normalizedItems.push(item.trim());
        return;
      }

      if (!item || typeof item !== "object" || Array.isArray(item)) {
        errors.push(`${itemLabel}: must be an object.`);
        return;
      }

      const it = item as Record<string, unknown>;
      switch (mappedType) {
        case "trueFalse":
          if (!it.statement) errors.push(`${itemLabel}: missing "statement".`);
          if (typeof it.answer !== "boolean")
            errors.push(`${itemLabel}: missing boolean "answer".`);
          break;
        case "questions":
          if (!it.question) errors.push(`${itemLabel}: missing "question".`);
          if (!it.modelAnswer)
            errors.push(`${itemLabel}: missing "modelAnswer".`);
          break;
        case "grammar": {
          const kind = it.kind;
          if (kind === "choose") {
            if (!it.prompt) errors.push(`${itemLabel}: missing "prompt".`);
            if (!Array.isArray(it.options) || it.options.length === 0)
              errors.push(`${itemLabel}: "options" must be a non-empty array.`);
            if (!it.solution) errors.push(`${itemLabel}: missing "solution".`);
          } else if (kind === "classify") {
            if (!it.word) errors.push(`${itemLabel}: missing "word".`);
            if (typeof it.category !== "number")
              errors.push(`${itemLabel}: missing numeric "category".`);
          } else if (kind === "combine") {
            if (!Array.isArray(it.sentences) || it.sentences.length === 0)
              errors.push(
                `${itemLabel}: "sentences" must be a non-empty array.`,
              );
            if (!it.solution) errors.push(`${itemLabel}: missing "solution".`);
          } else if (kind === "correct") {
            if (!it.sentence) errors.push(`${itemLabel}: missing "sentence".`);
            if (!it.solution) errors.push(`${itemLabel}: missing "solution".`);
          } else {
            errors.push(
              `${itemLabel}: unknown grammar kind "${String(kind)}".`,
            );
          }
          break;
        }
        case "order":
          if (!Array.isArray(it.blocks) || it.blocks.length === 0)
            errors.push(`${itemLabel}: "blocks" must be a non-empty array.`);
          if (!it.solution) errors.push(`${itemLabel}: missing "solution".`);
          break;
        case "gapFill":
        case "transform":
        case "translate":
          if (!it.sentence) errors.push(`${itemLabel}: missing "sentence".`);
          if (!it.solution) errors.push(`${itemLabel}: missing "solution".`);
          break;
        case "vocabulary":
          if (!it.term) errors.push(`${itemLabel}: missing "term".`);
          if (!it.translation)
            errors.push(`${itemLabel}: missing "translation".`);
          break;
      }

      normalizedItems.push(it);
    });

    const baseModule: Record<string, unknown> = {
      type: mappedType,
      title: asString(mod.title) ?? asString(mod.titulo),
      instruction: asString(mod.instruction) ?? asString(mod.instruccion),
      items: normalizedItems,
    };

    if (mappedType === "grammar") {
      const categories =
        asStringArray(mod.categories) ?? asStringArray(mod.categorias);
      if (categories && categories.length > 0) {
        baseModule.categories = categories;
      }
    }

    modules.push(baseModule as TrainerModule);
  });

  if (errors.length > 0) {
    return { ok: false, errors, warnings };
  }

  if (modules.length === 0) {
    return {
      ok: false,
      errors: ["No supported modules found in session."],
      warnings,
    };
  }

  return {
    ok: true,
    content: {
      version: TRAINER_SCHEMA_VERSION,
      targetLang,
      nativeLang,
      topic,
      glossary,
      modules,
    },
    warnings,
  };
}
