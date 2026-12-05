import { NextRequest } from "next/server";
import { AuthError, requireRole } from "@/backend/auth/session";
import { fail, ok } from "@/backend/http/api-response";
import {
  extractDirectJobPreview,
  IlmuServiceError,
} from "@/backend/services/capture.service";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const user = await requireRole("WORKER");
    const contentType = request.headers.get("content-type") ?? "";

    let originalText: string | null = null;
    let imageBase64: string | undefined;
    let mimeType: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData().catch(() => null);
      if (!formData) {
        return fail("VALIDATION_ERROR", "Invalid multipart form data.", 400);
      }

      const rawText = formData.get("originalText");
      originalText = typeof rawText === "string" ? rawText : null;

      const rawFile = formData.get("file");
      if (rawFile instanceof File && rawFile.size > 0) {
        if (!rawFile.type.startsWith("image/")) {
          return fail(
            "UNSUPPORTED_FILE_TYPE",
            "Chat screenshot must be a JPEG, PNG, or WebP image.",
            400
          );
        }
        if (rawFile.size > 10 * 1024 * 1024) {
          return fail(
            "FILE_TOO_LARGE",
            "Screenshot must be 10MB or smaller.",
            400
          );
        }
        const buf = Buffer.from(await rawFile.arrayBuffer());
        imageBase64 = buf.toString("base64");
        mimeType = rawFile.type;
      }
    } else {
      const body = (await request.json().catch(() => null)) as {
        originalText?: string;
      } | null;
      originalText =
        typeof body?.originalText === "string" ? body.originalText : null;
    }

    const result = await extractDirectJobPreview(user.id, {
      originalText,
      imageBase64,
      mimeType,
    });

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
      "Unable to extract job details right now. Please enter them manually.",
      503
    );
  }
}
