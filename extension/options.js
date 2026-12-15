const $ = (id) => document.getElementById(id);
const ALLOWED_KEYS = [
  "version","firstName","lastName","email","phone","city","country","linkedin","github","website",
  "currentTitle","currentCompany","yearsOfExperience","desiredSalary","noticePeriod","workAuthorization",
  "needsSponsorship","languages","skills","summary","education","experience","coverLetter",
];

function clean(obj) {
  if (!obj || typeof obj !== "object" || obj.version !== 1) throw new Error("Format de profil inconnu");
  const out = {};
  for (const k of ALLOWED_KEYS) {
    if (k === "version") continue;
    const v = obj[k];
    out[k] = typeof v === "string" ? v.slice(0, 10000) : "";
  }
  return out;
}

async function refresh() {
  const { profile, cv } = await chrome.storage.local.get(["profile", "cv"]);
  $("summary").textContent = profile
    ? `Profil : ${profile.firstName} ${profile.lastName} <${profile.email}>\nCV : ${cv ? cv.name : "aucun"}`
    : "Aucun profil importé.";
}

$("profile").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 100000) throw new Error("Fichier trop gros");
    const profile = clean(JSON.parse(await file.text()));
    await chrome.storage.local.set({ profile });
    $("status").textContent = "Profil importé.";
  } catch (err) {
    $("status").textContent = "Erreur : " + err.message;
  }
  refresh();
});

$("cv").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.type !== "application/pdf" || file.size > 5 * 1024 * 1024) {
    $("status").textContent = "Le CV doit être un PDF de 5 Mo maximum.";
    return;
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await chrome.storage.local.set({ cv: { name: file.name.slice(0, 100), data: btoa(bin) } });
  $("status").textContent = "CV enregistré.";
  refresh();
});

$("clear").addEventListener("click", async () => {
  await chrome.storage.local.clear();
  $("status").textContent = "Tout est effacé.";
  refresh();
});

refresh();
