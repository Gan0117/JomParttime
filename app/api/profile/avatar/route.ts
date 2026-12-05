import { NextRequest } from "next/server";
import sharp from "sharp";
import { getCurrentUser, invalidateUserCache } from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import { fail, ok } from "@/backend/http/api-response";
import {
  StorageValidationError,
  uploadAvatarImage,
  validateAvatarFile,
} from "@/backend/supabase/storage";
import { STORAGE_BUCKETS } from "@/shared/constants";

export const runtime = "nodejs";

/** POST /api/profile/avatar — upload & center-crop 400x400 JPEG avatar for Worker or Employer. */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return fail("UNAUTHORIZED", "Authentication required.", 401);
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return fail("VALIDATION_ERROR", "Expected multipart/form-data.", 400);
    }

    const rawFile = formData.get("file");
    if (!(rawFile instanceof File)) {
      return fail("VALIDATION_ERROR", "Please select an image file.", 400);
    }

    validateAvatarFile(rawFile);

    const rawBuffer = Buffer.from(await rawFile.arrayBuffer());
    const processed = await sharp(rawBuffer)
      .rotate()
      .resize(400, 400, { fit: "cover", position: "centre" })
      .jpeg({ quality: 85 })
      .toBuffer();

    await uploadAvatarImage(STORAGE_BUCKETS.COMCARDS, user.id, processed);

    const avatarUrl = `/api/profile/avatar/${user.id}?v=${Date.now()}`;
    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl },
    });
    invalidateUserCache(user.email);

    return ok({ avatarUrl });
  } catch (error) {
    if (error instanceof StorageValidationError) {
      return fail(error.code, error.message, error.status);
    }
    return fail("INTERNAL_ERROR", "Unable to upload profile photo.", 500);
  }
}
