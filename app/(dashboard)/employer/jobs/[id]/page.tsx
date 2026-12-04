import { notFound, redirect } from "next/navigation";
import { AuthError, getCurrentUser } from "@/backend/auth/session";
import { getEmployerJob, listJobApplicants } from "@/backend/services/job.service";
import { EmployerJobManager } from "@/frontend/components/marketplace/EmployerJobManager";

export const dynamic = "force-dynamic";

export default async function EmployerJobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role !== "EMPLOYER") redirect("/marketplace");

  const { id } = await params;
  const [job, applicants] = await Promise.all([
    getEmployerJob(user, id),
    listJobApplicants(user, id),
  ]).catch((error: unknown) => {
    // Not found and not-owned both render 404 so job IDs are not probeable.
    if (error instanceof AuthError && (error.status === 404 || error.status === 403)) notFound();
    throw error;
  });

  return <EmployerJobManager job={job} applicants={applicants} />;
}
