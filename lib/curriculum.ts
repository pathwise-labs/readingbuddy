// Phonics ladder from the PRD: letter sounds → CVC words → digraphs → sight words.
// Pictures are emoji placeholders until the illustrated set is drawn.

export type ItemType = "sound" | "word" | "digraph" | "sight";

export interface Item {
  id: string;
  stage: number;
  type: ItemType;
  /** What is shown on screen and what the child should say. */
  text: string;
  /** Picture word (for letter sounds and decodable words). */
  pic?: string;
  picWord?: string;
  /** Extra transcripts accepted as correct (homophones, letter names). */
  accept?: string[];
  /** Transcripts that count as "so close" (common near-misses). */
  near?: string[];
}

export interface Stage {
  n: number;
  title: string;
  subtitle: string;
  intro: string;
}

export const STAGES: Stage[] = [
  { n: 1, title: "Letter sounds", subtitle: "s a t p i n", intro: "Let's learn some letter sounds!" },
  { n: 2, title: "Blend it!", subtitle: "sat, pin, tap", intro: "Let's push sounds together to make words!" },
  { n: 3, title: "Buddy letters", subtitle: "sh, ch, th, ck", intro: "Some letters team up to make one sound!" },
  { n: 4, title: "Tricky words", subtitle: "the, I, you", intro: "Tricky words we just know by heart!" },
];

/** How Reading Buddy says each sound when modelling a word (phonics, not letter names). */
export const PHON: Record<string, string> = {
  s: "sss", a: "ah", t: "tuh", p: "puh", i: "ih", n: "nnn", m: "mmm", d: "duh",
  g: "guh", o: "oh", c: "kuh", k: "kuh", e: "eh", u: "uh", r: "rrr", h: "hhh",
  b: "buh", f: "fff", l: "lll", sh: "shhh", ch: "ch", th: "thh", ck: "kuh",
};

const L = (letter: string, pic: string, picWord: string, accept: string[] = []): Item => ({
  id: `s1-${letter}`, stage: 1, type: "sound", text: letter, pic, picWord,
  accept: [letter, picWord, ...accept],
});
const W = (stage: number, type: ItemType, text: string, pic?: string, near: string[] = [], accept: string[] = []): Item => ({
  id: `s${stage}-${text.toLowerCase()}`, stage, type, text, pic, picWord: pic ? text : undefined, near, accept,
});

