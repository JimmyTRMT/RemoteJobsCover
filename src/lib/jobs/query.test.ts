import { describe, expect, it } from "vitest";
import { parseQuery } from "./query";

describe("sentence parser", () => {
  it("handles the reference request", () => {
    const { filters } = parseQuery(
      "donne moi tout les jobs full remote worldwide d'ingenieur data analyst aux USA, Asie et Allemagne angleterre",
    );
    expect(filters.regions).toEqual(expect.arrayContaining(["USA", "ASIA", "GERMANY", "UK"]));
    expect(filters.categories).toEqual(["data"]);
    expect(filters.q).toContain("data analyst");
    expect(filters.worldwideOnly).toBeUndefined(); // countries given -> worldwide jobs are included anyway
  });

  it("worldwide only when no country is named", () => {
    expect(parseQuery("pentest full remote monde entier").filters).toMatchObject({
      worldwideOnly: true,
      categories: ["security"],
    });
  });

  it("reads salary, seniority and dates", () => {
    const { filters } = parseQuery("Senior React en Europe, plus de 70k, publiés cette semaine");
    expect(filters).toMatchObject({ minSalary: 70000, seniorities: ["senior"], postedWithinDays: 7, regions: ["EUROPE"] });
  });

  it("ignores accents and case", () => {
    expect(parseQuery("ÉTATS-UNIS développeur backend").filters.regions).toEqual(["USA"]);
  });
});

describe("sentence parser edge cases", () => {
  it("no bare us/eu tokens", () => {
    expect(parseQuery("tell us about eu").filters.regions).toBeUndefined();
    expect(parseQuery("jobs aux USA").filters.regions).toEqual(["USA"]);
  });
  it("latin/south america is LATAM only", () => {
    expect(parseQuery("data analyst south america").filters.regions).toEqual(["LATAM"]);
    expect(parseQuery("jobs in latin america").filters.regions).toEqual(["LATAM"]);
  });
  it("seniority", () => {
    expect(parseQuery("product manager").filters.seniorities).toBeUndefined();
    expect(parseQuery("startup early stage").filters.seniorities).toBeUndefined();
    expect(parseQuery("senior lead dev").filters.seniorities).toEqual(expect.arrayContaining(["senior", "lead"]));
  });
  it("frontend alternatives and prefix categories", () => {
    expect(parseQuery("frontend").filters.q).toBe('frontend OR "front end"');
    expect(parseQuery("backend").filters.q).toBe('backend OR "back end"');
    expect(parseQuery("comptabilité").filters.categories).toEqual(["finance"]);
    expect(parseQuery("recrutement").filters.categories).toEqual(["hr"]);
  });
  it("salary", () => {
    expect(parseQuery("plus de 62,5k").filters.minSalary).toBe(62500);
    expect(parseQuery("plus de 80 000€").filters.minSalary).toBe(80000);
    expect(parseQuery("plus de 3 offres avec 70k").filters.minSalary).toBe(70000);
  });

  it("understands freelance and employer of record", () => {
    const { filters, summary } = parseQuery("missions freelance en développement via employer of record");
    expect(filters.contracts).toEqual(["freelance"]);
    expect(filters.eorOnly).toBe(true);
    expect(summary).toContain("freelance");
  });
});
