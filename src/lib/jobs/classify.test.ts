import { describe, expect, it } from "vitest";
import { detectCategory, detectContract, detectEor, detectRegions, detectSeniority, expandCandidateRegions, parseSalaryText } from "./classify";
import { filtersFromSearchParams, filtersToSearchParams } from "./filters";
import { sanitizeDescription, safeUrl } from "./sanitize";

describe("detectRegions", () => {
  it.each([
    ["", ["WORLDWIDE"]],
    ["Worldwide", ["WORLDWIDE"]],
    ["Anywhere in the World", ["WORLDWIDE"]],
    ["Remote", ["WORLDWIDE"]],
    ["Lagos", ["OTHER"]],
  ])("%s", (input, expected) => expect(detectRegions(input)).toEqual(expected));

  it("does not roll job regions up", () => {
    expect(detectRegions("United Kingdom")).toEqual(["UK"]);
    expect(detectRegions("USA Only")).toEqual(["USA"]);
    expect(detectRegions("Berlin, Germany")).toEqual(["GERMANY"]);
  });

  it("avoids false positives", () => {
    expect(detectRegions("Latin America")).toEqual(["LATAM"]);
    expect(detectRegions("South America")).toEqual(["LATAM"]);
    expect(detectRegions("New South Wales")).toEqual(["OCEANIA"]);
    expect(detectRegions("New Mexico")).toEqual(["USA"]);
    expect(detectRegions("New England")).toEqual(["USA"]);
    expect(detectRegions("America")).toEqual(["USA"]);
  });

  it("expands candidate regions to parents and worldwide", () => {
    expect(expandCandidateRegions(["UK"]).sort()).toEqual(["EUROPE", "UK", "WORLDWIDE"]);
    expect(expandCandidateRegions(["USA", "CANADA"])).toEqual(expect.arrayContaining(["NORTH_AMERICA", "WORLDWIDE"]));
    expect(expandCandidateRegions(["ASIA"])).toEqual(expect.arrayContaining(["APAC"]));
    expect(expandCandidateRegions(["EUROPE"]).sort()).toEqual(["EUROPE", "WORLDWIDE"]);
  });

});

describe("detectCategory", () => {
  it("prefers the title over hints", () => {
    expect(detectCategory("Senior Data Engineer", "Software Development")).toBe("data");
    expect(detectCategory("Penetration Tester")).toBe("security");
    expect(detectCategory("Frontend Developer (React)")).toBe("software");
    expect(detectCategory("Chef de cuisine")).toBe("other");
  });
});

describe("detectSeniority", () => {
  it("reads common markers", () => {
    expect(detectSeniority("Sr. Backend Engineer")).toBe("senior");
    expect(detectSeniority("Junior Analyst")).toBe("junior");
    expect(detectSeniority("Staff Engineer")).toBe("lead");
    expect(detectSeniority("Engineer")).toBe("unknown");
  });
});

describe("parseSalaryText", () => {
  it("parses ranges with k and currency", () => {
    expect(parseSalaryText("$80k - $120k")).toEqual({ min: 80000, max: 120000, currency: "USD" });
    expect(parseSalaryText("€60,000")).toEqual({ min: 60000, max: 60000, currency: "EUR" });
    expect(parseSalaryText("competitive")).toEqual({ min: null, max: null, currency: null });
  });
});

describe("sanitizeDescription", () => {
  it("removes scripts, handlers and javascript: links", () => {
    const out = sanitizeDescription(
      `<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a><a href="https://ok.com">ok</a></p>`,
    );
    expect(out).not.toMatch(/script|onclick|onerror|<img|javascript:/i);
    expect(out).toContain('href="https://ok.com"');
    expect(out).toContain('rel="noopener noreferrer nofollow ugc"');
  });

  it("safeUrl only keeps http(s)", () => {
    expect(safeUrl("javascript:alert(1)")).toBeNull();
    expect(safeUrl("data:text/html,x")).toBeNull();
    expect(safeUrl("https://a.com/x")).toBe("https://a.com/x");
  });
});

