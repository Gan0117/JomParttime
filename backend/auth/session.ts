import "server-only";
import { cache } from "react";
import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";
import { createSupabaseServerClient } from "@/backend/supabase/server";

export type CurrentUser = Prisma.UserGetPayload<{
  include: {
    workerProfile: true;
    employerProfile: true;
  };
}>;

export class AuthError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.status = status;
  }
}

// ---------------------------------------------------------------------------
// Module-level JWKS cache (10 min TTL)
// createSupabaseServerClient() constructs a fresh GoTrueClient per request, so
// its internal JWKS cache is empty on every navigation unless we pass `{ jwks }`.
// Caching the public ES256/RS256 JWKS keeps full cryptographic JWT verification
// while eliminating the ~140-315ms per-request Auth HTTPS round-trip.
// ---------------------------------------------------------------------------
interface CachedJwks {
  keys: Array<Record<string, unknown>>;
  expiresAt: number;
}

const JWKS_TTL_MS = 10 * 60 * 1000;
let jwksCache: CachedJwks | null = null;
let jwksInFlight: Promise<CachedJwks | null> | null = null;

async function getCachedJwks(): Promise<{ keys: Array<Record<string, unknown>> } | null> {
  const now = Date.now();
  if (jwksCache && jwksCache.expiresAt > now) {
    return { keys: jwksCache.keys };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return null;

  if (!jwksInFlight) {
    jwksInFlight = (async () => {
      try {
        const res = await fetch(`${supabaseUrl}/auth/v1/.well-known/jwks.json`, {
          signal: AbortSignal.timeout(4000),
          cache: "no-store",
        });
        if (!res.ok) return null;
        const body = (await res.json()) as { keys?: Array<Record<string, unknown>> };
        if (!Array.isArray(body?.keys) || body.keys.length === 0) return null;
        jwksCache = {
          keys: body.keys,
          expiresAt: Date.now() + JWKS_TTL_MS,
        };
        return jwksCache;
      } catch {
        return null;
      } finally {
        jwksInFlight = null;
      }
    })();
  }

  const resolved = await jwksInFlight;
  return resolved ? { keys: resolved.keys } : null;
}

// ---------------------------------------------------------------------------
// Bounded in-memory CurrentUser cache (15s TTL, max 200 entries, keyed by email)
// Cuts warm SSR getCurrentUser() DB lookup from ~760ms down to ~0ms.
// Invalidated on every profile, avatar, passport, and Telegram mutation.
// ---------------------------------------------------------------------------
const USER_CACHE_TTL_MS = 15_000;
const USER_CACHE_MAX_ENTRIES = 200;

interface CachedUserEntry {
  user: CurrentUser;
  expiresAt: number;
}

const userCache = new Map<string, CachedUserEntry>();

function normalizeEmailKey(email: string): string {
  return email.trim().toLowerCase();
}

function getCachedUser(email: string): CurrentUser | null {
  const key = normalizeEmailKey(email);
  const entry = userCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    userCache.delete(key);
    return null;
  }
  return entry.user;
}

function setCachedUser(email: string, user: CurrentUser): void {
  const key = normalizeEmailKey(email);
  if (userCache.has(key)) {
    userCache.delete(key);
  } else if (userCache.size >= USER_CACHE_MAX_ENTRIES) {
    const oldestKey = userCache.keys().next().value;
    if (oldestKey !== undefined) {
      userCache.delete(oldestKey);
    }
  }
  userCache.set(key, {
    user,
    expiresAt: Date.now() + USER_CACHE_TTL_MS,
  });
}

export function invalidateUserCache(email?: string | null): void {
  if (!email) return;
  userCache.delete(normalizeEmailKey(email));
}

export function invalidateUserCacheById(userId?: string | null): void {
  if (!userId) return;
  for (const [key, entry] of userCache.entries()) {
    if (entry.user.id === userId) {
      userCache.delete(key);
      return;
    }
  }
}

export function clearUserCache(): void {
  userCache.clear();
}

const loadCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createSupabaseServerClient();
  let email: string | null = null;

  // Fast path: verify the signed JWT locally via getClaims() using cached JWKS
  // without an Auth server HTTP round-trip.
  try {
    if (typeof supabase.auth.getClaims === "function") {
      const cachedJwks = await getCachedJwks();
      const firstAttempt = await supabase.auth.getClaims(
        undefined,
        cachedJwks
          ? ({ jwks: cachedJwks } as Parameters<typeof supabase.auth.getClaims>[1])
          : undefined
      );
      const claimEmail = firstAttempt.data?.claims?.email;
      if (!firstAttempt.error && typeof claimEmail === "string" && claimEmail.length > 0) {
        email = claimEmail;
      } else if (cachedJwks && firstAttempt.error) {
        // Key may have rotated; clear JWKS cache and retry once.
        jwksCache = null;
        const retry = await supabase.auth.getClaims();
        const retryEmail = retry.data?.claims?.email;
        if (!retry.error && typeof retryEmail === "string" && retryEmail.length > 0) {
          email = retryEmail;
        }
      }
    }
  } catch {
    // Fall back to getUser() below if local JWT claim verification fails or is unsupported.
  }

  if (!email) {
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();

    if (error || !authUser?.email) {
      return null;
    }
    email = authUser.email;
  }

  const cached = getCachedUser(email);
  if (cached) {
    return cached;
  }

  const user = await prisma.user.findUnique({
    where: { email },
    relationLoadStrategy: "join",
    include: {
      workerProfile: true,
      employerProfile: true,
    },
  });

  if (user) {
    setCachedUser(email, user);
  }

  return user;
});

export async function getCurrentUser(): Promise<CurrentUser | null> {
  return loadCurrentUser();
}

export async function requireRole(
  allowedRoles: UserRole | UserRole[]
): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthError("UNAUTHORIZED", "Authentication required.", 401);
  }

  const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

  if (!roles.includes(user.role)) {
    throw new AuthError(
      "FORBIDDEN",
      "You do not have permission to perform this action.",
      403
    );
  }

  return user;
}

export function isModerator(user: Pick<CurrentUser, "email"> | null): boolean {
  if (!user?.email) {
    return false;
  }

  const raw = process.env.MODERATOR_EMAILS;
  if (!raw) {
    return false;
  }

  const allowed = raw
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return allowed.includes(user.email.toLowerCase());
}

export async function requireModerator(): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    throw new AuthError("UNAUTHORIZED", "Authentication required.", 401);
  }

  if (!isModerator(user)) {
    throw new AuthError(
      "FORBIDDEN",
      "Moderator access required.",
      403
    );
  }

  return user;
}
