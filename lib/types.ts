export type Intention = "entraide" | "info" | "alerte" | "idee";

export type StatutPost = "ouvert" | "resolu";

export type TypeBesoin = "materiel" | "tache" | "besoin";

export type RoleMembre = "membre" | "moderateur" | "tresorier" | "administrateur";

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
  groupeId?: string | null;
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
  groupeId?: string | null;
}

export interface Groupe {
  id: string;
  nom: string;
  codeInvitation: string;
  createurId: string;
}

export interface MembreGroupe {
  utilisateurId: string;
  nom: string;
  photoUrl: string;
  role: "admin" | "membre";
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
  payee: boolean;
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
  photoUrl?: string;
}

export interface Message {
  id: string;
  expediteurId: string;
  destinataireId: string;
  contenu: string;
  lu: boolean;
  date: string;
  expediteurNom?: string;
  destinataireNom?: string;
}
