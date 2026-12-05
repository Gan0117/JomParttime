import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser, type CurrentUser } from "@/backend/auth/session";
import { getEmployerDashboard, getWorkerDashboard } from "@/backend/services/dashboard.service";
import { EmployerDashboard } from "@/frontend/components/layout/EmployerDashboard";
import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";
import { WorkerDashboard } from "@/frontend/components/layout/WorkerDashboard";

export const dynamic = "force-dynamic";

async function DashboardContent({ user }: { user: CurrentUser }) {
  if (user.role === "EMPLOYER") {
    const data = await getEmployerDashboard(user);
    return (
      <EmployerDashboard
        data={data}
        companyName={user.employerProfile?.companyName ?? null}
      />
    );
  }

  const data = await getWorkerDashboard(user);
  return <WorkerDashboard data={data} fullName={user.fullName} />;
}

/** Role dashboards (REQUIREMENTS.md §15.5 worker, §15.6 employer). */
export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const firstName = user.fullName.trim().split(/\s+/)[0] || user.fullName;

  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
              {user.role === "EMPLOYER"
                ? `Employer · ${user.employerProfile?.companyName ?? "Company"}`
                : "Worker dashboard"}
            </p>
            <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
              {user.role === "EMPLOYER"
                ? "Shift operations"
                : `Welcome back, ${firstName}`}
            </h1>
          </div>
          <PageBodySkeleton variant="dashboard" />
        </main>
      }
    >
      <DashboardContent user={user} />
    </Suspense>
  );
}
