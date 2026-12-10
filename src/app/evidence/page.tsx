"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";

type PublicEvidence = {
  clueId: string;
  titleEn: string;
  titleZh: string;
  contentEn: string;
  contentZh: string;
  releasedAt: string;
};

export default function EvidenceArchivePage() {
  const [evidence, setEvidence] = useState<PublicEvidence[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const response = await fetch("/api/evidence", { cache: "no-store" });
        if (!response.ok) throw new Error("The public evidence list could not be loaded.");
        const result = (await response.json()) as PublicEvidence[];
        if (active) {
          setEvidence(result);
          setError("");
        }
      } catch {
        if (active) setError("The public evidence list is temporarily unavailable.");
      }
    }
    void refresh();
    const supabase = createClient();
    const channel = supabase
      .channel("public-evidence-release")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "public_event_feed" },
        () => void refresh(),
      )
      .subscribe();
    const timerId = window.setInterval(() => void refresh(), 15000);
    return () => {
      active = false;
      window.clearInterval(timerId);
      void supabase.removeChannel(channel);
    };
  }, []);

  return (
    <main className="page-shell">
      <header className="page-heading">
        <div>
          <span className="section-label">AUTHORIZED PUBLIC RELEASES</span>
          <h1>Evidence archive</h1>
          <p>Only material explicitly approved for public release appears here. Physical evidence remains the source record.</p>
        </div>
      </header>
      {error && <p className="error-state" role="alert">{error}</p>}
      {evidence.length === 0 ? (
        <section className="panel empty-state">No evidence has been approved for digital public release.</section>
      ) : (
        <section className="space-y-4">
          {evidence.map((item) => (
            <article className="panel" key={item.clueId}>
              <span className="section-label">{item.clueId} · APPROVED PUBLIC SUMMARY</span>
              <h2 className="mt-2 text-xl font-semibold">{item.titleEn}</h2>
              <p className="mt-1 text-zinc-600">{item.titleZh}</p>
              <p className="mt-4 leading-relaxed">{item.contentEn}</p>
              <p className="mt-3 leading-relaxed text-zinc-600">{item.contentZh}</p>
              <p className="mt-4 text-xs text-zinc-500">Released {new Date(item.releasedAt).toLocaleString()} · Private original remains sealed.</p>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
