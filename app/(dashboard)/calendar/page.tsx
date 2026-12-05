import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { getUnifiedWorkerCalendar } from "@/backend/services/calendar.service";
import { ShiftCalendar } from "@/frontend/components/calendar/ShiftCalendar";
import { PageBodySkeleton } from "@/frontend/components/layout/PageSkeleton";

export const dynamic = "force-dynamic";

async function CalendarContent({
  userId,
  workerProfileId,
}: {
  userId: string;
  workerProfileId?: string;
}) {
  const { events, summary } = await getUnifiedWorkerCalendar(userId, {
    includePending: true,
    workerProfileId,
  });

  return <ShiftCalendar initialEvents={events} initialSummary={summary} />;
}

export default async function CalendarPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "WORKER") {
    redirect("/employer/profile");
  }

  return (
    <main className="min-h-screen bg-white">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6b7280]">
              UNIFIED SCHEDULE · MYT (UTC+8)
            </p>
            <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-[-0.02em] text-[#09090b] sm:text-[32px] sm:leading-[38px]">
              Conflict-Free Shift Calendar
            </h1>
            <p className="mt-1.5 mb-6 text-sm text-[#6b7280] sm:text-base">
              All your marketplace shifts and confirmed WhatsApp/Telegram bookings in one place.
            </p>
            <PageBodySkeleton variant="list" />
          </div>
        }
      >
        <CalendarContent
          userId={user.id}
          workerProfileId={user.workerProfile?.id}
        />
      </Suspense>
    </main>
  );
}
