export type Intention = "entraide" | "info" | "alerte" | "idee";

export type StatutPost = "ouvert" | "resolu";

export type TypeBesoin = "materiel" | "tache" | "besoin";

export type RoleMembre = "membre" | "moderateur" | "tresorier" | "administrateur";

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
  quartier?: string;
  telephone?: string;
  depuis: string;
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
