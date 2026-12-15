import type { Metadata } from "next";
import Link from "next/link";
import { SOURCES, SOURCE_INFO } from "@/lib/jobs/types";

export const metadata: Metadata = { title: "Mentions légales, Télétravail Monde" };

const h2 = "mt-8 text-2xl font-bold";

// Set in the host's env vars so no personal data ends up in the public repo.
const publisher = process.env.PUBLISHER_NAME?.trim();
const contact = process.env.CONTACT_EMAIL?.trim();

export default function MentionsLegales() {
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-8 sm:px-6">
      <Link href="/" className="underline underline-offset-4 hover:text-ardoise">Retour aux offres</Link>
      <div className="max-w-2xl">
        <h1 className="mt-6 text-4xl font-bold tracking-tight">Mentions légales</h1>

        <h2 className={h2}>Éditeur du site</h2>
        <p className="mt-2">
          Site édité à titre non professionnel par <strong>{publisher || "[PUBLISHER_NAME non renseigné]"}</strong>.
          <br />
          Contact : <strong>{contact || "[CONTACT_EMAIL non renseigné]"}</strong>
        </p>
        <p className="mt-2">Directeur de la publication : l&apos;éditeur ci-dessus.</p>

        <h2 className={h2}>Hébergeur</h2>
        <p className="mt-2">
          Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.
          Site : <a href="https://vercel.com" target="_blank" rel="noopener" className="underline underline-offset-2">vercel.com</a>.
        </p>

        <h2 className={h2}>Base de données</h2>
        <p className="mt-2">
          Les offres sont stockées chez Neon (PostgreSQL géré).
          Site : <a href="https://neon.com" target="_blank" rel="noopener" className="underline underline-offset-2">neon.com</a>.
        </p>

        <h2 className={h2}>Sources des offres</h2>
        <p className="mt-2">
          Les offres viennent de sources publiques. Chaque annonce renvoie vers son site d&apos;origine, qui reste responsable de son contenu.
        </p>
        <ul className="mt-2 list-disc pl-5">
          {SOURCES.map((s) => (
            <li key={s}>
              <a href={SOURCE_INFO[s].homepage} target="_blank" rel="noopener" className="underline underline-offset-2">
                {SOURCE_INFO[s].label}
              </a>
            </li>
          ))}
        </ul>

        <h2 className={h2}>Données personnelles</h2>
        <p className="mt-2">
          Voir la <Link href="/confidentialite" className="underline underline-offset-2">politique de confidentialité</Link>.
        </p>

        <h2 className={h2}>Signaler un contenu</h2>
        <p className="mt-2">
          Pour demander le retrait d&apos;une annonce ou signaler un contenu illicite, écris à l&apos;adresse de contact ci-dessus.
        </p>
      </div>
    </main>
  );
}
