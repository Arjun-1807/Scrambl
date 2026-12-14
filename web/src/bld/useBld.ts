import { useKVValue } from "../lib/store";
import { DEFAULT_SCHEME, type LetterScheme } from "./bldcore";
import PAIRWORDS from "../data/pairwords.json";

export function useScheme() {
  const [s, set] = useKVValue<LetterScheme>("bldScheme", DEFAULT_SCHEME);
  return [{ ...DEFAULT_SCHEME, ...s }, set] as const;
}

export interface PairImage {
  word?: string;
  sound?: string;
  note?: string;
}
export function usePairImages() {
  return useKVValue<Record<string, PairImage>>("pairImages", {});
}

export interface Card {
  due: number;
  interval: number; // days
  ease: number;
  reps: number;
  lapses: number;
}
export function usePairCards() {
  return useKVValue<Record<string, Card>>("pairCards", {});
}

/** SM-2 style update. grade: 0 again, 1 hard, 2 good, 3 easy */
export function review(card: Card | undefined, grade: number): Card {
  const c: Card = card ?? { due: 0, interval: 0, ease: 2.5, reps: 0, lapses: 0 };
  const day = 86_400_000;
  if (grade === 0) return { ...c, interval: 0, reps: 0, lapses: c.lapses + 1, ease: Math.max(1.3, c.ease - 0.2), due: Date.now() + 60_000 };
  const ease = Math.max(1.3, c.ease + (grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0));
  let interval = c.reps === 0 ? (grade === 3 ? 3 : 1) : c.reps === 1 ? (grade === 1 ? 2 : 4) : Math.round(c.interval * (grade === 1 ? 1.2 : grade === 3 ? ease * 1.3 : ease));
  interval = Math.max(1, interval);
  return { ...c, ease, interval, reps: c.reps + 1, due: Date.now() + interval * day };
}

export const SUGGESTIONS = PAIRWORDS as Record<string, string[]>;

// pronounceable syllable per pair: onset from the first letter, rime from the second (all 576 unique)
const ONSET: Record<string, string> = { A: "", B: "b", C: "ch", D: "d", E: "h", F: "f", G: "g", H: "sk", I: "y", J: "j", K: "k", L: "l", M: "m", N: "n", O: "th", P: "p", Q: "kw", R: "r", S: "s", T: "t", U: "sh", V: "v", W: "w", X: "z" };
const RIME: Record<string, string> = { A: "a", B: "ee", C: "o", D: "oo", E: "e", F: "ai", G: "ow", H: "oy", I: "i", J: "ar", K: "or", L: "ur", M: "am", N: "en", O: "on", P: "up", Q: "ix", R: "ash", S: "est", T: "ot", U: "u", V: "ive", W: "al", X: "ex" };
/** Map any scheme letter onto Speffz position so custom schemes still get sounds. */
export function defaultSound(pair: string, alphabet = "ABCDEFGHIJKLMNOPQRSTUVWX") {
  const sp = "ABCDEFGHIJKLMNOPQRSTUVWX";
  const a = sp[alphabet.indexOf(pair[0])] ?? pair[0];
  const b = sp[alphabet.indexOf(pair[1])] ?? pair[1];
  return (ONSET[a] ?? a.toLowerCase()) + (RIME[b] ?? b.toLowerCase());
}

export function speak(text: string) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {
    /* ignore */
  }
}

export function pairWord(images: Record<string, PairImage>, pair: string) {
  return images[pair]?.word || SUGGESTIONS[pair]?.[0] || "";
}
