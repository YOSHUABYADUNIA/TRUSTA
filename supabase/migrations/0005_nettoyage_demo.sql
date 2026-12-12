-- 0005 — Nettoyage des données de démonstration
-- À exécuter une seule fois dans le SQL Editor Supabase.
-- Supprime toutes les données fictives (seed 0002) pour repartir sur un
-- projet 100 % réel : chaque membre crée ses propres données.
-- Les comptes (auth.users + profils) sont conservés.

BEGIN;

-- 1. Données rattachées aux projets de démo
DELETE FROM public.besoins;
DELETE FROM public.projet_roles;
DELETE FROM public.projets;

-- 2. Flux communautaire de démo
DELETE FROM public.posts;

-- 3. Vie communautaire de démo
DELETE FROM public.cotisations;
DELETE FROM public.tours_de_part;
DELETE FROM public.regles;

-- 4. Membres fictifs (Awa D., Moussa T., Fatou N., Ibrahima S., Khadija B.)
--    Les vrais membres (créés à l'inscription) sont conservés.
DELETE FROM public.membres
WHERE nom IN ('Awa D.', 'Moussa T.', 'Fatou N.', 'Ibrahima S.', 'Khadija B.');

COMMIT;

-- Vérification attendue : posts 0, projets 0, besoins 0, projet_roles 0,
-- cotisations 0, tours_de_part 0, regles 0 ; seuls les vrais membres restent.
