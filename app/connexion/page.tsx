"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

export default function ConnexionPage() {
  const { connexion, inscription, connexionGoogle, utilisateur } = useAuth();
  const router = useRouter();
  const [onglet, setOnglet] = useState<"connexion" | "inscription">("connexion");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [nom, setNom] = useState("");
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [enCours, setEnCours] = useState(false);

  const viaGoogle = async () => {
    setErreur("");
    const resultat = await connexionGoogle();
    if (resultat.erreur) setErreur(resultat.erreur);
  };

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
    router.push("/");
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
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[#d8ceb2]" />
          <span className="text-xs text-[#1c2b25]/50">ou</span>
          <span className="h-px flex-1 bg-[#d8ceb2]" />
        </div>
        <button type="button" className="btn-contour w-full" onClick={viaGoogle}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.1h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.2 3.7-8.6z" />
            <path fill="#34A853" d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.9-5l-3.9 3C3.2 21.3 7.3 24 12 24z" />
            <path fill="#FBBC05" d="M5.1 14.4c-.2-.7-.4-1.5-.4-2.4s.1-1.7.4-2.4l-3.9-3C.4 8.2 0 10 0 12s.4 3.8 1.2 5.4l3.9-3z" />
            <path fill="#EA4335" d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l3.9 3c1-2.9 3.7-4.9 6.9-4.9z" />
          </svg>
          Continuer avec Google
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
