import "server-only";
import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/backend/supabase/admin";

export const COMCARD_MAX_BYTES = 10 * 1024 * 1024; // 10MB

const ALLOWED_COMCARD_MIME_MAP: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export class StorageValidationError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "StorageValidationError";
    this.code = code;
    this.status = status;
  }
}

export function validateComCardFile(file: File): {
  contentType: string;
  ext: string;
} {
  if (!file || file.size === 0) {
    throw new StorageValidationError(
      "VALIDATION_ERROR",
      "Uploaded file is empty.",
      400
    );
  }

  if (file.size > COMCARD_MAX_BYTES) {
    throw new StorageValidationError(
      "FILE_TOO_LARGE",
      "ComCard file must be 10MB or smaller.",
      400
    );
  }

  const ext = ALLOWED_COMCARD_MIME_MAP[file.type];
  if (!ext) {
    throw new StorageValidationError(
      "UNSUPPORTED_FILE_TYPE",
      "Unsupported file type. Please upload PDF, JPEG, PNG, or WebP.",
      400
    );
  }

  return { contentType: file.type, ext };
}

export function buildComCardStoragePath(workerId: string, ext: string): string {
  const timestamp = Date.now();
  const random = crypto.randomUUID();
  return `comcards/${workerId}/${timestamp}-${random}.${ext}`;
}

export async function uploadPrivateFile(
  bucket: string,
  path: string,
  buffer: Buffer,
  contentType: string
): Promise<string> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.storage.from(bucket).upload(path, buffer, {
    contentType,
    upsert: false,
  });

  if (error) {
    throw new StorageValidationError(
      "STORAGE_UPLOAD_FAILED",
      "Unable to store file in private storage.",
      502
    );
  }

  return path;
}

export async function createSignedFileUrl(
  bucket: string,
  path: string,
  expiresInSec = 3600
): Promise<string | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSec);

  if (error || !data?.signedUrl) {
    return null;
  }

  return data.signedUrl;
}
