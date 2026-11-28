import { modelLine, type Item } from "./curriculum.ts";
import type { Result } from "./scoring.ts";

// Reading Buddy's scripted lines (PRD: no open-ended AI replies). {name} and {model} are filled in.
const OK = [
  "Great reading, {name}!",
  "Yes! You did it, {name}!",
  "Wow! Super reading!",
  "That's right! High five, {name}!",
  "Brilliant! You're a reading star!",
];
const CLOSE = [
  "So close! Listen: {model} Now you try!",
  "Nearly there! Listen: {model} Your turn!",
  "Good try! Listen carefully: {model}",
];
const TRY = [
  "Good try, {name}! Listen: {model} Can you say it?",
  "Let's listen again: {model} Now you!",
];
const TOGETHER = ["Let's say it together: {model} Well done for trying!", "Listen: {model} Great effort, {name}!"];
const SOUND_GENTLE = ["Lovely! Listen: {model}", "Nice try! It goes {model}"];
const HEARD_NOTHING = ["I didn't hear you. Tap the button and say it nice and loud!"];

const pick = (arr: string[], seed: number) => arr[Math.abs(seed) % arr.length];

export function feedbackLine(opts: { item: Item; result: Result; name: string; attempt: number; heardSomething: boolean; seed: number; final: boolean }): string {
  const { item, result, name, attempt, heardSomething, seed, final } = opts;
  let template: string;
  if (result === "ok") template = pick(OK, seed);
  else if (!heardSomething && !final) template = pick(HEARD_NOTHING, seed);
  else if (final) template = pick(TOGETHER, seed);
  else if (item.type === "sound") template = pick(SOUND_GENTLE, seed + attempt);
  else template = result === "close" ? pick(CLOSE, seed + attempt) : pick(TRY, seed + attempt);
  return template.replaceAll("{name}", name).replaceAll("{model}", modelLine(item));
}

export const greetLine = (name: string, intro: string) => `Hi ${name}! It's me, your Reading Buddy! ${intro}`;
export const endLine = (name: string, stars: number) =>
  stars >= 3 ? `Amazing reading, ${name}! You got ${stars} stars!` : `Great work today, ${name}! See you next time!`;
