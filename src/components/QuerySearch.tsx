"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const EXAMPLE = "Ex. : data analyst en full remote depuis l'Allemagne, plus de 60k";

export function QuerySearch() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reply, setReply] = useState<{ text: string; error?: boolean } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (message.trim().length < 2 || busy) return;
    setBusy(true);
    setReply(null);
    try {
      const res = await fetch("/api/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message }),
      });
      const data = (await res.json()) as { summary?: string; url?: string; error?: string };
      if (!res.ok || !data.url) {
        setReply({ text: data.error ?? "La recherche a échoué. Reformule ta phrase ou utilise les filtres à côté.", error: true });
        return;
      }
      // Only follow same-site relative URLs built by our API.
      if (data.url.startsWith("/?") || data.url === "/") router.push(data.url);
      setReply({ text: data.summary ?? "Recherche lancée." });
    } catch {
      setReply({ text: "La recherche n'a pas abouti. Vérifie ta connexion puis réessaie, ou utilise les filtres.", error: true });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="query-title">
      <h2 id="query-title" className="sr-only">Recherche en une phrase</h2>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <textarea
          name="message"
          autoComplete="off"
          aria-label="Ta recherche en une phrase"
          aria-describedby="query-status"
          aria-invalid={reply?.error ? true : undefined}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder={EXAMPLE}
          className="min-h-12 flex-1 resize-none rounded-field border border-ligne bg-blanc px-3 py-2.5 text-base text-petrole placeholder:text-ardoise"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-field bg-petrole px-6 py-2.5 text-base font-semibold text-blanc hover:bg-petrole-clair disabled:opacity-70 sm:self-stretch"
        >
          {busy ? "Recherche…" : "Chercher"}
        </button>
      </form>
      <p id="query-status" role="status" className={`mt-2 min-h-6 text-sm ${reply?.error ? "text-erreur" : "text-ardoise"}`}>
        {reply?.text}
      </p>
    </section>
  );
}
