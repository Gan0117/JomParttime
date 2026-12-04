import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  createEmployerDraftsForUser,
  getEmployerTelegramStatus,
  listEmployerBotJobs,
} from "@/backend/services/employer-bot.service";
import { employerBotCreateSchema } from "@/shared/validations/employer-bot";

export async function GET() {
  try {
    const user = await requireRole("EMPLOYER");
    const [telegram, jobs] = await Promise.all([
      getEmployerTelegramStatus(user.id),
      listEmployerBotJobs(user.id),
    ]);

    return ok({ telegram, jobs });
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to load employer bot workspace.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("EMPLOYER");
    const body = await request.json().catch(() => null);

    if (!body) {
      return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);
    }

    const parsed = employerBotCreateSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return fail(
        "VALIDATION_ERROR",
        firstIssue?.message ?? "Invalid employer job blast.",
        400
      );
    }

    const result = await createEmployerDraftsForUser(
      user.id,
      parsed.data.originalText
    );
    return ok(
      {
        jobs: result.jobs,
        extraction: result.extraction,
        defaultedDateTime: result.summary.defaultedDateTime,
      },
      201
    );
  } catch (error) {
    if (error instanceof AuthError) {
      return fail(error.code, error.message, error.status);
    }

    return fail("INTERNAL_ERROR", "Unable to draft job right now.", 500);
  }
}
