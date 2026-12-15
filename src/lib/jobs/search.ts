import "server-only";
import { and, arrayOverlaps, count, desc, eq, gte, inArray, isNotNull, or, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { getDb } from "../db/client";
import { jobs, type JobRow } from "../db/schema";
import { expandCandidateRegions } from "./classify";
import type { Filters } from "./filters";

export const PAGE_SIZE = 25;

export type JobListItem = Omit<JobRow, "descriptionHtml" | "searchVector" | "searchText">;

function where(f: Filters): SQL | undefined {
  const c: SQL[] = [];
  if (f.q) {
    // websearch_to_tsquery never throws on user syntax and is parameterized.
    const ts = sql`${jobs.searchVector} @@ websearch_to_tsquery('simple', ${f.q})`;
    // Substring fallback on the title only for plain queries of 4+ chars ("soc" must not match "Associate").
    const plain = f.q.length >= 4 && !/\bor\b/i.test(f.q);
    c.push(
      plain ? or(ts, sql`${jobs.title} ILIKE ${"%" + f.q.replace(/[\\%_]/g, (m) => "\\" + m) + "%"}`)! : ts,
    );
  }
  if (f.categories?.length) c.push(inArray(jobs.category, f.categories));
  if (f.worldwideOnly) c.push(arrayOverlaps(jobs.regions, ["WORLDWIDE"]));
  else if (f.regions?.length) {
    // Candidate-side expansion: a German candidate fits Germany, Europe and worldwide jobs.
    c.push(arrayOverlaps(jobs.regions, expandCandidateRegions(f.regions)));
  }
  if (f.seniorities?.length) c.push(inArray(jobs.seniority, f.seniorities));
  if (f.sources?.length) c.push(inArray(jobs.source, f.sources));
  if (f.contracts?.length) c.push(inArray(jobs.contract, f.contracts));
  if (f.eorOnly) c.push(eq(jobs.eor, true));
  if (f.minSalary) c.push(gte(sql`coalesce(${jobs.salaryMax}, ${jobs.salaryMin})`, f.minSalary));
  if (f.withSalaryOnly) c.push(isNotNull(jobs.salaryMin));
  if (f.postedWithinDays) c.push(gte(jobs.publishedAt, new Date(Date.now() - f.postedWithinDays * 86_400_000)));
  return c.length ? and(...c) : undefined;
}

export async function searchJobs(f: Filters): Promise<{ items: JobListItem[]; total: number; page: number; pages: number }> {
  const db = await getDb();
  const page = f.page ?? 1;
  const w = where(f);
  const [[{ value: total }], items] = await Promise.all([
    db.select({ value: count() }).from(jobs).where(w),
    db
    .select({
      id: jobs.id, source: jobs.source, externalId: jobs.externalId, title: jobs.title,
      company: jobs.company, companyLogo: jobs.companyLogo, category: jobs.category, tags: jobs.tags,
      seniority: jobs.seniority, employmentType: jobs.employmentType, contract: jobs.contract, eor: jobs.eor, locationText: jobs.locationText,
      regions: jobs.regions, salaryMin: jobs.salaryMin, salaryMax: jobs.salaryMax,
      salaryCurrency: jobs.salaryCurrency, salaryPeriod: jobs.salaryPeriod, sourceUrl: jobs.sourceUrl,
      applyUrl: jobs.applyUrl, publishedAt: jobs.publishedAt, firstSeenAt: jobs.firstSeenAt, lastSeenAt: jobs.lastSeenAt,
    })
    .from(jobs)
    .where(w)
    .orderBy(desc(jobs.publishedAt), jobs.id)
    .limit(PAGE_SIZE)
    .offset((page - 1) * PAGE_SIZE),
  ]);
  return { items, total: Number(total), page, pages: Math.max(1, Math.ceil(Number(total) / PAGE_SIZE)) };
}

export const getJob = cache(async (id: string): Promise<JobRow | null> => {
  if (id.length > 200) return null;
  const db = await getDb();
  const [row] = await db.select().from(jobs).where(eq(jobs.id, id)).limit(1);
  return row ?? null;
});

export async function getSitemapJobs(limit = 5000): Promise<Array<{ id: string; publishedAt: Date }>> {
  const db = await getDb();
  return db
    .select({ id: jobs.id, publishedAt: jobs.publishedAt })
    .from(jobs)
    .orderBy(desc(jobs.publishedAt), jobs.id)
    .limit(limit);
}

export async function getStats() {
  const db = await getDb();
  const rows = await db.select({ source: jobs.source, n: count() }).from(jobs).groupBy(jobs.source);
  return rows.map((r) => ({ source: r.source, n: Number(r.n) }));
}

/** Number of jobs open to each region (a job listing several regions counts once per region). */
export async function getRegionCounts(): Promise<Record<string, number>> {
  const db = await getDb();
  const rows = await db.execute<{ region: string; n: number | string }>(
    sql`select r as region, count(*) as n from ${jobs}, unnest(${jobs.regions}) as r group by r`,
  );
  const list = (Array.isArray(rows) ? rows : (rows as unknown as { rows: Array<{ region: string; n: number | string }> }).rows) ?? [];
  return Object.fromEntries(list.map((r) => [r.region, Number(r.n)]));
}
