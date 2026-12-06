import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, Camera, Clock, MapPin } from "lucide-react";
import { getCurrentUser } from "@/backend/auth/session";
import { listWorkerAttendanceShifts } from "@/backend/services/attendance.service";
import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";

export const dynamic = "force-dynamic";

function AttendanceStatusBadge({ status }: { status: string }) {
  if (status === "VERIFIED" || status === "CHECKED_IN") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#dcfce7] px-2.5 py-0.5 text-xs font-medium text-[#15803d]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#22c55e]" />
        {status}
      </span>
    );
  }
  if (status === "FLAGGED_FOR_REVIEW") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fee2e2] px-2.5 py-0.5 text-xs font-medium text-[#b91c1c]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#dc2626]" />
        FLAGGED_FOR_REVIEW
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fef3c7] px-2.5 py-0.5 text-xs font-medium text-[#b45309]">
      <span className="h-1.5 w-1.5 rounded-full bg-[#d97706]" />
      {status}
    </span>
  );
}

async function AttendanceShiftList({
  userId,
  workerProfileId,
}: {
  userId: string;
  workerProfileId?: string;
}) {
  const shifts = await listWorkerAttendanceShifts(userId, workerProfileId, {
    includeSignedUrls: false,
  });

  if (shifts.length === 0) {
    return (
      <div className="rounded-[20px] border border-[#e5e7eb] bg-white p-10 text-center">
        <Camera className="mx-auto h-8 w-8 text-[#9ca3af]" />
        <h2 className="mt-3 font-heading text-lg font-semibold text-[#09090b]">
          No accepted marketplace shifts yet
        </h2>
        <p className="mt-1 text-sm text-[#6b7280]">
          Once an employer accepts your shift application, you can check in
          and check out here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {shifts.map((shift) => (
        <article
          key={shift.applicationId}
          className="flex flex-col justify-between gap-4 rounded-[20px] border border-[#e5e7eb] bg-white p-5 sm:flex-row sm:items-center sm:p-6"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-heading text-lg font-semibold text-[#09090b]">
                {shift.jobTitle}
              </h2>
              <AttendanceStatusBadge status={shift.status} />
            </div>
            <p className="text-xs text-[#6b7280]">{shift.companyName}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-[#374151]">
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#1d4ed8]" />
                {new Date(shift.startAt).toLocaleString("en-MY", {
                  timeZone: "Asia/Kuala_Lumpur",
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                –{" "}
                {new Date(shift.endAt).toLocaleTimeString("en-MY", {
                  timeZone: "Asia/Kuala_Lumpur",
                  timeStyle: "short",
                })}{" "}
                MYT
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#6b7280]" />
                {shift.venue}
              </span>
            </div>
          </div>

          <Link
            href={`/attendance/${shift.applicationId}`}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#09090b] px-5 text-sm font-semibold text-white hover:bg-[#18181b]"
          >
            <Camera className="h-4 w-4" />
            Open Check-In / Check-Out
          </Link>
        </article>
      ))}
    </div>
  );
}

export default async function WorkerAttendanceListPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }
  if (user.role !== "WORKER") {
    redirect("/employer/jobs");
  }

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
              LIVE ATTENDANCE · MYT (UTC+8)
            </p>
            <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
              Shift Check-In &amp; Check-Out
            </h1>
            <p className="mt-1.5 text-sm text-[#6b7280] sm:text-base">
              Compulsory live camera evidence with server timestamps and
              tamper-evident watermarks.
            </p>
          </div>

          <Link
            href="/calendar"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[#e5e7eb] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#f3f4f6]"
          >
            <Calendar className="h-4 w-4 text-[#1d4ed8]" />
            Back to Calendar
          </Link>
        </div>

        <Suspense fallback={<PageBodySkeleton variant="list" />}>
          <AttendanceShiftList
            userId={user.id}
            workerProfileId={user.workerProfile?.id}
          />
        </Suspense>
      </div>
    </main>
  );
}
