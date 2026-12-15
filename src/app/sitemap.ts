import type { MetadataRoute } from "next";
import { unstable_cache } from "next/cache";
import { getSitemapJobs } from "@/lib/jobs/search";
import { siteUrl } from "@/lib/site";

// Reads the database: never prerender at build time. The query result is cached for an hour
// so crawlers do not hit the database on every request (cacheComponents is off, so no "use cache").
export const dynamic = "force-dynamic";

const cachedJobs = unstable_cache(
  async () => (await getSitemapJobs(5000)).map((r) => ({ id: r.id, publishedAt: r.publishedAt.toISOString() })),
  ["sitemap-jobs"],
  { revalidate: 3600 },
);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const rows = await cachedJobs();
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    ...rows.map((r) => ({ url: `${base}/jobs/${encodeURIComponent(r.id)}`, lastModified: new Date(r.publishedAt) })),
  ];
}
