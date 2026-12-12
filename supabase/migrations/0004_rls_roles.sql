-- TRUSTA — Durcissement RLS : propriétaire + rôles (modérateur / trésorier)
-- Prérequis : 0001 (schéma), 0003 (authentification requise en écriture).
-- À exécuter dans le SQL Editor (ou via `supabase db push`).

-- =============================
-- Colonnes de traçabilité : qui a créé un post / un projet
-- =============================
alter table public.posts add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.projets add column if not exists user_id uuid references auth.users (id) on delete set null;

create index if not exists idx_posts_user on public.posts (user_id);
create index if not exists idx_projets_user on public.projets (user_id);

-- =============================
-- Fonctions de rôle (security definer pour éviter la récursion RLS)
-- =============================
create or replace function public.nom_de_membre_connecte()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select p.nom from public.profils p where p.id = auth.uid();
$$;

create or replace function public.est_moderateur()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.membres m
    where m.nom = public.nom_de_membre_connecte() and m.role = 'moderateur'
  );
$$;

create or replace function public.est_tresorier()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.membres m
    where m.nom = public.nom_de_membre_connecte() and m.role = 'tresorier'
  );
$$;

create or replace function public.gere_finances()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.est_tresorier() or public.est_moderateur();
$$;

grant execute on function public.est_moderateur() to anon, authenticated;
grant execute on function public.est_tresorier() to anon, authenticated;
grant execute on function public.gere_finances() to anon, authenticated;

-- =============================
-- posts : modification / suppression par l'auteur ou un modérateur
-- =============================
drop policy if exists "Modification post connecté" on public.posts;
drop policy if exists "Suppression post connecté" on public.posts;

create policy "Auteur ou modérateur modifie le post"
  on public.posts for update to authenticated
  using (user_id = auth.uid() or public.est_moderateur())
  with check (true);
create policy "Auteur ou modérateur supprime le post"
  on public.posts for delete to authenticated
  using (user_id = auth.uid() or public.est_moderateur());

-- =============================
-- projets : gestion par le créateur ou un modérateur
-- =============================
drop policy if exists "Modification projet connecté" on public.projets;
drop policy if exists "Suppression projet connecté" on public.projets;

create policy "Créateur ou modérateur modifie le projet"
  on public.projets for update to authenticated
  using (user_id = auth.uid() or public.est_moderateur())
  with check (true);
create policy "Créateur ou modérateur supprime le projet"
  on public.projets for delete to authenticated
  using (user_id = auth.uid() or public.est_moderateur());

-- =============================
-- Rôles & besoins : écriture par l'équipe du projet ou un modérateur
-- =============================
drop policy if exists "Modification rôle connecté" on public.projet_roles;
drop policy if exists "Suppression rôle connecté" on public.projet_roles;

create policy "Équipe projet modifie le rôle"
  on public.projet_roles for update to authenticated
  using (
    exists (select 1 from public.projets p where p.id = projet_id and p.user_id = auth.uid())
    or public.est_moderateur()
  )
  with check (true);

create policy "Équipe projet supprime le rôle"
  on public.projet_roles for delete to authenticated
  using (
    exists (select 1 from public.projets p where p.id = projet_id and p.user_id = auth.uid())
    or public.est_moderateur()
  );

drop policy if exists "Modification besoin connecté" on public.besoins;
drop policy if exists "Suppression besoin connecté" on public.besoins;

create policy "Équipe projet modifie le besoin"
  on public.besoins for update to authenticated
  using (
    exists (select 1 from public.projets p where p.id = projet_id and p.user_id = auth.uid())
    or public.est_moderateur()
  )
  with check (true);

create policy "Équipe projet supprime le besoin"
  on public.besoins for delete to authenticated
  using (
    exists (select 1 from public.projets p where p.id = projet_id and p.user_id = auth.uid())
    or public.est_moderateur()
  );

-- =============================
-- Cotisations & tours de part : trésorier ou modérateur uniquement
-- =============================
drop policy if exists "Ajout cotisation connecté" on public.cotisations;
drop policy if exists "Modification cotisation connecté" on public.cotisations;
drop policy if exists "Suppression cotisation connecté" on public.cotisations;

create policy "Trésorier ajoute une cotisation"
  on public.cotisations for insert to authenticated with check (public.gere_finances());
create policy "Trésorier modifie une cotisation"
  on public.cotisations for update to authenticated
  using (public.gere_finances()) with check (true);
create policy "Trésorier supprime une cotisation"
  on public.cotisations for delete to authenticated using (public.gere_finances());

drop policy if exists "Ajout tour connecté" on public.tours_de_part;
drop policy if exists "Modification tour connecté" on public.tours_de_part;
drop policy if exists "Suppression tour connecté" on public.tours_de_part;

create policy "Trésorier ajoute un tour"
  on public.tours_de_part for insert to authenticated with check (public.gere_finances());
create policy "Trésorier modifie un tour"
  on public.tours_de_part for update to authenticated
  using (public.gere_finances()) with check (true);
create policy "Trésorier supprime un tour"
  on public.tours_de_part for delete to authenticated using (public.gere_finances());

-- =============================
-- Membres : gestion par un modérateur
-- =============================
drop policy if exists "Ajout membre connecté" on public.membres;
drop policy if exists "Modification membre connecté" on public.membres;
drop policy if exists "Suppression membre connecté" on public.membres;

create policy "Inscription ouverte aux connectés"
  on public.membres for insert to authenticated with check (true);
create policy "Modérateur modifie un membre"
  on public.membres for update to authenticated
  using (public.est_moderateur()) with check (true);
create policy "Modérateur supprime un membre"
  on public.membres for delete to authenticated using (public.est_moderateur());

-- =============================
-- Règles : fixées par un modérateur
-- =============================
drop policy if exists "Ajout règle connecté" on public.regles;
drop policy if exists "Modification règle connecté" on public.regles;
drop policy if exists "Suppression règle connecté" on public.regles;

create policy "Modérateur ajoute une règle"
  on public.regles for insert to authenticated with check (public.est_moderateur());
create policy "Modérateur modifie une règle"
  on public.regles for update to authenticated
  using (public.est_moderateur()) with check (true);
create policy "Modérateur supprime une règle"
  on public.regles for delete to authenticated using (public.est_moderateur());
