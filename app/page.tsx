"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Mango from "@/components/Mango";
import { load, setActive, type Child } from "@/lib/progress";
import { avatarOf } from "@/lib/avatars";

export default function Home() {
  const router = useRouter();
  const [children, setChildren] = useState<Child[] | null>(null);
  useEffect(() => setChildren(load().children), []);

  const choose = (c: Child) => { setActive(c.id); router.push("/learn"); };

  return (
    <main className="screen" style={{ alignItems: "center", textAlign: "center", justifyContent: "center" }}>
      <Mango size={150} mood="happy" />
      <h1 style={{ margin: 0, fontSize: 44, fontWeight: 700 }}>Reading Buddy</h1>
      <p className="read-text" style={{ margin: 0, fontSize: 20, color: "var(--muted)" }}>Read with your Reading Buddy!</p>

      {children === null ? null : children.length === 0 ? (
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: 14, width: "100%" }}>
          <p className="read-text" style={{ margin: 0, fontSize: 19 }}>Ask a grown-up to set up your reader.</p>
          <Link href="/parent" className="btn btn--primary btn--block">Grown-ups: get started</Link>
        </div>
      ) : (
        <>
          <h2 style={{ margin: "8px 0 0", fontSize: 24 }}>Who&apos;s reading today?</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 16, width: "100%" }}>
            {children.map((c) => {
              const a = avatarOf(c.avatar);
              return (
                <button key={c.id} type="button" className="btn btn--ghost" onClick={() => choose(c)}
                  style={{ flexDirection: "column", padding: 18, textTransform: "none", letterSpacing: 0 }}>
                  <span aria-hidden="true" style={{ fontSize: 56, width: 88, height: 88, borderRadius: 44, background: a.bg, display: "flex", alignItems: "center", justifyContent: "center" }}>{a.face}</span>
                  <span style={{ fontSize: 22 }}>{c.nickname}</span>
                </button>
              );
            })}
          </div>
          <Link href="/parent" style={{ marginTop: 12, color: "var(--muted)", fontSize: 15 }}>For grown-ups</Link>
        </>
      )}
    </main>
  );
}
