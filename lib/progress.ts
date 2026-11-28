"use client";
// Local progress store (browser localStorage). Swappable for Supabase later (PRD data model:
// children, attempts, mastery). No audio is ever stored, only results.
import { ITEMS, STAGES, itemsForStage, type Item } from "./curriculum";
import type { Result } from "./scoring";

export interface Child { id: string; nickname: string; avatar: string; createdAt: string; voice?: string }
export interface ItemStat { correct: number; attempts: number; okSessions: string[]; lastSeen: string; lastResult: Result }
export interface LessonLog { date: string; stage: number; stars: number; correct: number; total: number; seconds: number }
export interface ChildProgress { items: Record<string, ItemStat>; stars: number; lessons: LessonLog[]; stickers: string[] }
interface Store { v: 1; children: Child[]; activeChildId: string | null; progress: Record<string, ChildProgress> }

const KEY = "reading-buddy:v1";
const empty = (): Store => ({ v: 1, children: [], activeChildId: null, progress: {} });

export function load(): Store {
  if (typeof window === "undefined") return empty();
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}
function save(s: Store) {
  try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full or blocked */ }
}
const blank = (): ChildProgress => ({ items: {}, stars: 0, lessons: [], stickers: [] });

export function setChildVoice(id: string, voice: string) {
  const s = load();
  const c = s.children.find((x) => x.id === id);
  if (c) { c.voice = voice; save(s); }
}

export function addChild(nickname: string, avatar: string, voice?: string): Child {
  const s = load();
  const child: Child = { id: crypto.randomUUID(), nickname: nickname.trim().slice(0, 20), avatar, createdAt: new Date().toISOString(), voice };
  s.children.push(child);
  s.progress[child.id] = blank();
  s.activeChildId = child.id;
  save(s);
  return child;
}
export function deleteChild(id: string) {
  const s = load();
  s.children = s.children.filter((c) => c.id !== id);
  delete s.progress[id];
  if (s.activeChildId === id) s.activeChildId = null;
  save(s);
}
export function setActive(id: string) { const s = load(); s.activeChildId = id; save(s); }
export function activeChild(): Child | null {
  const s = load();
  return s.children.find((c) => c.id === s.activeChildId) ?? null;
}
export function progressOf(id: string): ChildProgress { return load().progress[id] ?? blank(); }

const today = () => new Date().toISOString().slice(0, 10);

export function recordAttempt(childId: string, item: Item, result: Result) {
  const s = load();
  const p = (s.progress[childId] ??= blank());
  const st = (p.items[item.id] ??= { correct: 0, attempts: 0, okSessions: [], lastSeen: "", lastResult: "try" });
  st.attempts++;
  st.lastSeen = new Date().toISOString();
  st.lastResult = result;
  if (result === "ok") {
    st.correct++;
    if (!st.okSessions.includes(today())) st.okSessions = [...st.okSessions, today()].slice(-5);
  }
  save(s);
}

export function recordLesson(childId: string, log: LessonLog, sticker: string) {
  const s = load();
  const p = (s.progress[childId] ??= blank());
  p.lessons = [...p.lessons, log].slice(-200);
  p.stars += log.stars;
  p.stickers = [...p.stickers, sticker];
  save(s);
}

/** Mastered = read correctly on two different days (PRD: two sessions). */
export const isMastered = (st?: ItemStat) => !!st && st.okSessions.length >= 2;

export function stageStatus(p: ChildProgress, stage: number) {
  const items = itemsForStage(stage);
  const mastered = items.filter((i) => isMastered(p.items[i.id])).length;
  return { mastered, total: items.length, done: mastered / items.length >= 0.8 };
}

/** A stage is open if it's stage 1 or the previous stage is 80% mastered. */
export function unlockedStages(p: ChildProgress): number[] {
  const open = [1];
  for (const st of STAGES.slice(1)) {
    if (stageStatus(p, st.n - 1).done) open.push(st.n); else break;
  }
  return open;
}

/** Build a lesson: 2 review items from earlier, then up to 8 from this stage, weakest first. */
export function buildLesson(p: ChildProgress, stage: number, size = 10): Item[] {
  const score = (i: Item) => {
    const st = p.items[i.id];
    if (!st) return 1; // new
    if (st.lastResult !== "ok") return 0; // missed last time: review first
    return 2 + st.okSessions.length;
  };
  const shuffle = <T,>(a: T[]) => a.map((x) => [Math.random(), x] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  const pool = shuffle(itemsForStage(stage)).sort((a, b) => score(a) - score(b));
  const seen = ITEMS.filter((i) => i.stage <= stage && p.items[i.id]);
  const review = shuffle(seen.filter((i) => !pool.slice(0, size - 2).includes(i))).slice(0, 2);
  return [...review, ...pool.slice(0, size - review.length)];
}

export function toPractise(p: ChildProgress, n = 3): Item[] {
  return ITEMS.filter((i) => p.items[i.id] && !isMastered(p.items[i.id]))
    .sort((a, b) => (p.items[b.id].attempts - p.items[b.id].correct) - (p.items[a.id].attempts - p.items[a.id].correct))
    .slice(0, n);
}
