import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, MapPin } from "lucide-react";
import { getCurrentUser } from "@/backend/auth/session";
import { getWorkerAttendanceDetail } from "@/backend/services/attendance.service";
import { LiveCameraCapture } from "@/frontend/components/attendance/LiveCameraCapture";
import { WatermarkPreview } from "@/frontend/components/attendance/WatermarkPreview";

export const dynamic = "force-dynamic";

export default async function WorkerAttendanceDetailPage({
  params,
}: {
  params: Promise<{ applicationId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "WORKER") {
    redirect("/employer/jobs");
  }

  const { applicationId } = await params;
  const detail = await getWorkerAttendanceDetail(
    user.id,
    applicationId,
    user.workerProfile?.id
  );

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          href="/attendance"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6b7280] hover:text-[#111827]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Attendance
        </Link>

        <div className="mt-4 mb-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
            COMPULSORY LIVE CAMERA ATTENDANCE
          </p>
          <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
            {detail.jobTitle}
          </h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#374151]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#6b7280]" />
              {detail.venue}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
              <Clock className="h-4 w-4 text-[#1d4ed8]" />
              {new Date(detail.startAt).toLocaleString("en-MY", {
                timeZone: "Asia/Kuala_Lumpur",
                dateStyle: "medium",
                timeStyle: "short",
              })}{" "}
              MYT
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_320px]">
          <div className="space-y-6">
            {detail.status === "NOT_STARTED" && (
              <LiveCameraCapture
                applicationId={detail.applicationId}
                eventType="CHECK_IN"
                venue={detail.venue}
              />
            )}

            {detail.status === "CHECKED_IN" && (
              <>
                <WatermarkPreview
                  eventLabel="CHECK-IN"
                  imageUrl={detail.checkInSignedUrl}
                  serverTimestampIso={detail.checkInAt}
                  venue={detail.checkInVenue ?? detail.venue}
                  latitude={detail.checkInLatitude}
                  longitude={detail.checkInLongitude}
                  imageHash={detail.checkInImageHash}
                />

                <LiveCameraCapture
                  applicationId={detail.applicationId}
                  eventType="CHECK_OUT"
                  venue={detail.venue}
                />
              </>
            )}

            {(detail.status === "CHECKED_OUT" ||
              detail.status === "VERIFIED" ||
              detail.status === "FLAGGED_FOR_REVIEW") && (
              <div className="space-y-6">
                <div className="rounded-[20px] border border-[#bbf7d0] bg-[#dcfce7]/50 p-5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#15803d]">
                    <CheckCircle2 className="h-5 w-5 text-[#22c55e]" />
                    <span>
                      Shift Completed —{" "}
                      {detail.status === "VERIFIED"
                        ? "Verified by PIC"
                        : detail.status === "FLAGGED_FOR_REVIEW"
                          ? "Flagged for Review"
                          : "Pending PIC Verification"}
                    </span>
                  </div>
                  {detail.verifiedHours !== null && (
                    <p className="mt-1.5 font-mono text-sm font-semibold text-[#09090b] tabular-nums">
                      Verified Hours: {detail.verifiedHours.toFixed(2)} hrs
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <WatermarkPreview
                    eventLabel="CHECK-IN"
                    imageUrl={detail.checkInSignedUrl}
                    serverTimestampIso={detail.checkInAt}
                    venue={detail.checkInVenue ?? detail.venue}
                    latitude={detail.checkInLatitude}
                    longitude={detail.checkInLongitude}
                    imageHash={detail.checkInImageHash}
                  />
                  <WatermarkPreview
                    eventLabel="CHECK-OUT"
                    imageUrl={detail.checkOutSignedUrl}
                    serverTimestampIso={detail.checkOutAt}
                    venue={detail.checkOutVenue ?? detail.venue}
                    latitude={detail.checkOutLatitude}
                    longitude={detail.checkOutLongitude}
                    imageHash={detail.checkOutImageHash}
                  />
                </div>
              </div>
            )}
          </div>

          <aside>
            <div className="sticky top-6 rounded-[20px] border border-[#e5e7eb] bg-white p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
                ATTENDANCE TIMELINE
              </p>
              <ol className="mt-4 space-y-4 border-l border-[#e5e7eb] pl-4 text-sm">
                <li>
                  <p className="font-semibold text-[#111827]">1. Check-In</p>
                  <p className="text-xs text-[#6b7280]">
                    {detail.checkInAt ? "Completed" : "Awaiting live photo"}
                  </p>
                </li>
                <li>
                  <p className="font-semibold text-[#111827]">2. Check-Out</p>
                  <p className="text-xs text-[#6b7280]">
                    {detail.checkOutAt
                      ? "Completed"
                      : detail.status === "CHECKED_IN"
                        ? "Ready when shift ends"
                        : "Unlocks after check-in"}
                  </p>
                </li>
                <li>
                  <p className="font-semibold text-[#111827]">
                    3. PIC Verification
                  </p>
                  <p className="text-xs text-[#6b7280]">
                    {detail.status === "VERIFIED"
                      ? "Verified"
                      : detail.status === "FLAGGED_FOR_REVIEW"
                        ? "Flagged for review"
                        : "Reviewed by Event PIC"}
                  </p>
                </li>
              </ol>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
