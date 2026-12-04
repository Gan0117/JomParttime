import { redirect } from "next/navigation";
import { getCurrentUser } from "@/backend/auth/session";
import { getUnifiedWorkerCalendar } from "@/backend/services/calendar.service";
import { ShiftCalendar } from "@/frontend/components/calendar/ShiftCalendar";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.role !== "WORKER") {
    redirect("/employer/profile");
  }

  const { events, summary } = await getUnifiedWorkerCalendar(user.id, {
    includePending: true,
  });

  return (
    <main className="min-h-screen bg-white">
      <ShiftCalendar initialEvents={events} initialSummary={summary} />
    </main>
  );
}
