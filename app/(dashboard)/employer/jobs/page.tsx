import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { getCurrentUser, type CurrentUser } from "@/backend/auth/session";
import { listEmployerJobs } from "@/backend/services/job.service";
import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";
import { EmployerJobViews, type EmployerJobsViewKey } from "@/frontend/components/marketplace/EmployerJobViews";

export const dynamic = "force-dynamic";

async function EmployerJobsContent({
  user,
  view,
}: {
  user: CurrentUser;
  view: EmployerJobsViewKey;
}) {
  const jobs = await listEmployerJobs(user);
  return <EmployerJobViews jobs={jobs} view={view} />;
}

export default async function EmployerJobsPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const [{ view: rawView }, user] = await Promise.all([searchParams, getCurrentUser()]);
  const view: EmployerJobsViewKey = rawView === "applications" || rawView === "attendance" ? rawView : "all";
  if (!user) redirect("/login");
  if (user.role !== "EMPLOYER") redirect("/marketplace");

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">My jobs</p>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
            {view === "applications" ? "Applications" : view === "attendance" ? "Attendance" : "Shift listings"}
          </h1>
          <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
            {view === "applications"
              ? "Every shift with applicants. Open one to review ComCards and accept or reject."
              : view === "attendance"
                ? "Check-in and check-out progress of accepted workers. Open a shift to verify or flag."
                : "Manage listings, review applicants and verify attendance per shift."}
          </p>
        </div>
        <Link
          href="/employer/jobs/new"
          className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
        >
          <Plus className="h-4 w-4" />
          Post a Shift
        </Link>
      </div>
      <div className="mt-6">
        <Suspense key={view} fallback={<PageBodySkeleton variant="list" />}>
          <EmployerJobsContent user={user} view={view} />
        </Suspense>
      </div>
    </main>
  );
}
