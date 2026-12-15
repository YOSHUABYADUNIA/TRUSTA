"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { etatInitial, type EtatTrusta } from "@/lib/donnees";
import { clientSupabase } from "@/lib/supabase";
import { useAuth, type Permissions } from "@/components/AuthProvider";
import type {
  Besoin,
  Conversation,
  Cotisation,
  Intention,
  Membre,
  MessageConversation,
  NotificationItem,
  Post,
  Profil,
  Projet,
  RoleMembre,
  Signalement,
  StatutMembre,
  StatutPaiement,
  StatutPost,
  StatutSignalement,
  TourDePart,
  TypeBesoin,
  TypeSignalement,
} from "@/lib/types";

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
  signalements: [],
  conversations: [],
  messages: [],
  notifications: [],
  profil: profilVide,
};

interface PostRow {
  id: string;
  auteur: string;
  auteur_id: string | null;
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
  auteur_id: string | null;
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
  user_id: string | null;
  nom: string;
  role: Membre["role"];
  statut: StatutMembre | null;
  quartier: string | null;
  telephone: string | null;
  depuis: string;
}

interface SignalementRow {
  id: string;
  type: TypeSignalement;
  cible_id: string | null;
  signaleur_id: string | null;
  motif: string;
  statut: Signalement["statut"];
  traite_par: string | null;
  traite_a: string | null;
  created_at: string;
}

