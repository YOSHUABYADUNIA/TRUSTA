import type {
  Cotisation,
  Membre,
  Post,
  Profil,
  Projet,
  Regle,
  Signalement,
  TourDePart,
} from "./types";

export interface EtatTrusta {
  posts: Post[];
  projets: Projet[];
  membres: Membre[];
  cotisations: Cotisation[];
  tours: TourDePart[];
  regles: Regle[];
  signalements: Signalement[];
  profil: Profil;
}

export const etatInitial: EtatTrusta = {
  posts: [
    {
      id: "p1",
      auteur: "Awa D.",
      intention: "entraide",
      titre: "Besoin d'un coup de main pour déménager samedi",
      contenu:
        "Je déménage du quartier Ngor samedi matin. Si 3-4 personnes peuvent donner un coup de main, je fournis le petit-déjeuner !",
      date: "2026-12-06",
      statut: "ouvert",
      reactions: 7,
    },
    {
      id: "p2",
      auteur: "Moussa T.",
      intention: "alerte",
      titre: "Coupures d'eau répétées avenue Cheikh Anta",
      contenu:
        "Pas d'eau depuis 48h dans notre rue. Groupe WhatsApp créé pour suivre la réclamation commune auprès de la SDE.",
      date: "2026-12-05",
      statut: "ouvert",
      reactions: 12,
    },
    {
      id: "p3",
      auteur: "Fatou N.",
      intention: "idee",
      titre: "Créer un jardin partagé derrière l'école",
      contenu:
        "Le terrain derrière l'école est inutilisé. Un jardin partagé nourrirait plusieurs familles et ferait un vrai projet communautaire.",
      date: "2026-12-04",
      statut: "ouvert",
      reactions: 18,
    },
    {
      id: "p4",
      auteur: "Ibrahima S.",
      intention: "info",
      titre: "Formation gratuite en premiers secours dimanche",
      contenu:
        "La Croix-Rouge locale organise une formation gratuite dimanche 14h à la maison des jeunes. Places limitées.",
      date: "2026-12-03",
      statut: "resolu",
      reactions: 5,
    },
    {
      id: "p5",
      auteur: "Khadija B.",
      intention: "entraide",
      titre: "Recherche professeur de maths pour les collégiens",
      contenu:
        "Nos enfants préparent le brevet. Un membre compétent pour un soutien 2h par semaine ?",
      date: "2026-11-29",
      statut: "resolu",
      reactions: 9,
    },
  ],
  projets: [
    {
      id: "pr1",
      titre: "Jardin partagé du quartier",
      description:
        "Aménager le terrain derrière l'école en jardin partagé : clôture, puits, 12 parcelles pour les familles volontaires.",
      auteur: "Fatou N.",
      date: "2026-12-04",
      statut: "en_cours",
      roles: [
        { id: "r1", nom: "Coordinateur", occupePar: "Fatou N." },
        { id: "r2", nom: "Trésorier", occupePar: "Moussa T." },
        { id: "r3", nom: "Responsable matériel" },
      ],
      besoins: [
        { id: "b1", type: "materiel", libelle: "Grille de clôture", quantite: "20 m" },
        { id: "b2", type: "tache", libelle: "Débroussailler le terrain" },
        {
          id: "b3",
          type: "besoin",
          libelle: "Contact pompier / mairie pour autorisation",
        },
        { id: "b4", type: "tache", libelle: "Creuser le puits", prisPar: "Ibrahima S." },
      ],
    },
  ],
  membres: [
    { id: "m1", nom: "Awa D.", role: "moderateur", statut: "actif", quartier: "Ngor", telephone: "+221 77 000 00 01", depuis: "2025-01-15" },
    { id: "m2", nom: "Moussa T.", role: "tresorier", statut: "actif", quartier: "Yoff", telephone: "+221 77 000 00 02", depuis: "2025-02-10" },
    { id: "m3", nom: "Fatou N.", role: "membre", statut: "actif", quartier: "Ngor", depuis: "2025-04-02" },
    { id: "m4", nom: "Ibrahima S.", role: "membre", statut: "suspendu", quartier: "Ouakam", depuis: "2025-06-20" },
    { id: "m5", nom: "Khadija B.", role: "membre", statut: "actif", quartier: "Yoff", depuis: "2025-09-12" },
  ],
  cotisations: [
    { id: "c1", membre: "Awa D.", montant: 5000, periode: "Décembre 2026", payee: true, statut: "confirme" },
    { id: "c2", membre: "Moussa T.", montant: 5000, periode: "Décembre 2026", payee: true, statut: "confirme" },
    { id: "c3", membre: "Fatou N.", montant: 5000, periode: "Décembre 2026", payee: false, statut: "attendu" },
    { id: "c4", membre: "Ibrahima S.", montant: 5000, periode: "Décembre 2026", payee: false, statut: "attendu" },
    { id: "c5", membre: "Khadija B.", montant: 5000, periode: "Décembre 2026", payee: true, statut: "confirme" },
  ],
  tours: [
    { id: "t1", beneficiaire: "Moussa T.", montant: 25000, date: "2026-12-15", statut: "a_venir" },
    { id: "t2", beneficiaire: "Khadija B.", montant: 25000, date: "2027-01-15", statut: "a_venir" },
    { id: "t3", beneficiaire: "Awa D.", montant: 25000, date: "2026-11-15", statut: "verse" },
  ],
  regles: [
    { id: "rg1", texte: "Ta parole vaut de l'or : tout engagement pris doit être honoré." },
    { id: "rg2", texte: "Chaque cotisation est déclarée devant tous, le mois est clos par le trésorier." },
    { id: "rg3", texte: "Les tours de part suivent l'ordre d'inscription, aucun favoritisme." },
    { id: "rg4", texte: "Toute idée devenant projet doit être validée par le modérateur ou son auteur." },
    { id: "rg5", texte: "Le matériel communautaire est inventorié et rendu après usage." },
  ],
  signalements: [
    {
      id: "sg1",
      type: "post",
      cibleId: "p3",
      signaleur: "Moussa T.",
      motif: "Contenu hors sujet : publicité commerciale répétée, à vérifier par la modération.",
      statut: "ouvert",
      date: "2026-12-10",
    },
    {
      id: "sg2",
      type: "autre",
      signaleur: "Khadija B.",
      motif: "Un compte inconnu a essayé de rejoindre le groupe en se présentant comme membre du quartier.",
      statut: "traite",
      traitePar: "Awa D.",
      traiteA: "2026-12-09T18:30:00.000Z",
      date: "2026-12-08",
    },
  ],
  profil: {
    nom: "",
    quartier: "",
    telephone: "",
    competences: "",
    bio: "",
  },
};
