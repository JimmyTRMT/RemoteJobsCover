const status = document.getElementById("status");

document.getElementById("options").addEventListener("click", () => chrome.runtime.openOptionsPage());

document.getElementById("fill").addEventListener("click", async () => {
  const { profile, cv } = await chrome.storage.local.get(["profile", "cv"]);
  if (!profile) {
    status.textContent = "Importe d'abord ton profil.";
    chrome.runtime.openOptionsPage();
    return;
  }
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  // Known application platforms only; anything else needs an explicit confirmation (phishing pages).
  const KNOWN = [/\.greenhouse\.io$/, /^jobs\.lever\.co$/, /^jobs\.ashbyhq\.com$/, /^apply\.workable\.com$/,
    /\.myworkdayjobs\.com$/, /\.smartrecruiters\.com$/, /\.recruitee\.com$/, /\.breezy\.hr$/, /\.teamtailor\.com$/];
  let host = "";
  try { host = new URL(tab.url).hostname; } catch { /* no access to the URL */ }
  if (!KNOWN.some((re) => re.test(host)) &&
      !confirm(`« ${host || "ce site"} » n'est pas une plateforme de recrutement connue.\nY envoyer ton profil${cv ? " et ton CV" : ""} quand même ?`)) {
    status.textContent = "Annulé.";
    return;
  }
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["fill.js"] });
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: (p, c) => window.__rjFill?.(p, c) ?? 0,
      args: [profile, cv ?? null],
    });
    const filled = results.reduce((n, r) => n + (Number(r.result) || 0), 0);
    status.textContent = filled ? `${filled} champ(s) rempli(s), surlignés en vert. Relis avant d'envoyer.` : "Aucun champ reconnu sur cette page.";
  } catch (err) {
    status.textContent = "Impossible d'agir sur cette page : " + err.message;
  }
});
