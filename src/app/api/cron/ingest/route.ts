import { timingSafeEqual } from "node:crypto";
import { runIngest } from "@/lib/jobs/ingest";

// Fetching every source can take a while.
export const maxDuration = 300;

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 32) return false; // disabled unless a strong secret is configured
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

/** Called by Vercel Cron (GET with "Authorization: Bearer $CRON_SECRET") or any scheduler. */
export async function GET(req: Request) {
  if (!authorized(req)) return new Response("Unauthorized", { status: 401 });
  const reports = await runIngest();
  return Response.json({ reports }, { headers: { "Cache-Control": "no-store" } });
}
