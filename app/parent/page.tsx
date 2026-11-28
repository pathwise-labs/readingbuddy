"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import HoldGate from "@/components/HoldGate";
import Mango from "@/components/Mango";
import { STAGES } from "@/lib/curriculum";
import { addChild, deleteChild, isMastered, load, progressOf, setChildVoice, stageStatus, toPractise, unlockedStages, type Child } from "@/lib/progress";
import { AVATARS, avatarOf } from "@/lib/avatars";
import { DEFAULT_VOICE, VOICES, voiceOrDefault } from "@/lib/voices";
import VoicePicker from "@/components/VoicePicker";

export default function Parent() {
  const [passed, setPassed] = useState(false);
  const [children, setChildren] = useState<Child[]>([]);
  const [adding, setAdding] = useState(false);
  const refresh = () => setChildren(load().children);
  useEffect(refresh, []);

  if (!passed) {
    return (
      <main className="screen" style={{ justifyContent: "center" }}>
        <div style={{ display: "flex", justifyContent: "center" }}><Mango size={110} /></div>
        <HoldGate onPass={() => setPassed(true)} />
        <Link href="/" className="btn btn--ghost btn--block">Back</Link>
      </main>
    );
  }

  return (
    <main className="screen screen--wide">
      <header style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <Mango size={56} />
        <h1 style={{ margin: 0, fontSize: 28, flex: 1, whiteSpace: "nowrap" }}>Grown-ups</h1>
        <Link href="/" className="btn btn--primary" style={{ fontSize: 15, padding: "12px 18px", minHeight: 48 }}>Reading</Link>
      </header>

      {children.length === 0 && !adding && (
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h2 style={{ margin: 0 }}>Welcome to Reading Buddy</h2>
          <p style={{ margin: 0, lineHeight: 1.5 }}>Reading Buddy listens to your child read aloud and helps with letter sounds, blending and tricky words. Lessons take 5 to 8 minutes.</p>
          <button type="button" className="btn btn--primary" onClick={() => setAdding(true)}>Add a reader</button>
        </div>
      )}

      {adding && <AddReader onDone={() => { setAdding(false); refresh(); }} onCancel={() => setAdding(false)} />}

      {children.map((c) => <ChildCard key={c.id} child={c} onDeleted={refresh} />)}

      {children.length > 0 && !adding && (
        <button type="button" className="btn btn--ghost" onClick={() => setAdding(true)}>Add another reader</button>
      )}

      <section className="card" style={{ fontSize: 15, lineHeight: 1.55, color: "var(--muted)" }}>
        <h2 style={{ margin: "0 0 6px", fontSize: 18, color: "var(--cocoa)" }}>Privacy</h2>
        Reading Buddy keeps only a nickname, an avatar and reading results, saved on this device. Voice clips are sent to our
        speech service to check the reading, then thrown away; they are never stored. There is no chat, no ads and no tracking.
      </section>
    </main>
  );
}

function AddReader({ onDone, onCancel }: { onDone: () => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATARS[0].id);
  const [consent, setConsent] = useState(false);
  const [voice, setVoice] = useState(DEFAULT_VOICE);
  const ok = name.trim().length > 0 && consent;
  return (
    <form className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}
      onSubmit={(e) => { e.preventDefault(); if (ok) { addChild(name, avatar, voice); onDone(); } }}>
      <h2 style={{ margin: 0 }}>Add a reader</h2>
      <label style={{ display: "flex", flexDirection: "column", gap: 6, fontWeight: 600 }}>
        First name or nickname
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} autoComplete="off"
          style={{ font: "inherit", fontSize: 20, padding: "12px 14px", borderRadius: 14, border: "2px solid var(--line)" }} />
        <span style={{ fontWeight: 400, fontSize: 13, color: "var(--muted)" }}>No surname needed. Reading Buddy says this name out loud.</span>
      </label>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontWeight: 600, marginBottom: 8 }}>Pick an avatar</legend>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {AVATARS.map((a) => (
            <label key={a.id} style={{ cursor: "pointer" }}>
              <input type="radio" name="avatar" value={a.id} checked={avatar === a.id} onChange={() => setAvatar(a.id)} className="sr-only" />
              <span aria-label={a.id} style={{ fontSize: 34, width: 64, height: 64, borderRadius: 32, background: a.bg, display: "flex", alignItems: "center", justifyContent: "center", border: `4px solid ${avatar === a.id ? "var(--mango)" : "transparent"}` }}>{a.face}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <VoicePicker value={voice} onChange={setVoice} name={name.trim()} group="new" />
      <label style={{ display: "flex", gap: 10, alignItems: "flex-start", lineHeight: 1.45 }}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} style={{ width: 22, height: 22, marginTop: 2 }} />
        <span>I am this child&apos;s parent, guardian or teacher, and I agree that their voice can be sent to our speech service to check their reading. Clips are deleted straight away.</span>
      </label>
      <div style={{ display: "flex", gap: 12 }}>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn--primary" style={{ flex: 1 }} disabled={!ok}>Save reader</button>
      </div>
    </form>
  );
}

