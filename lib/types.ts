export type Intention = "entraide" | "info" | "alerte" | "idee";

export type StatutPost = "ouvert" | "resolu";

export type TypeBesoin = "materiel" | "tache" | "besoin";

export type RoleMembre = "membre" | "moderateur" | "tresorier" | "administrateur";

export const libellesRoleMembre: Record<RoleMembre, string> = {
  membre: "Membre",
  moderateur: "Modérateur",
  tresorier: "Trésorier",
  administrateur: "Administrateur",
};

/** Statut du compte membre (migration 0005) : modifiable uniquement par
 * une RPC serveur réservée aux administrateurs. */
export type StatutMembre = "actif" | "suspendu";

export const libellesStatutMembre: Record<StatutMembre, string> = {
  actif: "Actif",
  suspendu: "Suspendu",
};

/** Cycle de vie d'un paiement (migration 0004). La confirmation est
 * toujours validée côté serveur par le trésorier/administrateur. */
export type StatutPaiement =
  | "attendu"
  | "declare"
  | "confirme"
  | "rejete"
  | "annule"
  | "rembourse";

export const libellesStatutPaiement: Record<StatutPaiement, string> = {
  attendu: "Attendu",
  declare: "Déclaré",
  confirme: "Confirmé",
  rejete: "Rejeté",
  annule: "Annulé",
  rembourse: "Remboursé",
};

export interface Post {
  id: string;
  auteur: string;
  /** UUID du compte Supabase Auth de l'auteur (identité réelle, jamais un nom). */
  auteurId?: string;
  intention: Intention;
  titre: string;
  contenu: string;
  date: string;
  statut: StatutPost;
  reactions: number;
  convertiEnProjet?: string;
}

export interface Besoin {
  id: string;
  type: TypeBesoin;
  libelle: string;
  quantite?: string;
  prisPar?: string;
}

export interface Projet {
  id: string;
  titre: string;
  description: string;
  auteur: string;
  /** UUID du compte Supabase Auth de l'auteur. */
  auteurId?: string;
  date: string;
  statut: "en_cours" | "termine";
  roles: { id: string; nom: string; occupePar?: string }[];
  besoins: Besoin[];
}

export interface Membre {
  id: string;
  /** UUID du compte Supabase Auth lié à ce membre (null pour les fiches historiques). */
  userId?: string;
  nom: string;
  role: RoleMembre;
  /** Suspension administrative (migration 0005) : uniquement via RPC serveur. */
  statut?: StatutMembre;
  quartier?: string;
  telephone?: string;
  depuis: string;
}

export type TypeSignalement = "post" | "projet" | "membre" | "autre";

export const libellesTypeSignalement: Record<TypeSignalement, string> = {
  post: "Publication",
  projet: "Projet",
  membre: "Membre",
  autre: "Autre",
};

export type StatutSignalement = "ouvert" | "traite" | "rejete";

export const libellesStatutSignalement: Record<StatutSignalement, string> = {
  ouvert: "Ouvert",
  traite: "Traité",
  rejete: "Rejeté",
};

export type TypeConversation = "direct" | "groupe";

export interface Conversation {
  id: string;
  type: TypeConversation;
  titre?: string;
  /** Identités réelles (user_id auth) des participants, moi inclus. */
  participants: { userId: string; nom: string }[];
  creePar: string;
  dernierMessageA?: string;
  /** Dernière lecture de l'utilisateur courant (permet le badge non lu). */
  dernierLuA?: string;
}

export interface MessageConversation {
  id: string;
  conversationId: string;
  auteurId: string;
  auteur: string;
  contenu: string;
  date: string;
}

export type TypeNotification = "message" | "signalement" | "role" | "systeme";

export interface NotificationItem {
  id: string;
  type: TypeNotification;
  titre: string;
  lien?: string;
  lu: boolean;
  date: string;
}

export interface Signalement {
  id: string;
  type: TypeSignalement;
  cibleId?: string;
  /** Nom du signaleur (résolu côté interface). */
  signaleur: string;
  signaleurId?: string;
  motif: string;
  statut: StatutSignalement;
  traitePar?: string;
  traiteA?: string;
  date: string;
}

export interface Cotisation {
  id: string;
  membre: string;
  montant: number;
  periode: string;
  /** Statut détaillé du paiement (payee est dérivé : déclarée/confirmée). */
  statut: StatutPaiement;
  payee: boolean;
  /** Responsable de la validation (nom, résolu côté serveur quand possible). */
  valideePar?: string;
  valideeA?: string;
  /** Référence de transaction (prestation de paiement, reçu…). */
  reference?: string;
}

export interface TourDePart {
  id: string;
  beneficiaire: string;
  montant: number;
  date: string;
  statut: "a_venir" | "verse";
}

export interface Regle {
  id: string;
  texte: string;
}

export interface Profil {
  nom: string;
  quartier: string;
  telephone: string;
  competences: string;
  bio: string;
}
