export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
        Project Evergreen
      </p>
      <h1 className="mt-3 text-4xl font-semibold">Project Evergreen</h1>
      <p className="mt-4 text-lg text-zinc-600">
        Role-aware case management for the Project Evergreen investigation.
      </p>
      <p className="mt-2 text-lg text-zinc-600">
        專為 Project Evergreen 調查而設的角色權限案件管理系統。
      </p>
      <a
        href="/login"
        className="mt-8 inline-flex w-fit rounded-lg bg-emerald-700 px-5 py-3 font-semibold text-white"
      >
        Sign in / 登入
      </a>
    </main>
  );
}
