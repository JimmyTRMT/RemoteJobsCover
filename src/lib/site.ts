import { z } from "zod";

const DEFAULT_SITE_URL = "http://localhost:3000";

/** Public base URL, without trailing slash: NEXT_PUBLIC_SITE_URL, else the Vercel production URL, else localhost. */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const raw = process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : DEFAULT_SITE_URL);
  return z.string().url().catch(DEFAULT_SITE_URL).parse(raw).replace(/\/+$/, "");
}
