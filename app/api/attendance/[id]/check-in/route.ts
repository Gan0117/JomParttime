import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { submitCheckIn } from "@/backend/services/attendance.service";
import { StorageValidationError } from "@/backend/supabase/storage";

export const runtime = "nodejs";

function parseOptionalCoord(raw: FormDataEntryValue | null): number | null {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? num : null;
}

// Dynamic segment [id] represents applicationId (unified with [id]/verify & [id]/flag per Next.js App Router slug rules).
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("WORKER");
    const { id } = await context.params;
    const formData = await request.formData().catch(() => null);

    if (!formData) {
      return fail("VALIDATION_ERROR", "Expected multipart/form-data.", 400);
    }

    const photo = formData.get("photo");
    if (!(photo instanceof File)) {
      return fail("VALIDATION_ERROR", "Live camera photo is required.", 400);
    }

    const result = await submitCheckIn(user.id, id, {
      photoFile: photo,
      latitude: parseOptionalCoord(formData.get("latitude")),
      longitude: parseOptionalCoord(formData.get("longitude")),
    });

    return ok(result, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    if (error instanceof StorageValidationError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to process check-in right now.", 500);
  }
}
