import "server-only";
import { plan } from "../config";

export interface RateLimitResult {
  ok: boolean;
  retryAfterS: number;
}

/**
 * Fixed-window rate limiter.
 * - "memory" (free): fine for one server instance.
 * - "upstash" (free tier, then paid): shared between all instances (needed on Vercel at scale).
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  return plan.rateLimitStore === "upstash" ? upstash(key, limit, windowMs) : memory(key, limit, windowMs);
}

const buckets = new Map<string, { count: number; resetAt: number }>();

function memory(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterS: 0 };
  }
  b.count++;
  return b.count > limit ? { ok: false, retryAfterS: Math.ceil((b.resetAt - now) / 1000) } : { ok: true, retryAfterS: 0 };
}

/** Upstash Redis REST API (no extra dependency). Fails closed if misconfigured or unreachable. */
async function upstash(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return { ok: false, retryAfterS: 60 };
  try {
    const res = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", `rl:${key}`],
        ["PEXPIRE", `rl:${key}`, String(windowMs), "NX"],
        ["PTTL", `rl:${key}`],
      ]),
      signal: AbortSignal.timeout(3_000),
      cache: "no-store",
    });
    if (!res.ok) return { ok: false, retryAfterS: 60 };
    const [incr, , pttl] = (await res.json()) as Array<{ result: number }>;
    const retryAfterS = Math.max(1, Math.ceil(Number(pttl?.result ?? windowMs) / 1000));
    return Number(incr?.result) > limit ? { ok: false, retryAfterS } : { ok: true, retryAfterS: 0 };
  } catch {
    return { ok: false, retryAfterS: 60 };
  }
}

/** Client IP as seen by the hosting proxy. Only trust these headers behind a proxy you control (Vercel, Cloudflare...). */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-real-ip") ??
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown"
  );
}

/** Rejects cross-site browser calls so other sites cannot use the endpoint. */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return req.headers.get("sec-fetch-site") === "same-origin";
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
