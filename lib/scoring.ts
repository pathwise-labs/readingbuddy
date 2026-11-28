import type { Item } from "./curriculum.ts";

export type Result = "ok" | "close" | "try";

const NUM: Record<string, string> = { "1": "one", "2": "two", "3": "three", "4": "four", "8": "eight" };

/** Lowercase, strip punctuation, spell out digits, split into words. */
export function normalize(transcript: string): string[] {
  return transcript
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => NUM[w] ?? w);
}

export function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/**
 * Judge what the child said against the item.
 * - Letter sounds (stage 1): gentle. Any attempt counts as "close" so Reading Buddy models it back;
 *   the sound, letter name or picture word counts as "ok". (Speech-to-text is weak on lone sounds.)
 * - Words: exact or an accepted homophone = ok; one letter off on a short word, or a known
 *   near-miss = close; anything else = try.
 */
export function scoreItem(item: Item, transcript: string): Result {
  const words = normalize(transcript);
  const target = item.text.toLowerCase();
  const accept = new Set([target, ...(item.accept ?? []).map((a) => a.toLowerCase())]);

  if (words.some((w) => accept.has(w))) return "ok";

  if (item.type === "sound") {
    // Some recognisers spell sounds out ("sss", "mmm"): collapse repeats and compare.
    const collapsed = words.map((w) => w.replace(/(.)\1+/g, "$1"));
    if (collapsed.some((w) => accept.has(w))) return "ok";
    return words.length ? "close" : "try";
  }

  if (!words.length) return "try";
  const near = new Set((item.near ?? []).map((n) => n.toLowerCase()));
  if (words.some((w) => near.has(w))) return "close";
  if (target.length >= 3 && words.some((w) => editDistance(w, target) === 1)) return "close";
  return "try";
}
