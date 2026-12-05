import { NextRequest } from "next/server";
import { AuthError, getCurrentUser, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import { createJobs, listOpenJobs } from "@/backend/services/job.service";
import { createJobSchema, jobListQuerySchema } from "@/shared/validations/job";

export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("UNAUTHORIZED", "Authentication required.", 401);

    const params = Object.fromEntries(
      [...request.nextUrl.searchParams.entries()].filter(([, value]) => value !== "")
    );
    const parsed = jobListQuerySchema.safeParse(params);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid filters.", 400);
    }
    const jobs = await listOpenJobs(parsed.data);
    return ok({ jobs });
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to load jobs.", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("EMPLOYER");
    const body = await request.json().catch(() => null);
    if (!body) return fail("VALIDATION_ERROR", "Invalid JSON request body.", 400);

    const parsed = createJobSchema.safeParse(body);
    if (!parsed.success) {
      return fail("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Invalid job input.", 400);
    }
    const jobs = await createJobs(user, parsed.data);
    return ok({ job: jobs[0], jobs }, 201);
  } catch (error) {
    if (error instanceof AuthError) return fail(error.code, error.message, error.status);
    return fail("INTERNAL_ERROR", "Unable to create job.", 500);
  }
}
