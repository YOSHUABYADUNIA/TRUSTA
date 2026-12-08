-- TRUSTA — Authentification : durcissement des politiques RLS
-- Lecture publique conservée (transparence communautaire),
-- écriture réservée aux membres connectés.
-- À exécuter dans le SQL Editor (ou via `supabase db push`).

-- =============================
-- profils : chacun gère le sien
-- =============================
drop policy if exists "Lecture publique des profils" on public.profils;
drop policy if exists "Chacun gère son profil" on public.profils;

create policy "Lecture publique des profils"
  on public.profils for select using (true);
create policy "Création de son profil"
  on public.profils for insert to authenticated with check (auth.uid() = id);
create policy "Modification de son profil"
  on public.profils for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Suppression de son profil"
  on public.profils for delete to authenticated using (auth.uid() = id);

-- =============================
-- Tables communautaires : lecture publique, écriture connectée
-- =============================
drop policy if exists "Accès communautaire membres" on public.membres;
create policy "Lecture publique des membres" on public.membres for select using (true);
create policy "Ajout membre connecté" on public.membres for insert to authenticated with check (true);
create policy "Modification membre connecté" on public.membres for update to authenticated using (true) with check (true);
create policy "Suppression membre connecté" on public.membres for delete to authenticated using (true);

drop policy if exists "Accès communautaire règles" on public.regles;
create policy "Lecture publique des règles" on public.regles for select using (true);
create policy "Ajout règle connecté" on public.regles for insert to authenticated with check (true);
create policy "Modification règle connecté" on public.regles for update to authenticated using (true) with check (true);
create policy "Suppression règle connecté" on public.regles for delete to authenticated using (true);

drop policy if exists "Accès communautaire cotisations" on public.cotisations;
create policy "Lecture publique des cotisations" on public.cotisations for select using (true);
create policy "Ajout cotisation connecté" on public.cotisations for insert to authenticated with check (true);
create policy "Modification cotisation connecté" on public.cotisations for update to authenticated using (true) with check (true);
create policy "Suppression cotisation connecté" on public.cotisations for delete to authenticated using (true);

drop policy if exists "Accès communautaire tours" on public.tours_de_part;
create policy "Lecture publique des tours" on public.tours_de_part for select using (true);
create policy "Ajout tour connecté" on public.tours_de_part for insert to authenticated with check (true);
create policy "Modification tour connecté" on public.tours_de_part for update to authenticated using (true) with check (true);
create policy "Suppression tour connecté" on public.tours_de_part for delete to authenticated using (true);

drop policy if exists "Accès communautaire projets" on public.projets;
create policy "Lecture publique des projets" on public.projets for select using (true);
create policy "Ajout projet connecté" on public.projets for insert to authenticated with check (true);
create policy "Modification projet connecté" on public.projets for update to authenticated using (true) with check (true);
create policy "Suppression projet connecté" on public.projets for delete to authenticated using (true);

drop policy if exists "Accès communautaire rôles" on public.projet_roles;
create policy "Lecture publique des rôles" on public.projet_roles for select using (true);
create policy "Ajout rôle connecté" on public.projet_roles for insert to authenticated with check (true);
create policy "Modification rôle connecté" on public.projet_roles for update to authenticated using (true) with check (true);
create policy "Suppression rôle connecté" on public.projet_roles for delete to authenticated using (true);

drop policy if exists "Accès communautaire besoins" on public.besoins;
create policy "Lecture publique des besoins" on public.besoins for select using (true);
create policy "Ajout besoin connecté" on public.besoins for insert to authenticated with check (true);
create policy "Modification besoin connecté" on public.besoins for update to authenticated using (true) with check (true);
create policy "Suppression besoin connecté" on public.besoins for delete to authenticated using (true);

drop policy if exists "Accès communautaire posts" on public.posts;
create policy "Lecture publique des posts" on public.posts for select using (true);
create policy "Ajout post connecté" on public.posts for insert to authenticated with check (true);
create policy "Modification post connecté" on public.posts for update to authenticated using (true) with check (true);
create policy "Suppression post connecté" on public.posts for delete to authenticated using (true);
