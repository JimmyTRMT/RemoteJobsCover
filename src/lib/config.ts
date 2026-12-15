/**
 * Free vs paid switches. All env vars (.env.local in dev, Vercel settings in prod), no code change needed.
 *
 * | Service       | Free (default)                        | Paid / scalable                               |
 * |---------------|---------------------------------------|-----------------------------------------------|
 * | Database      | no DATABASE_URL (embedded, dev only)  | DATABASE_URL=postgres://... (Neon/Supabase    |
 * |               |                                       |   free tiers, then paid plans, same variable) |
 * | Rate limiting | RATE_LIMIT_STORE=memory               | RATE_LIMIT_STORE=upstash (+ UPSTASH_REDIS_*)  |
 * | Job volume    | HIMALAYAS_MAX_PAGES=50 (~1 000 jobs)  | raise it (bigger DB, longer cron)             |
 * |               | HIMALAYAS_FREELANCE_PAGES=25 (~500)   | raise it for more freelance jobs              |
 */

type RateLimitStore = "memory" | "upstash";

function pick<T extends string>(value: string | undefined, allowed: readonly T[], fallback: T): T {
  const v = value?.trim().toLowerCase();
  return (allowed as readonly string[]).includes(v ?? "") ? (v as T) : fallback;
}

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return value && Number.isFinite(n) && n > 0 ? n : fallback;
}

export const plan = {
  rateLimitStore: pick<RateLimitStore>(process.env.RATE_LIMIT_STORE, ["memory", "upstash"], "memory"),
  queryLimitPerMinute: num(process.env.QUERY_LIMIT_PER_MINUTE, 30),
} as const;
