"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";
import type { Profil } from "@/lib/types";

function FormulaireProfil({ profilInitial, email }: { profilInitial: Profil; email?: string }) {
  const { majProfil, supprimerProfil, deconnexion } = useAuth();
  const [form, setForm] = useState<Profil>(profilInitial);
  const [confirmation, setConfirmation] = useState("");
  const [erreur, setErreur] = useState("");
  const [confirmerSuppression, setConfirmerSuppression] = useState(false);
  const [enCours, setEnCours] = useState(false);

  const set = (k: keyof Profil) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      className="carte space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!form.nom.trim()) return;
        setEnCours(true);
        setErreur("");
        const resultat = await majProfil(form);
        setEnCours(false);
        if (resultat.erreur) setErreur(resultat.erreur);
        else setConfirmation("Profil enregistré. Ta parole vaut de l'or !");
      }}
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Nom complet *</label>
          <input className="champ" value={form.nom} onChange={set("nom")} placeholder="Ex : Awa Diop" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Quartier</label>
          <input className="champ" value={form.quartier} onChange={set("quartier")} placeholder="Ex : Ngor" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Téléphone</label>
          <input className="champ" value={form.telephone} onChange={set("telephone")} placeholder="+221 77 000 00 00" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Compétences</label>
          <input className="champ" value={form.competences} onChange={set("competences")} placeholder="Ex : maçonnerie, couture, comptabilité…" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Présentation</label>
        <textarea className="champ" rows={3} value={form.bio} onChange={set("bio")} placeholder="Quelques mots sur toi et ce que tu apportes à la communauté…" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-or" disabled={enCours}>
          {enCours ? "Enregistrement…" : "Enregistrer"}
        </button>
        <button type="button" className="btn-contour" onClick={() => deconnexion()}>
          Se déconnecter
        </button>
        {!confirmerSuppression ? (
          <button type="button" className="text-red-700 hover:underline text-sm font-semibold" onClick={() => setConfirmerSuppression(true)}>
            Supprimer mon profil
          </button>
        ) : (
          <>
            <span className="text-sm font-semibold text-red-700">Confirmer la suppression ?</span>
            <button
              type="button"
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              onClick={async () => {
                setEnCours(true);
                const resultat = await supprimerProfil();
                setEnCours(false);
                setConfirmerSuppression(false);
                if (resultat.erreur) setErreur(resultat.erreur);
                else setConfirmation("Profil supprimé. À bientôt sur TRUSTA !");
              }}
            >
              Oui, supprimer
            </button>
            <button type="button" className="text-xs font-semibold text-[#0b3d2e] hover:underline" onClick={() => setConfirmerSuppression(false)}>
              Annuler
            </button>
          </>
        )}
      </div>
      {confirmation && <p className="text-sm font-semibold text-emerald-700">{confirmation}</p>}
      {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
      <p className="text-xs text-[#1c2b25]/50">
        Ton compte de connexion ({email ?? "email"}) est géré par Supabase Auth ; cette page gère ton profil communautaire.
      </p>
    </form>
  );
}

