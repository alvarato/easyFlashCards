import * as IntentLauncher from "expo-intent-launcher";
import * as Linking from "expo-linking";
import * as Speech from "expo-speech";
import { Platform } from "react-native";
import { TRAINER_LANG_CONFIG } from "./trainerLangs";
import { TrainerLanguage } from "./trainerTypes";

export const SUPPORTS_SPEECH_PAUSE = Platform.OS !== "android";

// Novelty iOS voices that sound robotic/comical for language learning
const NOVELTY_VOICES = new Set([
  "albert",
  "bad news",
  "bahh",
  "bells",
  "boing",
  "bubbles",
  "cellos",
  "good news",
  "jester",
  "organ",
  "superstar",
  "trinoids",
  "whisper",
  "wobble",
  "zarvox",
]);

const voiceCache = new Map<TrainerLanguage, Speech.Voice | null>();

function normalizeLocale(locale: string | undefined): string {
  return (locale ?? "").replace(/_/g, "-").toLowerCase();
}

function scoreVoice(voice: Speech.Voice, preferredLocale: string): number {
  const lang = normalizeLocale(voice.language);
  const name = (voice.name ?? "").toLowerCase();
  const id = (voice.identifier ?? "").toLowerCase();
  let score = 0;

  if (lang === preferredLocale) score += 20;
  if (voice.quality === Speech.VoiceQuality.Enhanced) score += 30;
  if (id.includes("premium") || id.includes("enhanced") || id.includes("neural")) {
    score += 20;
  }
  if (id.includes("local") && !id.includes("network")) {
    score += 5;
  }
  if (NOVELTY_VOICES.has(name)) {
    score -= 100;
  }

  return score;
}

export function clearVoiceCache(): void {
  voiceCache.clear();
}

/**
 * Finds the highest-quality installed voice matching the target language.
 * Returns null if the device has no voice installed for that language.
 */
export async function findBestVoice(
  targetLang: TrainerLanguage,
): Promise<Speech.Voice | null> {
  if (voiceCache.has(targetLang)) {
    return voiceCache.get(targetLang) ?? null;
  }

  try {
    const voices = await Speech.getAvailableVoicesAsync();
    if (!voices || voices.length === 0) {
      return null;
    }

    const preferredLocale = normalizeLocale(TRAINER_LANG_CONFIG[targetLang].voice);
    const shortCode = targetLang.toLowerCase();

    const matching = voices.filter((v) => {
      const lang = normalizeLocale(v.language);
      return lang === shortCode || lang.startsWith(`${shortCode}-`);
    });

    if (matching.length === 0) {
      voiceCache.set(targetLang, null);
      return null;
    }

    matching.sort(
      (a, b) => scoreVoice(b, preferredLocale) - scoreVoice(a, preferredLocale),
    );
    const best = matching[0];
    voiceCache.set(targetLang, best);
    return best;
  } catch {
    return null;
  }
}

export async function checkVoiceAvailability(
  targetLang: TrainerLanguage,
): Promise<boolean> {
  const voice = await findBestVoice(targetLang);
  return voice !== null;
}

export async function speakText(
  text: string,
  targetLang: TrainerLanguage,
  rate = 1.0,
  callbacks?: { onDone?: () => void; onStopped?: () => void },
): Promise<void> {
  const cleaned = text.trim();
  if (!cleaned) return;

  const bestVoice = await findBestVoice(targetLang);

  Speech.stop();
  Speech.speak(cleaned, {
    language: bestVoice?.language || TRAINER_LANG_CONFIG[targetLang].voice,
    voice: bestVoice?.identifier,
    rate,
    onDone: callbacks?.onDone,
    onStopped: callbacks?.onStopped,
  });
}

export function stopSpeech(): void {
  Speech.stop();
}

export function pauseSpeech(): void {
  if (!SUPPORTS_SPEECH_PAUSE) return;
  Speech.pause();
}

export function resumeSpeech(): void {
  if (!SUPPORTS_SPEECH_PAUSE) return;
  Speech.resume();
}

/**
 * Opens system TTS voice installation settings on Android.
 * On iOS, returns "ios_guide" so the UI can show the Settings path before opening Settings.
 */
export async function openVoiceDownloadSettings(): Promise<
  "opened" | "ios_guide"
> {
  if (Platform.OS === "android") {
    try {
      await IntentLauncher.startActivityAsync(
        "android.speech.tts.engine.INSTALL_TTS_DATA",
      );
      return "opened";
    } catch {
      try {
        await IntentLauncher.startActivityAsync(
          "com.android.settings.TTS_SETTINGS",
        );
        return "opened";
      } catch {
        await Linking.openSettings();
        return "opened";
      }
    }
  }

  return "ios_guide";
}

export async function openSystemSettings(): Promise<void> {
  await Linking.openSettings();
}
