import "server-only";
import crypto from "node:crypto";
import { createSupabaseAdminClient } from "@/backend/supabase/admin";

export const COMCARD_MAX_BYTES = 10 * 1024 * 1024; // 10MB
export const AVATAR_MAX_BYTES = 5 * 1024 * 1024; // 5MB

const ALLOWED_COMCARD_MIME_MAP: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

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

const SIGNED_URL_CACHE_MAX_ENTRIES = 500;
const SIGNED_URL_CACHE_TTL_MS = 30 * 60 * 1000; // 30m TTL for 60m signed URLs

interface CachedSignedUrlEntry {
  signedUrl: string;
  expiresAt: number;
}

const signedUrlCache = new Map<string, CachedSignedUrlEntry>();

function getCachedSignedUrl(bucket: string, path: string): string | null {
  const key = `${bucket}:${path}`;
  const entry = signedUrlCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    signedUrlCache.delete(key);
    return null;
  }
  return entry.signedUrl;
}

function setCachedSignedUrl(
  bucket: string,
  path: string,
  signedUrl: string,
  expiresInSec: number
): void {
  if (expiresInSec <= 0) return;
  const ttlMs = Math.min(
    SIGNED_URL_CACHE_TTL_MS,
    Math.floor((expiresInSec * 1000) / 2)
  );
  if (ttlMs <= 0) return;
  const key = `${bucket}:${path}`;
  if (signedUrlCache.has(key)) {
    signedUrlCache.delete(key);
  } else if (signedUrlCache.size >= SIGNED_URL_CACHE_MAX_ENTRIES) {
    const oldestKey = signedUrlCache.keys().next().value;
    if (oldestKey !== undefined) {
      signedUrlCache.delete(oldestKey);
    }
  }
  signedUrlCache.set(key, {
    signedUrl,
    expiresAt: Date.now() + ttlMs,
  });
}

export async function createSignedFileUrl(
  bucket: string,
  path: string,
  expiresInSec = 3600
): Promise<string | null> {
  if (!path) return null;

  const cached = getCachedSignedUrl(bucket, path);
  if (cached) {
    return cached;
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSec);

  if (error || !data?.signedUrl) {
    return null;
  }

  setCachedSignedUrl(bucket, path, data.signedUrl, expiresInSec);
  return data.signedUrl;
}

export async function createSignedFileUrls(
  bucket: string,
  paths: string[],
  expiresInSec = 3600
): Promise<Map<string, string | null>> {
  const result = new Map<string, string | null>();
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  if (uniquePaths.length === 0) {
    return result;
  }

  const missingPaths: string[] = [];
  for (const path of uniquePaths) {
    const cached = getCachedSignedUrl(bucket, path);
    if (cached) {
      result.set(path, cached);
    } else {
      result.set(path, null);
      missingPaths.push(path);
    }
  }

  if (missingPaths.length === 0) {
    return result;
  }

  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage
    .from(bucket)
    .createSignedUrls(missingPaths, expiresInSec);

  if (error || !data) {
    return result;
  }

  data.forEach((item, index) => {
    const path = item.path ?? missingPaths[index];
    if (!path || item.error || !item.signedUrl) {
      return;
    }
    setCachedSignedUrl(bucket, path, item.signedUrl, expiresInSec);
    result.set(path, item.signedUrl);
  });

  return result;
}

export function validateAvatarFile(file: File): void {
  if (!file || file.size === 0) {
    throw new StorageValidationError(
      "VALIDATION_ERROR",
      "Uploaded image is empty.",
      400
    );
  }

  if (file.size > AVATAR_MAX_BYTES) {
    throw new StorageValidationError(
      "FILE_TOO_LARGE",
      "Profile photo must be 5MB or smaller.",
      400
    );
  }

  if (!ALLOWED_AVATAR_MIME_TYPES.has(file.type)) {
    throw new StorageValidationError(
      "UNSUPPORTED_FILE_TYPE",
      "Unsupported file type. Please upload JPEG, PNG, or WebP.",
      400
    );
  }
}

export async function uploadAvatarImage(
  bucket: string,
  userId: string,
  buffer: Buffer
): Promise<string> {
  const path = `avatars/${userId}/avatar.jpg`;
  const admin = createSupabaseAdminClient();
  const { error } = await admin.storage.from(bucket).upload(path, buffer, {
    contentType: "image/jpeg",
    upsert: true,
  });

  if (error) {
    throw new StorageValidationError(
      "STORAGE_UPLOAD_FAILED",
      "Unable to store profile photo.",
      502
    );
  }

  return path;
}

export async function downloadPrivateFile(
  bucket: string,
  path: string
): Promise<ArrayBuffer | null> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.storage.from(bucket).download(path);
  if (error || !data) {
    return null;
  }
  return data.arrayBuffer();
}
