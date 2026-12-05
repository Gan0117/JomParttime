import { NextRequest } from "next/server";
import { z } from "zod";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  applyScheduleChange,
  detectDirectScheduleChange,
  IlmuServiceError,
} from "@/backend/services/capture.service";
import { editableCaptureFieldsSchema } from "@/shared/validations/capture";

export const maxDuration = 60;

const changeDetectionRequestSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("detect").default("detect"),
    newMessage: z.string().trim().min(1, "Message is required."),
  }),
  z.object({
    action: z.literal("apply"),
    targetCaptureId: z.string().min(1),
    cancelCommitment: z.boolean().optional(),
    updates: editableCaptureFieldsSchema,
  }),
]);

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const body = await request.json().catch(() => null);

    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    // Allow simple { newMessage } calls without explicit action field
    const normalized =
      typeof body === "object" && body !== null && !("action" in body)
        ? { action: "detect", ...body }
        : body;

    const parsed = changeDetectionRequestSchema.safeParse(normalized);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid change-detection payload.",
        400
      );
    }

    if (parsed.data.action === "apply") {
      const result = await applyScheduleChange(
        user.id,
        parsed.data.targetCaptureId,
        parsed.data.updates,
        parsed.data.cancelCommitment ?? false
      );
      return ok(result);
    }

    const scheduleChange = await detectDirectScheduleChange(
      user.id,
      parsed.data.newMessage
    );
    return ok({ scheduleChange });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }
    if (error instanceof IlmuServiceError) {
      return fail(error.code, error.message, error.status);
    }

    return fail(
      "AI_UNAVAILABLE",
      "Unable to check schedule changes right now.",
      503
    );
  }
}
