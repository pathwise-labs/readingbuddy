"use client";
import { useRef, useState } from "react";

/** Grown-up check: hold the button for 3 seconds (too fiddly for a 4-year-old by accident). */
export default function HoldGate({ onPass }: { onPass: () => void }) {
  const [pct, setPct] = useState(0);
  const timer = useRef<number | null>(null);
  const start = () => {
    const t0 = performance.now();
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / 3000);
      setPct(p);
      if (p >= 1) { onPass(); return; }
      timer.current = requestAnimationFrame(tick);
    };
    timer.current = requestAnimationFrame(tick);
  };
  const stop = () => { if (timer.current) cancelAnimationFrame(timer.current); setPct(0); };
  return (
    <div className="card" style={{ display: "flex", flexDirection: "column", gap: 14, alignItems: "center", textAlign: "center" }}>
      <h2 style={{ margin: 0 }}>Grown-ups only</h2>
      <p style={{ margin: 0, color: "var(--muted)" }}>Press and hold the button for 3 seconds.</p>
      <button
        type="button"
        className="btn btn--ghost"
        style={{ position: "relative", overflow: "hidden", minWidth: 240 }}
        onPointerDown={start}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !e.repeat) start(); }}
        onKeyUp={stop}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span aria-hidden="true" style={{ position: "absolute", inset: 0, width: `${pct * 100}%`, background: "var(--success-tint)" }} />
        <span style={{ position: "relative" }}>{pct > 0 ? "Keep holding…" : "Hold to continue"}</span>
      </button>
    </div>
  );
}
