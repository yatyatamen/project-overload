import { redirect } from "next/navigation";

export default function RestrictedAccessPage() {
  redirect("/login");
}
