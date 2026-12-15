import { sql } from "drizzle-orm";
import {
  boolean,
  customType,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });

export const jobs = pgTable(
  "jobs",
  {
    id: text("id").primaryKey(),
    source: text("source").notNull(),
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    companyLogo: text("company_logo"),
    category: text("category").notNull(),
    tags: text("tags").array().notNull(),
    seniority: text("seniority").notNull(),
    employmentType: text("employment_type"),
    contract: text("contract").notNull().default("unknown"),
    eor: boolean("eor").notNull().default(false),
    locationText: text("location_text").notNull(),
    regions: text("regions").array().notNull(),
    salaryMin: integer("salary_min"),
    salaryMax: integer("salary_max"),
    salaryCurrency: text("salary_currency"),
    salaryPeriod: text("salary_period"),
    descriptionHtml: text("description_html").notNull(),
    sourceUrl: text("source_url").notNull(),
    applyUrl: text("apply_url").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    firstSeenAt: timestamp("first_seen_at", { withTimezone: true }).notNull().defaultNow(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    /** title + company + category + tags, filled by the app (generated columns must be immutable). */
    searchText: text("search_text").notNull().default(""),
    searchVector: tsvector("search_vector").generatedAlwaysAs(sql`to_tsvector('simple'::regconfig, search_text)`),
  },
  (t) => [
    index("jobs_published_idx").on(t.publishedAt),
    index("jobs_published_id_idx").on(t.publishedAt.desc(), t.id),
    index("jobs_category_idx").on(t.category),
    index("jobs_regions_idx").using("gin", t.regions),
    index("jobs_search_idx").using("gin", t.searchVector),
  ],
);

export type JobRow = typeof jobs.$inferSelect;

/** Columns added after the first release. Cheap and idempotent, so they also run on cold start in production. */
export const MIGRATIONS_DDL = `
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS contract text NOT NULL DEFAULT 'unknown';
ALTER TABLE jobs ADD COLUMN IF NOT EXISTS eor boolean NOT NULL DEFAULT false;
`;

/** Idempotent DDL so the app works without a migration step (dev + first deploy). */
export const SCHEMA_DDL = `
CREATE TABLE IF NOT EXISTS jobs (
  id text PRIMARY KEY,
  source text NOT NULL,
  external_id text NOT NULL,
  title text NOT NULL,
  company text NOT NULL,
  company_logo text,
  category text NOT NULL,
  tags text[] NOT NULL,
  seniority text NOT NULL,
  employment_type text,
  contract text NOT NULL DEFAULT 'unknown',
  eor boolean NOT NULL DEFAULT false,
  location_text text NOT NULL,
  regions text[] NOT NULL,
  salary_min integer,
  salary_max integer,
  salary_currency text,
  salary_period text,
  description_html text NOT NULL,
  source_url text NOT NULL,
  apply_url text NOT NULL,
  published_at timestamptz NOT NULL,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  search_text text NOT NULL DEFAULT '',
  search_vector tsvector GENERATED ALWAYS AS (to_tsvector('simple'::regconfig, search_text)) STORED
);
CREATE INDEX IF NOT EXISTS jobs_published_idx ON jobs (published_at);
CREATE INDEX IF NOT EXISTS jobs_published_id_idx ON jobs (published_at DESC, id);
CREATE INDEX IF NOT EXISTS jobs_category_idx ON jobs (category);
CREATE INDEX IF NOT EXISTS jobs_regions_idx ON jobs USING gin (regions);
CREATE INDEX IF NOT EXISTS jobs_search_idx ON jobs USING gin (search_vector);
${MIGRATIONS_DDL}
`;
