import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { getUnifiedWorkerCalendar } from "@/backend/services/calendar.service";
import { calendarQuerySchema } from "@/shared/validations/calendar";

export async function GET(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const { searchParams } = new URL(request.url);

    const parsed = calendarQuerySchema.safeParse({
      from: searchParams.get("from") ?? undefined,
      to: searchParams.get("to") ?? undefined,
      includePending: searchParams.get("includePending") !== "false",
    });

    if (!parsed.success) {
      return fail("VALIDATION_ERROR", "Invalid calendar query parameters.", 400);
    }

    const result = await getUnifiedWorkerCalendar(user.id, {
      from: parsed.data.from ? new Date(parsed.data.from) : undefined,
      to: parsed.data.to ? new Date(parsed.data.to) : undefined,
      includePending: parsed.data.includePending,
    });

    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load worker calendar.", 500);
  }
}
