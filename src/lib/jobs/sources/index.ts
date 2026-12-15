import { detectCategory, detectContract, detectEor, detectRegions, detectSeniority, parseSalaryText } from "../classify";
import { fetchJson, fetchTextRetry, sleep } from "../http";
import { safeUrl, sanitizeDescription } from "../sanitize";
import {
  NormalizedJobSchema,
  type JobSource,
  type NormalizedJob,
  type SourceName,
} from "../types";
import { XMLParser } from "fast-xml-parser";

type Raw = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v));
const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : Number(str(v).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const date = (v: unknown): Date => {
  if (typeof v === "number" || /^\d{9,11}$/.test(str(v))) return new Date(Number(v) * 1000);
  const d = new Date(str(v));
  return Number.isNaN(d.getTime()) ? new Date() : d;
};
const period = (v: unknown): NormalizedJob["salaryPeriod"] => {
  const p = str(v).toLowerCase();
  if (/year|annual/.test(p)) return "year";
  if (/month/.test(p)) return "month";
  if (/hour/.test(p)) return "hour";
  return p ? "unknown" : null;
};

/** Validates a candidate job; invalid ones are dropped (and counted) instead of crashing the run. */
function finalize(source: SourceName, candidate: Omit<NormalizedJob, "id" | "source">): NormalizedJob | null {
  const parsed = NormalizedJobSchema.safeParse({
    ...candidate,
    id: `${source}:${candidate.externalId}`,
    source,
    title: candidate.title.trim().slice(0, 300),
    company: (candidate.company.trim() || "Unknown").slice(0, 200),
    tags: candidate.tags.map((t) => t.slice(0, 60)).slice(0, 40),
    locationText: candidate.locationText.slice(0, 500),
  });
  return parsed.success ? parsed.data : null;
}

function build(
  source: SourceName,
  r: {
    externalId: string; title: string; company: string; logo?: unknown; tags: string[];
    categoryHint?: string; seniorityHint?: string; employmentType?: string; location: string;
    salaryMin?: number | null; salaryMax?: number | null; salaryCurrency?: string | null;
    salaryPeriod?: NormalizedJob["salaryPeriod"]; salaryText?: string; description: string;
    sourceUrl: unknown; applyUrl?: unknown; publishedAt: Date;
  },
): NormalizedJob | null {
  const sourceUrl = safeUrl(r.sourceUrl);
  if (!sourceUrl) return null;
  const fromText = parseSalaryText(r.salaryText);
  const min = r.salaryMin ?? fromText.min;
  const max = r.salaryMax ?? fromText.max ?? min;
  return finalize(source, {
    externalId: r.externalId,
    title: r.title,
    company: r.company,
    companyLogo: safeUrl(r.logo),
    category: detectCategory(r.title, `${r.categoryHint ?? ""} ${r.tags.join(" ")}`),
    tags: r.tags,
    seniority: detectSeniority(r.title, r.seniorityHint),
    employmentType: r.employmentType?.slice(0, 60) || null,
    contract: detectContract(r.employmentType, r.title, r.tags.join(" "), r.description),
    eor: detectEor(r.description, r.company),
    locationText: r.location,
    regions: regionsFor(r.location, r.title),
    salaryMin: min,
    salaryMax: max && min && max < min ? min : max,
    salaryCurrency: (r.salaryCurrency || fromText.currency || null)?.toUpperCase().slice(0, 10) ?? null,
    salaryPeriod: min ? (r.salaryPeriod ?? "year") : null,
    descriptionHtml: sanitizeDescription(r.description),
    sourceUrl,
    applyUrl: safeUrl(r.applyUrl) ?? sourceUrl,
    publishedAt: r.publishedAt,
  });
}

/**
 * Location field first; but titles like "Security Engineer | Sweden | Remote" or
 * "Data Analyst (US)" restrict a job the source marked as worldwide.
 */
function regionsFor(location: string, title: string) {
  const regions = detectRegions(location);
  if (regions.length !== 1 || regions[0] !== "WORLDWIDE") return regions;
  const qualifier = title.split(/\s[|–-]\s|[(),]/).slice(1).join(" ");
  if (!qualifier.trim()) return regions;
  const fromTitle = detectRegions(qualifier).filter((r) => r !== "WORLDWIDE" && r !== "OTHER");
  return fromTitle.length ? fromTitle : regions;
}

const compact = (jobs: Array<NormalizedJob | null>) => jobs.filter((j): j is NormalizedJob => j !== null);

// ---------------------------------------------------------------------------

/** Maps one Himalayas job (same shape on the browse feed and the search endpoint). */
function himalayasJob(j: Raw): NormalizedJob | null {
  return build("himalayas", {
    externalId: str(j.guid).split("/jobs/").pop() || str(j.guid),
    title: str(j.title),
    company: str(j.companyName),
    logo: j.companyLogo,
    tags: arr(j.categories).map((c) => c.replace(/-/g, " ")),
    categoryHint: arr(j.parentCategories).join(" "),
    seniorityHint: arr(j.seniority).join(" "),
    employmentType: str(j.employmentType),
    location: arr(j.locationRestrictions).join(", "),
    salaryMin: num(j.minSalary),
    salaryMax: num(j.maxSalary),
    salaryCurrency: str(j.currency) || null,
    salaryPeriod: period(j.salaryPeriod),
    description: str(j.description),
    sourceUrl: j.guid,
    // API terms: every Apply action must use applicationLink.
    applyUrl: j.applicationLink,
    publishedAt: date(j.pubDate),
  });
}

/**
 * https://himalayas.app/api : the browse feed (cursor pagination) brings the newest jobs of every kind,
 * then the search endpoint adds the most recent freelance (Contractor) jobs, which the feed alone undersamples.
 * Terms: Apply goes through applicationLink, Himalayas is credited, no JobPosting structured data.
 */
export const himalayas: JobSource = {
  name: "himalayas",
  async fetchJobs() {
    const maxPages = Number(process.env.HIMALAYAS_MAX_PAGES ?? 50);
    const freelancePages = Number(process.env.HIMALAYAS_FREELANCE_PAGES ?? 25);
    const out: NormalizedJob[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < maxPages; page++) {
      const url = new URL("https://himalayas.app/jobs/api");
      url.searchParams.set("limit", "100");
      if (cursor) url.searchParams.set("cursor", cursor);
      let data: { jobs?: Raw[]; nextCursor?: string };
      try {
        data = await fetchJson(url.toString());
      } catch (e) {
        if (out.length) break; // keep the pages already fetched
        throw e;
      }
      for (const j of data.jobs ?? []) {
        const job = himalayasJob(j);
        if (job) out.push(job);
      }
      cursor = data.nextCursor;
      if (!cursor || !data.jobs?.length) break;
      await sleep(500); // be polite
    }
    for (let page = 1; page <= freelancePages; page++) {
      const url = new URL("https://himalayas.app/jobs/api/search");
      url.searchParams.set("employment_type", "Contractor");
      url.searchParams.set("sort", "recent");
      url.searchParams.set("page", String(page));
      let data: { jobs?: Raw[] };
      try {
        await sleep(500);
        data = await fetchJson(url.toString());
      } catch {
        break; // the freelance pass is a bonus: never fail the whole source for it
      }
      for (const j of data.jobs ?? []) {
        const job = himalayasJob(j);
        if (job) out.push(job);
      }
      if (!data.jobs?.length) break;
    }
    return out;
  },
};

/** https://remotive.com/api-documentation : ~4 calls/day max, link back required. */
export const remotive: JobSource = {
  name: "remotive",
  async fetchJobs() {
    const data = await fetchJson<{ jobs?: Raw[] }>("https://remotive.com/api/remote-jobs");
    return compact(
      (data.jobs ?? []).map((j) =>
        build("remotive", {
          externalId: str(j.id),
          title: str(j.title),
          company: str(j.company_name),
          logo: j.company_logo_url ?? j.company_logo,
          tags: arr(j.tags),
          categoryHint: str(j.category),
          employmentType: str(j.job_type).replace(/_/g, " "),
          location: str(j.candidate_required_location),
          salaryText: str(j.salary),
          description: str(j.description),
          sourceUrl: j.url,
          publishedAt: date(j.publication_date),
        }),
      ),
    );
  },
};

/** https://remoteok.com/api : first element is the legal notice. Link back (dofollow) required. */
export const remoteok: JobSource = {
  name: "remoteok",
  async fetchJobs() {
    const data = await fetchJson<Raw[]>("https://remoteok.com/api");
    return compact(
      data
        .filter((j) => j && j.id && j.position)
        .map((j) =>
          build("remoteok", {
            externalId: str(j.id),
            title: str(j.position),
            company: str(j.company),
            logo: j.company_logo || j.logo,
            tags: arr(j.tags),
            location: str(j.location),
            salaryMin: num(j.salary_min),
            salaryMax: num(j.salary_max),
            salaryCurrency: num(j.salary_min) ? "USD" : null,
            description: str(j.description),
            sourceUrl: j.url,
            // apply_url points back to Remote OK, which their terms require us to send traffic to.
            applyUrl: j.apply_url,
            publishedAt: date(j.date),
          }),
        ),
    );
  },
};

/** https://jobicy.com/jobs-rss-feed : credit + link to the original URL required. */
export const jobicy: JobSource = {
  name: "jobicy",
  async fetchJobs() {
    const data = await fetchJson<{ jobs?: Raw[] }>("https://jobicy.com/api/v2/remote-jobs?count=100");
    return compact(
      (data.jobs ?? []).map((j) =>
        build("jobicy", {
          externalId: str(j.id),
          title: str(j.jobTitle),
          company: str(j.companyName),
          logo: j.companyLogo,
          tags: arr(j.jobIndustry),
          categoryHint: arr(j.jobIndustry).join(" "),
          seniorityHint: str(j.jobLevel),
          employmentType: arr(j.jobType).join(", "),
          location: str(j.jobGeo),
          salaryMin: num(j.salaryMin),
          salaryMax: num(j.salaryMax),
          salaryCurrency: str(j.salaryCurrency) || null,
          salaryPeriod: period(j.salaryPeriod),
          description: str(j.jobDescription),
          sourceUrl: j.url,
          publishedAt: date(j.pubDate),
        }),
      ),
    );
  },
};

/** https://www.arbeitnow.com/blog/job-board-api : mostly Germany/Europe, we only keep remote jobs. */
export const arbeitnow: JobSource = {
  name: "arbeitnow",
  async fetchJobs() {
    const out: NormalizedJob[] = [];
    const maxPages = Number(process.env.ARBEITNOW_MAX_PAGES ?? 5);
    for (let page = 1; page <= maxPages; page++) {
      let data: { data?: Raw[]; links?: { next?: string | null } };
      try {
        data = await fetchJson(`https://www.arbeitnow.com/api/job-board-api?page=${page}`);
      } catch (e) {
        if (out.length) break; // keep the pages already fetched
        throw e;
      }
      for (const j of data.data ?? []) {
        if (j.remote !== true) continue;
        const job = build("arbeitnow", {
          externalId: str(j.slug),
          title: str(j.title),
          company: str(j.company_name),
          tags: arr(j.tags),
          employmentType: arr(j.job_types).join(", "),
          // Arbeitnow lists German/EU employers: a remote job here is at least Germany-based.
          location: str(j.location) ? `${str(j.location)}, Germany` : "Germany",
          description: str(j.description),
          sourceUrl: j.url,
          publishedAt: date(j.created_at),
        });
        if (job) out.push(job);
      }
      if (!data.links?.next) break;
      await sleep(500);
    }
    return out;
  },
};

/** https://weworkremotely.com/remote-jobs.rss */
export const weworkremotely: JobSource = {
  name: "weworkremotely",
  async fetchJobs() {
    const xml = await fetchTextRetry("https://weworkremotely.com/remote-jobs.rss");
    const parser = new XMLParser({ ignoreAttributes: false, processEntities: true, htmlEntities: true });
    const doc = parser.parse(xml) as { rss?: { channel?: { item?: Raw | Raw[] } } };
    const items = doc.rss?.channel?.item;
    const list = Array.isArray(items) ? items : items ? [items] : [];
    return compact(
      list.map((j) => {
        const [company, ...rest] = str(j.title).split(":");
        const link = str(j.link) || str(j.guid);
        return build("weworkremotely", {
          externalId: link.split("?")[0].split("/").pop() || link,
          title: rest.join(":").trim() || str(j.title),
          company: rest.length ? company.trim() : "Unknown",
          logo: (j["media:content"] as Raw | undefined)?.["@_url"],
          tags: str(j.skills).split(",").map((s) => s.trim()).filter(Boolean),
          categoryHint: str(j.category),
          employmentType: str(j.type),
          // "Anywhere in the World" + a country list means "only these countries".
          location: str(j.country) || str(j.region),
          description: str(j.description),
          sourceUrl: link,
          publishedAt: date(j.pubDate),
        });
      }),
    );
  },
};

export const ALL_SOURCES: JobSource[] = [himalayas, remotive, remoteok, jobicy, arbeitnow, weworkremotely];
