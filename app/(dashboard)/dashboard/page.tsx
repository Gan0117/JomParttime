// Minimal P2-T1 home so the "Home"/"Dashboard" nav target resolves.
// P2-T4 replaces this with the full role-aware KPI dashboard (REQUIREMENTS.md §15.5–15.6).
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { DashboardWelcome } from "@/frontend/components/layout/DashboardWelcome";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <DashboardWelcome
      role={user.role}
      fullName={user.fullName}
      companyName={user.employerProfile?.companyName ?? null}
    />
  );
}
