import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { getWorkerAttendanceDetail } from "@/backend/services/attendance.service";

// Dynamic segment [id] represents applicationId (unified with [id]/verify & [id]/flag per Next.js App Router slug rules).
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("WORKER");
    const { id } = await context.params;
    const attendance = await getWorkerAttendanceDetail(user.id, id);
    return ok({ attendance });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load attendance detail.", 500);
  }
}
