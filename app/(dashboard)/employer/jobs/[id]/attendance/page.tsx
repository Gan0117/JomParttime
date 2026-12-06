import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, MapPin, Users } from "lucide-react";
import { getCurrentUser } from "@/backend/auth/session";
import { listJobAttendanceForEmployer } from "@/backend/services/attendance.service";
import { PicVerifyCard } from "@/frontend/components/attendance/PicVerifyCard";

export const dynamic = "force-dynamic";

export default async function EmployerJobAttendancePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "EMPLOYER") {
    redirect("/attendance");
  }

  const { id } = await params;
  const { job, items } = await listJobAttendanceForEmployer(
    user.id,
    id,
    user.employerProfile?.id
  );

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href={`/employer/jobs/${job.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6b7280] hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Details
        </Link>

        <div className="mt-4 mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
            PIC ATTENDANCE VERIFICATION
          </p>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
            {job.title}
          </h1>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#6b7280]">
            <MapPin className="h-4 w-4" />
            {job.venue}
          </p>
        </div>

        {items.length === 0 ? (
          <div className="rounded-[20px] border border-[#e5e7eb] bg-white p-10 text-center">
            <Users className="mx-auto h-8 w-8 text-[#9ca3af]" />
            <h2 className="mt-3 font-heading text-lg font-semibold text-[#09090b]">
              No accepted workers assigned yet
            </h2>
            <p className="mt-1 text-sm text-[#6b7280]">
              Accept applicants on the job page to view and verify their live
              attendance evidence here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {items.map((item) => (
              <PicVerifyCard key={item.applicationId} item={item} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
