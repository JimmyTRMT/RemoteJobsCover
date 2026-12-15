export default function Loading() {
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6" aria-busy="true">
      <span className="sr-only" role="status">Chargement…</span>
      <p className="font-display text-xl text-ardoise" aria-hidden="true">Chargement des offres…</p>
    </main>
  );
}
