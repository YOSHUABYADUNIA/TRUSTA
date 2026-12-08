-- TRUSTA — Données de démonstration (optionnel)
-- Insère un jeu de données minimal pour tester immédiatement l'application.

insert into public.membres (nom, role, quartier, telephone, depuis) values
  ('Awa D.', 'moderateur', 'Ngor', '+221 77 000 00 01', '2025-01-15'),
  ('Moussa T.', 'tresorier', 'Yoff', '+221 77 000 00 02', '2025-02-10'),
  ('Fatou N.', 'membre', 'Ngor', null, '2025-04-02'),
  ('Ibrahima S.', 'membre', 'Ouakam', null, '2025-06-20'),
  ('Khadija B.', 'membre', 'Yoff', null, '2025-09-12');

insert into public.regles (texte) values
  ('Ta parole vaut de l''or : tout engagement pris doit être honoré.'),
  ('Chaque cotisation est déclarée devant tous, le mois est clos par le trésorier.'),
  ('Les tours de part suivent l''ordre d''inscription, aucun favoritisme.'),
  ('Toute idée devenant projet doit être validée par le modérateur ou son auteur.'),
  ('Le matériel communautaire est inventorié et rendu après usage.');

with nouveau_projet as (
  insert into public.projets (titre, description, auteur, statut)
  values (
    'Jardin partagé du quartier',
    'Aménager le terrain derrière l''école en jardin partagé : clôture, puits, 12 parcelles pour les familles volontaires.',
    'Fatou N.',
    'en_cours'
  )
  returning id
)
insert into public.projet_roles (projet_id, nom, occupe_par)
select id, r.nom, r.occupe_par
from nouveau_projet,
     (values
       ('Coordinateur', 'Fatou N.'),
       ('Trésorier', 'Moussa T.'),
       ('Responsable matériel', null)
     ) as r(nom, occupe_par);

insert into public.besoins (projet_id, type, libelle, quantite, pris_par)
select p.id, b.type, b.libelle, b.quantite, b.pris_par
from public.projets p,
     (values
       ('materiel'::besoin_type, 'Grille de clôture', '20 m', null::text),
       ('tache'::besoin_type, 'Débroussailler le terrain', null, null),
       ('besoin'::besoin_type, 'Contact mairie pour autorisation', null, null),
       ('tache'::besoin_type, 'Creuser le puits', null, 'Ibrahima S.')
     ) as b(type, libelle, quantite, pris_par)
where p.titre = 'Jardin partagé du quartier';

insert into public.posts (auteur, intention, titre, contenu, statut, reactions) values
  ('Awa D.', 'entraide', 'Besoin d''un coup de main pour déménager samedi',
   'Je déménage du quartier Ngor samedi matin. Si 3-4 personnes peuvent donner un coup de main, je fournis le petit-déjeuner !',
   'ouvert', 7),
  ('Moussa T.', 'alerte', 'Coupures d''eau répétées avenue Cheikh Anta',
   'Pas d''eau depuis 48h dans notre rue. Réclamation commune auprès de la SDE en cours.',
   'ouvert', 12),
  ('Fatou N.', 'idee', 'Créer un jardin partagé derrière l''école',
   'Le terrain derrière l''école est inutilisé. Un jardin partagé nourrirait plusieurs familles.',
   'ouvert', 18),
  ('Ibrahima S.', 'info', 'Formation gratuite en premiers secours dimanche',
   'La Croix-Rouge locale organise une formation gratuite dimanche 14h à la maison des jeunes.',
   'resolu', 5);
