import { z } from "zod";

/** Regions a remote job accepts candidates from. "WORLDWIDE" means no restriction. */
export const REGIONS = [
  "WORLDWIDE",
  "NORTH_AMERICA",
  "USA",
  "CANADA",
  "LATAM",
  "EUROPE",
  "UK",
  "GERMANY",
  "FRANCE",
  "ASIA",
  "APAC",
  "MIDDLE_EAST",
  "AFRICA",
  "OCEANIA",
  "OTHER",
] as const;
export type Region = (typeof REGIONS)[number];

export const CATEGORIES = [
  "software",
  "data",
  "devops",
  "security",
  "design",
  "product",
  "marketing",
  "sales",
  "support",
  "finance",
  "hr",
  "writing",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SENIORITIES = ["intern", "junior", "mid", "senior", "lead", "unknown"] as const;
export type Seniority = (typeof SENIORITIES)[number];

/** Normalized contract type, detected from the source's job type, then the title and tags. */
export const CONTRACTS = ["fulltime", "parttime", "freelance", "internship", "temporary", "unknown"] as const;
export type Contract = (typeof CONTRACTS)[number];

export const SOURCES = [
  "himalayas",
  "remotive",
  "remoteok",
  "jobicy",
  "arbeitnow",
  "weworkremotely",
] as const;
export type SourceName = (typeof SOURCES)[number];

/** Attribution required by each source's API terms (link back + name). */
export const SOURCE_INFO: Record<SourceName, { label: string; homepage: string }> = {
  himalayas: { label: "Himalayas", homepage: "https://himalayas.app" },
  remotive: { label: "Remotive", homepage: "https://remotive.com" },
  remoteok: { label: "Remote OK", homepage: "https://remoteok.com" },
  jobicy: { label: "Jobicy", homepage: "https://jobicy.com" },
  arbeitnow: { label: "Arbeitnow", homepage: "https://www.arbeitnow.com" },
  weworkremotely: { label: "We Work Remotely", homepage: "https://weworkremotely.com" },
};

const httpUrl = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), "must be http(s)");

/** A job after normalization, ready to be stored. */
export const NormalizedJobSchema = z.object({
  id: z.string().min(1).max(200), // `${source}:${externalId}`
  source: z.enum(SOURCES),
  externalId: z.string().min(1).max(200),
  title: z.string().min(1).max(300),
  company: z.string().min(1).max(200),
  companyLogo: httpUrl.max(1000).nullable(),
  category: z.enum(CATEGORIES),
  tags: z.array(z.string().max(60)).max(40),
  seniority: z.enum(SENIORITIES),
  employmentType: z.string().max(60).nullable(),
  contract: z.enum(CONTRACTS),
  /** Hired through an employer of record (Deel, Oyster, Remote.com...), so open to countries where the company has no entity. */
  eor: z.boolean(),
  locationText: z.string().max(500),
  regions: z.array(z.enum(REGIONS)).min(1),
  salaryMin: z.number().int().nonnegative().max(10_000_000).nullable(),
  salaryMax: z.number().int().nonnegative().max(10_000_000).nullable(),
  salaryCurrency: z.string().max(10).nullable(),
  salaryPeriod: z.enum(["year", "month", "hour", "unknown"]).nullable(),
  /** Already sanitized HTML. */
  descriptionHtml: z.string().max(200_000),
  /** Page on the source site (attribution link). */
  sourceUrl: httpUrl.max(2000),
  /** Direct application link when the source provides one, else sourceUrl. */
  applyUrl: httpUrl.max(2000),
  publishedAt: z.date(),
});
export type NormalizedJob = z.infer<typeof NormalizedJobSchema>;

export interface JobSource {
  name: SourceName;
  fetchJobs(): Promise<NormalizedJob[]>;
}
