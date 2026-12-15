import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Confidentialité, Télétravail Monde" };

const h2 = "mt-8 text-2xl font-bold";

export default function Confidentialite() {
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-8 sm:px-6">
      <Link href="/" className="underline underline-offset-4 hover:text-ardoise">Retour aux offres</Link>
      <div className="max-w-2xl">
        <h1 className="mt-6 text-4xl font-bold tracking-tight">Confidentialité</h1>
        <p className="mt-3 text-ardoise">
          En bref : pas de compte, pas de cookies, pas de statistiques de visite.
        </p>

        <h2 className={h2}>Cookies et mesure d&apos;audience</h2>
        <p className="mt-2">Le site ne dépose aucun cookie et n&apos;utilise aucun outil d&apos;analyse.</p>

        <h2 className={h2}>Adresses IP</h2>
        <p className="mt-2">
          Ton adresse IP est traitée par l&apos;hébergeur (Vercel) pour servir les pages et assurer la sécurité.
          Elle sert aussi à limiter le nombre de requêtes de recherche par minute et par jour, pour éviter les abus.
          Nous n&apos;en faisons rien d&apos;autre.
        </p>

        <h2 className={h2}>Ton profil et ton CV</h2>
        <p className="mt-2">
          Les informations de la page profil restent dans le stockage local de ton navigateur
          (et dans celui de l&apos;extension si tu l&apos;utilises). Elles ne sont jamais envoyées à notre serveur.
        </p>

        <h2 className={h2}>Recherche en une phrase</h2>
        <p className="mt-2">
          Ta phrase est analysée sur notre serveur par des règles simples, puis oubliée.
          Elle n&apos;est ni enregistrée ni transmise à un autre service.
        </p>

        <h2 className={h2}>Effacer tes données locales</h2>
        <p className="mt-2">
          Sur la page <Link href="/profile" className="underline underline-offset-2">Mon profil</Link>, le bouton « Tout effacer » supprime ton profil de ce navigateur.
          Tu peux aussi vider les données du site dans les réglages de ton navigateur, et retirer l&apos;extension pour effacer son stockage.
        </p>

        <h2 className={h2}>Tes droits</h2>
        <p className="mt-2">
          Selon le RGPD, tu peux demander l&apos;accès, la rectification ou l&apos;effacement des données te concernant.
          Écris à l&apos;adresse indiquée dans les <Link href="/mentions-legales" className="underline underline-offset-2">mentions légales</Link>.
          Tu peux aussi saisir la CNIL (<a href="https://www.cnil.fr" target="_blank" rel="noopener" className="underline underline-offset-2">cnil.fr</a>).
        </p>
      </div>
    </main>
  );
}
