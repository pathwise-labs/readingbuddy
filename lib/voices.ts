// The five Inworld voices a grown-up can pick for Reading Buddy. The server only accepts these ids.
export interface MangoVoice {
  id: string;      // Inworld voiceId
  name: string;    // shown to grown-ups
  blurb: string;
  accent: string;
}

export const VOICES: MangoVoice[] = [
  { id: "Helen", name: "Helen", accent: "British", blurb: "Cheerful, warm teacher" },
  { id: "Shu", name: "Shu", accent: "Singaporean", blurb: "Calm and gentle, local accent" },
  { id: "Timothy", name: "Timothy", accent: "American", blurb: "Upbeat young tutor" },
  { id: "Poppy", name: "Poppy", accent: "British", blurb: "Sweet, merry young girl" },
  { id: "Archie", name: "Archie", accent: "British", blurb: "Perky young boy" },
];

export const DEFAULT_VOICE = VOICES[0].id;
export const isVoice = (id: unknown): id is string => typeof id === "string" && VOICES.some((v) => v.id === id);
export const voiceOrDefault = (id?: string) => (isVoice(id) ? id : DEFAULT_VOICE);
export const PREVIEW_LINE = "Hi! It's me, your Reading Buddy! Let's read together. Great reading!";
