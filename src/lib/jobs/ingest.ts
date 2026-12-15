import "server-only";
import { lt, sql } from "drizzle-orm";
import { ensureSchema, getDb } from "../db/client";
import { jobs } from "../db/schema";
import { ALL_SOURCES } from "./sources";
import type { NormalizedJob } from "./types";

export interface IngestReport {
  source: string;
  fetched: number;
  error?: string;
  ms: number;
}

const BATCH = 200;

async function upsert(list: NormalizedJob[]) {
  const db = await getDb();
  for (let i = 0; i < list.length; i += BATCH) {
    const chunk = list.slice(i, i + BATCH);
    await db
      .insert(jobs)
      .values(
        chunk.map((j) => ({
          ...j,
          lastSeenAt: new Date(),
          searchText: [j.title, j.company, j.category, ...j.tags].join(" ").slice(0, 5000),
        })),
      )
      .onConflictDoUpdate({
        target: jobs.id,
        set: {
          title: sql`excluded.title`,
          company: sql`excluded.company`,
          companyLogo: sql`excluded.company_logo`,
          category: sql`excluded.category`,
          tags: sql`excluded.tags`,
          seniority: sql`excluded.seniority`,
          employmentType: sql`excluded.employment_type`,
          contract: sql`excluded.contract`,
          eor: sql`excluded.eor`,
          locationText: sql`excluded.location_text`,
          regions: sql`excluded.regions`,
          salaryMin: sql`excluded.salary_min`,
          salaryMax: sql`excluded.salary_max`,
          salaryCurrency: sql`excluded.salary_currency`,
          salaryPeriod: sql`excluded.salary_period`,
          descriptionHtml: sql`excluded.description_html`,
          sourceUrl: sql`excluded.source_url`,
          applyUrl: sql`excluded.apply_url`,
          publishedAt: sql`coalesce(${jobs.publishedAt}, excluded.published_at)`,
          lastSeenAt: sql`excluded.last_seen_at`,
          searchText: sql`excluded.search_text`,
        },
      });
  }
}

/** Fetches every source (failures are isolated), upserts, and drops stale jobs. */
export async function runIngest(onlySources?: string[]): Promise<IngestReport[]> {
  await ensureSchema(await getDb());
  const sources = onlySources?.length
    ? ALL_SOURCES.filter((s) => onlySources.includes(s.name))
    : ALL_SOURCES;
  const reports = await Promise.all(
    sources.map(async (s): Promise<IngestReport> => {
      const t0 = Date.now();
      try {
        const list = await s.fetchJobs();
        // Deduplicate inside a source (same id twice in one feed).
        const unique = [...new Map(list.map((j) => [j.id, j])).values()];
        await upsert(unique);
        return { source: s.name, fetched: unique.length, ms: Date.now() - t0 };
      } catch (e) {
        return { source: s.name, fetched: 0, error: e instanceof Error ? e.message : String(e), ms: Date.now() - t0 };
      }
    }),
  );
  // Jobs not seen for N days are considered closed.
  const days = Number(process.env.JOB_TTL_DAYS ?? 21);
  const db = await getDb();
  await db.delete(jobs).where(lt(jobs.lastSeenAt, new Date(Date.now() - days * 86_400_000)));
  return reports;
}
