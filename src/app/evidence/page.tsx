import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { Suspense } from "react";

async function EvidenceContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: evidence } = await supabase
    .from("evidence")
    .select("code, title_en, title_zh")
    .order("code");

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-12">
      <a className="text-sm text-emerald-700" href="/dashboard">
        ← Dashboard
      </a>
      <h1 className="mt-4 text-3xl font-semibold">Evidence Archive / 證據檔案庫</h1>
      <p className="mt-2 text-zinc-600">
        Only evidence scheduled for release is shown. / 只顯示已排程發布的證據。
      </p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {evidence?.map((item) => (
          <article key={item.code} className="rounded-xl border border-zinc-200 p-5">
            <p className="text-sm font-semibold text-emerald-700">{item.code}</p>
            <h2 className="mt-2 font-semibold">{item.title_en}</h2>
            <p className="mt-1 text-zinc-600">{item.title_zh}</p>
          </article>
        ))}
      </div>

      {(!evidence || evidence.length === 0) && (
        <p className="mt-8 rounded-xl border border-zinc-200 p-5 text-zinc-600">
          No evidence has been released yet. / 尚未發布任何證據。
        </p>
      )}
    </main>
  );
}

export default function EvidencePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto min-h-screen max-w-5xl px-6 py-12">
          Loading / 載入中…
        </main>
      }
    >
      <EvidenceContent />
    </Suspense>
  );
}
