"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { etatInitial, type EtatTrusta } from "@/lib/donnees";
import type { Besoin, Cotisation, Intention, Membre, Post, Profil, Projet, TourDePart } from "@/lib/types";

const CLE_STORAGE = "trusta-etat-v1";

interface ContexteTrusta extends EtatTrusta {
  pret: boolean;
  ajouterPost: (post: Omit<Post, "id" | "date" | "statut" | "reactions">) => void;
  resoudrePost: (id: string) => void;
  reagirPost: (id: string) => void;
  transformerEnProjet: (post: Post) => void;
  ajouterProjet: (titre: string, description: string, auteur: string) => void;
  ajouterRole: (projetId: string, nom: string) => void;
  occuperRole: (projetId: string, roleId: string, personne: string) => void;
  ajouterBesoin: (projetId: string, besoin: Omit<Besoin, "id">) => void;
  prendreBesoin: (projetId: string, besoinId: string, personne: string) => void;
  terminerProjet: (projetId: string) => void;
  ajouterMembre: (membre: Omit<Membre, "id" | "depuis">) => void;
  supprimerMembre: (id: string) => void;
  ajouterCotisation: (cotisation: Omit<Cotisation, "id">) => void;
  basculerCotisation: (id: string) => void;
  ajouterTour: (tour: Omit<TourDePart, "id">) => void;
  verserTour: (id: string) => void;
  ajouterRegle: (texte: string) => void;
  supprimerRegle: (id: string) => void;
  majProfil: (profil: Profil) => void;
  supprimerProfil: () => void;
}

const Ctx = createContext<ContexteTrusta | null>(null);

