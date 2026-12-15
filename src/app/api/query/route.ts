import { z } from "zod";
import { plan } from "@/lib/config";
import { filtersToSearchParams } from "@/lib/jobs/filters";
import { parseQuery } from "@/lib/jobs/query";
import { clientIp, isSameOrigin, rateLimit } from "@/lib/security/rate-limit";

const Body = z.object({ message: z.string().trim().min(2).max(500) });

const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return json({ error: "Forbidden" }, 403);
  if (!req.headers.get("content-type")?.startsWith("application/json")) return json({ error: "Bad request" }, 415);

  const limit = await rateLimit(`query:${clientIp(req.headers)}`, plan.queryLimitPerMinute, 60_000);
  if (!limit.ok) {
    return json({ error: "Trop de recherches d'un coup, réessaie dans une minute." }, 429, { "Retry-After": String(limit.retryAfterS) });
  }

  let body: z.infer<typeof Body>;
  try {
    const raw = await req.text();
    if (raw.length > 4_000) return json({ error: "Message trop long" }, 413);
    body = Body.parse(JSON.parse(raw));
  } catch {
    return json({ error: "Message invalide (2 à 500 caractères)." }, 400);
  }

  const { filters, summary } = parseQuery(body.message);
  return json({ summary, filters, url: `/?${filtersToSearchParams(filters).toString()}` });
}
