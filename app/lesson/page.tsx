"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Mango, { type MangoMood } from "@/components/Mango";
import { STAGES, modelLine, promptLine, type Item } from "@/lib/curriculum";
import { activeChild, buildLesson, progressOf, recordAttempt, recordLesson, unlockedStages, type Child } from "@/lib/progress";
import { endLine, feedbackLine, greetLine } from "@/lib/lines";
import { listenAndCheck, prefetch, speak, stopSpeaking, getStatus, setVoice } from "@/lib/voice";
import { ensureMic, releaseMic } from "@/lib/recorder";
import type { Result } from "@/lib/scoring";
import { STICKERS } from "@/lib/avatars";

const MAX_TRIES = 3; // first go + 2 retries, then we say it together and move on

type Phase = "start" | "item" | "end";
type Step = "talking" | "ready" | "listening" | "checking" | "feedback";

export default function LessonPage() {
  return <Suspense fallback={null}><Lesson /></Suspense>;
}

function Lesson() {
  const router = useRouter();
  const params = useSearchParams();
  const [child, setChild] = useState<Child | null>(null);
  const [stage, setStage] = useState(1);
  const [items, setItems] = useState<Item[]>([]);
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("start");
  const [step, setStep] = useState<Step>("talking");
  const [mood, setMood] = useState<MangoMood>("idle");
  const [bubble, setBubble] = useState("");
  const [tries, setTries] = useState(0);
  const [last, setLast] = useState<{ result: Result; final: boolean } | null>(null);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(0);
  const [micError, setMicError] = useState(false);
  const [demo, setDemo] = useState(false);
  const [sticker, setSticker] = useState("");
  const startedAt = useRef(Date.now());
  const seenBefore = useRef<Set<string>>(new Set());
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const c = activeChild();
    if (!c) { router.replace("/"); return; }
    const p = progressOf(c.id);
    const wanted = Number(params.get("stage") || 1);
    const s = unlockedStages(p).includes(wanted) ? wanted : 1;
    setVoice(c.voice); // this reader's chosen Reading Buddy voice
    setChild(c);
    setStage(s);
    const lesson = buildLesson(p, s);
    setItems(lesson);
    seenBefore.current = new Set(Object.keys(p.items));
    void getStatus().then((st) => setDemo(!st.tts || !st.stt));
    prefetch(greetLine(c.nickname, STAGES[s - 1].intro));
    if (lesson[0]) prefetch(promptLine(lesson[0]));
    return () => { alive.current = false; stopSpeaking(); releaseMic(); };
  }, [params, router]);

  const say = useCallback(async (text: string, after: MangoMood = "idle") => {
    setBubble(text.replace(/\.\.\./g, "…"));
    setMood("talking");
    await speak(text);
    if (alive.current) setMood(after);
  }, []);

  const item = items[idx];

  const introduceItem = useCallback(async (it: Item, i: number) => {
    setStep("talking");
    setTries(0);
    setLast(null);
    const isNew = !seenBefore.current.has(it.id);
    // New things get modelled first (PRD lesson loop: Model → Your turn).
    const line = isNew && it.type !== "word" && it.type !== "digraph"
      ? `Listen! ${modelLine(it)} Now you. ${promptLine(it)}`
      : promptLine(it);
    await say(line);
    if (!alive.current) return;
    setStep("ready");
    const next = items[i + 1];
    if (next) { prefetch(promptLine(next)); prefetch(modelLine(next)); }
  }, [items, say]);

  const begin = async () => {
    if (!child) return;
    // The tap also unlocks audio playback on iPad/Safari.
    try { await ensureMic(); setMicError(false); } catch { setMicError(true); return; }
    startedAt.current = Date.now();
    setPhase("item");
    await say(greetLine(child.nickname, STAGES[stage - 1].intro));
    if (items[0]) await introduceItem(items[0], 0);
  };

  const listen = async () => {
    if (!item || !child || step !== "ready") return;
    stopSpeaking();
    setStep("listening");
    setMood("listening");
    setBubble("I'm listening…");
    let heard;
    try {
      heard = await listenAndCheck(item, setLevel);
    } catch {
      setMicError(true);
      setStep("ready");
      setMood("idle");
      return;
    }
    if (!alive.current) return;
    setLevel(0);
    setStep("checking");
    const attempt = tries + 1;
    setTries(attempt);
    recordAttempt(child.id, item, heard.result);
    const final = heard.result !== "ok" && attempt >= MAX_TRIES;
    if (heard.result === "ok" && attempt === 1) setScore((s) => s + 1);
    else if (heard.result === "ok") setScore((s) => s + 0.5);
    // Nothing heard on a non-final go doesn't use up a try.
    if (!heard.heardSomething && !final) setTries(attempt - 1);
    setLast({ result: heard.result, final });
    setStep("feedback");
    const line = feedbackLine({ item, result: heard.result, name: child.nickname, attempt, heardSomething: heard.heardSomething, seed: idx + attempt, final });
    await say(line, heard.result === "ok" ? "happy" : "idle");
  };

  const next = async () => {
    stopSpeaking();
    if (idx + 1 >= items.length) return finish();
    const i = idx + 1;
    setIdx(i);
    await introduceItem(items[i], i);
  };

  const retry = () => { stopSpeaking(); setStep("ready"); setLast(null); setMood("idle"); setBubble(promptLine(item)); };

  const finish = async () => {
    if (!child) return;
    const ratio = score / Math.max(1, items.length);
    const stars = ratio >= 0.8 ? 3 : ratio >= 0.5 ? 2 : 1;
    const st = STICKERS[Math.floor(Math.random() * STICKERS.length)];
    setSticker(st);
    recordLesson(child.id, {
      date: new Date().toISOString(), stage, stars, correct: Math.round(score), total: items.length,
      seconds: Math.round((Date.now() - startedAt.current) / 1000),
    }, st);
    releaseMic();
    setPhase("end");
    await say(endLine(child.nickname, stars), "happy");
  };

  if (!child || !items.length) return null;
  const stars = (() => { const r = score / items.length; return r >= 0.8 ? 3 : r >= 0.5 ? 2 : 1; })();

  /* ---------- Start screen ---------- */
  if (phase === "start") {
    return (
      <main className="screen" style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <Mango size={170} mood="happy" />
        <h1 style={{ margin: 0, fontSize: 34 }}>{STAGES[stage - 1].title}</h1>
        <p className="read-text" style={{ margin: 0, fontSize: 22, color: "var(--muted)" }}>{STAGES[stage - 1].subtitle}</p>
        {micError && (
          <div className="card read-text" role="alert" style={{ fontSize: 18 }}>
            Reading Buddy needs to hear you! Ask a grown-up to allow the microphone, then tap Start again.
          </div>
        )}
        <button type="button" className="btn btn--primary btn--block" style={{ fontSize: 22, minHeight: 68 }} onClick={begin}>
          Start
        </button>
        <button type="button" className="btn btn--ghost btn--block" onClick={() => router.push("/learn")}>Back</button>
        {demo && <p style={{ fontSize: 13, color: "var(--muted)", margin: 0 }}>Demo mode: using this device&apos;s voice until the Inworld key is added.</p>}
      </main>
    );
  }

  /* ---------- End screen ---------- */
  if (phase === "end") {
    return (
      <main className="screen" style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <Mango size={150} mood={mood === "talking" ? "talking" : "happy"} />
        <h1 style={{ margin: 0, fontSize: 36 }}>Lesson done!</h1>
        <div aria-label={`${stars} stars`} style={{ display: "flex", gap: 10 }}>
          {[1, 2, 3].map((n) => (
            <svg key={n} viewBox="0 0 24 24" width="64" height="64" aria-hidden="true">
              <path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" fill={n <= stars ? "#FFB020" : "#E6DCCF"} />
            </svg>
          ))}
        </div>
        <div className="card" style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span aria-hidden="true" style={{ fontSize: 54 }}>{sticker}</span>
          <span style={{ fontSize: 20, fontWeight: 600 }}>New sticker for your book!</span>
        </div>
        <button type="button" className="btn btn--primary btn--block" onClick={() => router.push("/learn")}>Done</button>
      </main>
    );
  }

  /* ---------- Lesson ---------- */
  const sheetKind = last ? (last.result === "ok" ? "ok" : last.final ? "close" : last.result === "close" ? "close" : "try") : null;
  const sheetTitle = last ? (last.result === "ok" ? "Great reading!" : last.final ? "Let's say it together" : last.result === "close" ? "So close!" : "Have another go!") : "";

  return (
    <main className="screen" style={{ paddingBottom: 200 }}>
      <header style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <button type="button" className="icon-btn" aria-label="Stop lesson" onClick={() => router.push("/learn")}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" /></svg>
        </button>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={items.length} aria-valuenow={idx}>
          <span style={{ width: `${(idx / items.length) * 100}%` }} />
        </div>
        <button type="button" className="icon-btn" aria-label="Hear it again" disabled={step === "listening"} onClick={() => item && void say(promptLine(item), mood === "happy" ? "happy" : "idle")}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
        </button>
      </header>

      <div style={{ display: "flex", alignItems: "flex-end", gap: 12 }}>
        <Mango size={92} mood={mood} />
        <div className="bubble" aria-live="polite" style={{ flex: 1 }}>{bubble || " "}</div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, minHeight: 300 }}>
        {item.pic && <div aria-hidden="true" style={{ fontSize: 72, lineHeight: 1 }}>{item.pic}</div>}
        <button
          type="button"
          onClick={() => step !== "listening" && void say(modelLine(item), mood === "happy" ? "happy" : "idle")}
          aria-label={`Hear ${item.text}`}
          className={`tile ${!last ? "" : last.result === "ok" ? "tile--ok" : "tile--miss"}`}
          style={{ fontSize: item.type === "sound" ? 120 : 92, fontWeight: 700, padding: "6px 34px", letterSpacing: "0.04em", lineHeight: 1.15 }}
        >
          {item.text}
        </button>

        {step !== "feedback" && (
          <>
            <button
              type="button"
              className={`mic ${step === "listening" ? "mic--listening" : ""}`}
              aria-label={step === "listening" ? "Listening" : "Tap and read it out loud"}
              disabled={step !== "ready"}
              onClick={listen}
              style={step === "listening" ? { transform: `scale(${1 + level * 0.15})` } : undefined}
            >
              <svg viewBox="0 0 24 24" width="50" height="50" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#fff" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
            </button>
            <div style={{ fontSize: 16, color: "var(--muted)", minHeight: 22 }}>
              {step === "ready" ? "Tap and say it out loud" : step === "listening" ? "Listening…" : step === "checking" ? "Hmm, let me think…" : ""}
            </div>
          </>
        )}
        {micError && <div className="card read-text" role="alert">Ask a grown-up to allow the microphone.</div>}
      </div>

      {step === "feedback" && last && (
        <div className={`sheet sheet--${sheetKind}`} role="status">
          <div className="sheet__inner">
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 24, fontWeight: 700, color: last.result === "ok" ? "var(--teal-dark)" : "#8A5A00" }}>
              {last.result === "ok" ? (
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--success)" /><path d="M7 12.5l3.2 3.2L17 9" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="var(--try)" /><path d="M8 13.5c1 1.5 2.3 2.2 4 2.2s3-.7 4-2.2" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" /><circle cx="9" cy="9.5" r="1.4" fill="#fff" /><circle cx="15" cy="9.5" r="1.4" fill="#fff" /></svg>
              )}
              {sheetTitle}
            </div>
            {last.result === "ok" || last.final ? (
              <button type="button" className="btn btn--success btn--block" onClick={next}>Continue</button>
            ) : (
              <div style={{ display: "flex", gap: 12 }}>
                <button type="button" className="btn btn--ghost" style={{ flex: 1 }} onClick={() => void say(modelLine(item))}>Hear it</button>
                <button type="button" className="btn btn--try" style={{ flex: 2 }} onClick={retry}>Try again</button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
