import type { Filters } from "./filters";
import { CATEGORY_LABELS, REGION_LABELS, SENIORITY_LABELS } from "./labels";
import type { Category, Region, Seniority, Contract } from "./types";

export interface QueryResult {
  filters: Filters;
  summary: string;
}

/**
 * Turns a French or English sentence into search filters with keyword rules,
 * e.g. "data analyst aux USA et en Allemagne, plus de 60k".
 */

// Strip accents so "Allemagne", "allemagne", "états-unis" all match simply.
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

const REGION_WORDS: Array<[Region, RegExp]> = [
  ["USA", /\b(usa|u\.s\.?(?!\w)|etats[- ]unis|united states|amerique du nord)\b|\b(?<!(?:latin|south|central|north) )america\b/],
  ["CANADA", /\bcanada\b/],
  ["LATAM", /\b(latam|amerique (latine|du sud|centrale)|latin america|south america|central america|bresil|mexique|argentine)\b/],
  ["UK", /\b(uk|angleterre|(?<!new )england|royaume[- ]uni|united kingdom|grande[- ]bretagne|londres|london)\b/],
  ["GERMANY", /\b(allemagne|germany|deutschland|berlin)\b/],
  ["FRANCE", /\b(france|paris)\b/],
  ["EUROPE", /\b(europe|ue|union europeenne)\b/],
  ["ASIA", /\b(asie|asia|inde|india|japon|japan|singapour|singapore|chine|china|philippines|vietnam)\b/],
  ["MIDDLE_EAST", /\b(moyen[- ]orient|middle east|dubai|emirats)\b/],
  ["AFRICA", /\b(afrique|africa|maroc|nigeria|kenya)\b/],
  ["OCEANIA", /\b(australie|australia|nouvelle[- ]zelande|new zealand|oceanie)\b/],
];

