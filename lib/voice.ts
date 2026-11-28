"use client";
// Reading Buddy's voice and ears on the client. Talks only to our own API routes.
// If Inworld isn't configured yet (no API key), falls back to the browser's built-in
// speech so the app can still be tried in demo mode.
import { scoreItem, type Result } from "./scoring";
import type { Item } from "./curriculum";
import { recordAnswer } from "./recorder";
import { DEFAULT_VOICE, voiceOrDefault } from "./voices";

export interface Status { tts: boolean; stt: boolean }
let status: Status | null = null;
export async function getStatus(): Promise<Status> {
  if (status) return status;
  try {
    const r = await fetch("/api/status");
    status = r.ok ? await r.json() : { tts: false, stt: false };
  } catch {
    status = { tts: false, stt: false };
  }
  return status!;
}

const audioCache = new Map<string, string>(); // voice|text → object URL
let current: HTMLAudioElement | null = null;
let currentVoice = DEFAULT_VOICE;

/** Choose which of the five Inworld voices Reading Buddy uses (per reader). */
export function setVoice(id?: string) { currentVoice = voiceOrDefault(id); }

async function fetchVoice(text: string, voice = currentVoice): Promise<string | null> {
  const key = `${voice}|${text}`;
  const hit = audioCache.get(key);
  if (hit) return hit;
  const r = await fetch("/api/tts", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text, voice }) });
  if (!r.ok) return null;
  const url = URL.createObjectURL(await r.blob());
  audioCache.set(key, url);
  return url;
}

/** Warm the cache so the next line plays instantly. */
export function prefetch(text: string) {
  const voice = currentVoice;
  void getStatus().then((s) => { if (s.tts) void fetchVoice(text, voice).catch(() => {}); });
}

export function stopSpeaking() {
  current?.pause();
  current = null;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

/** Speak a line; resolves when Reading Buddy has finished talking. Pass `voice` to preview a specific voice. */
export async function speak(text: string, voice?: string): Promise<void> {
  stopSpeaking();
  const s = await getStatus();
  if (s.tts) {
    const url = await fetchVoice(text, voice ? voiceOrDefault(voice) : currentVoice).catch(() => null);
    if (url) {
      await new Promise<void>((resolve) => {
        const a = new Audio(url);
        current = a;
        a.onended = a.onerror = () => resolve();
        a.play().catch(() => resolve());
      });
      return;
    }
  }
  await browserSpeak(text);
}

function browserSpeak(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined") return resolve();
    const u = new SpeechSynthesisUtterance(text.replace(/\.\.\./g, ","));
    u.rate = 1.05; u.pitch = 1.2; u.lang = "en-GB";
    const voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith("en-GB")) ?? speechSynthesis.getVoices().find((v) => v.lang.startsWith("en"));
    if (voice) u.voice = voice;
    u.onend = u.onerror = () => resolve();
    speechSynthesis.speak(u);
    setTimeout(resolve, 9000); // safety net: some browsers never fire onend
  });
}

export interface Heard { result: Result; transcript: string; heardSomething: boolean }

/** Listen to the child reading `item` and judge it. */
export async function listenAndCheck(item: Item, onLevel?: (l: number) => void): Promise<Heard> {
  const s = await getStatus();
  if (s.stt) {
    const rec = await recordAnswer({ onLevel });
    if (!rec.heardSpeech) return { result: "try", transcript: "", heardSomething: false };
    const r = await fetch(`/api/check-reading?item=${encodeURIComponent(item.id)}`, {
      method: "POST", headers: { "content-type": "audio/wav" }, body: rec.wav,
    });
    if (r.ok) {
      const j = await r.json();
      return { result: j.result, transcript: j.transcript, heardSomething: !!j.transcript };
    }
    // Server problem: be kind rather than mark the child wrong.
    return { result: "close", transcript: "", heardSomething: true };
  }
  const transcript = await browserListen();
  return { result: scoreItem(item, transcript), transcript, heardSomething: !!transcript.trim() };
}

type SR = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: any) => void) | null; onerror: (() => void) | null; onend: (() => void) | null };

function browserListen(): Promise<string> {
  return new Promise((resolve) => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) return resolve("");
    const r = new Ctor();
    r.lang = "en-GB"; r.interimResults = false; r.maxAlternatives = 3;
    let text = "";
    r.onresult = (e: any) => {
      const alts = Array.from(e.results[0] as ArrayLike<{ transcript: string }>).map((a) => a.transcript);
      text = alts.join(" ");
    };
    r.onerror = () => resolve(text);
    r.onend = () => resolve(text);
    r.start();
    setTimeout(() => { try { r.stop(); } catch { /* already stopped */ } }, 6000);
  });
}
