"use client";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-16 sm:px-6">
      <h1 className="text-3xl font-bold">Une erreur est survenue</h1>
      <p className="mt-2 text-ardoise">Impossible de charger cette page pour le moment.</p>
      <button onClick={() => reset()} className="mt-6 rounded-field bg-petrole px-5 py-2 font-semibold text-blanc hover:bg-petrole-clair">
        Réessayer
      </button>
    </main>
  );
}
