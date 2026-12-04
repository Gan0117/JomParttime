import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { getEmployerDashboard, getWorkerDashboard } from "@/backend/services/dashboard.service";
import { EmployerDashboard } from "@/frontend/components/layout/EmployerDashboard";
import { WorkerDashboard } from "@/frontend/components/layout/WorkerDashboard";

export const dynamic = "force-dynamic";

/** Role dashboards (REQUIREMENTS.md §15.5 worker, §15.6 employer). */
export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  if (user.role === "EMPLOYER") {
    const data = await getEmployerDashboard(user);
    return <EmployerDashboard data={data} companyName={user.employerProfile?.companyName ?? null} />;
  }

  const data = await getWorkerDashboard(user);
  return <WorkerDashboard data={data} fullName={user.fullName} />;
}
