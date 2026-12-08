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
import { creerClientSupabase } from "@/lib/supabase";
import type {
  Besoin,
  Cotisation,
  Intention,
  Membre,
  Post,
  Profil,
  Projet,
  StatutPost,
  TourDePart,
  TypeBesoin,
} from "@/lib/types";

const supabase = creerClientSupabase();

const CLE_STORAGE = "trusta-etat-v1";
const CLE_PROFIL = "trusta-profil-v1";

const profilVide: Profil = { nom: "", quartier: "", telephone: "", competences: "", bio: "" };

const etatVide: EtatTrusta = {
  posts: [],
  projets: [],
  membres: [],
  cotisations: [],
  tours: [],
  regles: [],
  profil: profilVide,
};

interface PostRow {
  id: string;
  auteur: string;
  intention: Intention;
  titre: string;
  contenu: string;
  statut: StatutPost;
  reactions: number;
  converti_en_projet: string | null;
  created_at: string;
}

interface ProjetRow {
  id: string;
  titre: string;
  description: string;
  auteur: string;
  statut: Projet["statut"];
  created_at: string;
}

interface RoleRow {
  id: string;
  projet_id: string;
  nom: string;
  occupe_par: string | null;
}

interface BesoinRow {
  id: string;
  projet_id: string;
  type: TypeBesoin;
  libelle: string;
  quantite: string | null;
  pris_par: string | null;
}

interface MembreRow {
  id: string;
  nom: string;
  role: Membre["role"];
  quartier: string | null;
  telephone: string | null;
  depuis: string;
}

interface CotisationRow {
  id: string;
  membre_id: string;
  montant: number;
  periode: string;
  payee: boolean;
  membres: { nom: string } | null;
}

interface TourRow {
  id: string;
  membre_id: string;
  montant: number;
  date_tour: string;
  statut: TourDePart["statut"];
  membres: { nom: string } | null;
}

interface RegleRow {
  id: string;
  texte: string;
}

function nouvelId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function aujourd(): string {
  return new Date().toISOString().slice(0, 10);
}

function journaliserErreur(action: string, error: { message: string } | null) {
  if (error) console.error(`TRUSTA · Supabase (${action}) :`, error.message);
}

function lireProfilLocal(): Profil {
  try {
    const brut = window.localStorage.getItem(CLE_PROFIL);
    return brut ? { ...profilVide, ...JSON.parse(brut) } : profilVide;
  } catch {
    return profilVide;
  }
}

async function lireEtatLocal(): Promise<EtatTrusta> {
  try {
    const brut = window.localStorage.getItem(CLE_STORAGE);
    if (brut) return { ...etatInitial, ...JSON.parse(brut), profil: lireProfilLocal() };
  } catch {
    // stockage indisponible : on garde l'état initial
  }
  return { ...etatInitial, profil: lireProfilLocal() };
}

async function chargerDepuisSupabase(): Promise<Omit<EtatTrusta, "profil">> {
  const [posts, projets, roles, besoins, membres, cotisations, tours, regles] = await Promise.all([
    supabase!.from("posts").select("*").order("created_at", { ascending: false }),
    supabase!.from("projets").select("*").order("created_at", { ascending: false }),
    supabase!.from("projet_roles").select("*"),
    supabase!.from("besoins").select("*"),
    supabase!.from("membres").select("*").order("depuis"),
    supabase!.from("cotisations").select("*, membres(nom)").order("created_at", { ascending: false }),
    supabase!.from("tours_de_part").select("*, membres(nom)").order("date_tour"),
    supabase!.from("regles").select("*").order("created_at"),
  ]);

  for (const res of [posts, projets, roles, besoins, membres, cotisations, tours, regles]) {
    if (res.error) throw new Error(res.error.message);
  }

  const postsData = posts.data as PostRow[];
  const projetsData = projets.data as ProjetRow[];
  const rolesData = roles.data as RoleRow[];
  const besoinsData = besoins.data as BesoinRow[];
  const membresData = membres.data as MembreRow[];
  const cotisationsData = cotisations.data as CotisationRow[];
  const toursData = tours.data as TourRow[];
  const reglesData = regles.data as RegleRow[];

  return {
    posts: postsData.map((p) => ({
      id: p.id,
      auteur: p.auteur,
      intention: p.intention,
      titre: p.titre,
      contenu: p.contenu,
      statut: p.statut,
      reactions: p.reactions,
      convertiEnProjet: p.converti_en_projet ?? undefined,
      date: p.created_at.slice(0, 10),
    })),
    projets: projetsData.map((pr) => ({
      id: pr.id,
      titre: pr.titre,
      description: pr.description,
      auteur: pr.auteur,
      statut: pr.statut,
      date: pr.created_at.slice(0, 10),
      roles: rolesData
        .filter((r) => r.projet_id === pr.id)
        .map((r) => ({ id: r.id, nom: r.nom, occupePar: r.occupe_par ?? undefined })),
      besoins: besoinsData
        .filter((b) => b.projet_id === pr.id)
        .map((b) => ({
          id: b.id,
          type: b.type,
          libelle: b.libelle,
          quantite: b.quantite ?? undefined,
          prisPar: b.pris_par ?? undefined,
        })),
    })),
    membres: membresData.map((m) => ({
      id: m.id,
      nom: m.nom,
      role: m.role,
      quartier: m.quartier ?? undefined,
      telephone: m.telephone ?? undefined,
      depuis: m.depuis,
    })),
    cotisations: cotisationsData.map((c) => ({
      id: c.id,
      membre: c.membres?.nom ?? "Membre inconnu",
      montant: Number(c.montant),
      periode: c.periode,
      payee: c.payee,
    })),
    tours: toursData.map((t) => ({
      id: t.id,
      beneficiaire: t.membres?.nom ?? "Membre inconnu",
      montant: Number(t.montant),
      date: t.date_tour,
      statut: t.statut,
    })),
    regles: reglesData.map((r) => ({ id: r.id, texte: r.texte })),
  };
}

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

