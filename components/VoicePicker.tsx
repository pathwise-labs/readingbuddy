"use client";
import { useEffect, useState } from "react";
import { VOICES, voiceOrDefault } from "@/lib/voices";
import { getStatus, speak, stopSpeaking } from "@/lib/voice";

/** Pick one of Reading Buddy's five voices, with a "Hear" button for each. */
export default function VoicePicker({ value, onChange, name = "", group }: { value?: string; onChange: (id: string) => void; name?: string; group: string }) {
  const selected = voiceOrDefault(value);
  const [playing, setPlaying] = useState<string | null>(null);
  const [demo, setDemo] = useState(false);
  useEffect(() => { void getStatus().then((s) => setDemo(!s.tts)); return () => stopSpeaking(); }, []);

  const preview = async (id: string) => {
    setPlaying(id);
    await speak(`Hi${name ? ` ${name}` : ""}! It's me, your Reading Buddy! Let's read together. Great reading!`, id);
    setPlaying((p) => (p === id ? null : p));
  };

  return (
    <fieldset style={{ border: 0, padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: 8 }}>
      <legend style={{ fontWeight: 600, marginBottom: 8 }}>Reading Buddy&apos;s voice</legend>
      {VOICES.map((v) => {
        const on = v.id === selected;
        return (
          <div key={v.id} style={{
            display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 16,
            border: `2px solid ${on ? "var(--mango)" : "var(--line)"}`, background: on ? "#FFF1E4" : "var(--paper)",
          }}>
            <label style={{ display: "flex", alignItems: "center", gap: 12, flex: 1, cursor: "pointer" }}>
              <input type="radio" name={`voice-${group}`} value={v.id} checked={on} onChange={() => onChange(v.id)} style={{ width: 22, height: 22, accentColor: "#FF7A1A" }} />
              <span style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontWeight: 700, fontSize: 17 }}>{v.name} <span style={{ fontWeight: 500, fontSize: 13, color: "var(--muted)" }}>· {v.accent}</span></span>
                <span style={{ fontSize: 14, color: "var(--muted)" }}>{v.blurb}</span>
              </span>
            </label>
            <button type="button" className="icon-btn" aria-label={`Hear ${v.name}`} onClick={() => void preview(v.id)}
              style={playing === v.id ? { borderColor: "var(--teal)", color: "var(--teal-dark)" } : undefined}>
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" /><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" /></svg>
            </button>
          </div>
        );
      })}
      {demo && <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>Demo mode: every voice uses this device&apos;s voice until the Inworld key is added.</p>}
    </fieldset>
  );
}
