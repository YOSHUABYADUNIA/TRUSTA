"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function ConnexionPage() {
  const { connexion, modeAuth } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  if (!modeAuth) {
    return (
      <div className="carte max-w-md mx-auto text-center space-y-3">
        <h1 className="text-xl font-bold text-[#0b3d2e]">Connexion indisponible</h1>
        <p className="text-sm text-[#1c2b25]/75">
          Supabase n&apos;est pas configuré sur ce déploiement : l&apos;application tourne en mode
          démonstration locale. Configure les variables <code>NEXT_PUBLIC_SUPABASE_URL</code> et{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> pour activer les comptes.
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
          <span className="text-[#d4af37]">Connexion</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 text-sm">
          Ta parole vaut de l&apos;or : connecte-toi pour publier et participer aux projets.
        </p>
      </section>

      <form
        className="carte space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setErreur(null);
          setEnCours(true);
          const resultat = await connexion(email.trim(), motDePasse);
          setEnCours(false);
          if (resultat.erreur) {
            setErreur(resultat.erreur);
            return;
          }
          router.push("/");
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
            placeholder="toi@exemple.com"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]" htmlFor="mdp">
            Mot de passe
          </label>
          <input
            id="mdp"
            className="champ"
            type="password"
            required
            autoComplete="current-password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
          />
        </div>
        {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
        <button type="submit" className="btn-or w-full" disabled={enCours}>
          {enCours ? "Connexion…" : "Se connecter"}
        </button>
        <div className="flex justify-between text-sm">
          <Link href="/inscription" className="font-semibold text-[#0b3d2e] hover:underline">
            Créer un compte
          </Link>
          <Link href="/mot-de-passe-oublie" className="text-[#1c2b25]/70 hover:underline">
            Mot de passe oublié ?
          </Link>
        </div>
      </form>
    </div>
  );
}
