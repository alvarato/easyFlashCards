import { getAiConfig, saveAiConfig } from "@/components/db/aiConfigDB";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";

export type AiProviderId =
  | "none"
  | "chatgpt"
  | "claude"
  | "gemini"
  | "perplexity"
  | "deepseek"
  | "custom";

export type AiProviderConfig = {
  provider: AiProviderId;
  customUrl: string;
};

export const DEFAULT_AI_PROVIDER_CONFIG: AiProviderConfig = {
  provider: "none",
  customUrl: "",
};

const PREFERRED_AI_BLOCK = "preferred_ai";

export const AI_PROVIDER_URLS: Record<
  Exclude<AiProviderId, "none" | "custom">,
  { label: string; url: string }
> = {
  chatgpt: { label: "ChatGPT", url: "https://chatgpt.com/" },
  claude: { label: "Claude", url: "https://claude.ai/new" },
  gemini: { label: "Gemini", url: "https://gemini.google.com/app" },
  perplexity: { label: "Perplexity", url: "https://www.perplexity.ai/" },
  deepseek: { label: "DeepSeek", url: "https://chat.deepseek.com/" },
};

export function getPreferredAiConfig(): AiProviderConfig {
  return getAiConfig(PREFERRED_AI_BLOCK, DEFAULT_AI_PROVIDER_CONFIG);
}

export function savePreferredAiConfig(config: AiProviderConfig): void {
  saveAiConfig(PREFERRED_AI_BLOCK, config);
}

function normalizeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function resolveAiUrl(config: AiProviderConfig): string | null {
  if (config.provider === "none") return null;
  if (config.provider === "custom") {
    return normalizeUrl(config.customUrl);
  }
  return AI_PROVIDER_URLS[config.provider]?.url ?? null;
}

export async function openConfiguredAi(
  config?: AiProviderConfig,
): Promise<boolean> {
  const effective = config ?? getPreferredAiConfig();
  const url = resolveAiUrl(effective);
  if (!url) return false;

  try {
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Copies a generated prompt to the clipboard and, if the user configured
 * a preferred AI in Settings, jumps straight to that AI app/link.
 */
export async function copyPromptAndOpenAi(
  prompt: string,
): Promise<"opened" | "copied"> {
  await Clipboard.setStringAsync(prompt);
  const opened = await openConfiguredAi();
  return opened ? "opened" : "copied";
}
