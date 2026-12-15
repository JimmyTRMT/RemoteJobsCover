import Link from "next/link";

export default function NotFound() {
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">Page introuvable</h1>
      <p className="mt-2 text-ardoise">Cette offre n&apos;existe plus ou a été retirée.</p>
      <Link href="/" className="mt-6 inline-block font-medium underline underline-offset-4">Retour aux offres</Link>
    </main>
  );
}
