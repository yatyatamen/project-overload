import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { Suspense } from "react";

async function DashboardContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("player_id, display_name_en, display_name_zh, role, department, overlay")
    .eq("id", user.id)
    .maybeSingle();

  const displayName =
    profile?.display_name_en ??
    profile?.display_name_zh ??
    user.email ??
    "Assigned player";

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-12">
      <header className="flex flex-col gap-2 border-b border-zinc-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-zinc-500">Player {profile?.player_id ?? "Pending assignment"}</p>
          <h1 className="mt-1 text-3xl font-semibold">{displayName}</h1>
        </div>
        <p className="text-sm text-zinc-600">
          {profile?.role ?? "Role pending"} · {profile?.department ?? "Department pending"}
        </p>
      </header>

      <nav className="grid gap-3 py-8 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Evidence Archive", "/evidence"],
          ["Case Board", "/case-board"],
          ["Findings", "/findings"],
          ["Events", "/events"],
          ["Morse Signal", "/morse-code"],
          ["Help & Safety", "/help"],
        ].map(([label, href]) => (
          <a
            key={href}
            href={href}
            className="rounded-xl border border-zinc-200 p-5 font-semibold hover:border-emerald-700"
          >
            {label}
          </a>
        ))}
      </nav>

      {!profile && (
        <section className="rounded-xl border border-amber-300 bg-amber-50 p-5">
          <h2 className="font-semibold">Account setup is incomplete / 帳戶設定尚未完成</h2>
          <p className="mt-2 text-sm text-zinc-700">
            Your administrator must assign a player ID, role, department, and any permitted X1/X2 overlay.
          </p>
        </section>
      )}
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto min-h-screen max-w-5xl px-6 py-12">
          Loading / 載入中…
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
