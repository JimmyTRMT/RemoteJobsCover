import Link from "next/link";
import { CATEGORY_LABELS, CONTRACT_LABELS, EOR_LABEL, REGION_LABELS, SENIORITY_LABELS, formatSalary, timeAgo } from "@/lib/jobs/labels";
import type { JobListItem } from "@/lib/jobs/search";
import { SOURCE_INFO, type Category, type Contract, type Region, type Seniority, type SourceName } from "@/lib/jobs/types";

/** One row of the results list: plain text, separated from its neighbours by a 1px rule. */
export function JobCard({ job }: { job: JobListItem }) {
  const salary = formatSalary(job);
  const src = SOURCE_INFO[job.source as SourceName];
  return (
    <li className="job-row grid gap-x-6 gap-y-2 border-b border-ligne px-4 py-4 last:border-b-0 sm:grid-cols-[1fr_auto] sm:px-5">
      <div className="min-w-0 break-words-safe">
        <Link href={`/jobs/${encodeURIComponent(job.id)}`} className="text-lg font-semibold leading-snug hover:underline">
          {job.title}
        </Link>
        <p className="text-ardoise">
          {job.company}, publiée {timeAgo(job.publishedAt)}
        </p>
        <p className="mt-1.5 flex flex-wrap gap-x-4 text-sm text-ardoise">
          <span>{CATEGORY_LABELS[job.category as Category] ?? job.category}</span>
          {job.seniority !== "unknown" && <span>{SENIORITY_LABELS[job.seniority as Seniority]}</span>}
          {job.contract !== "unknown" && job.contract !== "fulltime" && <span className="font-medium text-petrole">{CONTRACT_LABELS[job.contract as Contract]}</span>}
          {job.eor && <span className="font-medium text-petrole">{EOR_LABEL}</span>}
          {job.regions.slice(0, 4).map((r) => (
            <span key={r}>{REGION_LABELS[r as Region] ?? r}</span>
          ))}
          <span>
            via{" "}
            <a href={job.sourceUrl} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-petrole">
              {src?.label ?? job.source}
            </a>
          </span>
        </p>
      </div>
      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-between">
        {salary ? <span className="salary">{salary}</span> : <span />}
        <a
          href={job.applyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-field bg-petrole px-4 py-1.5 text-sm font-semibold text-blanc hover:bg-petrole-clair"
        >
          Postuler<span className="sr-only"> chez {job.company}</span>
        </a>
      </div>
    </li>
  );
}
