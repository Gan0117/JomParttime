import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  IlmuServiceError,
  runCaptureExtraction,
} from "@/backend/services/capture.service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireRole("WORKER");
    const { id } = await context.params;
    const result = await runCaptureExtraction(user.id, id);
    return ok(result);
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    if (error instanceof IlmuServiceError) {
      return fail(error.code, error.message, error.status);
    }

    return fail(
      "AI_UNAVAILABLE",
      "Unable to extract job details right now.",
      503
    );
  }
}
