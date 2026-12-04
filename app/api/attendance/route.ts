import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { listWorkerAttendanceShifts } from "@/backend/services/attendance.service";

export async function GET() {
  try {
    const user = await requireRole("WORKER");
    const shifts = await listWorkerAttendanceShifts(user.id);
    return ok({ shifts });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load attendance shifts.", 500);
  }
}