export function StoreProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<EtatTrusta>(supabase ? etatVide : etatInitial);
  const [pret, setPret] = useState(false);

  useEffect(() => {
    let annule = false;
    (async () => {
      let charge: EtatTrusta;
      if (supabase) {
        try {
          const partiel = await chargerDepuisSupabase();
          charge = { ...etatVide, ...partiel, profil: lireProfilLocal() };
        } catch (err) {
          console.error("TRUSTA · chargement Supabase impossible, données locales utilisées :", err);
          charge = await lireEtatLocal();
        }
      } else {
        charge = await lireEtatLocal();
      }
      if (annule) return;
      setEtat(charge);
      setPret(true);
    })();
    return () => {
      annule = true;
    };
  }, []);

  useEffect(() => {
    if (!pret || supabase) return;
    window.localStorage.setItem(CLE_STORAGE, JSON.stringify(etat));
  }, [etat, pret]);

  const ajouterPost = useCallback<ContexteTrusta["ajouterPost"]>((post) => {
    const nouveau: Post = { ...post, id: nouvelId(), date: aujourd(), statut: "ouvert", reactions: 0 };
    setEtat((e) => ({ ...e, posts: [nouveau, ...e.posts] }));
    if (!supabase) return;
    supabase
      .from("posts")
      .insert({ id: nouveau.id, auteur: post.auteur, intention: post.intention, titre: post.titre, contenu: post.contenu })
      .then(({ error }) => journaliserErreur("ajouterPost", error));
  }, []);

  const resoudrePost = useCallback<ContexteTrusta["resoudrePost"]>((id) => {
    let statut: StatutPost = "ouvert";
    setEtat((e) => ({
      ...e,
      posts: e.posts.map((p) => {
        if (p.id !== id) return p;
        statut = p.statut === "ouvert" ? "resolu" : "ouvert";
        return { ...p, statut };
      }),
    }));
    if (!supabase) return;
    supabase
      .from("posts")
      .update({ statut })
      .eq("id", id)
      .then(({ error }) => journaliserErreur("resoudrePost", error));
  }, []);

  const reagirPost = useCallback<ContexteTrusta["reagirPost"]>((id) => {
    let reactions = 1;
    setEtat((e) => ({
      ...e,
      posts: e.posts.map((p) => {
        if (p.id !== id) return p;
        reactions = p.reactions + 1;
        return { ...p, reactions };
      }),
    }));
    if (!supabase) return;
    supabase
      .from("posts")
      .update({ reactions })
      .eq("id", id)
      .then(({ error }) => journaliserErreur("reagirPost", error));
  }, []);

  const transformerEnProjet = useCallback<ContexteTrusta["transformerEnProjet"]>((post) => {
    const projetId = nouvelId();
    const roleId = nouvelId();
    const projet: Projet = {
      id: projetId,
      titre: post.titre,
      description: post.contenu,
      auteur: post.auteur,
      date: aujourd(),
      statut: "en_cours",
      roles: [{ id: roleId, nom: "Coordinateur", occupePar: post.auteur }],
      besoins: [],
    };
    setEtat((e) => ({
      ...e,
      projets: [projet, ...e.projets],
      posts: e.posts.map((p) =>
        p.id === post.id ? { ...p, convertiEnProjet: projetId, statut: "resolu" as const } : p,
      ),
    }));
    if (!supabase) return;
    (async () => {
      const { error: errProjet } = await supabase
        .from("projets")
        .insert({ id: projetId, titre: post.titre, description: post.contenu, auteur: post.auteur });
      journaliserErreur("transformerEnProjet·projet", errProjet);
      const { error: errRole } = await supabase
        .from("projet_roles")
        .insert({ id: roleId, projet_id: projetId, nom: "Coordinateur", occupe_par: post.auteur });
      journaliserErreur("transformerEnProjet·role", errRole);
      const { error: errPost } = await supabase
        .from("posts")
        .update({ converti_en_projet: projetId, statut: "resolu" })
        .eq("id", post.id);
      journaliserErreur("transformerEnProjet·post", errPost);
    })();
  }, []);

  const ajouterProjet = useCallback<ContexteTrusta["ajouterProjet"]>((titre, description, auteur) => {
    const projet: Projet = {
      id: nouvelId(),
      titre,
      description,
      auteur,
      date: aujourd(),
      statut: "en_cours",
      roles: [],
      besoins: [],
    };
    setEtat((e) => ({ ...e, projets: [projet, ...e.projets] }));
    if (!supabase) return;
    supabase
      .from("projets")
      .insert({ id: projet.id, titre, description, auteur })
      .then(({ error }) => journaliserErreur("ajouterProjet", error));
  }, []);

  const ajouterRole = useCallback<ContexteTrusta["ajouterRole"]>((projetId, nom) => {
    const role = { id: nouvelId(), nom };
    setEtat((e) => ({
      ...e,
      projets: e.projets.map((p) => (p.id === projetId ? { ...p, roles: [...p.roles, role] } : p)),
    }));
    if (!supabase) return;
    supabase
      .from("projet_roles")
      .insert({ id: role.id, projet_id: projetId, nom })
      .then(({ error }) => journaliserErreur("ajouterRole", error));
  }, []);

  const occuperRole = useCallback<ContexteTrusta["occuperRole"]>((projetId, roleId, personne) => {
    setEtat((e) => ({
      ...e,
      projets: e.projets.map((p) =>
        p.id === projetId
          ? { ...p, roles: p.roles.map((r) => (r.id === roleId ? { ...r, occupePar: personne } : r)) }
          : p,
      ),
    }));
    if (!supabase) return;
    supabase
      .from("projet_roles")
      .update({ occupe_par: personne })
      .eq("id", roleId)
      .then(({ error }) => journaliserErreur("occuperRole", error));
  }, []);

  const ajouterBesoin = useCallback<ContexteTrusta["ajouterBesoin"]>((projetId, besoin) => {
    const besoinComplet: Besoin = { ...besoin, id: nouvelId() };
    setEtat((e) => ({
      ...e,
      projets: e.projets.map((p) => (p.id === projetId ? { ...p, besoins: [...p.besoins, besoinComplet] } : p)),
    }));
    if (!supabase) return;
    supabase
      .from("besoins")
      .insert({
        id: besoinComplet.id,
        projet_id: projetId,
        type: besoinComplet.type,
        libelle: besoinComplet.libelle,
        quantite: besoinComplet.quantite ?? null,
      })
      .then(({ error }) => journaliserErreur("ajouterBesoin", error));
  }, []);

  const prendreBesoin = useCallback<ContexteTrusta["prendreBesoin"]>((projetId, besoinId, personne) => {
    let prisPar: string | null = personne;
    setEtat((e) => ({
      ...e,
      projets: e.projets.map((p) =>
        p.id === projetId
          ? {
              ...p,
              besoins: p.besoins.map((b) => {
                if (b.id !== besoinId) return b;
                prisPar = b.prisPar ? null : personne;
                return { ...b, prisPar: b.prisPar ? undefined : personne };
              }),
            }
          : p,
      ),
    }));
    if (!supabase) return;
    supabase
      .from("besoins")
      .update({ pris_par: prisPar })
      .eq("id", besoinId)
      .then(({ error }) => journaliserErreur("prendreBesoin", error));
  }, []);

  const terminerProjet = useCallback<ContexteTrusta["terminerProjet"]>((projetId) => {
    let statut: Projet["statut"] = "en_cours";
    setEtat((e) => ({
      ...e,
      projets: e.projets.map((p) => {
        if (p.id !== projetId) return p;
        statut = p.statut === "en_cours" ? "termine" : "en_cours";
        return { ...p, statut };
      }),
    }));
    if (!supabase) return;
    supabase
      .from("projets")
      .update({ statut })
      .eq("id", projetId)
      .then(({ error }) => journaliserErreur("terminerProjet", error));
  }, []);

  const ajouterMembre = useCallback<ContexteTrusta["ajouterMembre"]>((membre) => {
    const nouveau: Membre = { ...membre, id: nouvelId(), depuis: aujourd() };
    setEtat((e) => ({ ...e, membres: [...e.membres, nouveau] }));
    if (!supabase) return;
    supabase
      .from("membres")
      .insert({
        id: nouveau.id,
        nom: nouveau.nom,
        role: nouveau.role,
        quartier: nouveau.quartier ?? null,
        telephone: nouveau.telephone ?? null,
        depuis: nouveau.depuis,
      })
      .then(({ error }) => journaliserErreur("ajouterMembre", error));
  }, []);

  const supprimerMembre = useCallback<ContexteTrusta["supprimerMembre"]>((id) => {
    setEtat((e) => ({ ...e, membres: e.membres.filter((m) => m.id !== id) }));
    if (!supabase) return;
    supabase
      .from("membres")
      .delete()
      .eq("id", id)
      .then(({ error }) => journaliserErreur("supprimerMembre", error));
  }, []);

  const ajouterCotisation = useCallback<ContexteTrusta["ajouterCotisation"]>((cotisation) => {
    const id = nouvelId();
    setEtat((e) => ({ ...e, cotisations: [...e.cotisations, { ...cotisation, id }] }));
    if (!supabase) return;
    const membre = etat.membres.find((m) => m.nom === cotisation.membre);
    if (!membre) {
      console.error("TRUSTA · cotisation ignorée : membre inconnu de la base :", cotisation.membre);
      return;
    }
    supabase
      .from("cotisations")
      .insert({
        id,
        membre_id: membre.id,
        montant: cotisation.montant,
        periode: cotisation.periode,
        payee: cotisation.payee,
      })
      .then(({ error }) => journaliserErreur("ajouterCotisation", error));
  }, [etat.membres]);

  const basculerCotisation = useCallback<ContexteTrusta["basculerCotisation"]>((id) => {
    let payee = false;
    setEtat((e) => ({
      ...e,
      cotisations: e.cotisations.map((c) => {
        if (c.id !== id) return c;
        payee = !c.payee;
        return { ...c, payee };
      }),
    }));
    if (!supabase) return;
    supabase
      .from("cotisations")
      .update({ payee })
      .eq("id", id)
      .then(({ error }) => journaliserErreur("basculerCotisation", error));
  }, []);

  const ajouterTour = useCallback<ContexteTrusta["ajouterTour"]>((tour) => {
    const id = nouvelId();
    setEtat((e) => ({ ...e, tours: [...e.tours, { ...tour, id }] }));
    if (!supabase) return;
    const membre = etat.membres.find((m) => m.nom === tour.beneficiaire);
    if (!membre) {
      console.error("TRUSTA · tour ignoré : membre inconnu de la base :", tour.beneficiaire);
      return;
    }
    supabase
      .from("tours_de_part")
      .insert({
        id,
        membre_id: membre.id,
        montant: tour.montant,
        date_tour: tour.date,
        statut: tour.statut,
      })
      .then(({ error }) => journaliserErreur("ajouterTour", error));
  }, [etat.membres]);

  const verserTour = useCallback<ContexteTrusta["verserTour"]>((id) => {
    let statut: TourDePart["statut"] = "a_venir";
    setEtat((e) => ({
      ...e,
      tours: e.tours.map((t) => {
        if (t.id !== id) return t;
        statut = t.statut === "a_venir" ? "verse" : "a_venir";
        return { ...t, statut };
      }),
    }));
    if (!supabase) return;
    supabase
      .from("tours_de_part")
      .update({ statut })
      .eq("id", id)
      .then(({ error }) => journaliserErreur("verserTour", error));
  }, []);

  const ajouterRegle = useCallback<ContexteTrusta["ajouterRegle"]>((texte) => {
    const regle = { id: nouvelId(), texte };
    setEtat((e) => ({ ...e, regles: [...e.regles, regle] }));
    if (!supabase) return;
    supabase
      .from("regles")
      .insert({ id: regle.id, texte })
      .then(({ error }) => journaliserErreur("ajouterRegle", error));
  }, []);

  const supprimerRegle = useCallback<ContexteTrusta["supprimerRegle"]>((id) => {
    setEtat((e) => ({ ...e, regles: e.regles.filter((r) => r.id !== id) }));
    if (!supabase) return;
    supabase
      .from("regles")
      .delete()
      .eq("id", id)
      .then(({ error }) => journaliserErreur("supprimerRegle", error));
  }, []);

  const majProfil = useCallback<ContexteTrusta["majProfil"]>((profil) => {
    setEtat((e) => ({ ...e, profil }));
    window.localStorage.setItem(CLE_PROFIL, JSON.stringify(profil));
  }, []);

  const supprimerProfil = useCallback<ContexteTrusta["supprimerProfil"]>(() => {
    setEtat((e) => ({ ...e, profil: profilVide }));
    window.localStorage.removeItem(CLE_PROFIL);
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
