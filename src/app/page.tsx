import type { Metadata } from "next";
import Link from "next/link";
import { QuerySearch } from "@/components/QuerySearch";
import { FilterForm } from "@/components/FilterForm";
import { JobCard } from "@/components/JobCard";
import { filtersFromSearchParams, filtersToSearchParams, type Filters } from "@/lib/jobs/filters";
import { CATEGORY_LABELS, REGION_LABELS } from "@/lib/jobs/labels";
import { getRegionCounts, getStats, searchJobs } from "@/lib/jobs/search";
import type { Category, Region } from "@/lib/jobs/types";

type SP = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const filters = filtersFromSearchParams(await searchParams);
  // Filtered/paginated views are duplicates of the home page for search engines.
  return filtersToSearchParams(filters).toString() ? { robots: { index: false, follow: true } } : {};
}

const fr = (n: number) => n.toLocaleString("fr-FR");

export default async function Home({ searchParams }: { searchParams: SP }) {
  const filters = filtersFromSearchParams(await searchParams);
  const [{ items, total, page, pages }, stats, regionCounts] = await Promise.all([
    searchJobs(filters),
    getStats(),
    getRegionCounts(),
  ]);
  const allJobs = stats.reduce((sum, s) => sum + s.n, 0);
  const href = (f: Filters) => {
    const q = filtersToSearchParams(f).toString();
    return q ? `/?${q}` : "/";
  };
  const pageHref = (p: number) => href({ ...filters, page: p });

  // Region strip: "Monde entier" maps to the worldwide filter, the others to ?region=X. Toggling keeps the other params.
  const { page: _page, ...keep } = filters;
  void _page;
  const strip: Array<{ key: string; label: string; n: number; active: boolean; to: string }> = [
    {
      key: "WORLDWIDE",
      label: REGION_LABELS.WORLDWIDE,
      n: regionCounts.WORLDWIDE ?? 0,
      active: !!filters.worldwideOnly,
      to: href(filters.worldwideOnly ? { ...keep, worldwideOnly: undefined } : { ...keep, worldwideOnly: true, regions: undefined }),
    },
    ...Object.entries(regionCounts)
      .filter(([r]) => r !== "WORLDWIDE" && r !== "OTHER" && r in REGION_LABELS)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([r, n]) => {
        const active = !filters.worldwideOnly && !!filters.regions?.includes(r as Region);
        return {
          key: r,
          label: REGION_LABELS[r as Region],
          n,
          active,
          to: href(active ? { ...keep, regions: undefined } : { ...keep, worldwideOnly: undefined, regions: [r as Region] }),
        };
      }),
  ];

  // Several regions or categories (from the sentence search) cannot fit in the selects: show them as removable chips.
  const chips: Array<{ key: string; label: string; to: string }> = [];
  if (filters.regions && filters.regions.length > 1) {
    for (const r of filters.regions) {
      const rest = filters.regions.filter((x) => x !== r);
      chips.push({ key: "r-" + r, label: REGION_LABELS[r] ?? r, to: href({ ...keep, regions: rest.length ? rest : undefined }) });
    }
  }
  if (filters.categories && filters.categories.length > 1) {
    for (const c of filters.categories) {
      const rest = filters.categories.filter((x) => x !== c);
      chips.push({ key: "c-" + c, label: CATEGORY_LABELS[c as Category] ?? c, to: href({ ...keep, categories: rest.length ? rest : undefined }) });
    }
  }

  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-6">
      <h1 className="hero-title max-w-[18ch] sm:max-w-[22ch]">
        <span className="num">{fr(allJobs)}</span> offre{allJobs > 1 ? "s" : ""} en télétravail, ouvertes depuis l&apos;étranger.
      </h1>

      <div className="mt-8 max-w-3xl">
        <QuerySearch />
      </div>

      <nav aria-label="Régions" className="mt-4 flex flex-wrap gap-x-2 gap-y-2">
        {strip.map((r) => (
          <Link
            key={r.key}
            href={r.to}
            aria-current={r.active ? "true" : undefined}
            className={`rounded-field border px-3 py-1.5 text-base font-medium ${
              r.active ? "border-petrole bg-petrole text-blanc" : "border-ligne bg-blanc text-petrole hover:border-petrole"
            }`}
          >
            {r.label} <span className="num">{fr(r.n)}</span>
          </Link>
        ))}
      </nav>

      <div className="mt-8 grid gap-6 border-t border-ligne pt-8 lg:grid-cols-[15rem_1fr] lg:gap-10">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <FilterForm key={filtersToSearchParams(filters).toString()} f={filters} />
        </aside>

        <section aria-labelledby="results-title" className="min-w-0">
          <h2 id="results-title" className="mb-3 text-lg font-semibold">
            <span className="num">{fr(total)}</span> offre{total > 1 ? "s" : ""} trouvée{total > 1 ? "s" : ""}
          </h2>
          {chips.length > 0 && (
            <ul aria-label="Filtres actifs" className="mb-3 flex flex-wrap gap-2">
              {chips.map((c) => (
                <li key={c.key}>
                  <Link
                    href={c.to}
                    className="inline-flex items-center gap-1.5 rounded-field border border-petrole bg-blanc px-2.5 py-1 text-sm font-medium hover:bg-survol"
                  >
                    {c.label}
                    <span aria-hidden="true">×</span>
                    <span className="sr-only">, retirer ce filtre</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {items.length > 0 ? (
            <ul className="border border-ligne bg-blanc">
              {items.map((j) => <JobCard key={j.id} job={j} />)}
            </ul>
          ) : (
            <p className="border border-ligne bg-blanc px-5 py-8 text-lg">
              Aucune offre ne correspond. Retire un filtre ou élargis la région.
            </p>
          )}

          <nav aria-label="Pagination" className="mt-5 flex items-center justify-between">
            {page > 1 ? <Link href={pageHref(page - 1)} className="font-medium underline underline-offset-4">Précédent</Link> : <span />}
            <span className="num text-ardoise">Page {page} sur {pages}</span>
            {page < pages ? <Link href={pageHref(page + 1)} className="font-medium underline underline-offset-4">Suivant</Link> : <span />}
          </nav>
        </section>
      </div>
    </main>
  );
}
