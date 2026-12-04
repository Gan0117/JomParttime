import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { uploadWorkerComCard } from "@/backend/services/comcard.service";
import { StorageValidationError } from "@/backend/supabase/storage";

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const formData = await request.formData().catch(() => null);

    if (!formData) {
      return fail("VALIDATION_ERROR", "Expected multipart/form-data.", 400);
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return fail("VALIDATION_ERROR", "Please attach a ComCard file.", 400);
    }

    const uploaded = await uploadWorkerComCard(user.id, file);
    return ok(uploaded, 201);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    if (error instanceof StorageValidationError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to upload ComCard right now.", 500);
  }
}
