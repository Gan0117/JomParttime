import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { listWorkerApplications } from "@/backend/services/job.service";
import { ApplicationsList } from "@/frontend/components/marketplace/ApplicationsList";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "WORKER") redirect("/employer/jobs");

  const applications = await listWorkerApplications(user);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">My applications</p>
      <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
        Application status
      </h1>
      <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
        Accepted shifts appear in your calendar automatically.
      </p>
      <div className="mt-6">
        <ApplicationsList applications={applications} />
      </div>
    </main>
  );
}
