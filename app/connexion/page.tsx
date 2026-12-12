"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function ConnexionPage() {
  const { connexion, inscription, utilisateur } = useAuth();
  const router = useRouter();
  const [onglet, setOnglet] = useState<"connexion" | "inscription">("connexion");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [nom, setNom] = useState("");
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [enCours, setEnCours] = useState(false);

  if (utilisateur) {
    return (
      <div className="max-w-md mx-auto carte text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0b3d2e]">Tu es déjà connecté(e)</h1>
        <p className="text-sm text-[#1c2b25]/70">
          Connecté en tant que <strong>{utilisateur.email}</strong>
        </p>
        <Link href="/profil" className="btn-vert">Aller à mon profil</Link>
      </div>
    );
  }

  const soumettre = async (e: React.FormEvent) => {
    e.preventDefault();
    setErreur("");
    setMessage("");
    setEnCours(true);
    const resultat =
      onglet === "connexion"
        ? await connexion(email.trim(), motDePasse)
        : await inscription(email.trim(), motDePasse, nom.trim());
    setEnCours(false);
    if (resultat.erreur) {
      setErreur(resultat.erreur);
      return;
    }
    if (resultat.message) {
      setMessage(resultat.message);
      return;
    }
    // Après une inscription : on emmène créer ou rejoindre son groupe Trusta.
    router.push(onglet === "inscription" ? "/groupe" : "/");
    router.refresh();
  };

  return (
    <div className="max-w-md mx-auto space-y-6">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8 text-center">
        <h1 className="text-3xl font-black">
          Rejoins la <span className="text-[#d4af37]">famille</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 text-sm">
          Find your Kindred : ici c&apos;est ta famille, ta parole vaut de l&apos;or.
        </p>
      </section>

      <div className="flex rounded-lg bg-[#f1e9d6] p-1">
        {(["connexion", "inscription"] as const).map((o) => (
          <button
            key={o}
            onClick={() => {
              setOnglet(o);
              setErreur("");
              setMessage("");
            }}
            className={`flex-1 py-2 rounded-md text-sm font-semibold transition ${
              onglet === o ? "bg-[#0b3d2e] text-[#faf6ec]" : "text-[#0b3d2e]"
            }`}
          >
            {o === "connexion" ? "Connexion" : "Inscription"}
          </button>
        ))}
      </div>

      <form className="carte space-y-4" onSubmit={soumettre}>
        {onglet === "inscription" && (
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Nom complet</label>
            <input
              className="champ"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              placeholder="Ex : Awa Diop"
              required
            />
          </div>
        )}
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Email</label>
          <input
            className="champ"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="toi@exemple.com"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Mot de passe</label>
          <input
            className="champ"
            type="password"
            value={motDePasse}
            onChange={(e) => setMotDePasse(e.target.value)}
            placeholder="Au moins 6 caractères"
            minLength={6}
            required
          />
        </div>
        <button type="submit" className="btn-or w-full" disabled={enCours}>
          {enCours ? "Un instant…" : onglet === "connexion" ? "Se connecter" : "Créer mon compte"}
        </button>
        {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
        {message && <p className="text-sm font-semibold text-emerald-700">{message}</p>}
        <p className="text-xs text-[#1c2b25]/60 text-center">
          En rejoignant TRUSTA, tu acceptes que ta parole vaut de l&apos;or : tout engagement est honoré.
        </p>
      </form>
    </div>
  );
}