/** Role phrases -> English title keywords + category. Longest phrases first. */
const ROLES: Array<[RegExp, string, Category]> = [
  [/\b(data analyst|analyste (de )?donnees|analyste data)\b/, "data analyst", "data"],
  [/\b(data engineer|ingenieur (de )?donnees|ingenieur data)\b/, "data engineer", "data"],
  [/\b(data scientist|scientifique des donnees)\b/, "data scientist", "data"],
  [/\b(machine learning|ml engineer|ingenieur ml|ia engineer|ai engineer|ingenieur ia)\b/, "machine learning", "data"],
  [/\b(analytics engineer)\b/, "analytics engineer", "data"],
  [/\b(business intelligence|bi analyst|power ?bi)\b/, "BI", "data"],
  [/\b(pentest(er)?|penetration tester|test(eur)? d'intrusion)\b/, "penetration", "security"],
  [/\b(soc analyst|analyste soc)\b/, "SOC", "security"],
  [/\b(cyber ?securite|cybersecurity|cyber security|securite informatique|infosec|appsec)\b/, "security", "security"],
  [/\b(devops|sre|site reliability)\b/, "devops", "devops"],
  [/\b(cloud engineer|ingenieur cloud|platform engineer)\b/, "cloud", "devops"],
  [/\b(front[- ]?end|frontend)\b/, "frontend OR \"front end\"", "software"],
  [/\b(back[- ]?end|backend)\b/, "backend OR \"back end\"", "software"],
  [/\b(full[- ]?stack|fullstack)\b/, "full stack", "software"],
  [/\b(react|next\.?js)\b/, "react", "software"],
  [/\b(python)\b/, "python", "software"],
  [/\b(java|kotlin)\b/, "java", "software"],
  [/\b(golang|go developer)\b/, "go", "software"],
  [/\b(mobile|ios|android|flutter)\b/, "mobile", "software"],
  [/\b(qa|testeur|test engineer)\b/, "QA", "software"],
  [/\b(product manager|chef de produit|product owner)\b/, "product", "product"],
  [/\b(designer|ux|ui)\b/, "designer", "design"],
  [/\b(developpeur|developer|dev|ingenieur logiciel|software engineer|programmeur)\b/, "", "software"],
];

const CATEGORY_WORDS: Array<[Category, RegExp]> = [
  ["data", /\b(data|donnees)\b/],
  ["security", /\b(securite|security|cyber)\b/],
  ["marketing", /\bmarketing\b/],
  ["sales", /\b(commercial|vente|sales)\b/],
  ["support", /\b(support|service client|customer success)\b/],
  ["finance", /\b(finance|comptab\w*|accountant)\b/],
  ["hr", /\b(rh|ressources humaines|recrut\w*|hr)\b/],
  ["writing", /\b(redacteur|redaction|writer|copywriter|traducteur)\b/],
];

const SENIORITY_WORDS: Array<[Seniority, RegExp]> = [
  ["intern", /(?<!early[ -])\b(stage|stagiaire|intern(ship)?|alternance)\b/],
  ["junior", /\b(junior|debutant|entry level|jeune diplome)\b/],
  ["senior", /\b(senior|confirme|experimente|sr)\b/],
  ["lead", /\b(lead|engineering manager|principal|staff|head of|directeur)\b/],
];

const CONTRACT_SHORT: Record<Contract, string> = {
  fulltime: "salarié", parttime: "temps partiel", freelance: "freelance",
  internship: "stage", temporary: "CDD", unknown: "contrat non précisé",
};

const CONTRACT_WORDS: Array<[Contract, RegExp]> = [
  ["freelance", /\b(freelances?|free-lances?|independants?|contractors?|contrats? de prestation|en mission|missions? freelance|auto-?entrepreneur|portage salarial)\b/],
  ["parttime", /\b(temps partiel|mi-temps|part[- ]time)\b/],
  ["temporary", /\b(cdd|temporaire|interim|fixed[- ]term)\b/],
  ["fulltime", /\b(cdi|temps plein|full[- ]time|salarie|permanent)\b/],
];

/** "62,5" -> 62.5, "60.000" / "60,000" -> 60000, "80 000" -> 80000; with a k suffix the result is x1000. */
function parseAmount(raw: string, k: boolean): number {
  const s = raw.replace(/\s/g, "");
  const n = /^\d{1,3}([.,]\d{3})+$/.test(s) ? Number(s.replace(/[.,]/g, "")) : Number.parseFloat(s.replace(",", "."));
  return Math.round(k ? n * 1000 : n);
}

export function parseQuery(raw: string): QueryResult {
  const t = norm(raw);
  const f: Filters = {};

  const regions = REGION_WORDS.filter(([, re]) => re.test(t)).map(([r]) => r);
  if (regions.length) f.regions = regions;
  else if (/\b(worldwide|monde entier|partout|anywhere|international)\b/.test(t)) f.worldwideOnly = true;

  const roles = ROLES.filter(([re]) => re.test(t));
  const keywords = [...new Set(roles.map(([, kw]) => kw).filter(Boolean))];
  // Quote multi-word roles so "data analyst" is a phrase, not data AND analyst.
  if (keywords.length) f.q = keywords.slice(0, 3).map((k) => (/ /.test(k) && !/"| OR /.test(k) ? `"${k}"` : k)).join(" OR ");
  const cats = new Set<Category>(roles.map(([, , c]) => c));
  if (cats.size === 0) for (const [c, re] of CATEGORY_WORDS) if (re.test(t)) cats.add(c);
  if (cats.size) f.categories = [...cats];

  const sen = SENIORITY_WORDS.filter(([, re]) => re.test(t)).map(([s]) => s);
  if (sen.length) f.seniorities = sen;

  const contracts = CONTRACT_WORDS.filter(([, re]) => re.test(t)).map(([c]) => c);
  if (contracts.length) f.contracts = contracts;
  if (/\b(employer of records?|eor|deel|oyster|remote\.com)\b/.test(t)) f.eorOnly = true;

  // "plus de 60k", "> 80 000", "minimum 50000€", "au moins 62,5k"
  if (/(?:plus de|au moins|minimum|min\.?|>|more than|at least|over)\s*\d/.test(t)) {
    // Prefer a number carrying a unit (k, currency) when several numbers are present.
    const withUnit = t.match(/(\d[\d\s]*(?:[.,]\d+)?)\s*(k|€|\$|£|eur|euros?|usd|gbp)(?![a-z])/);
    const plain = t.match(/(?:plus de|au moins|minimum|min\.?|>|more than|at least|over)\s*(\d[\d\s]*(?:[.,]\d+)?)/);
    const m = withUnit ?? (plain && [plain[0], plain[1], undefined]);
    if (m) {
      const n = parseAmount(m[1], m[2] === "k");
      if (n >= 1000 && n <= 5_000_000) f.minSalary = n;
    }
  }
  if (/\b(avec salaire|salaire affiche|salary shown|with salary)\b/.test(t)) f.withSalaryOnly = true;

  if (/\b(aujourd'?hui|24 ?h|today)\b/.test(t)) f.postedWithinDays = 1;
  else if (/\b(cette semaine|7 (derniers )?jours|this week|last week)\b/.test(t)) f.postedWithinDays = 7;
  else if (/\b(ce mois|30 (derniers )?jours|this month)\b/.test(t)) f.postedWithinDays = 30;

  return { filters: f, summary: describe(f) };
}

function describe(f: Filters): string {
  const parts: string[] = [];
  if (f.q) parts.push(`« ${f.q.replace(/ OR /g, " / ")} »`);
  else if (f.categories) parts.push(f.categories.map((c) => CATEGORY_LABELS[c]).join(", "));
  else parts.push("toutes les offres");
  if (f.seniorities) parts.push(`niveau ${f.seniorities.map((s) => SENIORITY_LABELS[s]).join("/")}`);
  if (f.contracts) parts.push(`en ${f.contracts.map((c) => CONTRACT_SHORT[c]).join(" ou ")}`);
  if (f.eorOnly) parts.push("via un employer of record");
  if (f.regions) parts.push(`ouvertes depuis ${f.regions.map((r) => REGION_LABELS[r]).join(", ")} (ou le monde entier)`);
  if (f.worldwideOnly) parts.push("ouvertes au monde entier");
  if (f.minSalary) parts.push(`salaire ≥ ${f.minSalary.toLocaleString("fr-FR")}`);
  if (f.postedWithinDays) parts.push(`publiées depuis ${f.postedWithinDays} j`);
  return `Recherche : ${parts.join(", ")}.`;
}
