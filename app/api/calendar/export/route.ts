import { NextResponse } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail } from "@/backend/http/api-response";
import { exportWorkerCalendarIcs } from "@/backend/services/calendar.service";

export async function GET() {
  try {
    const user = await requireRole("WORKER");
    const icsContent = await exportWorkerCalendarIcs(user.id);

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="jomparttime-schedule.ics"',
      },
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to export calendar.", 500);
  }
}
