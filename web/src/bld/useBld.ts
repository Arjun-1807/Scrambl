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
  /** your own extra words for this pair, shown alongside the suggestions */
  mine?: string[];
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

// ---- letter-pair sounds, built from the letters themselves so you can hear both of them.
// "syllable": AF -> "af", BA -> "ba", BD -> "bud" (a neutral "u" joins two consonants).
// "names":    AF -> "ay eff" (the letter names; always exact but longer).
export type SoundStyle = "syllable" | "names";
export function useSoundStyle() {
  return useKVValue<SoundStyle>("pairSoundStyle", "syllable");
}

const NAMES: Record<string, string> = { A: "ay", B: "bee", C: "see", D: "dee", E: "ee", F: "eff", G: "jee", H: "aitch", I: "eye", J: "jay", K: "kay", L: "el", M: "em", N: "en", O: "oh", P: "pee", Q: "cue", R: "ar", S: "ess", T: "tee", U: "you", V: "vee", W: "double-you", X: "ex", Y: "why", Z: "zed" };
const VOWELS = "AEIOU";
// how a vowel sounds after a consonant (BA "ba") and before one (AB "ab")
const V_AFTER: Record<string, string> = { A: "a", E: "eh", I: "ih", O: "oh", U: "oo" };
const V_BEFORE: Record<string, string> = { A: "a", E: "e", I: "i", O: "o", U: "u" };
// consonant at the start / end of a syllable. C is "ch" (cheese) so it never sounds like K.
const ONSET: Record<string, string> = { B: "b", C: "ch", D: "d", F: "f", G: "g", H: "h", J: "j", K: "k", L: "l", M: "m", N: "n", P: "p", Q: "kw", R: "r", S: "s", T: "t", V: "v", W: "w", X: "z", Y: "y", Z: "z" };
const CODA: Record<string, string> = { B: "b", C: "tch", D: "d", F: "f", G: "g", H: "h", J: "dge", K: "ck", L: "l", M: "m", N: "n", P: "p", R: "r", S: "s", T: "t", V: "v", X: "x", Z: "z" };

export function letterNames(pair: string) {
  return pair
    .toUpperCase()
    .split("")
    .map((c) => NAMES[c] ?? c.toLowerCase())
    .join(" ");
}

/** Default sound for a pair, from the letters as written (works for any letter scheme). */
export function defaultSound(pair: string, style: SoundStyle = "syllable") {
  const [a, b] = pair.toUpperCase().split("");
  if (style === "names" || !a || !b) return letterNames(pair);
  const va = VOWELS.includes(a),
    vb = VOWELS.includes(b);
  if (va && vb) return letterNames(pair); // two vowels can't make one clear syllable
  if (!va && vb && ONSET[a]) return ONSET[a] + V_AFTER[b];
  if (va && !vb && CODA[b]) return V_BEFORE[a] + CODA[b];
  if (!va && !vb && ONSET[a] && CODA[b]) return ONSET[a] + "u" + CODA[b];
  return letterNames(pair); // Q, W, Y at the end, or symbols
}

/** The sound to use for a pair: yours if you set one, otherwise the default. */
export function pairSound(images: Record<string, PairImage>, pair: string, style: SoundStyle = "syllable") {
  return images[pair]?.sound || defaultSound(pair, style);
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
