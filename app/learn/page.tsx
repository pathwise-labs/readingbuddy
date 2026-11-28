"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Mango from "@/components/Mango";
import { STAGES } from "@/lib/curriculum";
import { activeChild, progressOf, stageStatus, unlockedStages, type Child, type ChildProgress } from "@/lib/progress";
import { avatarOf } from "@/lib/avatars";

const OFFSETS = [0, 70, 0, -70];

export default function Learn() {
  const router = useRouter();
  const [child, setChild] = useState<Child | null>(null);
  const [p, setP] = useState<ChildProgress | null>(null);

  useEffect(() => {
    const c = activeChild();
    if (!c) { router.replace("/"); return; }
    setChild(c);
    setP(progressOf(c.id));
  }, [router]);

  if (!child || !p) return null;
  const open = unlockedStages(p);
  const current = open[open.length - 1];
  const a = avatarOf(child.avatar);

  return (
    <main className="screen">
      <header style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Link href="/" className="icon-btn" aria-label="Change reader">
          <span aria-hidden="true" style={{ fontSize: 26 }}>{a.face}</span>
        </Link>
        <div style={{ flex: 1, fontSize: 22, fontWeight: 700 }}>{child.nickname}</div>
        <div aria-label={`${p.stars} stars`} style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 20, color: "var(--mango-dark)" }}>
          <StarIcon /> {p.stars}
        </div>
        <div aria-label={`${p.stickers.length} stickers`} style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: 20, color: "var(--teal-dark)" }}>
          <StickerIcon /> {p.stickers.length}
        </div>
      </header>

      <div className="card" style={{ background: "var(--mango)", borderColor: "var(--mango-dark)", color: "#fff", boxShadow: "0 5px 0 var(--mango-dark)" }}>
        <div style={{ fontSize: 13, letterSpacing: "0.12em", textTransform: "uppercase", opacity: 0.9, fontWeight: 600 }}>Stage {current}</div>
        <div style={{ fontSize: 24, fontWeight: 700 }}>{STAGES[current - 1].title}</div>
        <div className="read-text" style={{ fontSize: 18, opacity: 0.95 }}>{STAGES[current - 1].subtitle}</div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, padding: "12px 0 24px", position: "relative" }}>
        {STAGES.map((s, i) => {
          const unlocked = open.includes(s.n);
          const st = stageStatus(p, s.n);
          const isCurrent = s.n === current;
          return (
            <div key={s.n} style={{ transform: `translateX(${OFFSETS[i % 4]}px)`, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => router.push(`/lesson?stage=${s.n}`)}
                aria-label={`Stage ${s.n}: ${s.title}${unlocked ? "" : " (locked)"}`}
                style={{
                  width: 92, height: 86, borderRadius: 46, border: 0, cursor: unlocked ? "pointer" : "not-allowed",
                  background: unlocked ? (st.done ? "var(--success)" : "var(--mango)") : "#E6DCCF",
                  boxShadow: `0 8px 0 ${unlocked ? (st.done ? "var(--teal-dark)" : "var(--mango-dark)") : "#CDBFAE"}`,
                  color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
                  outline: isCurrent ? "6px solid rgba(255,122,26,0.25)" : "none", outlineOffset: 6,
                }}
              >
                {unlocked ? (st.done ? <CheckIcon /> : <StarIcon size={40} color="#fff" />) : <LockIcon />}
              </button>
              <div style={{ fontWeight: 700, fontSize: 16, color: unlocked ? "var(--cocoa)" : "#A8988A" }}>{s.title}</div>
              {unlocked && <div style={{ fontSize: 13, color: "var(--muted)" }}>{st.mastered}/{st.total} learned</div>}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 0, top: 170 }} aria-hidden="true"><Mango size={92} /></div>
      </div>

      <button type="button" className="btn btn--primary btn--block" onClick={() => router.push(`/lesson?stage=${current}`)}>
        Start reading
      </button>
    </main>
  );
}

function StarIcon({ size = 24, color = "var(--mango)" }: { size?: number; color?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.2l-5.9 3.2 1.3-6.5L2.5 9.3l6.6-.8z" fill={color} /></svg>;
}
function StickerIcon() {
  return <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 4h16v10l-6 6H4z" fill="var(--teal)" /><path d="M14 20v-6h6" fill="#0C7A6B" /></svg>;
}
function CheckIcon() {
  return <svg viewBox="0 0 24 24" width="42" height="42" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function LockIcon() {
  return <svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="#B5A594" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" stroke="#B5A594" strokeWidth="2.5" fill="none" /></svg>;
}
