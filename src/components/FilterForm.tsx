import Link from "next/link";
import type { Filters } from "@/lib/jobs/filters";
import { CATEGORY_LABELS, CONTRACT_LABELS, REGION_LABELS, SENIORITY_LABELS } from "@/lib/jobs/labels";
import { CATEGORIES, CONTRACTS, REGIONS, SENIORITIES, SOURCES, SOURCE_INFO } from "@/lib/jobs/types";

/** The selects only show one value. Extra values ride along as hidden inputs (all of them when the select is unnamed). */
function Extra({ name, values, all }: { name: string; values?: readonly string[]; all?: boolean }) {
  return <>{(all ? values : values?.slice(1))?.map((v) => <input key={v} type="hidden" name={name} value={v} />)}</>;
}

const box = "w-full rounded-field border border-ligne bg-blanc px-3 py-2 text-base text-petrole placeholder:text-ardoise";
const lab = "grid gap-1 text-sm font-medium";

/** Plain GET form so it works without JS and the URL can be shared. */
export function FilterForm({ f }: { f: Filters }) {
  return (
    <details className="filters rounded-field border border-ligne bg-blanc lg:rounded-none lg:border-0 lg:bg-transparent">
      <summary className="cursor-pointer px-4 py-3 font-display text-lg font-semibold">Filtres</summary>
      <form method="get" action="/" className="grid gap-4 px-4 pb-4 lg:p-0">
        <h2 className="hidden font-display text-lg font-semibold lg:block">Filtres</h2>
        <label className={lab}>
          Mot-clé
          <input name="q" type="search" autoComplete="off" spellCheck={false} defaultValue={f.q} placeholder="python, pentest, dbt…" maxLength={200} className={box} />
        </label>
        <label className={lab}>
          Métier
          <select name={f.categories && f.categories.length > 1 ? undefined : "category"} defaultValue={f.categories && f.categories.length > 1 ? "multi" : f.categories?.[0] ?? ""} className={box}>
            {f.categories && f.categories.length > 1 && <option value="multi" disabled>{f.categories.length} métiers (voir les puces)</option>}
            <option value="">Tous les métiers</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>)}
          </select>
        </label>
        <Extra name="category" values={f.categories} all={(f.categories?.length ?? 0) > 1} />
        <label className={lab}>
          Région
          <select name={f.regions && f.regions.length > 1 ? undefined : "region"} defaultValue={f.regions && f.regions.length > 1 ? "multi" : f.regions?.[0] ?? ""} className={box}>
            {f.regions && f.regions.length > 1 && <option value="multi" disabled>{f.regions.length} régions (voir les puces)</option>}
            <option value="">Toutes les régions</option>
            {REGIONS.filter((r) => r !== "WORLDWIDE").map((r) => <option key={r} value={r}>{REGION_LABELS[r]}</option>)}
          </select>
        </label>
        <Extra name="region" values={f.regions} all={(f.regions?.length ?? 0) > 1} />
        <label className={lab}>
          Niveau
          <select name="seniority" defaultValue={f.seniorities?.[0] ?? ""} className={box}>
            <option value="">Tous niveaux</option>
            {SENIORITIES.filter((s) => s !== "unknown").map((s) => <option key={s} value={s}>{SENIORITY_LABELS[s]}</option>)}
          </select>
        </label>
        <Extra name="seniority" values={f.seniorities} />
        <label className={lab}>
          Contrat
          <select name="contract" defaultValue={f.contracts?.[0] ?? ""} className={box}>
            <option value="">Tous contrats</option>
            {CONTRACTS.filter((c) => c !== "unknown").map((c) => <option key={c} value={c}>{CONTRACT_LABELS[c]}</option>)}
          </select>
        </label>
        <Extra name="contract" values={f.contracts} />
        <label className={lab}>
          Source
          <select name="source" defaultValue={f.sources?.[0] ?? ""} className={box}>
            <option value="">Toutes les sources</option>
            {SOURCES.map((s) => <option key={s} value={s}>{SOURCE_INFO[s].label}</option>)}
          </select>
        </label>
        <Extra name="source" values={f.sources} />
        <label className={lab}>
          Salaire minimum
          <input name="minSalary" type="number" inputMode="numeric" autoComplete="off" min={0} step={1000} defaultValue={f.minSalary} placeholder="60000" className={`${box} num`} />
        </label>
        <label className={lab}>
          Publiée
          <select name="days" defaultValue={f.postedWithinDays ?? ""} className={box}>
            <option value="">Toutes dates</option>
            <option value="1">Dernières 24 h</option>
            <option value="7">7 derniers jours</option>
            <option value="30">30 derniers jours</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-base">
          <input type="checkbox" name="worldwide" value="1" defaultChecked={f.worldwideOnly} className="size-4 accent-petrole" /> Monde entier uniquement
        </label>
        <label className="flex items-center gap-2 text-base">
          <input type="checkbox" name="withSalary" value="1" defaultChecked={f.withSalaryOnly} className="size-4 accent-petrole" /> Avec salaire affiché
        </label>
        <label className="flex items-start gap-2 text-base">
          <input type="checkbox" name="eor" value="1" defaultChecked={f.eorOnly} className="mt-1 size-4 shrink-0 accent-petrole" />
          <span>
            Employer of record
            <span className="block text-sm text-ardoise">Embauche via Deel, Oyster, Remote.com… sans que l&apos;entreprise soit implantée dans ton pays</span>
          </span>
        </label>
        <div className="flex items-center gap-4">
          <button className="rounded-field bg-petrole px-5 py-2 text-base font-semibold text-blanc hover:bg-petrole-clair">Rechercher</button>
          <Link href="/" className="underline underline-offset-4 hover:text-ardoise">Réinitialiser</Link>
        </div>
      </form>
    </details>
  );
}
