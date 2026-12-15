import { z } from "zod";
import { CATEGORIES, CONTRACTS, REGIONS, SENIORITIES, SOURCES } from "./types";

/** Search filters, shared by the URL query string and /api/query. */
export const FiltersSchema = z.object({
  q: z.string().trim().max(200).optional(),
  categories: z.array(z.enum(CATEGORIES)).max(CATEGORIES.length).optional(),
  regions: z.array(z.enum(REGIONS)).max(REGIONS.length).optional(),
  worldwideOnly: z.boolean().optional(),
  seniorities: z.array(z.enum(SENIORITIES)).max(SENIORITIES.length).optional(),
  sources: z.array(z.enum(SOURCES)).max(SOURCES.length).optional(),
  contracts: z.array(z.enum(CONTRACTS)).max(CONTRACTS.length).optional(),
  eorOnly: z.boolean().optional(),
  minSalary: z.number().int().min(0).max(5_000_000).optional(),
  withSalaryOnly: z.boolean().optional(),
  postedWithinDays: z.number().int().min(1).max(365).optional(),
  page: z.number().int().min(1).max(500).optional(),
});
export type Filters = z.infer<typeof FiltersSchema>;

/** Repeated keys (?region=UK&region=USA) and comma-separated values (?region=UK,USA) are both accepted. */
const list = (v: string | string[] | undefined) => [
  ...new Set((Array.isArray(v) ? v : v ? [v] : []).flatMap((s) => s.split(",")).map((s) => s.trim()).filter(Boolean)),
];
/** Parses an integer and clamps it into [min, max]; garbage becomes undefined. */
const int = (v: string | string[] | undefined, min: number, max: number) => {
  const s = Array.isArray(v) ? v[0] : v;
  const n = s ? Number.parseInt(s, 10) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined;
};
const bool = (v: string | string[] | undefined) => {
  const s = Array.isArray(v) ? v[0] : v;
  return s === "1" || s === "true" ? true : undefined;
};

/** Parses untrusted URL params field by field: a bad field is dropped or clamped, never fatal for the others. */
export function filtersFromSearchParams(sp: Record<string, string | string[] | undefined>): Filters {
  const pick = <T extends readonly string[]>(values: string[], allowed: T) =>
    values.filter((v): v is T[number] => (allowed as readonly string[]).includes(v));
  const candidate: Record<string, unknown> = {
    q: (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 200) || undefined,
    categories: pick(list(sp.category), CATEGORIES),
    regions: pick(list(sp.region), REGIONS),
    worldwideOnly: bool(sp.worldwide),
    seniorities: pick(list(sp.seniority), SENIORITIES),
    sources: pick(list(sp.source), SOURCES),
    contracts: pick(list(sp.contract), CONTRACTS),
    eorOnly: bool(sp.eor),
    minSalary: int(sp.minSalary, 0, 5_000_000),
    withSalaryOnly: bool(sp.withSalary),
    postedWithinDays: int(sp.days, 1, 365),
    page: int(sp.page, 1, 500),
  };
  const out: Record<string, unknown> = {};
  for (const [key, schema] of Object.entries(FiltersSchema.shape)) {
    const v = candidate[key];
    if (v === undefined || (Array.isArray(v) && v.length === 0)) continue;
    const r = schema.safeParse(v);
    if (r.success && r.data !== undefined) out[key] = r.data;
  }
  return out as Filters;
}

export function filtersToSearchParams(f: Filters): URLSearchParams {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.categories?.length) p.set("category", f.categories.join(","));
  if (f.regions?.length) p.set("region", f.regions.join(","));
  if (f.worldwideOnly) p.set("worldwide", "1");
  if (f.seniorities?.length) p.set("seniority", f.seniorities.join(","));
  if (f.sources?.length) p.set("source", f.sources.join(","));
  if (f.contracts?.length) p.set("contract", f.contracts.join(","));
  if (f.eorOnly) p.set("eor", "1");
  if (f.minSalary) p.set("minSalary", String(f.minSalary));
  if (f.withSalaryOnly) p.set("withSalary", "1");
  if (f.postedWithinDays) p.set("days", String(f.postedWithinDays));
  if (f.page && f.page > 1) p.set("page", String(f.page));
  return p;
}
