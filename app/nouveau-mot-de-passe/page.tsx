"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function NouveauMotDePassePage() {
  const { changerMotDePasse, session, modeAuth, charge } = useAuth();
  const router = useRouter();
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [reussi, setReussi] = useState(false);
  const [enCours, setEnCours] = useState(false);

  if (!modeAuth) {
    return (
      <div className="carte max-w-md mx-auto text-center space-y-3">
        <h1 className="text-xl font-bold text-[#0b3d2e]">Indisponible</h1>
        <p className="text-sm text-[#1c2b25]/75">Supabase n&apos;est pas configuré sur ce déploiement.</p>
        <Link href="/" className="btn-contour inline-flex">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  if (charge && !session) {
    return (
      <div className="carte max-w-md mx-auto text-center space-y-3">
        <h1 className="text-xl font-bold text-[#0b3d2e]">Lien invalide ou expiré</h1>
        <p className="text-sm text-[#1c2b25]/75">
          Ce lien de réinitialisation n&apos;est plus valable. Demande-en un nouveau.
        </p>
        <Link href="/mot-de-passe-oublie" className="btn-vert inline-flex">
          Redemander un lien
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-2xl font-black">Nouveau mot de passe</h1>
        <p className="mt-2 text-[#faf6ec]/85 text-sm">
          Choisis un mot de passe d&apos;au moins 8 caractères.
        </p>
      </section>

      {reussi ? (
        <div className="carte space-y-2 text-center">
          <p className="text-lg font-bold text-[#0b3d2e]">Mot de passe mis à jour ✅</p>
          <button className="btn-vert inline-flex mt-2" onClick={() => router.push("/")}>
            Aller à l&apos;accueil
          </button>
        </div>
      ) : (
        <form
          className="carte space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setErreur(null);
            if (motDePasse.length < 8) {
              setErreur("Le mot de passe doit contenir au moins 8 caractères.");
              return;
            }
            if (motDePasse !== confirmation) {
              setErreur("Les deux mots de passe ne correspondent pas.");
              return;
            }
            setEnCours(true);
            const resultat = await changerMotDePasse(motDePasse);
            setEnCours(false);
            if (resultat.erreur) setErreur(resultat.erreur);
            else setReussi(true);
          }}
        >
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]" htmlFor="mdp">
              Nouveau mot de passe
            </label>
            <input
              id="mdp"
              className="champ"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]" htmlFor="mdp2">
              Confirmer le mot de passe
            </label>
            <input
              id="mdp2"
              className="champ"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
            />
          </div>
          {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
          <button type="submit" className="btn-or w-full" disabled={enCours}>
            {enCours ? "Enregistrement…" : "Enregistrer le mot de passe"}
          </button>
        </form>
      )}
    </div>
  );
}