function nouvelId() {
  return Math.random().toString(36).slice(2, 10);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<EtatTrusta>(etatInitial);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    try {
      const brut = window.localStorage.getItem(CLE_STORAGE);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (brut) setEtat({ ...etatInitial, ...JSON.parse(brut) });
    } catch {
      // stockage indisponible : on garde l'état initial
    }
    setPret(true);
  }, []);

  useEffect(() => {
    if (!pret) return;
    window.localStorage.setItem(CLE_STORAGE, JSON.stringify(etat));
  }, [etat, pret]);

  const ajouterPost = useCallback<ContexteTrusta["ajouterPost"]>((post) => {
    setEtat((e) => ({
      ...e,
      posts: [
        { ...post, id: nouvelId(), date: new Date().toISOString().slice(0, 10), statut: "ouvert", reactions: 0 },
        ...e.posts,
      ],
    }));
  }, []);

  const resoudrePost = useCallback((id: string) => {
    setEtat((e) => ({
      ...e,
      posts: e.posts.map((p) => (p.id === id ? { ...p, statut: p.statut === "ouvert" ? "resolu" : "ouvert" } : p)),
    }));
  }, []);

  const reagirPost = useCallback((id: string) => {
    setEtat((e) => ({
      ...e,
      posts: e.posts.map((p) => (p.id === id ? { ...p, reactions: p.reactions + 1 } : p)),
    }));
  }, []);

  const transformerEnProjet = useCallback((post: Post) => {
    setEtat((e) => {
      if (post.convertiEnProjet) return e;
      const projet: Projet = {
        id: nouvelId(),
        titre: post.titre,
        description: post.contenu,
        auteur: post.auteur,
        date: new Date().toISOString().slice(0, 10),
        statut: "en_cours",
        roles: [{ id: nouvelId(), nom: "Coordinateur", occupePar: post.auteur }],
        besoins: [],
      };
      return {
        ...e,
        projets: [projet, ...e.projets],
        posts: e.posts.map((p) =>
          p.id === post.id ? { ...p, convertiEnProjet: projet.id, statut: "resolu" as const } : p,
        ),
      };
    });
  }, []);

  const ajouterProjet = useCallback<ContexteTrusta["ajouterProjet"]>((titre, description, auteur) => {
    setEtat((e) => ({
      ...e,
      projets: [
        {
          id: nouvelId(),
          titre,
          description,
          auteur,
          date: new Date().toISOString().slice(0, 10),
          statut: "en_cours",
          roles: [],
          besoins: [],
        },
        ...e.projets,
      ],
    }));
  }, []);

  const majProjet = (projetId: string, fn: (p: Projet) => Projet) =>
    setEtat((e) => ({ ...e, projets: e.projets.map((p) => (p.id === projetId ? fn(p) : p)) }));

  const ajouterRole = useCallback((projetId: string, nom: string) => {
    majProjet(projetId, (p) => ({ ...p, roles: [...p.roles, { id: nouvelId(), nom }] }));
  }, []);

  const occuperRole = useCallback((projetId: string, roleId: string, personne: string) => {
    majProjet(projetId, (p) => ({
      ...p,
      roles: p.roles.map((r) => (r.id === roleId ? { ...r, occupePar: personne } : r)),
    }));
  }, []);

  const ajouterBesoin = useCallback((projetId: string, besoin: Omit<Besoin, "id">) => {
    majProjet(projetId, (p) => ({ ...p, besoins: [...p.besoins, { ...besoin, id: nouvelId() }] }));
  }, []);

  const prendreBesoin = useCallback((projetId: string, besoinId: string, personne: string) => {
    majProjet(projetId, (p) => ({
      ...p,
      besoins: p.besoins.map((b) => (b.id === besoinId ? { ...b, prisPar: b.prisPar ? undefined : personne } : b)),
    }));
  }, []);

  const terminerProjet = useCallback((projetId: string) => {
    majProjet(projetId, (p) => ({ ...p, statut: p.statut === "en_cours" ? "termine" : "en_cours" }));
  }, []);

  const ajouterMembre = useCallback((membre: Omit<Membre, "id" | "depuis">) => {
    setEtat((e) => ({
      ...e,
      membres: [...e.membres, { ...membre, id: nouvelId(), depuis: new Date().toISOString().slice(0, 10) }],
    }));
  }, []);

  const supprimerMembre = useCallback((id: string) => {
    setEtat((e) => ({ ...e, membres: e.membres.filter((m) => m.id !== id) }));
  }, []);

  const ajouterCotisation = useCallback((cotisation: Omit<Cotisation, "id">) => {
    setEtat((e) => ({ ...e, cotisations: [...e.cotisations, { ...cotisation, id: nouvelId() }] }));
  }, []);

  const basculerCotisation = useCallback((id: string) => {
    setEtat((e) => ({
      ...e,
      cotisations: e.cotisations.map((c) => (c.id === id ? { ...c, payee: !c.payee } : c)),
    }));
  }, []);

  const ajouterTour = useCallback((tour: Omit<TourDePart, "id">) => {
    setEtat((e) => ({ ...e, tours: [...e.tours, { ...tour, id: nouvelId() }] }));
  }, []);

  const verserTour = useCallback((id: string) => {
    setEtat((e) => ({
      ...e,
      tours: e.tours.map((t) => (t.id === id ? { ...t, statut: t.statut === "a_venir" ? "verse" : "a_venir" } : t)),
    }));
  }, []);

  const ajouterRegle = useCallback((texte: string) => {
    setEtat((e) => ({ ...e, regles: [...e.regles, { id: nouvelId(), texte }] }));
  }, []);

  const supprimerRegle = useCallback((id: string) => {
    setEtat((e) => ({ ...e, regles: e.regles.filter((r) => r.id !== id) }));
  }, []);

  const majProfil = useCallback((profil: Profil) => {
    setEtat((e) => ({ ...e, profil }));
  }, []);

  const supprimerProfil = useCallback(() => {
    setEtat((e) => ({
      ...e,
      profil: { nom: "", quartier: "", telephone: "", competences: "", bio: "" },
    }));
  }, []);

  return (
    <Ctx.Provider
      value={{
        ...etat,
        pret,
        ajouterPost,
        resoudrePost,
        reagirPost,
        transformerEnProjet,
        ajouterProjet,
        ajouterRole,
        occuperRole,
        ajouterBesoin,
        prendreBesoin,
        terminerProjet,
        ajouterMembre,
        supprimerMembre,
        ajouterCotisation,
        basculerCotisation,
        ajouterTour,
        verserTour,
        ajouterRegle,
        supprimerRegle,
        majProfil,
        supprimerProfil,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useTrusta() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useTrusta doit être utilisé dans StoreProvider");
  return ctx;
}

export const intentions: { valeur: Intention; libelle: string; couleur: string }[] = [
  { valeur: "entraide", libelle: "Entraide", couleur: "bg-[#0b3d2e] text-[#faf6ec]" },
  { valeur: "info", libelle: "Info utile", couleur: "bg-[#e9cf7a] text-[#062a1f]" },
  { valeur: "alerte", libelle: "Alerte locale", couleur: "bg-red-700 text-white" },
  { valeur: "idee", libelle: "Idée de projet", couleur: "bg-[#d4af37] text-[#062a1f]" },
];
