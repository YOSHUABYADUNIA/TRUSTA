"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";

export default function InscriptionPage() {
  const { inscription, modeAuth } = useAuth();
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [confirmationRequise, setConfirmationRequise] = useState(false);
  const [enCours, setEnCours] = useState(false);

  if (!modeAuth) {
    return (
      <div className="carte max-w-md mx-auto text-center space-y-3">
        <h1 className="text-xl font-bold text-[#0b3d2e]">Inscription indisponible</h1>
        <p className="text-sm text-[#1c2b25]/75">
          Supabase n&apos;est pas configuré sur ce déploiement : les comptes sont désactivés.
        </p>
        <Link href="/" className="btn-contour inline-flex">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-3xl font-black">
          Rejoindre <span className="text-[#d4af37]">TRUSTA</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 text-sm">
          Ici c&apos;est ta famille : un compte suffit pour publier, soutenir et participer.
        </p>
      </section>

      {confirmationRequise ? (
        <div className="carte space-y-2 text-center">
          <p className="text-lg font-bold text-[#0b3d2e]">Vérifie ta boîte mail 📩</p>
          <p className="text-sm text-[#1c2b25]/75">
            Un lien de confirmation vient d&apos;être envoyé à <strong>{email}</strong>. Clique dessus
            pour activer ton compte, puis connecte-toi.
          </p>
          <Link href="/connexion" className="btn-vert inline-flex mt-2">
            Aller à la connexion
          </Link>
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
            setEnCours(true);
            const resultat = await inscription(email.trim(), motDePasse, nom.trim());
            setEnCours(false);
            if (resultat.erreur) {
              setErreur(resultat.erreur);
              return;
            }
            if (resultat.confirmationRequise) setConfirmationRequise(true);
          }}
        >
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]" htmlFor="nom">
              Ton nom complet *
            </label>
            <input
              id="nom"
              className="champ"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Ex : Awa Diop"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]" htmlFor="email">
              Adresse e-mail *
            </label>
            <input
              id="email"
              className="champ"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="toi@exemple.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]" htmlFor="mdp">
              Mot de passe * <span className="font-normal text-[#1c2b25]/60">(8 caractères min.)</span>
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
          {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
          <button type="submit" className="btn-or w-full" disabled={enCours}>
            {enCours ? "Création…" : "Créer mon compte"}
          </button>
          <p className="text-sm text-center">
            Déjà membre ?{" "}
            <Link href="/connexion" className="font-semibold text-[#0b3d2e] hover:underline">
              Se connecter
            </Link>
          </p>
        </form>
      )}
    </div>
  );
}
