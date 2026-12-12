"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export default function MotDePasseOubliePage() {
  const { demanderReinitialisation, modeAuth } = useAuth();
  const [email, setEmail] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoye, setEnvoye] = useState(false);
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

  return (
    <div className="max-w-md mx-auto space-y-6">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-2xl font-black">Mot de passe oublié</h1>
        <p className="mt-2 text-[#faf6ec]/85 text-sm">
          Indique ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.
        </p>
      </section>

      {envoye ? (
        <div className="carte space-y-2 text-center">
          <p className="text-lg font-bold text-[#0b3d2e]">E-mail envoyé 📩</p>
          <p className="text-sm text-[#1c2b25]/75">
            Consulte ta boîte <strong>{email}</strong> et suis le lien reçu.
          </p>
          <Link href="/connexion" className="btn-vert inline-flex mt-2">
            Retour à la connexion
          </Link>
        </div>
      ) : (
        <form
          className="carte space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setErreur(null);
            setEnCours(true);
            const resultat = await demanderReinitialisation(email.trim());
            setEnCours(false);
            if (resultat.erreur) setErreur(resultat.erreur);
            else setEnvoye(true);
          }}
        >
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]" htmlFor="email">
              Adresse e-mail
            </label>
            <input
              id="email"
              className="champ"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
          <button type="submit" className="btn-or w-full" disabled={enCours}>
            {enCours ? "Envoi…" : "Recevoir le lien"}
          </button>
          <p className="text-sm text-center">
            <Link href="/connexion" className="font-semibold text-[#0b3d2e] hover:underline">
              Retour à la connexion
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
