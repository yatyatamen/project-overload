import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AdminConsole } from "@/components/AdminConsole";
import { getGuardianUser } from "@/utils/supabase/guardian";

async function AdminContent() {
  if (!(await getGuardianUser())) {
    redirect("/login");
  }

  return <AdminConsole />;
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-6 py-12">Loading staff controls…</div>}>
      <AdminContent />
    </Suspense>
  );
}
