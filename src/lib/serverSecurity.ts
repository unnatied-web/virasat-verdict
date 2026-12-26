import crypto from "node:crypto";
import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { ArtifactCategory } from "@/lib/types";

const RATE_BUCKETS = new Map<string, { count: number; resetAt: number }>();

interface VerifiedAppraisalPayload {
  userId: string;
  category: ArtifactCategory;
  customCategory?: string;
  estimatedEra: string;
  materialAssessment: string;
  estimatedValueINR: { min: number; max: number };
  confidenceScore: number;
  requiresPhysicalLabCheck: boolean;
  recommendedVerificationCenter: string;
  possibleAntiquityOver100Years: boolean;
  isGenuineArtifact: boolean;
  matchesDescription: boolean;
  issuedAt: number;
  expiresAt: number;
}

function getSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is missing.");
  return url;
}

function getSupabasePublicKey(): string {
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) throw new Error("Supabase public key is missing.");
  return key;
}

export function getSupabaseAdminClient(): SupabaseClient {
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;

  if (!serviceKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is missing in environment variables."
    );
  }

  return createClient(getSupabaseUrl(), serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getSupabaseAnonServerClient(): SupabaseClient {
  return createClient(getSupabaseUrl(), getSupabasePublicKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function calculateAgeFromDob(dobString: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dobString.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dob = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(dob.getTime()) ||
    dob.getUTCFullYear() !== year ||
    dob.getUTCMonth() !== month - 1 ||
    dob.getUTCDate() !== day
  ) {
    return null;
  }

  const now = new Date();
  let age = now.getUTCFullYear() - year;
  const monthDiff = now.getUTCMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) {
    age -= 1;
  }
  return age;
}

function isUserVerifiedAdult(user: User): boolean {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  if (meta.adult_verified === true) {
    if (typeof meta.date_of_birth === "string") {
      const age = calculateAgeFromDob(meta.date_of_birth);
      return age !== null && age >= 18;
    }
    return true;
  }
  return false;
}

export async function requireAuthenticatedUser(
  request: Request,
  options?: { requireAdult?: boolean }
): Promise<
  | { ok: true; user: User; token: string }
  | { ok: false; status: number; error: string }
> {
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length).trim()
    : "";

  if (!token) {
    return {
      ok: false,
      status: 401,
      error: "Please sign in with a verified 18+ account to use Virasat AI.",
    };
  }

  try {
    const supabase = getSupabaseAnonServerClient();
    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data.user) {
      return {
        ok: false,
        status: 401,
        error: "Your session expired. Please sign in again.",
      };
    }

    if (!data.user.email_confirmed_at) {
      return {
        ok: false,
        status: 403,
        error: "Please confirm your email address before using AI tools.",
      };
    }

    if (options?.requireAdult && !isUserVerifiedAdult(data.user)) {
      return {
        ok: false,
        status: 403,
        error:
          "18+ adult verification is required. Please complete the 18+ age check in your account.",
      };
    }

    return { ok: true, user: data.user, token };
  } catch {
    return {
      ok: false,
      status: 500,
      error: "Authentication check failed on server.",
    };
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

export function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();

  if (RATE_BUCKETS.size > 2000) {
    for (const [key, entry] of RATE_BUCKETS.entries()) {
      if (entry.resetAt <= now) RATE_BUCKETS.delete(key);
    }
  }

  const current = RATE_BUCKETS.get(bucketKey);
  if (!current || current.resetAt <= now) {
    RATE_BUCKETS.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getSigningSecret(): string {
  const secret = process.env.APP_SIGNING_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;

  const fallback =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.GEMINI_API_KEY ||
    "virasat-dev-fallback-secret";
  return crypto.createHash("sha256").update(fallback).digest("hex");
}

export function signAppraisalToken(payload: VerifiedAppraisalPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyAppraisalToken(
  token: string,
  expectedUserId: string
): VerifiedAppraisalPayload | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, providedSig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as VerifiedAppraisalPayload;

    if (
      !parsed ||
      parsed.userId !== expectedUserId ||
      !parsed.isGenuineArtifact ||
      !parsed.matchesDescription ||
      Date.now() > parsed.expiresAt
    ) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function requireAdultWithRateLimit(request: Request, keyPrefix: string, maxRequests: number, windowMs: number, limitLabel: string) {
  const auth = await requireAuthenticatedUser(request, { requireAdult: true });
  if (!auth.ok) return auth;
  const rate = checkRateLimit(`${keyPrefix}:${auth.user.id}`, maxRequests, windowMs);
  if (!rate.allowed) return { ok: false as const, error: `${limitLabel} Please wait ${rate.retryAfterSec}s.`, status: 429 };
  return auth;
}
