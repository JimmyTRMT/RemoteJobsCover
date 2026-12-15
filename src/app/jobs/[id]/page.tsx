import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CATEGORY_LABELS, CONTRACT_LABELS, REGION_LABELS, SENIORITY_LABELS, formatSalary, timeAgo } from "@/lib/jobs/labels";
import { getJob } from "@/lib/jobs/search";
import { SOURCE_INFO, type Category, type Contract, type Region, type Seniority, type SourceName } from "@/lib/jobs/types";

const COUNTRY: Partial<Record<Region, string>> = { USA: "US", CANADA: "CA", UK: "GB", GERMANY: "DE", FRANCE: "FR" };

const UNIT: Record<string, string> = { year: "YEAR", month: "MONTH", hour: "HOUR" };

const stripHtml = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const id = decodeId((await params).id);
  const job = await getJob(id);
  if (!job) return { title: "Offre introuvable" };
  const text = stripHtml(job.descriptionHtml);
  return {
    title: `${job.title} chez ${job.company}`,
    description: text.length > 160 ? `${text.slice(0, 157)}...` : text,
    alternates: { canonical: `/jobs/${encodeURIComponent(job.id)}` },
  };
}

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const id = decodeId((await params).id);
  const job = await getJob(id);
  if (!job) notFound();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const countries = job.regions.map((r) => COUNTRY[r as Region]).filter((c): c is string => !!c);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.descriptionHtml,
    datePosted: job.publishedAt.toISOString(),
    hiringOrganization: { "@type": "Organization", name: job.company },
    jobLocationType: "TELECOMMUTE",
    ...(countries.length && { applicantLocationRequirements: countries.map((c) => ({ "@type": "Country", name: c })) }),
    ...(job.salaryMin && job.salaryCurrency && UNIT[job.salaryPeriod ?? ""] && {
      baseSalary: {
        "@type": "MonetaryAmount",
        currency: job.salaryCurrency,
        value: { "@type": "QuantitativeValue", minValue: job.salaryMin, maxValue: job.salaryMax ?? job.salaryMin, unitText: UNIT[job.salaryPeriod ?? ""] },
      },
    }),
  };
  const salary = formatSalary(job);
  const src = SOURCE_INFO[job.source as SourceName];

  const regionsText = job.regions.map((r) => REGION_LABELS[r as Region] ?? r).join(", ");
  const fact = "grid gap-0.5 border-t border-ligne py-3 sm:grid-cols-[13rem_1fr] sm:gap-4";

  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 sm:px-6">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Link href="/" className="underline underline-offset-4 hover:text-ardoise">Retour aux offres</Link>
      <h1 className="break-words-safe mt-6 max-w-[24ch] font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl" style={{ fontStretch: "85%" }}>
        {job.title}
      </h1>
      <p className="break-words-safe mt-3 text-lg text-ardoise">{job.company}, publiée {timeAgo(job.publishedAt)}</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_22rem]">
        <div className="min-w-0 lg:order-2">
          <dl className="border-b border-ligne">
            <div className={fact}><dt className="text-ardoise">Métier</dt><dd>{CATEGORY_LABELS[job.category as Category]}</dd></div>
            <div className={fact}><dt className="text-ardoise">Niveau</dt><dd>{SENIORITY_LABELS[job.seniority as Seniority]}</dd></div>
            <div className={fact}>
              <dt className="text-ardoise">Salaire</dt>
              <dd>{salary ? <span className="salary">{salary}</span> : "Non affiché"}</dd>
            </div>
            <div className={fact}>
              <dt className="text-ardoise">Contrat</dt>
              <dd>{job.contract !== "unknown" ? CONTRACT_LABELS[job.contract as Contract] : (job.employmentType ?? "Non précisé")}</dd>
            </div>
            <div className={fact}>
              <dt className="text-ardoise">Employer of record</dt>
              <dd>{job.eor ? "Oui, embauche via un prestataire (Deel, Oyster…)" : "Non mentionné"}</dd>
            </div>
            <div className={fact}>
              <dt className="text-ardoise">Candidats acceptés depuis</dt>
              <dd>{regionsText}{job.locationText ? ` (${job.locationText})` : ""}</dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-col items-start gap-4">
            <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="rounded-field bg-petrole px-6 py-3 text-lg font-semibold text-blanc hover:bg-petrole-clair">
              Postuler sur le site de l&apos;entreprise
            </a>
            <a href={job.sourceUrl} target="_blank" rel="noopener" className="underline underline-offset-4 hover:text-ardoise">
              Voir l&apos;annonce sur {src?.label ?? job.source}
            </a>
          </div>
        </div>

        <div className="min-w-0 lg:order-1">
          <h2 className="text-2xl font-bold">Description du poste</h2>
          {/* descriptionHtml is sanitized at ingestion (allow-list, no scripts/attributes except href). */}
          <article className="description mt-2" dangerouslySetInnerHTML={{ __html: job.descriptionHtml }} />

          <p className="mt-10 max-w-[68ch] text-sm text-ardoise">
            Source : <a href={src?.homepage} target="_blank" rel="noopener" className="underline underline-offset-2">{src?.label}</a>. Vérifie toujours l&apos;offre sur le site d&apos;origine.
          </p>
        </div>
      </div>
    </main>
  );
}

// The page component receives the raw segment ("himalayas%3Aslug"); generateMetadata gets it decoded.
function decodeId(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
