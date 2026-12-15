import Link from "next/link";
import { ProfileForm } from "./ProfileForm";

export const metadata = { title: "Mon profil, Télétravail Monde" };

export default function ProfilePage() {
  return (
    <main id="contenu" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 sm:px-6">
      <Link href="/" className="underline underline-offset-4 hover:text-ardoise">Retour aux offres</Link>
      <div className="max-w-2xl">
        <h1 className="mt-6 text-4xl font-bold tracking-tight" style={{ fontStretch: "85%" }}>Mon profil de candidature</h1>
        <p className="mt-3 text-ardoise">
          Ces informations restent <strong className="text-petrole">uniquement dans ton navigateur</strong> : elles ne sont jamais envoyées à notre serveur.
          Exporte-les ensuite dans l&apos;extension Chrome pour pré-remplir les formulaires de candidature
          (Greenhouse, Lever, Ashby, Workable…). Tu relis toujours avant d&apos;envoyer.
        </p>
        <div className="mt-10">
          <ProfileForm />
        </div>
      </div>
    </main>
  );
}
