import type { Category, Contract, Region, Seniority } from "./types";

export const REGION_LABELS: Record<Region, string> = {
  WORLDWIDE: "Monde entier",
  NORTH_AMERICA: "Amérique du Nord",
  USA: "États-Unis",
  CANADA: "Canada",
  LATAM: "Amérique latine",
  EUROPE: "Europe",
  UK: "Royaume-Uni",
  GERMANY: "Allemagne",
  FRANCE: "France",
  ASIA: "Asie",
  APAC: "Asie-Pacifique",
  MIDDLE_EAST: "Moyen-Orient",
  AFRICA: "Afrique",
  OCEANIA: "Océanie",
  OTHER: "Autre / non précisé",
};

export const CATEGORY_LABELS: Record<Category, string> = {
  software: "Développement",
  data: "Data",
  devops: "DevOps / Cloud",
  security: "Cybersécurité",
  design: "Design",
  product: "Produit / Projet",
  marketing: "Marketing",
  sales: "Commercial",
  support: "Support client",
  finance: "Finance",
  hr: "RH / Recrutement",
  writing: "Rédaction",
  other: "Autre",
};

export const SENIORITY_LABELS: Record<Seniority, string> = {
  intern: "Stage",
  junior: "Junior",
  mid: "Confirmé",
  senior: "Senior",
  lead: "Lead / Manager",
  unknown: "Non précisé",
};

export const CONTRACT_LABELS: Record<Contract, string> = {
  fulltime: "Salarié, temps plein",
  parttime: "Temps partiel",
  freelance: "Freelance / contrat",
  internship: "Stage / alternance",
  temporary: "CDD / temporaire",
  unknown: "Non précisé",
};

export const EOR_LABEL = "Via un employer of record";

const PERIOD: Record<string, string> = { year: "/an", month: "/mois", hour: "/h", unknown: "" };

export function formatSalary(j: {
  salaryMin: number | null;
  salaryMax: number | null;
  salaryCurrency: string | null;
  salaryPeriod: string | null;
}): string | null {
  if (!j.salaryMin && !j.salaryMax) return null;
  const fmt = (n: number) =>
    new Intl.NumberFormat("fr-FR", {
      style: j.salaryCurrency ? "currency" : "decimal",
      currency: j.salaryCurrency ?? undefined,
      maximumFractionDigits: 0,
      notation: n >= 10_000 ? "compact" : "standard",
    }).format(n);
  const min = j.salaryMin ?? j.salaryMax!;
  const max = j.salaryMax ?? min;
  const range = min === max ? fmt(min) : `${fmt(min)} – ${fmt(max)}`;
  return `${range}${PERIOD[j.salaryPeriod ?? "unknown"] ?? ""}`;
}

export function timeAgo(d: Date): string {
  const days = Math.floor((Date.now() - d.getTime()) / 86_400_000);
  if (days <= 0) return "aujourd'hui";
  if (days === 1) return "hier";
  if (days < 30) return `il y a ${days} j`;
  return `il y a ${Math.floor(days / 30)} mois`;
}
