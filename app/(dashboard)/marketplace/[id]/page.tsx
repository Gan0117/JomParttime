import { notFound, redirect } from "next/navigation";
import { AuthError, getCurrentUser } from "@/backend/auth/session";
import { getJobDetailForViewer } from "@/backend/services/job.service";
import { JobDetailView } from "@/frontend/components/marketplace/JobDetailView";

export const dynamic = "force-dynamic";

export default async function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const job = await getJobDetailForViewer(id, user).catch((error: unknown) => {
    if (error instanceof AuthError && error.status === 404) notFound();
    throw error;
  });

  return <JobDetailView job={job} />;
}
