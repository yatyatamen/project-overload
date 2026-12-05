export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
        Project Evergreen
      </p>
      <h1 className="mt-3 text-4xl font-semibold">Local setup is ready</h1>
      <p className="mt-4 text-lg text-zinc-600">
        The Next.js app is running and configured to use the existing Supabase project.
      </p>
      <p className="mt-2 text-lg text-zinc-600">
        本地設定已就緒。此 Next.js 網站已連接到既有的 Supabase 專案。
      </p>
    </main>
  );
}