interface CotisationRow {
  id: string;
  membre_id: string;
  montant: number;
  periode: string;
  statut: StatutPaiement;
  payee: boolean;
  validee_par: string | null;
  validee_a: string | null;
  reference: string | null;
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

interface ProfilRow {
  id: string;
  nom: string;
  quartier: string | null;
  telephone: string | null;
  competences: string | null;
  bio: string | null;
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

/** Résolution d'un nom à partir de l'identité réelle (user_id auth), jamais l'inverse. */
function nomParUserIdLocal(
  membres: Membre[],
  uid: string | null | undefined,
): string | undefined {
  if (!uid) return undefined;
  return membres.find((m) => m.userId === uid)?.nom;
}

// ---- Messagerie (migration 0006) : la RLS ne renvoie que mes conversations ----
interface ConversationRow {
  id: string;
  type: Conversation["type"];
  titre: string | null;
  cree_par: string;
  created_at: string;
  dernier_message_a: string | null;
}

interface ConversationMembreRow {
  conversation_id: string;
  user_id: string;
  dernier_lu_a: string | null;
}

interface MessageRow {
  id: string;
  conversation_id: string;
  auteur_id: string;
  contenu: string;
  created_at: string;
}

interface NotificationRow {
  id: string;
  type: NotificationItem["type"];
  titre: string;
  lien: string | null;
  lu: boolean;
  created_at: string;
}

async function chargerMessagerie(
  membres: MembreRow[],
  moi: string,
): Promise<Pick<EtatTrusta, "conversations" | "messages">> {
  const [conversations, participations, messages] = await Promise.all([
    clientSupabase!.from("conversations").select("*").order("dernier_message_a", { ascending: false, nullsFirst: false }),
    clientSupabase!.from("conversation_membres").select("*"),
    clientSupabase!.from("messages").select("*").order("created_at", { ascending: true }).limit(500),
  ]);
  for (const res of [conversations, participations, messages]) {
    if (res.error) throw new Error(res.error.message);
  }

  const nomParUserId = new Map<string, string>();
  for (const m of membres) {
    if (m.user_id) nomParUserId.set(m.user_id, m.nom);
  }

  const convsData = conversations.data as ConversationRow[];
  const partsData = participations.data as ConversationMembreRow[];
  const msgsData = messages.data as MessageRow[];

  return {
    conversations: convsData.map((c) => {
      const maLigne = partsData.find((p) => p.conversation_id === c.id && p.user_id === moi);
      return {
        id: c.id,
        type: c.type,
        titre: c.titre ?? undefined,
        participants: partsData
          .filter((p) => p.conversation_id === c.id)
          .map((p) => ({ userId: p.user_id, nom: nomParUserId.get(p.user_id) ?? "Membre" })),
        creePar: c.cree_par,
        dernierMessageA: c.dernier_message_a ?? undefined,
        dernierLuA: maLigne?.dernier_lu_a ?? undefined,
      };
    }),
    messages: msgsData.map((m) => ({
      id: m.id,
      conversationId: m.conversation_id,
      auteurId: m.auteur_id,
      auteur: nomParUserId.get(m.auteur_id) ?? "Membre",
      contenu: m.contenu,
      date: m.created_at,
    })),
  };
}

async function chargerNotifications(): Promise<NotificationItem[]> {
  const { data, error } = await clientSupabase!
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data as NotificationRow[]).map((n) => ({
    id: n.id,
    type: n.type,
    titre: n.titre,
    lien: n.lien ?? undefined,
    lu: n.lu,
    date: n.created_at,
  }));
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

async function chargerDepuisSupabase(
  idUtilisateur: string | null,
): Promise<Omit<EtatTrusta, "profil">> {
  const [posts, projets, roles, besoins, membres, cotisations, tours, regles] =
    await Promise.all([
      clientSupabase!.from("posts").select("*").order("created_at", { ascending: false }).limit(100),
      clientSupabase!.from("projets").select("*").order("created_at", { ascending: false }),
      clientSupabase!.from("projet_roles").select("*"),
      clientSupabase!.from("besoins").select("*"),
      clientSupabase!.from("membres").select("*").order("depuis").limit(500),
      clientSupabase!.from("cotisations").select("*, membres(nom)").order("created_at", { ascending: false }),
      clientSupabase!.from("tours_de_part").select("*, membres(nom)").order("date_tour"),
      clientSupabase!.from("regles").select("*").order("created_at"),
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

  // Signalements : si la migration 0005 n'est pas encore appliquée, on
  // dégrade proprement (liste vide) au lieu de faire basculer toute
  // l'application en mode démonstration. La RLS ne renvoie que les
  // signalements visibles par l'utilisateur.
  let signalementsData: SignalementRow[] = [];
  try {
    const { data, error } = await clientSupabase!
      .from("signalements")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    signalementsData = (data ?? []) as SignalementRow[];
  } catch (err) {
    console.error("TRUSTA · signalements indisponibles (migration 0005 appliquée ?) :", err);
  }

  // Résolution des noms par identité réelle (user_id) — jamais par nom.
  const nomParUserId = new Map<string, string>();
  for (const m of membresData) {
    if (m.user_id) nomParUserId.set(m.user_id, m.nom);
  }
  const nomUtilisateur = (uid: string | null): string | undefined =>
    uid ? nomParUserId.get(uid) : undefined;

  const base = {
    posts: postsData.map((p) => ({
      id: p.id,
      auteur: p.auteur,
      auteurId: p.auteur_id ?? undefined,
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
      auteurId: pr.auteur_id ?? undefined,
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
      userId: m.user_id ?? undefined,
      nom: m.nom,
      role: m.role,
      statut: m.statut ?? "actif",
      quartier: m.quartier ?? undefined,
      telephone: m.telephone ?? undefined,
      depuis: m.depuis,
    })),
    cotisations: cotisationsData.map((c) => ({
      id: c.id,
      membre: c.membres?.nom ?? "Membre inconnu",
      montant: Number(c.montant),
      periode: c.periode,
      statut: c.statut ?? (c.payee ? "declare" : "attendu"),
      payee: c.payee,
      valideeA: c.validee_a ?? undefined,
      reference: c.reference ?? undefined,
    })),
    tours: toursData.map((t) => ({
      id: t.id,
      beneficiaire: t.membres?.nom ?? "Membre inconnu",
      montant: Number(t.montant),
      date: t.date_tour,
      statut: t.statut,
    })),
    regles: reglesData.map((r) => ({ id: r.id, texte: r.texte })),
    signalements: signalementsData.map((s) => ({
      id: s.id,
      type: s.type,
      cibleId: s.cible_id ?? undefined,
      signaleur: nomUtilisateur(s.signaleur_id) ?? "Membre",
      signaleurId: s.signaleur_id ?? undefined,
      motif: s.motif,
      statut: s.statut,
      traitePar: nomUtilisateur(s.traite_par),
      traiteA: s.traite_a ?? undefined,
      date: s.created_at.slice(0, 10),
    })),
  };

  // Messagerie + notifications : si la migration 0006 n'est pas encore
  // appliquée, on degrade proprement (listes vides) au lieu de tout casser.
  let messagerie: Pick<EtatTrusta, "conversations" | "messages"> = {
    conversations: [],
    messages: [],
  };
  let notifications: NotificationItem[] = [];
  if (idUtilisateur) {
    try {
      messagerie = await chargerMessagerie(membresData, idUtilisateur);
    } catch (err) {
      console.error("TRUSTA · messagerie indisponible (migration 0006 appliquée ?) :", err);
    }
    try {
      notifications = await chargerNotifications();
    } catch (err) {
      console.error("TRUSTA · notifications indisponibles (migration 0006 appliquée ?) :", err);
    }
  }

  return { ...base, conversations: messagerie.conversations, messages: messagerie.messages, notifications };
}

interface ContexteTrusta extends EtatTrusta {
  pret: boolean;
  /** true pendant un aller-retour réseau d'écriture (anti double-soumission). */
  enCours: boolean;
  /** Message d'erreur destiné à l'utilisateur (échec d'opération, permission…). */
  erreur: string | null;
  reinitialiserErreur: () => void;
  /** true si Supabase n'est pas configuré : données de démonstration locales. */
  modeDemo: boolean;
  ajouterPost: (post: Omit<Post, "id" | "date" | "statut" | "reactions" | "auteurId">) => void;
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
  /** Changement de statut d'un paiement : validé côté serveur (RPC 0004). */
  changerStatutCotisation: (id: string, statut: StatutPaiement, reference?: string) => void;
  ajouterTour: (tour: Omit<TourDePart, "id">) => void;
  verserTour: (id: string) => void;
  ajouterRegle: (texte: string) => void;
  supprimerRegle: (id: string) => void;
  /** Administration (migration 0005) : rôle attribué via RPC serveur. */
  changerRoleMembre: (id: string, role: RoleMembre) => void;
  /** Administration (migration 0005) : suspension via RPC serveur. */
  changerStatutMembre: (id: string, statut: StatutMembre) => void;
  /** Signalement par un membre connecté (RPC serveur). */
  signalerContenu: (type: TypeSignalement, cibleId: string | null, motif: string) => void;
  /** Traitement d'un signalement : réservé à la modération (RPC serveur). */
  traiterSignalement: (id: string, statut: StatutSignalement) => void;
  /** Messagerie (migration 0006) : conversation directe ou de groupe. */
  creerConversation: (autresUserIds: string[], titre?: string) => void;
  envoyerMessage: (conversationId: string, contenu: string) => void;
  marquerConversationLue: (conversationId: string) => void;
  marquerNotificationsLues: () => void;
  majProfil: (profil: Profil) => void;
  supprimerProfil: () => void;
}

const Ctx = createContext<ContexteTrusta | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { utilisateur, permissions, ficheMembre } = useAuth();
  const [etat, setEtat] = useState<EtatTrusta>(clientSupabase ? etatVide : etatInitial);
  const [pret, setPret] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const operationsEnCours = useRef(0);
  const idUtilisateur = utilisateur?.id ?? null;

  // ---- Anti double-soumission : une seule écriture réseau à la fois ----
  const demarrerOperation = useCallback((): boolean => {
    if (operationsEnCours.current > 0) return false;
    operationsEnCours.current += 1;
    setEnCours(true);
    return true;
  }, []);

  const terminerOperation = useCallback((): void => {
    operationsEnCours.current = Math.max(0, operationsEnCours.current - 1);
    if (operationsEnCours.current === 0) setEnCours(false);
  }, []);

  // ---- Contrôle d'accès centralisé avant toute écriture ----
  const autoriser = useCallback(
    (permission: keyof Permissions, message: string): boolean => {
      if (!clientSupabase) return true; // mode démonstration local
      if (!permissions[permission]) {
        setErreur(message);
        return false;
      }
      return true;
    },
    [permissions],
  );

  /**
   * Exécute une écriture après vérification des permissions :
   * `corps` met à jour l'état local (optimiste) et renvoie la promesse
   * Supabase, ou null en mode démonstration locale.
   */
  const ecrire = useCallback(
    (
      permission: keyof Permissions | null,
      message: string,
      corps: () => PromiseLike<unknown> | null,
    ): boolean => {
      if (permission && !autoriser(permission, message)) return false;
      if (!demarrerOperation()) return false;
      try {
        const promesse = corps();
        if (!promesse) {
          terminerOperation(); // mode local : terminé immédiatement
          return true;
        }
        void Promise.resolve(promesse).finally(terminerOperation);
        return true;
      } catch {
        terminerOperation();
        return false;
      }
    },
    [autoriser, demarrerOperation, terminerOperation],
  );

  // ---- Chargement : Supabase si configuré, sinon démonstration locale ----
  useEffect(() => {
    if (!clientSupabase) {
      let annule = false;
      (async () => {
        const charge = await lireEtatLocal();
        if (!annule) {
          setEtat(charge);
          setPret(true);
        }
      })();
      return () => {
        annule = true;
      };
    }
    let annule = false;
    (async () => {
      try {
        const partiel = await chargerDepuisSupabase(idUtilisateur);
        if (annule) return;
        setEtat((e) => ({ ...etatVide, ...partiel, profil: e.profil }));
        setPret(true);
      } catch (err) {
        console.error("TRUSTA · chargement Supabase impossible :", err);
        if (annule) return;
        setErreur("Impossible de charger les données de la communauté. Vérifie ta connexion.");
        const charge = await lireEtatLocal();
        if (!annule) {
          setEtat((e) => ({ ...charge, profil: e.profil }));
          setPret(true);
        }
      }
    })();
    return () => {
      annule = true;
    };
  }, [idUtilisateur]);

  // ---- Profil : base de données (compte connecté) ou localStorage ----
  useEffect(() => {
    if (!clientSupabase || !idUtilisateur) return;
    let annule = false;
    (async () => {
      const { data, error } = await clientSupabase!
        .from("profils")
        .select("*")
        .eq("id", idUtilisateur)
        .maybeSingle();
      if (annule) return;
      if (error) {
        console.error("TRUSTA · chargement du profil impossible :", error.message);
        return;
      }
      if (data) {
        const p = data as ProfilRow;
        setEtat((e) => ({
          ...e,
          profil: {
            nom: p.nom ?? "",
            quartier: p.quartier ?? "",
            telephone: p.telephone ?? "",
            competences: p.competences ?? "",
            bio: p.bio ?? "",
          },
        }));
      }
    })();
    return () => {
      annule = true;
    };
  }, [idUtilisateur]);

  useEffect(() => {
    if (!pret || clientSupabase) return;
    window.localStorage.setItem(CLE_STORAGE, JSON.stringify(etat));
  }, [etat, pret]);

  const nomAffiche = useCallback((): string => {
    return ficheMembre?.nom || etat.profil.nom.trim() || utilisateur?.email?.split("@")[0] || "Membre TRUSTA";
  }, [ficheMembre, etat.profil.nom, utilisateur]);

  const journaliserErreur = useCallback((action: string, error: { message: string } | null) => {
    if (error) {
      console.error(`TRUSTA · Supabase (${action}) :`, error.message);
      setErreur(`L'opération (${action}) a échoué : ${error.message}`);
    }
  }, []);

  const ajouterPost = useCallback<ContexteTrusta["ajouterPost"]>(
    (post) => {
      ecrire("publier", "Connecte-toi pour publier une information.", () => {
        const auteur = post.auteur.trim() || nomAffiche();
        const nouveau: Post = {
          ...post,
          auteur,
          auteurId: utilisateur?.id,
          id: nouvelId(),
          date: aujourd(),
          statut: "ouvert",
          reactions: 0,
        };
        setEtat((e) => ({ ...e, posts: [nouveau, ...e.posts] }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("posts")
          .insert({
            id: nouveau.id,
            auteur,
            auteur_id: utilisateur?.id ?? null,
            intention: post.intention,
            titre: post.titre,
            contenu: post.contenu,
          })
          .then(({ error }) => journaliserErreur("publication", error));
      });
    },
    [ecrire, journaliserErreur, nomAffiche, utilisateur],
  );

  const resoudrePost = useCallback<ContexteTrusta["resoudrePost"]>(
    (id) => {
      if (!autoriser("publier", "Connecte-toi pour modifier une publication.")) return;
      const cible = etat.posts.find((p) => p.id === id);
      if (!cible) return;
      const estAuteur = cible.auteurId && utilisateur && cible.auteurId === utilisateur.id;
      const estLegacySansAuteur = !cible.auteurId;
      if (!estAuteur && !estLegacySansAuteur && !permissions.moderer) {
        setErreur("Seul l'auteur ou un modérateur peut changer le statut de cette publication.");
        return;
      }
      if (!demarrerOperation()) return;
      const statut: StatutPost = cible.statut === "ouvert" ? "resolu" : "ouvert";
      setEtat((e) => ({
        ...e,
        posts: e.posts.map((p) => (p.id === id ? { ...p, statut } : p)),
      }));
      if (!clientSupabase) {
        terminerOperation();
        return;
      }
      void Promise.resolve(
        clientSupabase
          .from("posts")
          .update({ statut })
          .eq("id", id)
          .then(({ error }) => journaliserErreur("statut publication", error)),
      ).finally(terminerOperation);
    },
    [autoriser, demarrerOperation, etat.posts, journaliserErreur, permissions.moderer, terminerOperation, utilisateur],
  );

  // Réaction atomique côté serveur (RPC reagir_post) : plus de perte
  // d'incrément en cas de clics simultanés. Rollback local en cas d'échec.
  const reagirPost = useCallback<ContexteTrusta["reagirPost"]>(
    (id) => {
      if (!demarrerOperation()) return;
      setEtat((e) => ({
        ...e,
        posts: e.posts.map((p) => (p.id === id ? { ...p, reactions: p.reactions + 1 } : p)),
      }));
      if (!clientSupabase) {
        terminerOperation();
        return;
      }
      void Promise.resolve(
        clientSupabase
          .rpc("reagir_post", { p_post_id: id })
          .then(({ error }) => {
          if (error) {
            journaliserErreur("soutien", error);
            setEtat((e) => ({
              ...e,
              posts: e.posts.map((p) =>
                p.id === id ? { ...p, reactions: Math.max(0, p.reactions - 1) } : p,
              ),
            }));
          }
          }),
      ).finally(terminerOperation);
    },
    [demarrerOperation, journaliserErreur, terminerOperation],
  );

  const transformerEnProjet = useCallback<ContexteTrusta["transformerEnProjet"]>(
    (post) => {
      if (!autoriser("publier", "Connecte-toi pour créer un projet commun.")) return;
      const estAuteur = post.auteurId && utilisateur && post.auteurId === utilisateur.id;
      if (clientSupabase && !estAuteur && !permissions.moderer) {
        setErreur("Seul l'auteur de l'idée ou un modérateur peut la convertir en projet.");
        return;
      }
      if (!demarrerOperation()) return;
      const projetId = nouvelId();
      const roleId = nouvelId();
      const auteur = post.auteur;
      const projet: Projet = {
        id: projetId,
        titre: post.titre,
        description: post.contenu,
        auteur,
        auteurId: utilisateur?.id,
        date: aujourd(),
        statut: "en_cours",
        roles: [{ id: roleId, nom: "Coordinateur", occupePar: auteur }],
        besoins: [],
      };
      setEtat((e) => ({
        ...e,
        projets: [projet, ...e.projets],
        posts: e.posts.map((p) =>
          p.id === post.id ? { ...p, convertiEnProjet: projetId, statut: "resolu" as const } : p,
        ),
      }));
      if (!clientSupabase) {
        terminerOperation();
        return;
      }
      void (async () => {
        const { error: errProjet } = await clientSupabase!
          .from("projets")
          .insert({
            id: projetId,
            titre: post.titre,
            description: post.contenu,
            auteur,
            auteur_id: utilisateur?.id ?? null,
          });
        journaliserErreur("conversion en projet", errProjet);
        const { error: errRole } = await clientSupabase!
          .from("projet_roles")
          .insert({ id: roleId, projet_id: projetId, nom: "Coordinateur", occupe_par: auteur });
        journaliserErreur("conversion en projet (rôle)", errRole);
        const { error: errPost } = await clientSupabase!
          .from("posts")
          .update({ converti_en_projet: projetId, statut: "resolu" })
          .eq("id", post.id);
        journaliserErreur("conversion en projet (publication)", errPost);
      })().finally(terminerOperation);
    },
    [autoriser, demarrerOperation, journaliserErreur, permissions.moderer, terminerOperation, utilisateur],
  );

  const ajouterProjet = useCallback<ContexteTrusta["ajouterProjet"]>(
    (titre, description, auteur) => {
      ecrire("publier", "Connecte-toi pour lancer un projet.", () => {
        const projet: Projet = {
          id: nouvelId(),
          titre,
          description,
          auteur,
          auteurId: utilisateur?.id,
          date: aujourd(),
          statut: "en_cours",
          roles: [],
          besoins: [],
        };
        setEtat((e) => ({ ...e, projets: [projet, ...e.projets] }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("projets")
          .insert({ id: projet.id, titre, description, auteur, auteur_id: utilisateur?.id ?? null })
          .then(({ error }) => journaliserErreur("création projet", error));
      });
    },
    [ecrire, journaliserErreur, utilisateur],
  );

  const ajouterRole = useCallback<ContexteTrusta["ajouterRole"]>(
    (projetId, nom) => {
      ecrire("publier", "Connecte-toi pour ajouter un rôle.", () => {
        const role = { id: nouvelId(), nom };
        setEtat((e) => ({
          ...e,
          projets: e.projets.map((p) => (p.id === projetId ? { ...p, roles: [...p.roles, role] } : p)),
        }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("projet_roles")
          .insert({ id: role.id, projet_id: projetId, nom })
          .then(({ error }) => journaliserErreur("ajout rôle", error));
      });
    },
    [ecrire, journaliserErreur],
  );

  const occuperRole = useCallback<ContexteTrusta["occuperRole"]>(
    (projetId, roleId, personne) => {
      ecrire("publier", "Connecte-toi pour te porter volontaire.", () => {
        setEtat((e) => ({
          ...e,
          projets: e.projets.map((p) =>
            p.id === projetId
              ? { ...p, roles: p.roles.map((r) => (r.id === roleId ? { ...r, occupePar: personne } : r)) }
              : p,
          ),
        }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("projet_roles")
          .update({ occupe_par: personne })
          .eq("id", roleId)
          .then(({ error }) => journaliserErreur("volontariat", error));
      });
    },
    [ecrire, journaliserErreur],
  );

  const ajouterBesoin = useCallback<ContexteTrusta["ajouterBesoin"]>(
    (projetId, besoin) => {
      ecrire("publier", "Connecte-toi pour ajouter un besoin.", () => {
        const besoinComplet: Besoin = { ...besoin, id: nouvelId() };
        setEtat((e) => ({
          ...e,
          projets: e.projets.map((p) => (p.id === projetId ? { ...p, besoins: [...p.besoins, besoinComplet] } : p)),
        }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("besoins")
          .insert({
            id: besoinComplet.id,
            projet_id: projetId,
            type: besoinComplet.type,
            libelle: besoinComplet.libelle,
            quantite: besoinComplet.quantite ?? null,
          })
          .then(({ error }) => journaliserErreur("ajout besoin", error));
      });
    },
    [ecrire, journaliserErreur],
  );

  const prendreBesoin = useCallback<ContexteTrusta["prendreBesoin"]>(
    (projetId, besoinId, personne) => {
      ecrire("publier", "Connecte-toi pour prendre en charge un besoin.", () => {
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
        if (!clientSupabase) return null;
        return clientSupabase
          .from("besoins")
          .update({ pris_par: prisPar })
          .eq("id", besoinId)
          .then(({ error }) => journaliserErreur("prise en charge", error));
      });
    },
    [ecrire, journaliserErreur],
  );

  const terminerProjet = useCallback<ContexteTrusta["terminerProjet"]>(
    (projetId) => {
      if (!autoriser("publier", "Connecte-toi pour modifier un projet.")) return;
      const cible = etat.projets.find((p) => p.id === projetId);
      if (!cible) return;
      const autorise =
        !clientSupabase ||
        permissions.moderer ||
        Boolean(cible.auteurId && utilisateur && cible.auteurId === utilisateur.id);
      if (!autorise) {
        setErreur("Seul l'auteur du projet ou un modérateur peut changer son statut.");
        return;
      }
      if (!demarrerOperation()) return;
      const statut: Projet["statut"] = cible.statut === "en_cours" ? "termine" : "en_cours";
      setEtat((e) => ({
        ...e,
        projets: e.projets.map((p) => (p.id === projetId ? { ...p, statut } : p)),
      }));
      if (!clientSupabase) {
        terminerOperation();
        return;
      }
      void Promise.resolve(
        clientSupabase
          .from("projets")
          .update({ statut })
          .eq("id", projetId)
          .then(({ error }) => journaliserErreur("statut projet", error)),
      ).finally(terminerOperation);
    },
    [autoriser, demarrerOperation, etat.projets, journaliserErreur, permissions.moderer, terminerOperation, utilisateur],
  );

  const ajouterMembre = useCallback<ContexteTrusta["ajouterMembre"]>(
    (membre) => {
      ecrire(
        "moderer",
        "La gestion des adhésions est réservée aux modérateurs.",
        () => {
          const nouveau: Membre = { ...membre, id: nouvelId(), depuis: aujourd() };
          setEtat((e) => ({ ...e, membres: [...e.membres, nouveau] }));
          if (!clientSupabase) return null;
          // Fiche sans compte Auth : la liaison se fera à la première connexion.
          return clientSupabase
            .from("membres")
            .insert({
              nom: nouveau.nom,
              role: "membre",
              quartier: nouveau.quartier ?? null,
              telephone: nouveau.telephone ?? null,
              depuis: nouveau.depuis,
            })
            .then(({ error }) => journaliserErreur("ajout membre", error));
        },
      );
    },
    [ecrire, journaliserErreur],
  );

  const supprimerMembre = useCallback<ContexteTrusta["supprimerMembre"]>(
    (id) => {
      ecrire("moderer", "La suppression d'un membre est réservée aux modérateurs.", () => {
        setEtat((e) => ({ ...e, membres: e.membres.filter((m) => m.id !== id) }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("membres")
          .delete()
          .eq("id", id)
          .then(({ error }) => journaliserErreur("suppression membre", error));
      });
    },
    [ecrire, journaliserErreur],
  );

  const ajouterCotisation = useCallback<ContexteTrusta["ajouterCotisation"]>(
    (cotisation) => {
      ecrire(
        "gererFinances",
        "Les cotisations sont réservées au trésorier (et aux administrateurs).",
        () => {
          const id = nouvelId();
          setEtat((e) => ({
            ...e,
            cotisations: [...e.cotisations, { ...cotisation, id }],
          }));
          if (!clientSupabase) return null;
          const membre = etat.membres.find((m) => m.nom === cotisation.membre);
          if (!membre) {
            journaliserErreur(
              "cotisation",
              { message: `membre introuvable en base : ${cotisation.membre}` },
            );
            return null;
          }
          return clientSupabase
            .from("cotisations")
            .insert({
              id,
              membre_id: membre.id,
              montant: cotisation.montant,
              periode: cotisation.periode,
              payee: cotisation.payee,
            })
            .then(({ error }) => journaliserErreur("cotisation", error));
        },
      );
    },
    [ecrire, etat.membres, journaliserErreur],
  );

  // Changement de statut d'un paiement : la confirmation est TOUJOURS
  // validée côté serveur (RPC changer_statut_paiement, migration 0004) :
  // rôle trésorier vérifié en base, inscription automatique au journal
  // d'audit. Rollback local en cas d'échec.
  const changerStatutCotisation = useCallback<ContexteTrusta["changerStatutCotisation"]>(
    (id, statut, reference) => {
      ecrire(
        "gererFinances",
        "La validation des paiements est réservée au trésorier (et aux administrateurs).",
        () => {
          let ancien: { statut: StatutPaiement; payee: boolean } | null = null;
          setEtat((e) => ({
            ...e,
            cotisations: e.cotisations.map((c) => {
              if (c.id !== id) return c;
              ancien = { statut: c.statut, payee: c.payee };
              return {
                ...c,
                statut,
                payee: statut === "declare" || statut === "confirme",
                reference: reference ?? c.reference,
              };
            }),
          }));
          if (!clientSupabase) return null;
          return clientSupabase
            .rpc("changer_statut_paiement", {
              p_cotisation: id,
              p_statut: statut,
              p_reference: reference ?? null,
            })
            .then(({ error }) => {
              if (error) {
                journaliserErreur("statut paiement", error);
                // rollback
                setEtat((e) => ({
                  ...e,
                  cotisations: e.cotisations.map((c) =>
                    ancien && c.id === id ? { ...c, statut: ancien.statut, payee: ancien.payee } : c,
                  ),
                }));
              }
            });
        },
      );
    },
    [ecrire, journaliserErreur],
  );

  const ajouterTour = useCallback<ContexteTrusta["ajouterTour"]>(
    (tour) => {
      ecrire(
        "gererFinances",
        "Les tours de part sont réservés au trésorier (et aux administrateurs).",
        () => {
          const id = nouvelId();
          setEtat((e) => ({ ...e, tours: [...e.tours, { ...tour, id }] }));
          if (!clientSupabase) return null;
          const membre = etat.membres.find((m) => m.nom === tour.beneficiaire);
          if (!membre) {
            journaliserErreur("tour de part", { message: `membre introuvable : ${tour.beneficiaire}` });
            return null;
          }
          return clientSupabase
            .from("tours_de_part")
            .insert({
              id,
              membre_id: membre.id,
              montant: tour.montant,
              date_tour: tour.date,
              statut: tour.statut,
            })
            .then(({ error }) => journaliserErreur("tour de part", error));
        },
      );
    },
    [ecrire, etat.membres, journaliserErreur],
  );

  const verserTour = useCallback<ContexteTrusta["verserTour"]>(
    (id) => {
      ecrire(
        "gererFinances",
        "La validation des versements est réservée au trésorier (et aux administrateurs).",
        () => {
          let statut: TourDePart["statut"] = "a_venir";
          setEtat((e) => ({
            ...e,
            tours: e.tours.map((t) => {
              if (t.id !== id) return t;
              statut = t.statut === "a_venir" ? "verse" : "a_venir";
              return { ...t, statut };
            }),
          }));
          if (!clientSupabase) return null;
          return clientSupabase
            .from("tours_de_part")
            .update({ statut })
            .eq("id", id)
            .then(({ error }) => {
              if (error) {
                journaliserErreur("versement tour", error);
                setEtat((e) => ({
                  ...e,
                  tours: e.tours.map((t) =>
                    t.id === id ? { ...t, statut: statut === "verse" ? "a_venir" : "verse" } : t,
                  ),
                }));
              }
            });
        },
      );
    },
    [ecrire, journaliserErreur],
  );

  const ajouterRegle = useCallback<ContexteTrusta["ajouterRegle"]>(
    (texte) => {
      ecrire("moderer", "La gestion des règles est réservée aux modérateurs.", () => {
        const regle = { id: nouvelId(), texte };
        setEtat((e) => ({ ...e, regles: [...e.regles, regle] }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("regles")
          .insert({ texte })
          .then(({ error }) => journaliserErreur("ajout règle", error));
      });
    },
    [ecrire, journaliserErreur],
  );

  const supprimerRegle = useCallback<ContexteTrusta["supprimerRegle"]>(
    (id) => {
      ecrire("moderer", "La suppression d'une règle est réservée aux modérateurs.", () => {
        setEtat((e) => ({ ...e, regles: e.regles.filter((r) => r.id !== id) }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("regles")
          .delete()
          .eq("id", id)
          .then(({ error }) => journaliserErreur("suppression règle", error));
      });
    },
    [ecrire, journaliserErreur],
  );

  // ---- Administration (migration 0005) : contrôle serveur systématique ----
  const changerRoleMembre = useCallback<ContexteTrusta["changerRoleMembre"]>(
    (id, role) => {
      const cible = etat.membres.find((m) => m.id === id);
      if (!cible) return;
      ecrire("administrer", "L'attribution des rôles est réservée aux administrateurs.", () => {
        if (cible.userId && utilisateur && cible.userId === utilisateur.id) {
          setErreur("Un administrateur ne peut pas modifier son propre rôle.");
          return null;
        }
        const avant = cible.role;
        setEtat((e) => ({
          ...e,
          membres: e.membres.map((m) => (m.id === id ? { ...m, role } : m)),
        }));
        if (!clientSupabase) return null;
        return clientSupabase
          .rpc("changer_role_membre", { p_membre_id: id, p_role: role })
          .then(({ error }) => {
            if (error) {
              journaliserErreur("changement de rôle", error);
              setEtat((e) => ({
                ...e,
                membres: e.membres.map((m) => (m.id === id ? { ...m, role: avant } : m)),
              }));
            }
          });
      });
    },
    [ecrire, etat.membres, journaliserErreur, utilisateur],
  );

  const changerStatutMembre = useCallback<ContexteTrusta["changerStatutMembre"]>(
    (id, statut) => {
      const cible = etat.membres.find((m) => m.id === id);
      if (!cible) return;
      ecrire("administrer", "La suspension des comptes est réservée aux administrateurs.", () => {
        if (cible.userId && utilisateur && cible.userId === utilisateur.id) {
          setErreur("Un administrateur ne peut pas suspendre son propre compte.");
          return null;
        }
        const avant = cible.statut ?? "actif";
        setEtat((e) => ({
          ...e,
          membres: e.membres.map((m) => (m.id === id ? { ...m, statut } : m)),
        }));
        if (!clientSupabase) return null;
        return clientSupabase
          .rpc("changer_statut_membre", { p_membre_id: id, p_statut: statut })
          .then(({ error }) => {
            if (error) {
              journaliserErreur("statut du membre", error);
              setEtat((e) => ({
                ...e,
                membres: e.membres.map((m) => (m.id === id ? { ...m, statut: avant } : m)),
              }));
            }
          });
      });
    },
    [ecrire, etat.membres, journaliserErreur, utilisateur],
  );

  const signalerContenu = useCallback<ContexteTrusta["signalerContenu"]>(
    (type, cibleId, motif) => {
      const motifPropre = motif.trim();
      if (motifPropre.length < 3 || motifPropre.length > 500) {
        setErreur("Le motif du signalement doit contenir entre 3 et 500 caractères.");
        return;
      }
      ecrire("publier", "Connecte-toi pour signaler un contenu.", () => {
        if (!clientSupabase) {
          // Mode démonstration : enregistrement local.
          const nouveau: Signalement = {
            id: nouvelId(),
            type,
            cibleId: cibleId ?? undefined,
            signaleur: nomAffiche(),
            signaleurId: utilisateur?.id,
            motif: motifPropre,
            statut: "ouvert",
            date: aujourd(),
          };
          setEtat((e) => ({ ...e, signalements: [nouveau, ...e.signalements] }));
          return null;
        }
        const sb = clientSupabase;
        return sb
          .rpc("signaler_contenu", {
            p_type: type,
            p_cible_id: cibleId,
            p_motif: motifPropre,
          })
          .then(({ error }) => {
            if (error) {
              journaliserErreur("signalement", error);
              return;
            }
            // Recharge ciblé : la RLS renvoie le signalement créé.
            void Promise.resolve(
              sb
                .from("signalements")
                .select("*")
                .order("created_at", { ascending: false }),
            ).then(({ data, error: errLecture }) => {
              if (errLecture || !data) return;
              setEtat((e) => ({
                ...e,
                signalements: (data as SignalementRow[]).map((s) => ({
                  id: s.id,
                  type: s.type,
                  cibleId: s.cible_id ?? undefined,
                  signaleur: nomParUserIdLocal(e.membres, s.signaleur_id) ?? "Membre",
                  signaleurId: s.signaleur_id ?? undefined,
                  motif: s.motif,
                  statut: s.statut,
                  traitePar: nomParUserIdLocal(e.membres, s.traite_par),
                  traiteA: s.traite_a ?? undefined,
                  date: s.created_at.slice(0, 10),
                })),
              }));
            });
          });
      });
    },
    [ecrire, journaliserErreur, nomAffiche, utilisateur],
  );

  const traiterSignalement = useCallback<ContexteTrusta["traiterSignalement"]>(
    (id, statut) => {
      ecrire("moderer", "Le traitement des signalements est réservé à la modération.", () => {
        const avant = etat.signalements.find((s) => s.id === id);
        setEtat((e) => ({
          ...e,
          signalements: e.signalements.map((s) =>
            s.id === id
              ? {
                  ...s,
                  statut,
                  traitePar: nomAffiche(),
                  traiteA: new Date().toISOString(),
                }
              : s,
          ),
        }));
        if (!clientSupabase) return null;
        return clientSupabase
          .rpc("traiter_signalement", { p_signalement_id: id, p_statut: statut })
          .then(({ error }) => {
            if (error) {
              journaliserErreur("traitement signalement", error);
              setEtat((e) => ({
                ...e,
                signalements: e.signalements.map((s) =>
                  s.id === id && avant ? avant : s,
                ),
              }));
            }
          });
      });
    },
    [ecrire, etat.signalements, journaliserErreur, nomAffiche],
  );

  // ---- Messagerie et notifications (migration 0006) ----
  const rafraichirMessagerie = useCallback(async () => {
    if (!clientSupabase || !idUtilisateur) return;
    try {
      const { data: lignesMembres } = await clientSupabase.from("membres").select("*");
      const partiel = await chargerMessagerie((lignesMembres ?? []) as MembreRow[], idUtilisateur);
      setEtat((e) => ({ ...e, conversations: partiel.conversations, messages: partiel.messages }));
    } catch (err) {
      console.error("TRUSTA · rafraîchissement messagerie :", err);
    }
  }, [idUtilisateur]);

  const rafraichirNotifications = useCallback(async () => {
    if (!clientSupabase) return;
    try {
      const notifs = await chargerNotifications();
      setEtat((e) => ({ ...e, notifications: notifs }));
    } catch (err) {
      console.error("TRUSTA · rafraîchissement notifications :", err);
    }
  }, []);

  // Temps réel : dès qu'un message ou une notification arrive (trigger),
  // on recharge — le contenu du payload n'est jamais utilisé directement.
  useEffect(() => {
    if (!clientSupabase || !idUtilisateur) return;
    const sb = clientSupabase;
    const canal = sb
      .channel("messagerie-trusta")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        () => void rafraichirMessagerie(),
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications" },
        () => void rafraichirNotifications(),
      )
      .subscribe();
    return () => {
      void sb.removeChannel(canal);
    };
  }, [idUtilisateur, rafraichirMessagerie, rafraichirNotifications]);

  const creerConversation = useCallback<ContexteTrusta["creerConversation"]>(
    (autresUserIds, titre) => {
      if (autresUserIds.length === 0) {
        setErreur("Choisis au moins un membre pour ouvrir une conversation.");
        return;
      }
      ecrire("publier", "Connecte-toi pour démarrer une conversation.", () => {
        if (!clientSupabase) {
          // Mode démonstration : conversation locale avec des identifiants de démo.
          const participants = [
            { userId: "demo-moi", nom: nomAffiche() },
            ...autresUserIds.map((uid) => ({
              userId: uid,
              nom: etat.membres.find((m) => `demo-${m.id}` === uid)?.nom ?? "Membre",
            })),
          ];
          const nouvelle: Conversation = {
            id: nouvelId(),
            type: autresUserIds.length > 1 ? "groupe" : "direct",
            titre: titre?.trim() || undefined,
            participants,
            creePar: "demo-moi",
            dernierLuA: new Date().toISOString(),
          };
          setEtat((e) => ({ ...e, conversations: [nouvelle, ...e.conversations] }));
          return null;
        }
        const sb = clientSupabase;
        const convId = nouvelId();
        setEtat((e) => ({
          ...e,
          conversations: [
            {
              id: convId,
              type: autresUserIds.length > 1 ? "groupe" : "direct",
              titre: titre?.trim() || undefined,
              participants: [
                ...(idUtilisateur ? [{ userId: idUtilisateur, nom: nomAffiche() }] : []),
                ...autresUserIds.map((uid) => ({
                  userId: uid,
                  nom: nomParUserIdLocal(
                    e.membres,
                    uid,
                  ) ?? "Membre",
                })),
              ],
              creePar: idUtilisateur ?? "",
              dernierLuA: new Date().toISOString(),
            },
            ...e.conversations,
          ],
        }));
        return (async () => {
          const { error } = await sb.from("conversations").insert({
            id: convId,
            type: autresUserIds.length > 1 ? "groupe" : "direct",
            titre: titre?.trim() || null,
            cree_par: idUtilisateur,
          });
          if (error) {
            journaliserErreur("création de conversation", error);
            setEtat((e) => ({
              ...e,
              conversations: e.conversations.filter((c) => c.id !== convId),
            }));
            return;
          }
          const { error: errMembres } = await sb.from("conversation_membres").insert([
            { conversation_id: convId, user_id: idUtilisateur, ajoute_par: idUtilisateur },
            ...autresUserIds.map((uid) => ({
              conversation_id: convId,
              user_id: uid,
              ajoute_par: idUtilisateur,
            })),
          ]);
          if (errMembres) {
            journaliserErreur("participants de la conversation", errMembres);
            setEtat((e) => ({
              ...e,
              conversations: e.conversations.filter((c) => c.id !== convId),
            }));
          }
        })();
      });
    },
    [ecrire, etat.membres, idUtilisateur, journaliserErreur, nomAffiche],
  );

  const envoyerMessage = useCallback<ContexteTrusta["envoyerMessage"]>(
    (conversationId, contenu) => {
      const contenuPropre = contenu.trim();
      if (!contenuPropre) return;
      ecrire("publier", "Connecte-toi pour envoyer un message.", () => {
        const messageOptimiste: MessageConversation = {
          id: nouvelId(),
          conversationId,
          auteurId: idUtilisateur ?? "demo-moi",
          auteur: nomAffiche(),
          contenu: contenuPropre,
          date: new Date().toISOString(),
        };
        setEtat((e) => ({ ...e, messages: [...e.messages, messageOptimiste] }));
        if (!clientSupabase) return null;
        return clientSupabase
          .from("messages")
          .insert({
            conversation_id: conversationId,
            auteur_id: idUtilisateur,
            contenu: contenuPropre,
          })
          .then(({ error }) => {
            if (error) {
              journaliserErreur("envoi du message", error);
              setEtat((e) => ({
                ...e,
                messages: e.messages.filter((m) => m.id !== messageOptimiste.id),
              }));
            }
          });
      });
    },
    [ecrire, idUtilisateur, journaliserErreur, nomAffiche],
  );

  const marquerConversationLue = useCallback<ContexteTrusta["marquerConversationLue"]>(
    (conversationId) => {
      if (!clientSupabase || !idUtilisateur) {
        setEtat((e) => ({
          ...e,
          conversations: e.conversations.map((c) =>
            c.id === conversationId
              ? { ...c, dernierLuA: new Date().toISOString() }
              : c,
          ),
        }));
        return;
      }
      void Promise.resolve(
        clientSupabase
          .from("conversation_membres")
          .update({ dernier_lu_a: new Date().toISOString() })
          .eq("conversation_id", conversationId)
          .eq("user_id", idUtilisateur)
          .then(({ error }) => journaliserErreur("marquage lu", error)),
      );
    },
    [idUtilisateur, journaliserErreur],
  );

  const marquerNotificationsLues = useCallback<ContexteTrusta["marquerNotificationsLues"]>(
    () => {
      setEtat((e) => ({
        ...e,
        notifications: e.notifications.map((n) => ({ ...n, lu: true })),
      }));
      if (!clientSupabase || !idUtilisateur) return;
      void Promise.resolve(
        clientSupabase
          .from("notifications")
          .update({ lu: true })
          .eq("user_id", idUtilisateur)
          .eq("lu", false)
          .then(({ error }) => journaliserErreur("notifications", error)),
      );
    },
    [idUtilisateur, journaliserErreur],
  );

  // Profil : enregistré dans public.profils (compte connecté) sinon localStorage.
  const majProfil = useCallback<ContexteTrusta["majProfil"]>(
    (profil) => {
      if (!clientSupabase) {
        setEtat((e) => ({ ...e, profil }));
        window.localStorage.setItem(CLE_PROFIL, JSON.stringify(profil));
        return;
      }
      if (!utilisateur) {
        setErreur("Connecte-toi pour enregistrer ton profil dans la communauté.");
        return;
      }
      ecrire(null, "", () =>
        clientSupabase!
          .from("profils")
          .upsert({
            id: utilisateur.id,
            nom: profil.nom,
            quartier: profil.quartier || null,
            telephone: profil.telephone || null,
            competences: profil.competences || null,
            bio: profil.bio || null,
          })
          .then(({ error }) => journaliserErreur("profil", error)),
      );
    },
    [ecrire, journaliserErreur, utilisateur],
  );

  const supprimerProfil = useCallback<ContexteTrusta["supprimerProfil"]>(() => {
    setEtat((e) => ({ ...e, profil: profilVide }));
    window.localStorage.removeItem(CLE_PROFIL);
  }, []);

  return (
    <Ctx.Provider
      value={{
        ...etat,
        pret,
        enCours,
        erreur,
        reinitialiserErreur: () => setErreur(null),
        modeDemo: !clientSupabase,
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
        changerStatutCotisation,
        ajouterTour,
        verserTour,
        ajouterRegle,
        supprimerRegle,
        changerRoleMembre,
        changerStatutMembre,
        signalerContenu,
        traiterSignalement,
        creerConversation,
        envoyerMessage,
        marquerConversationLue,
        marquerNotificationsLues,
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