function CartePhoto() {
  const { profil, changerPhoto } = useAuth();
  const inputFichier = useRef<HTMLInputElement>(null);
  const [urlManuelle, setUrlManuelle] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const appliquer = async (fichier: File | null, url?: string) => {
    setEnCours(true);
    setErreur("");
    setConfirmation("");
    const resultat = await changerPhoto(fichier, url);
    setEnCours(false);
    if (resultat.erreur) setErreur(resultat.erreur);
    else {
      setConfirmation("Photo mise à jour !");
      setUrlManuelle("");
      if (inputFichier.current) inputFichier.current.value = "";
    }
  };

  return (
    <div className="carte space-y-3">
      <h3 className="font-bold text-[#0b3d2e]">Photo de profil</h3>
      <div className="flex items-center gap-4">
        {profil.photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={profil.photoUrl}
            alt="Ma photo de profil"
            className="w-20 h-20 rounded-full object-cover border-2 border-[#d4af37]"
          />
        ) : (
          <span className="grid place-items-center w-20 h-20 rounded-full bg-[#0b3d2e] text-[#d4af37] text-2xl font-black">
            {profil.nom ? profil.nom.trim().charAt(0).toUpperCase() : "?"}
          </span>
        )}
        <div className="space-y-2 flex-1">
          <input
            ref={inputFichier}
            type="file"
            accept="image/*"
            className="champ text-sm"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              if (f) appliquer(f);
            }}
          />
          <div className="flex gap-2">
            <input
              className="champ flex-1 text-sm"
              value={urlManuelle}
              onChange={(e) => setUrlManuelle(e.target.value)}
              placeholder="Ou colle une URL d'image…"
            />
            <button
              type="button"
              className="btn-contour text-sm"
              disabled={enCours || !urlManuelle.trim()}
              onClick={() => appliquer(null, urlManuelle)}
            >
              Utiliser
            </button>
          </div>
        </div>
      </div>
      {enCours && <p className="text-sm text-[#1c2b25]/60">Envoi en cours…</p>}
      {confirmation && <p className="text-sm font-semibold text-emerald-700">{confirmation}</p>}
      {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
    </div>
  );
}

export default function ProfilPage() {
  const { utilisateur, profil, pret } = useAuth();
  const { posts, projets } = useTrusta();

  if (!pret) {
    return <p className="text-sm text-[#1c2b25]/60">Chargement du profil…</p>;
  }

  if (!utilisateur) {
    return (
      <div className="max-w-md mx-auto carte text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0b3d2e]">Connexion requise</h1>
        <p className="text-sm text-[#1c2b25]/70">
          Connecte-toi pour compléter, modifier ou supprimer ton profil TRUSTA.
        </p>
        <Link href="/connexion" className="btn-or">Se connecter / S&apos;inscrire</Link>
      </div>
    );
  }

  const complet = [profil.nom, profil.quartier, profil.telephone, profil.competences, profil.bio].some(
    (v) => (v ?? "").trim() !== "",
  );
  const mesPosts = profil.nom ? posts.filter((p) => p.auteur === profil.nom).length : 0;
  const mesProjets = profil.nom ? projets.filter((p) => p.auteur === profil.nom).length : 0;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-3xl font-black">
          Mon <span className="text-[#d4af37]">Profil</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 max-w-2xl">
          Ta parole vaut de l&apos;or : un profil complet renforce la confiance de la communauté.
        </p>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <div className="carte text-center">
          {profil.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profil.photoUrl}
              alt=""
              className="mx-auto w-16 h-16 rounded-full object-cover border-2 border-[#d4af37]"
            />
          ) : (
            <div className="mx-auto grid place-items-center w-16 h-16 rounded-full bg-[#0b3d2e] text-[#d4af37] text-2xl font-black">
              {profil.nom ? profil.nom.trim().charAt(0).toUpperCase() : "?"}
            </div>
          )}
          <p className="mt-3 font-bold text-[#0b3d2e]">{profil.nom || "Profil non complété"}</p>
          <p className="text-xs text-[#1c2b25]/60">{profil.quartier || "Quartier non renseigné"}</p>
          <p className="text-xs text-[#1c2b25]/50 mt-1">{utilisateur.email}</p>
        </div>
        <div className="carte">
          <p className="text-xs uppercase tracking-wide text-[#1c2b25]/60">Publications</p>
          <p className="text-3xl font-black text-[#0b3d2e]">{mesPosts}</p>
        </div>
        <div className="carte">
          <p className="text-xs uppercase tracking-wide text-[#1c2b25]/60">Projets lancés</p>
          <p className="text-3xl font-black text-[#0b3d2e]">{mesProjets}</p>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Ma photo</h2>
        <CartePhoto />
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">
          {complet ? "Modifier mon profil" : "Compléter mon profil"}
        </h2>
        <FormulaireProfil key={profil.nom || "vide"} profilInitial={profil} email={utilisateur.email ?? undefined} />
      </section>
    </div>
  );
}
