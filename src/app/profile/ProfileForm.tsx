"use client";

import { useEffect, useRef, useState } from "react";
import { EMPTY_PROFILE, PROFILE_STORAGE_KEY, ProfileSchema, type Profile } from "@/lib/profile";

type Field = {
  key: keyof Profile;
  label: string;
  type?: "textarea" | "select";
  placeholder?: string;
  inputType?: "email" | "tel" | "url";
  autoComplete?: string;
  numeric?: boolean;
};

const SECTIONS: Array<{ title: string; fields: Field[] }> = [
  {
    title: "Identité et contact",
    fields: [
      { key: "firstName", label: "Prénom", autoComplete: "given-name" },
      { key: "lastName", label: "Nom", autoComplete: "family-name" },
      { key: "email", label: "E-mail", inputType: "email", autoComplete: "email" },
      { key: "phone", label: "Téléphone", inputType: "tel", autoComplete: "tel", placeholder: "+33 6 12 34 56 78" },
      { key: "city", label: "Ville", autoComplete: "address-level2" },
      { key: "country", label: "Pays", autoComplete: "country-name" },
      { key: "linkedin", label: "LinkedIn (URL)", inputType: "url", autoComplete: "url" },
      { key: "github", label: "GitHub (URL)", inputType: "url", autoComplete: "url" },
      { key: "website", label: "Site / portfolio (URL)", inputType: "url", autoComplete: "url" },
    ],
  },
  {
    title: "Situation et attentes",
    fields: [
      { key: "currentTitle", label: "Poste actuel", autoComplete: "organization-title" },
      { key: "currentCompany", label: "Entreprise actuelle", autoComplete: "organization" },
      { key: "yearsOfExperience", label: "Années d'expérience", numeric: true },
      { key: "desiredSalary", label: "Salaire souhaité", placeholder: "ex. 60000 EUR / an" },
      { key: "noticePeriod", label: "Préavis / disponibilité" },
      { key: "workAuthorization", label: "Autorisation de travail", placeholder: "ex. Citoyen UE, autorisé à travailler dans l'UE" },
      { key: "needsSponsorship", label: "Besoin d'un sponsoring visa ?", type: "select" },
      { key: "languages", label: "Langues", placeholder: "Français (natif), Anglais (C1)" },
    ],
  },
  {
    title: "CV",
    fields: [
      { key: "skills", label: "Compétences", type: "textarea", placeholder: "Python, SQL, Power BI, dbt…" },
      { key: "summary", label: "Résumé / présentation", type: "textarea" },
      { key: "experience", label: "Expériences", type: "textarea" },
      { key: "education", label: "Formation", type: "textarea" },
      { key: "coverLetter", label: "Lettre de motivation type", type: "textarea" },
    ],
  },
];

export function ProfileForm() {
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [status, setStatus] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      const parsed = raw ? ProfileSchema.safeParse(JSON.parse(raw)) : null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time load from localStorage
      if (parsed?.success) setProfile(parsed.data);
    } catch {
      /* corrupted storage: start empty */
    }
  }, []);

  const set = (key: keyof Profile, value: string) => setProfile((p) => ({ ...p, [key]: value }));

  function save() {
    const parsed = ProfileSchema.safeParse(profile);
    if (!parsed.success) return setStatus("Un champ est trop long.");
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(parsed.data));
    setStatus("Profil enregistré dans ce navigateur.");
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "profil-candidature.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importJson(file: File) {
    if (file.size > 100_000) return setStatus("Fichier trop gros.");
    try {
      const parsed = ProfileSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) return setStatus("Fichier invalide.");
      setProfile(parsed.data);
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(parsed.data));
      setStatus("Profil importé.");
    } catch {
      setStatus("Fichier invalide.");
    }
  }

  function clearAll() {
    if (!confirm("Effacer ton profil de ce navigateur ?")) return;
    localStorage.removeItem(PROFILE_STORAGE_KEY);
    setProfile(EMPTY_PROFILE);
    setStatus("Profil effacé.");
  }

  const box = "w-full rounded-field border border-ligne bg-blanc px-3 py-2 text-base text-petrole placeholder:text-ardoise";

  return (
    <form onSubmit={(e) => { e.preventDefault(); save(); }} className="grid gap-10">
      {SECTIONS.map((s) => (
        <fieldset key={s.title} className="grid gap-4 border-t border-ligne pt-4 sm:grid-cols-2">
          <legend className="mb-2 font-display text-2xl font-bold">{s.title}</legend>
          {s.fields.map((f) => (
            <label key={f.key} className={`grid gap-1 text-sm font-medium ${f.type === "textarea" ? "sm:col-span-2" : ""}`}>
              {f.label}
              {f.type === "textarea" ? (
                <textarea name={f.key} rows={5} value={profile[f.key] as string} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} className={box} />
              ) : f.type === "select" ? (
                <select name={f.key} value={profile[f.key] as string} onChange={(e) => set(f.key, e.target.value)} className={box}>
                  <option value="">Non précisé</option>
                  <option value="no">Non</option>
                  <option value="yes">Oui</option>
                </select>
              ) : (
                <input name={f.key} type={f.inputType ?? "text"} autoComplete={f.autoComplete} inputMode={f.numeric ? "numeric" : undefined} spellCheck={f.inputType === "email" || f.inputType === "url" ? false : undefined} value={profile[f.key] as string} onChange={(e) => set(f.key, e.target.value)} placeholder={f.placeholder} className={box} />
              )}
            </label>
          ))}
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3 border-t border-ligne pt-6">
        <button className="rounded-field bg-petrole px-5 py-2 font-semibold text-blanc hover:bg-petrole-clair">Enregistrer</button>
        <button type="button" onClick={exportJson} className="rounded-field border border-petrole px-4 py-2 font-medium hover:bg-blanc">Exporter pour l&apos;extension (.json)</button>
        <button type="button" onClick={() => fileRef.current?.click()} className="rounded-field border border-petrole px-4 py-2 font-medium hover:bg-blanc">Importer…</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        <button type="button" onClick={clearAll} className="px-2 py-2 text-erreur underline underline-offset-4">Tout effacer</button>
        <span role="status" className="text-sm text-ardoise">{status}</span>
      </div>
    </form>
  );
}