describe("filters", () => {
  it("drops unknown or hostile values", () => {
    const f = filtersFromSearchParams({
      region: "USA,UK,'; DROP TABLE jobs;--",
      category: "data,hacker",
      minSalary: "abc",
      page: "99999",
    });
    expect(f.regions).toEqual(["USA", "UK"]); // only the bad field is dropped; page is clamped
    expect(f.page).toBe(500);
    const g = filtersFromSearchParams({ region: "USA,UK,EVIL", category: "data,hacker" });
    expect(g.regions).toEqual(["USA", "UK"]);
    expect(g.categories).toEqual(["data"]);
  });

  it("round-trips through the URL", () => {
    const f = { q: "data analyst", regions: ["USA" as const, "GERMANY" as const], minSalary: 50000 };
    const back = filtersFromSearchParams(Object.fromEntries(filtersToSearchParams(f)));
    expect(back).toMatchObject(f);
  });
});

describe("classification fixes", () => {
  it("handles prefix words", () => {
    expect(detectCategory("Bookkeeper")).toBe("finance");
    expect(detectCategory("Recruiter")).toBe("hr");
    expect(detectCategory("Statistician")).toBe("data");
  });
  it("sales/support engineers are not software; engineering managers are", () => {
    expect(detectCategory("Sales Engineer")).toBe("sales");
    expect(detectCategory("Support Engineer")).toBe("support");
    expect(detectCategory("Engineering Manager")).toBe("software");
    expect(detectCategory("Head of Engineering")).toBe("software");
  });
  it("seniority ordering", () => {
    expect(detectSeniority("Senior Staff Engineer")).toBe("senior");
    expect(detectSeniority("Senior Engineering Manager")).toBe("senior");
    expect(detectSeniority("Marketing Manager")).toBe("unknown");
    expect(detectSeniority("Engineering Manager")).toBe("lead");
    expect(detectSeniority("Engineer at early-stage startup")).toBe("unknown");
    expect(detectSeniority("Stage développeur")).toBe("intern");
  });
  it("filters parse field by field", () => {
    const f = filtersFromSearchParams({ minSalary: "6000000", page: "0", days: "400", region: ["UK", "USA"], category: "data,bogus" });
    expect(f).toMatchObject({ minSalary: 5_000_000, page: 1, postedWithinDays: 365, regions: ["UK", "USA"], categories: ["data"] });
    expect(filtersFromSearchParams(Object.fromEntries(filtersToSearchParams(f)))).toEqual({ ...f, page: undefined });
  });
});

describe("detectContract", () => {
  it.each([
    ["Full Time", "Backend Engineer", "fulltime"],
    ["contractor", "Backend Engineer", "freelance"],
    ["Freiberufler / Selbstständiger, Freelance, Berufserfahren", "Entwickler", "freelance"],
    ["Unbefristeter Arbeitsvertrag, Berufserfahren", "Entwickler", "fulltime"],
    ["Befristeter Arbeitsvertrag", "Entwickler", "temporary"],
    ["Werkstudent, Working Student", "Marketing", "internship"],
    ["part time", "Support Agent", "parttime"],
    ["", "Freelance React Developer", "freelance"],
    ["", "Senior Engineer (Contract)", "freelance"],
    ["", "Contract Manager", "unknown"],
    [null, "Backend Engineer", "unknown"],
    ["Permanent Contract (CDI - Contrat à durée indéterminée)", "Manager", "fulltime"],
  ])("%s / %s", (type, title, expected) => expect(detectContract(type, title)).toBe(expected));

  it("falls back on explicit wording in the ad", () => {
    expect(detectContract(null, "Video Editor", "", "<p>You will work as an independent contractor.</p>")).toBe("freelance");
    expect(detectContract("Full Time", "Video Editor", "", "<p>as an independent contractor</p>")).toBe("fulltime");
  });
});

describe("detectEor", () => {
  it("spots an explicit employer of record", () => {
    expect(detectEor("<p>You will be employed through our Employer of Record.</p>")).toBe(true);
    expect(detectEor("<p>We hire internationally via Deel.</p>")).toBe(true);
    expect(detectEor("<p>Hiring through our EOR partner Oyster HR</p>")).toBe(true);
  });
  it("ignores unrelated text and the EOR providers' own ads", () => {
    expect(detectEor("<p>We deal with remote teams and record everything.</p>")).toBe(false);
    expect(detectEor("<p>We're also not able to offer contractor arrangements or Employer of Record engagements for this position.</p>")).toBe(false);
    expect(detectEor("<p>Deel is a global payroll platform. Work with Deel customers.</p>", "Deel")).toBe(false);
  });
});
