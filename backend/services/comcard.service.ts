import "server-only";
import sharp from "sharp";
import {
  AuthError,
  invalidateUserCache,
  invalidateUserCacheById,
  type CurrentUser,
} from "@/backend/auth/session";
import { prisma } from "@/backend/db/prisma";
import {
  extractComCardWithIlmu,
  IlmuServiceError,
} from "@/backend/services/ilmu.service";
import {
  buildComCardStoragePath,
  createSignedFileUrl,
  uploadPrivateFile,
  validateComCardFile,
} from "@/backend/supabase/storage";
import { STORAGE_BUCKETS } from "@/shared/constants";
import type {
  ComCardExtractionResult,
  UpdateWorkerProfileInput,
  WorkerProfileDto,
} from "@/shared/validations/profile";

function toWorkerProfileDto(
  user: {
    id: string;
    email: string;
    fullName: string;
    avatarUrl: string | null;
    workerProfile: {
      id: string;
      headline: string | null;
      bio: string | null;
      phone: string | null;
      languages: string[];
      skills: string[];
      heightCm: number | null;
      weightKg: number | null;
      comCardUrl: string | null;
      passportToken: string;
      isPassportPublic: boolean;
    } | null;
  },
  comCardSignedUrl: string | null
): WorkerProfileDto {
  if (!user.workerProfile) {
    throw new AuthError("FORBIDDEN", "Worker profile not found.", 403);
  }

  return {
    userId: user.id,
    workerProfileId: user.workerProfile.id,
    email: user.email,
    fullName: user.fullName,
    avatarUrl: user.avatarUrl,
    headline: user.workerProfile.headline,
    bio: user.workerProfile.bio,
    phone: user.workerProfile.phone,
    languages: user.workerProfile.languages,
    skills: user.workerProfile.skills,
    heightCm: user.workerProfile.heightCm,
    weightKg: user.workerProfile.weightKg,
    comCardUrl: user.workerProfile.comCardUrl,
    comCardSignedUrl,
    passportToken: user.workerProfile.passportToken,
    isPassportPublic: user.workerProfile.isPassportPublic,
  };
}

export async function getWorkerProfile(
  userId: string,
  preloadedUser?: CurrentUser | null
): Promise<WorkerProfileDto> {
  const user =
    preloadedUser && preloadedUser.id === userId && preloadedUser.workerProfile
      ? preloadedUser
      : await prisma.user.findUnique({
          where: { id: userId },
          include: { workerProfile: true },
        });

  if (!user || !user.workerProfile) {
    throw new AuthError("NOT_FOUND", "Worker profile not found.", 404);
  }

  const comCardSignedUrl = user.workerProfile.comCardUrl
    ? await createSignedFileUrl(
        STORAGE_BUCKETS.COMCARDS,
        user.workerProfile.comCardUrl
      )
    : null;

  return toWorkerProfileDto(user, comCardSignedUrl);
}

export async function updateWorkerProfile(
  userId: string,
  input: UpdateWorkerProfileInput
): Promise<WorkerProfileDto> {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    include: { workerProfile: true },
  });

  if (!existing || !existing.workerProfile) {
    throw new AuthError("NOT_FOUND", "Worker profile not found.", 404);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      workerProfile: {
        update: {
          ...(input.headline !== undefined ? { headline: input.headline } : {}),
          ...(input.bio !== undefined ? { bio: input.bio } : {}),
          ...(input.phone !== undefined ? { phone: input.phone } : {}),
          languages: input.languages,
          skills: input.skills,
          ...(input.heightCm !== undefined ? { heightCm: input.heightCm } : {}),
          ...(input.weightKg !== undefined ? { weightKg: input.weightKg } : {}),
          ...(input.isPassportPublic !== undefined
            ? { isPassportPublic: input.isPassportPublic }
            : {}),
        },
      },
    },
    include: { workerProfile: true },
  });

  invalidateUserCache(updated.email);

  const comCardSignedUrl = updated.workerProfile?.comCardUrl
    ? await createSignedFileUrl(
        STORAGE_BUCKETS.COMCARDS,
        updated.workerProfile.comCardUrl
      )
    : null;

  return toWorkerProfileDto(updated, comCardSignedUrl);
}

export async function uploadWorkerComCard(
  userId: string,
  file: File
): Promise<{ storagePath: string; signedUrl: string | null }> {
  const profile = await prisma.workerProfile.findUnique({
    where: { userId },
    select: { id: true },
  });

  if (!profile) {
    throw new AuthError("NOT_FOUND", "Worker profile not found.", 404);
  }

  const { contentType, ext } = validateComCardFile(file);
  const storagePath = buildComCardStoragePath(profile.id, ext);
  const buffer = Buffer.from(await file.arrayBuffer());

  await uploadPrivateFile(
    STORAGE_BUCKETS.COMCARDS,
    storagePath,
    buffer,
    contentType
  );

  await prisma.workerProfile.update({
    where: { id: profile.id },
    data: { comCardUrl: storagePath },
  });
  invalidateUserCacheById(userId);

  const signedUrl = await createSignedFileUrl(
    STORAGE_BUCKETS.COMCARDS,
    storagePath
  );

  return { storagePath, signedUrl };
}

export async function extractWorkerComCard(
  userId: string,
  payload: { file?: File | null; textContent?: string | null }
): Promise<{
  extraction: ComCardExtractionResult;
  uploadedComCard: { storagePath: string; signedUrl: string | null } | null;
}> {
  const hasFile = payload.file instanceof File && payload.file.size > 0;
  const textContent = payload.textContent?.trim() || undefined;

  if (!hasFile && !textContent) {
    throw new IlmuServiceError(
      "VALIDATION_ERROR",
      "Please upload a ComCard file or paste ComCard/resume text.",
      400
    );
  }

  let uploadedComCard: {
    storagePath: string;
    signedUrl: string | null;
  } | null = null;
  let imageBase64: string | undefined;
  let mimeType: string | undefined;

  if (hasFile && payload.file) {
    const validated = validateComCardFile(payload.file);
    mimeType = validated.contentType;

    // Upload original ComCard to private storage first
    uploadedComCard = await uploadWorkerComCard(userId, payload.file);

    if (validated.contentType.startsWith("image/")) {
      const rawBuffer = Buffer.from(await payload.file.arrayBuffer());
      try {
        const resizedBuffer = await sharp(rawBuffer)
          .rotate()
          .resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
          .jpeg({ quality: 82 })
          .toBuffer();
        imageBase64 = resizedBuffer.toString("base64");
        mimeType = "image/jpeg";
      } catch {
        imageBase64 = rawBuffer.toString("base64");
      }
    } else if (!textContent) {
      throw new IlmuServiceError(
        "AI_UNAVAILABLE",
        "Your PDF ComCard was uploaded safely, but PDF text cannot be read directly in this parser. Please paste your ComCard text or enter details manually.",
        422
      );
    }
  }

  // Never mutates WorkerProfile fields — returns preview for human confirmation
  const extraction = await extractComCardWithIlmu({
    textContent,
    imageBase64,
    mimeType,
  });

  return { extraction, uploadedComCard };
}
