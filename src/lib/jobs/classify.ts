import type { Category, Region, Seniority } from "./types";

const REGION_PATTERNS: Array<[Region, RegExp]> = [
  ["WORLDWIDE", /\b(worldwide|anywhere|global(ly)?|remote\s*-?\s*world|international|all countries)\b/i],
  ["USA", /\b(usa?|u\.s\.a?\.?|united states)\b|\b(?<!(?:latin|south|central|north) )america\b|\b(new mexico|new england)\b|\b(new york|california|texas|florida|washington|boston|seattle|chicago|austin|denver|atlanta)\b/i],
  ["CANADA", /\b(canada|toronto|vancouver|montreal)\b/i],
  ["NORTH_AMERICA", /\b(north america|americas|na only)\b/i],
  ["LATAM", /\b(latam|latin america|south america|central america|brazil|(?<!new )mexico|argentina|colombia|chile|peru)\b/i],
  ["UK", /\b(uk|u\.k\.|united kingdom|(?<!new )england|scotland|(?<!new south )wales|london|britain)\b/i],
  ["GERMANY", /\b(germany|deutschland|berlin|munich|münchen|hamburg|frankfurt|cologne|köln|dach)\b/i],
  ["FRANCE", /\b(france|paris|lyon)\b/i],
  ["EUROPE", /\b(europe|eu|eea|emea|european|cet|cest)\b|\b(spain|portugal|italy|netherlands|poland|ireland|sweden|norway|denmark|finland|belgium|austria|switzerland|czech|romania|greece)\b/i],
  ["ASIA", /\b(asia|india|singapore|japan|china|hong kong|korea|philippines|vietnam|indonesia|malaysia|thailand|taiwan|pakistan|bangladesh)\b/i],
  ["APAC", /\b(apac|asia[- ]pacific)\b/i],
  ["MIDDLE_EAST", /\b(middle east|uae|dubai|israel|saudi|qatar|turkey)\b/i],
  ["AFRICA", /\b(africa|nigeria|kenya|egypt|south africa|ghana|morocco)\b/i],
  ["OCEANIA", /\b(australia|new zealand|new south wales|oceania|sydney|melbourne)\b/i],
];

/**
 * Turns a free-text location restriction into region codes.
 * Empty text means the source puts no restriction: treated as worldwide.
 */
export function detectRegions(...texts: Array<string | null | undefined>): Region[] {
  const text = texts.filter(Boolean).join(" | ").trim();
  if (!text) return ["WORLDWIDE"];
  const found = new Set<Region>();
  for (const [region, re] of REGION_PATTERNS) if (re.test(text)) found.add(region);
  // A bare "Remote" means no restriction; an unknown place name must not be sold as worldwide.
  if (found.size === 0) return /^\W*remote\W*$/i.test(text) ? ["WORLDWIDE"] : ["OTHER"];
  return [...found];
}

const REGION_PARENTS: Partial<Record<Region, Region[]>> = {
  GERMANY: ["EUROPE"],
  FRANCE: ["EUROPE"],
  UK: ["EUROPE"],
  USA: ["NORTH_AMERICA"],
  CANADA: ["NORTH_AMERICA"],
  ASIA: ["APAC"],
  APAC: ["ASIA"],
};

/**
 * Regions a job must be open to for a candidate living in the selected regions:
 * the selection, its parent regions (a German candidate fits a Europe job) and worldwide jobs.
 */
export function expandCandidateRegions(selected: readonly Region[]): Region[] {
  const out = new Set<Region>(["WORLDWIDE"]);
  for (const r of selected) {
    out.add(r);
    for (const p of REGION_PARENTS[r] ?? []) out.add(p);
  }
  return [...out];
}

const CATEGORY_PATTERNS: Array<[Category, RegExp]> = [
  ["security", /\b(security|secops|appsec|pentest|penetration|soc analyst|cyber|infosec|threat|vulnerability|iam)\b/i],
  ["data", /\b(data|analytics|analyst|machine learning|ml|ai engineer|bi|business intelligence|etl|scientist|statistic\w*|dbt|sql)\b/i],
  ["devops", /\b(devops|sre|site reliability|platform engineer|infrastructure|cloud engineer|kubernetes|aws|azure|gcp)\b/i],
  ["sales", /\b(sales|solutions?|presales|pre-sales) engineer/i],
  ["support", /\b(support|technical support) engineer/i],
  ["software", /\b(software|engineering|developer|engineer|frontend|front-end|backend|back-end|full[- ]?stack|programmer|react|node|python|java|golang|rust|ios|android|mobile|qa|test)\b/i],
  ["design", /\b(design|designer|ux|ui|figma|creative)\b/i],
  ["product", /\b(product manager|product owner|project manager|scrum|program manager)\b/i],
  ["marketing", /\b(marketing|seo|growth|content strategist|social media|brand)\b/i],
  ["sales", /\b(sales|account executive|business development|bdr|sdr|account manager)\b/i],
  ["support", /\b(support|customer success|customer service|helpdesk|help desk)\b/i],
  ["finance", /\b(finance|accountant|accounting|bookkeep\w*|controller|tax|payroll)\b/i],
  ["hr", /\b(hr|human resources|recruit\w*|talent|people ops)\b/i],
  ["writing", /\b(writer|copywriter|editor|technical writer|translator)\b/i],
];

export function detectCategory(title: string, extra = ""): Category {
  // Title wins over tags/categories: "Data Engineer" is data, not software.
  for (const text of [title, extra]) {
    for (const [cat, re] of CATEGORY_PATTERNS) if (re.test(text)) return cat;
  }
  return "other";
}

export function detectSeniority(title: string, hint = ""): Seniority {
  const t = `${title} ${hint}`;
  if (/(?<!early[ -])\b(intern|internship|stage|werkstudent)\b/i.test(t)) return "intern";
  if (/\b(junior|jr\.?|entry[- ]level|graduate)\b/i.test(t)) return "junior";
  if (/\b(senior|sr\.?)\b/i.test(t)) return "senior";
  if (/\b(lead|principal|staff|head of|director|vp|chief|engineering manager)\b/i.test(t)) return "lead";
  if (/\b(mid|intermediate|middle)\b/i.test(t)) return "mid";
  return "unknown";
}

/** Parses "$80k - $120k", "80,000-120,000 USD", "€60000" into a yearly-ish range. */
export function parseSalaryText(text: string | null | undefined): {
  min: number | null;
  max: number | null;
  currency: string | null;
} {
  if (!text) return { min: null, max: null, currency: null };
  const currency = /€|eur/i.test(text) ? "EUR" : /£|gbp/i.test(text) ? "GBP" : /\$|usd/i.test(text) ? "USD" : null;
  const nums = [...text.matchAll(/(\d[\d,.\s]*)\s*(k)?/gi)]
    .map((m) => {
      const n = Number(m[1].replace(/[,\s]/g, "").replace(/\.(?=\d{3}\b)/g, ""));
      return Number.isFinite(n) ? Math.round(m[2] ? n * 1000 : n) : NaN;
    })
    .filter((n) => Number.isFinite(n) && n >= 1000 && n < 10_000_000);
  if (nums.length === 0) return { min: null, max: null, currency };
  return { min: Math.min(...nums), max: Math.max(...nums), currency };
}
