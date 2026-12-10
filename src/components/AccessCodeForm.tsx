"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export function AccessCodeForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submitCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const result = (await response.json()) as { destination?: string; error?: string };
      if (!response.ok || !result.destination) {
        throw new Error(result.error ?? "Access code could not be validated.");
      }
      router.replace(result.destination);
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Access code could not be validated.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-shell">
      <header className="page-heading">
        <div>
          <span className="section-label">RESTRICTED ENTRY</span>
          <h2>Secure access</h2>
          <p>Enter your assigned access code to continue to the operation.</p>
        </div>
      </header>
      <section className="panel access-code-panel">
        <form className="space-y-5" onSubmit={submitCode}>
          <label className="block">
            <span className="mb-2 block text-sm font-medium">Access code</span>
            <input
              className="w-full rounded-lg border border-zinc-300 px-4 py-3"
              type="password"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
              autoComplete="one-time-code"
            />
          </label>
          {error && (
            <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              {error}
            </p>
          )}
          <button
            className="w-full rounded-lg bg-emerald-800 px-4 py-3 font-semibold text-white disabled:opacity-60"
            type="submit"
            disabled={loading}
          >
            {loading ? "Checking code…" : "Continue"}
          </button>
        </form>
      </section>
    </div>
  );
}