export const ITEMS: Item[] = [
  // Stage 1: letter sounds. Scoring is gentle here (see scoring.ts).
  L("s", "☀️", "sun", ["ss", "sss", "es", "ess"]),
  L("a", "🍎", "apple", ["ah", "aa", "eh"]),
  L("t", "🐯", "tiger", ["tee", "tuh"]),
  L("p", "🐷", "pig", ["pee", "puh"]),
  L("i", "🦔", "igloo", ["ih", "it"]),
  L("n", "👃", "nose", ["en", "nn"]),
  L("m", "🌙", "moon", ["em", "mm"]),
  L("d", "🐶", "dog", ["dee", "duh"]),
  L("g", "🐐", "goat", ["gee", "guh"]),
  L("o", "🐙", "octopus", ["oh", "aw", "ah"]),
  L("c", "🐱", "cat", ["see", "kuh", "k"]),
  L("e", "🥚", "egg", ["eh", "ee"]),

  // Stage 2: CVC words.
  W(2, "word", "sat", "🪑", ["sad", "set", "sit", "cat"]),
  W(2, "word", "pin", "📌", ["pen", "pan", "bin", "pinned"]),
  W(2, "word", "tap", "🚰", ["top", "tip", "tab", "cap"]),
  W(2, "word", "cat", "🐱", ["cap", "cut", "hat", "kit"]),
  W(2, "word", "dog", "🐶", ["dug", "dock", "log", "dot"]),
  W(2, "word", "sun", "☀️", ["sin", "sum", "fun"], ["son"]),
  W(2, "word", "map", "🗺️", ["mop", "nap", "mat"]),
  W(2, "word", "pig", "🐷", ["big", "peg", "pick"]),
  W(2, "word", "hot", "🔥", ["hat", "hut", "not"]),
  W(2, "word", "bed", "🛏️", ["bad", "bid", "bet", "bread"]),
  W(2, "word", "net", "🥅", ["nut", "nat", "neck"]),
  W(2, "word", "mud", "🟫", ["mad", "mug", "bud"]),

  // Stage 3: digraphs.
  W(3, "digraph", "ship", "🚢", ["sip", "chip", "shop"]),
  W(3, "digraph", "shop", "🏪", ["ship", "chop", "sop"]),
  W(3, "digraph", "fish", "🐟", ["fist", "fizz", "dish"]),
  W(3, "digraph", "chip", "🍟", ["ship", "chop", "chick"], ["chips"]),
  W(3, "digraph", "chin", "🧔", ["shin", "chain", "chill"]),
  W(3, "digraph", "chat", "💬", ["that", "cat", "chap"]),
  W(3, "digraph", "thin", "📏", ["tin", "fin", "thing"]),
  W(3, "digraph", "bath", "🛁", ["bat", "path", "back"]),
  W(3, "digraph", "duck", "🦆", ["dock", "deck", "duct"]),
  W(3, "digraph", "sock", "🧦", ["sack", "suck", "shock"]),
  W(3, "digraph", "back", "🎒", ["bag", "black", "pack"]),
  W(3, "digraph", "kick", "⚽", ["kit", "tick", "quick"]),

  // Stage 4: sight words (no picture; heard and read).
  W(4, "sight", "the", undefined, ["they", "then", "duh"], ["da", "thee"]),
  W(4, "sight", "I", undefined, ["hi"], ["eye", "aye", "i"]),
  W(4, "sight", "is", undefined, ["it", "his", "its"], ["iz"]),
  W(4, "sight", "you", undefined, ["yo", "your"], ["u", "yu", "ewe"]),
  W(4, "sight", "said", undefined, ["sad", "set", "say"], ["sed"]),
  W(4, "sight", "to", undefined, ["do", "the"], ["two", "too", "2"]),
  W(4, "sight", "we", undefined, ["he", "me"], ["wee"]),
  W(4, "sight", "he", undefined, ["she", "we", "hi"], []),
  W(4, "sight", "she", undefined, ["see", "he", "sea"], []),
  W(4, "sight", "my", undefined, ["me", "mine"], []),
  W(4, "sight", "was", undefined, ["was'", "wasn't", "wars"], ["wuz"]),
  W(4, "sight", "are", undefined, ["our", "art"], ["r"]),
];

export const itemsForStage = (stage: number) => ITEMS.filter((i) => i.stage === stage);
export const itemById = (id: string) => ITEMS.find((i) => i.id === id);

/** Reading Buddy's spoken model of an item, sounded out the phonics way. */
export function modelLine(item: Item): string {
  if (item.type === "sound") {
    const p = PHON[item.text] ?? item.text;
    return `${p}... ${p}... like ${item.picWord}!`;
  }
  if (item.type === "sight") return `${item.text}. This word is ${item.text}.`;
  return `${segment(item.text).map((g) => PHON[g] ?? g).join("... ")}... ${item.text}!`;
}

/** Split a decodable word into sound groups: "ship" → ["sh","i","p"]. */
export function segment(word: string): string[] {
  const out: string[] = [];
  const w = word.toLowerCase();
  for (let i = 0; i < w.length; i++) {
    const two = w.slice(i, i + 2);
    if (["sh", "ch", "th", "ck"].includes(two)) { out.push(two); i++; }
    else out.push(w[i]);
  }
  return out;
}

/** What Reading Buddy asks before the child speaks. */
export function promptLine(item: Item): string {
  if (item.type === "sound") return `What sound does this letter make?`;
  if (item.type === "sight") return `Can you read this tricky word?`;
  return `Sound it out, then read the word!`;
}
