import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import "@fontsource-variable/bricolage-grotesque/standard.css";
import "@fontsource-variable/atkinson-hyperlegible-next/index.css";
import "./globals.css";
import { SOURCES, SOURCE_INFO } from "@/lib/jobs/types";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Télétravail Monde, offres 100 % télétravail",
  description: "Offres 100 % remote du monde entier, à filtrer par métier, région, salaire ou niveau.",
};

export const viewport: Viewport = {
  themeColor: "#edf1f2",
  colorScheme: "light",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Reading request headers makes every page dynamic, so Next.js can stamp the CSP nonce on its scripts.
  await headers();
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a href="#contenu" className="skip-link">Aller au contenu</a>
        <header className="border-b border-ligne">
          <div className="mx-auto flex w-full max-w-6xl items-baseline justify-between gap-4 px-4 py-4 sm:px-6">
            <Link href="/" className="font-display text-xl font-bold tracking-tight hover:underline">
              Télétravail Monde
            </Link>
            <Link href="/profile" className="font-medium underline underline-offset-4 hover:text-ardoise">
              Mon profil
            </Link>
          </div>
        </header>
        {children}
        <footer className="mt-12 border-t border-ligne">
          <div className="mx-auto w-full max-w-6xl px-4 py-6 text-sm text-ardoise sm:px-6">
            <p>
              Offres fournies par{" "}
              {SOURCES.map((s, i) => (
                <span key={s}>
                  {/* Attribution links are required by the sources' API terms (dofollow). */}
                  <a href={SOURCE_INFO[s].homepage} target="_blank" rel="noopener" className="underline underline-offset-2 hover:text-petrole">
                    {SOURCE_INFO[s].label}
                  </a>
                  {i < SOURCES.length - 1 ? ", " : "."}
                </span>
              ))}
            </p>
            <p className="mt-1">Ton CV reste dans ton navigateur : il n&apos;est jamais envoyé à notre serveur.</p>
            <p className="mt-1">
              <Link href="/mentions-legales" className="underline underline-offset-2 hover:text-petrole">Mentions légales</Link>
              {" · "}
              <Link href="/confidentialite" className="underline underline-offset-2 hover:text-petrole">Confidentialité</Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