function ChildCard({ child, onDeleted }: { child: Child; onDeleted: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const [voice, setVoice] = useState(voiceOrDefault(child.voice));
  const [editVoice, setEditVoice] = useState(false);
  const voiceInfo = VOICES.find((v) => v.id === voice)!;
  const p = progressOf(child.id);
  const a = avatarOf(child.avatar);
  const open = unlockedStages(p);
  const current = open[open.length - 1];
  const mastered = Object.values(p.items).filter(isMastered).length;
  const weekAgo = Date.now() - 7 * 864e5;
  const week = p.lessons.filter((l) => Date.parse(l.date) > weekAgo);
  const minutes = Math.round(week.reduce((s, l) => s + l.seconds, 0) / 60);
  const practise = toPractise(p);

  return (
    <section className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <span aria-hidden="true" style={{ fontSize: 34, width: 60, height: 60, borderRadius: 30, background: a.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>{a.face}</span>
        <div style={{ flex: 1 }}>
          <h2 style={{ margin: 0, fontSize: 24 }}>{child.nickname}</h2>
          <div style={{ color: "var(--muted)" }}>Stage {current}: {STAGES[current - 1].title}</div>
        </div>
      </div>
      {editVoice ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <VoicePicker value={voice} name={child.nickname} group={child.id}
            onChange={(id) => { setVoice(id); setChildVoice(child.id, id); }} />
          <button type="button" className="btn btn--ghost" onClick={() => setEditVoice(false)}>Done</button>
        </div>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 12, background: "var(--cream)", borderRadius: 16, padding: "10px 14px" }}>
          <span style={{ flex: 1 }}>Reading Buddy&apos;s voice: <strong>{voiceInfo.name}</strong> <span style={{ color: "var(--muted)", fontSize: 14 }}>({voiceInfo.accent}, {voiceInfo.blurb.toLowerCase()})</span></span>
          <button type="button" className="btn btn--ghost" style={{ fontSize: 14, minHeight: 44, padding: "8px 16px" }} onClick={() => setEditVoice(true)}>Change</button>
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12 }}>
        <Stat label="Sounds and words learned" value={`${mastered}`} />
        <Stat label="Lessons this week" value={`${week.length}`} />
        <Stat label="Minutes this week" value={`${minutes}`} />
        <Stat label="Stars" value={`${p.stars}`} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div className="label">Stage progress</div>
        {STAGES.map((s) => {
          const st = stageStatus(p, s.n);
          return (
            <div key={s.n} style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ width: 130, fontSize: 15 }}>{s.n}. {s.title}</span>
              <div className="bar"><span style={{ width: `${(st.mastered / st.total) * 100}%`, background: st.done ? "var(--success)" : "var(--mango)" }} /></div>
              <span style={{ width: 48, textAlign: "right", fontSize: 14, color: "var(--muted)" }}>{st.mastered}/{st.total}</span>
            </div>
          );
        })}
      </div>
      <div>
        <div className="label" style={{ marginBottom: 8 }}>Practise at home</div>
        {practise.length ? (
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {practise.map((i) => <span key={i.id} className="tile" style={{ fontSize: 24, cursor: "default" }}>{i.text}</span>)}
          </div>
        ) : <p style={{ margin: 0, color: "var(--muted)" }}>Nothing yet. Words to practise appear here after a few lessons.</p>}
      </div>
      <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
        {confirm ? (
          <>
            <span style={{ alignSelf: "center", fontSize: 14 }}>Delete {child.nickname} and all their progress? This can&apos;t be undone.</span>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirm(false)}>Keep</button>
            <button type="button" className="btn btn--try" onClick={() => { deleteChild(child.id); onDeleted(); }}>Delete</button>
          </>
        ) : (
          <button type="button" className="btn btn--ghost" style={{ fontSize: 14, minHeight: 44, padding: "10px 16px" }} onClick={() => setConfirm(true)}>Delete reader</button>
        )}
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: "var(--cream)", borderRadius: 16, padding: "12px 14px" }}>
      <div style={{ fontSize: 28, fontWeight: 700, color: "var(--mango-dark)" }}>{value}</div>
      <div style={{ fontSize: 13, color: "var(--muted)" }}>{label}</div>
    </div>
  );
}
