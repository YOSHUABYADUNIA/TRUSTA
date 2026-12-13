"use client";

import { useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";
import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";
import type { Projet, TypeBesoin } from "@/lib/types";

const libellesType: Record<TypeBesoin, string> = {
  materiel: "Matériel",
  tache: "Tâche",
  besoin: "Besoin",
};

function CarteProjet({ projet }: { projet: Projet }) {
  const { ajouterRole, occuperRole, ajouterBesoin, prendreBesoin, terminerProjet, membres } = useTrusta();
  const { utilisateur, permissions, modeAuth } = useAuth();
  const peutGererProjet =
    !modeAuth || permissions.moderer || Boolean(projet.auteurId && utilisateur && projet.auteurId === utilisateur.id);
  const [nouveauRole, setNouveauRole] = useState("");
  const [typeBesoin, setTypeBesoin] = useState<TypeBesoin>("materiel");
  const [libelleBesoin, setLibelleBesoin] = useState("");
  const [quantite, setQuantite] = useState("");

  return (
    <article className="carte">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-[#0b3d2e]">{projet.titre}</h3>
          <p className="text-xs text-[#1c2b25]/60 mt-1">
            Lancé par {projet.auteur} · {projet.date}
          </p>
        </div>
        <span className={`badge ${projet.statut === "en_cours" ? "bg-amber-100 text-amber-800 border border-amber-300" : "bg-emerald-100 text-emerald-800 border border-emerald-300"}`}>
          {projet.statut === "en_cours" ? "En cours" : "Terminé"}
        </span>
      </div>
      <p className="text-sm text-[#1c2b25]/80 mt-3 whitespace-pre-line">{projet.description}</p>

      <div className="mt-5">
        <h4 className="text-sm font-bold uppercase tracking-wide text-[#0b3d2e]">Rôles & bénévoles</h4>
        <ul className="mt-2 space-y-2">
          {projet.roles.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold text-[#0b3d2e]">{r.nom}</span>
              {r.occupePar ? (
                <span className="badge bg-emerald-100 text-emerald-800 border border-emerald-300">{r.occupePar}</span>
              ) : (
                <select
                  className="champ !w-auto !py-1 text-xs"
                  value=""
                  onChange={(e) => e.target.value && occuperRole(projet.id, r.id, e.target.value)}
                >
                  <option value="">Se porter bénévole…</option>
                  {membres.map((m) => (
                    <option key={m.id} value={m.nom}>{m.nom}</option>
                  ))}
                </select>
              )}
            </li>
          ))}
          {projet.roles.length === 0 && <li className="text-sm text-[#1c2b25]/60">Aucun rôle défini.</li>}
        </ul>
        {permissions.publier ? (
          <form
            className="flex gap-2 mt-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!nouveauRole.trim()) return;
              ajouterRole(projet.id, nouveauRole.trim());
              setNouveauRole("");
            }}
          >
            <input className="champ" value={nouveauRole} onChange={(e) => setNouveauRole(e.target.value)} placeholder="Nouveau rôle (ex : Logistique)" />
            <button type="submit" className="btn-vert !px-3">Ajouter</button>
          </form>
        ) : (
          <p className="text-xs font-semibold text-[#1c2b25]/60 mt-2">🔒 Connecte-toi pour ajouter un rôle.</p>
        )}
      </div>

      <div className="mt-5">
        <h4 className="text-sm font-bold uppercase tracking-wide text-[#0b3d2e]">Matériel, tâches & besoins</h4>
        <ul className="mt-2 space-y-2">
          {projet.besoins.map((b) => (
            <li key={b.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className={`badge ${b.type === "materiel" ? "bg-[#e9cf7a] text-[#062a1f]" : b.type === "tache" ? "bg-[#0b3d2e] text-[#faf6ec]" : "bg-red-100 text-red-800"}`}>
                {libellesType[b.type]}
              </span>
              <span className={b.prisPar ? "line-through text-[#1c2b25]/50" : ""}>
                {b.libelle}
                {b.quantite ? ` (${b.quantite})` : ""}
              </span>
              {b.prisPar ? (
                <span className="badge bg-emerald-100 text-emerald-800 border border-emerald-300">Pris par {b.prisPar}</span>
              ) : permissions.publier ? (
                <button className="btn-contour !py-1 !px-2 text-xs" onClick={() => prendreBesoin(projet.id, b.id, "Bénévole")}>
                  Je prends en charge
                </button>
              ) : null}
            </li>
          ))}
          {projet.besoins.length === 0 && <li className="text-sm text-[#1c2b25]/60">Aucun besoin listé.</li>}
        </ul>
        {permissions.publier && (
        <form
          className="flex flex-wrap gap-2 mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!libelleBesoin.trim()) return;
            ajouterBesoin(projet.id, {
              type: typeBesoin,
              libelle: libelleBesoin.trim(),
              quantite: quantite.trim() || undefined,
            });
            setLibelleBesoin("");
            setQuantite("");
          }}
        >
          <select className="champ !w-auto" value={typeBesoin} onChange={(e) => setTypeBesoin(e.target.value as TypeBesoin)}>
            <option value="materiel">Matériel</option>
            <option value="tache">Tâche</option>
            <option value="besoin">Besoin</option>
          </select>
          <input className="champ flex-1 min-w-40" value={libelleBesoin} onChange={(e) => setLibelleBesoin(e.target.value)} placeholder="Libellé" />
          <input className="champ !w-28" value={quantite} onChange={(e) => setQuantite(e.target.value)} placeholder="Qté" />
          <button type="submit" className="btn-vert !px-3">Ajouter</button>
        </form>
        )}
      </div>

      <div className="mt-5 flex justify-end">
        {peutGererProjet && (
          <button className="btn-contour" onClick={() => terminerProjet(projet.id)}>
            {projet.statut === "en_cours" ? "Marquer le projet terminé" : "Réouvrir le projet"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function ProjetsPage() {
  const { projets, ajouterProjet, profil, pret, modeDemo } = useTrusta();
  const { utilisateur, modeAuth } = useAuth();
  const chargement = !pret && !modeDemo;
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");

  const enCours = projets.filter((p) => p.statut === "en_cours").length;
  const termines = projets.filter((p) => p.statut === "termine").length;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-3xl font-black">
          Projets & <span className="text-[#d4af37]">Actions</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 max-w-2xl">
          Ici on concrétise les idées : on définit les rôles, on liste le matériel, les tâches et les
          besoins, et on mobilise les bénévoles.
        </p>
        <div className="flex gap-6 mt-4 text-sm">
          <span><strong className="text-[#d4af37] text-xl">{enCours}</strong> en cours</span>
          <span><strong className="text-[#d4af37] text-xl">{termines}</strong> terminé(s)</span>
          <span><strong className="text-[#d4af37] text-xl">{projets.length}</strong> au total</span>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Créer un projet</h2>
        {!modeAuth || utilisateur ? null : (
          <div className="carte mb-4 flex flex-wrap items-center justify-between gap-3 bg-[#f1e9d6]">
            <p className="text-sm text-[#1c2b25]/80">Connecte-toi pour lancer un projet commun.</p>
            <Link href="/connexion" className="btn-vert !py-1.5 !text-sm">Se connecter</Link>
          </div>
        )}
        <form
          className="carte space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!titre.trim() || !description.trim()) return;
            ajouterProjet(titre.trim(), description.trim(), profil.nom.trim() || "Membre TRUSTA");
            setTitre("");
            setDescription("");
          }}
        >
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Titre du projet</label>
            <input className="champ" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex : Réhabilitation de la borne-fontaine" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Description</label>
            <textarea className="champ" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Objectif, étapes, résultat attendu pour la communauté..." />
          </div>
          <button type="submit" className="btn-or" disabled={modeAuth && !utilisateur}>Lancer le projet</button>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="text-2xl font-bold text-[#0b3d2e]">Projets communautaires</h2>
        {projets.map((p) => (
          <CarteProjet key={p.id} projet={p} />
        ))}
        {chargement && <p className="text-sm text-[#1c2b25]/60">Chargement des projets…</p>}
        {!chargement && projets.length === 0 && (
          <p className="text-sm text-[#1c2b25]/60">
            Aucun projet pour l&apos;instant. Convertis une idée depuis l&apos;accueil ou crée-en un ci-dessus.
          </p>
        )}
      </section>
    </div>
  );
}
