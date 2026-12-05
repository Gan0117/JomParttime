import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { extractWorkerComCard } from "@/backend/services/comcard.service";
import { IlmuServiceError } from "@/backend/services/ilmu.service";
import { StorageValidationError } from "@/backend/supabase/storage";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const formData = await request.formData().catch(() => null);

    if (!formData) {
      return fail("VALIDATION_ERROR", "Expected multipart/form-data.", 400);
    }

    const rawFile = formData.get("file");
    const rawText = formData.get("textContent");

    const file = rawFile instanceof File ? rawFile : null;
    const textContent = typeof rawText === "string" ? rawText : null;

    const result = await extractWorkerComCard(user.id, { file, textContent });
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    if (error instanceof StorageValidationError) {
      return fail(error.code, error.message, error.status);
    }
    if (error instanceof IlmuServiceError) {
      return fail(error.code, error.message, error.status);
    }

    return fail(
      "AI_UNAVAILABLE",
      "Unable to parse ComCard right now. Please enter your details manually.",
      503
    );
  }
}
