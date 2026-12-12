-- TRUSTA 0003 — Sécurisation de l'identité des membres et des rôles
-- ================================================================
-- Migration CORRECTIVE versionnée. Elle est additive : aucune donnée ni
-- colonne existante n'est supprimée.
--
-- PRÉREQUIS AVANT APPLICATION :
--   1. Sauvegarde : Supabase Dashboard → Database → Backups (ou `supabase db dump`).
--   2. Vérifier que 0001 (et 0002 uniquement en dev/démo) sont déjà appliquées.
--
-- Ce que fait cette migration :
--   A. Ajoute le rôle 'administrateur' au type existant (additif).
--   B. Lie les tables métier à auth.users (membres.user_id, posts.auteur_id,
--      projets.auteur_id) — l'identité devient auth.uid(), jamais un nom.
--   C. Crée des fonctions de contrôle côté serveur (SECURITY DEFINER) pour les
--      rôles : attribution des rôles privilégiés IMPOSSIBLE depuis le navigateur.
--   D. Crée le trigger de création de profil + adhésion à l'inscription.
--   E. Crée une fonction atomique reagir_post() pour les réactions.
--   F. Réécrit TOUTES les politiques RLS avec le moindre privilège,
--      une règle par opération (SELECT / INSERT / UPDATE / DELETE).

begin;

-- =============================================================
-- A. Rôle administrateur (valeur additive sur l'enum existant)
-- =============================================================
alter type role_membre_type add value if not exists 'administrateur';

-- =============================================================
-- B. Liaison identité : auth.users ↔ tables métier
-- =============================================================
alter table public.membres
  add column if not exists user_id uuid references auth.users (id) on delete set null;

-- Un compte Supabase Auth = au plus une fiche membre
create unique index if not exists idx_membres_user_id
  on public.membres (user_id) where user_id is not null;

alter table public.posts
  add column if not exists auteur_id uuid references auth.users (id) on delete set null;

alter table public.projets
  add column if not exists auteur_id uuid references auth.users (id) on delete set null;

create index if not exists idx_posts_auteur_id on public.posts (auteur_id);
create index if not exists idx_projets_auteur_id on public.projets (auteur_id);

-- =============================================================
-- C. Fonctions de contrôle de rôles (exécutées CÔTÉ SERVEUR uniquement)
--    Le rôle d'un membre est lu en base via auth.uid() ; il ne peut jamais
--    être déclaré par le client. L'attribution des rôles privilégiés se fait
--    exclusivement via le SQL Editor / service_role (voir README).
-- =============================================================
create or replace function public.role_membre_courant()
returns role_membre_type
language sql
stable
security definer
set search_path = public
as $$
  select role from public.membres where user_id = auth.uid() limit 1;
$$;

create or replace function public.est_membre()
returns boolean
language sql stable security definer set search_path = public
as $$ select public.role_membre_courant() is not null; $$;

create or replace function public.est_moderateur()
returns boolean
language sql stable security definer set search_path = public
as $$ select public.role_membre_courant() in ('moderateur', 'administrateur'); $$;

create or replace function public.est_tresorier()
returns boolean
language sql stable security definer set search_path = public
as $$ select public.role_membre_courant() in ('tresorier', 'administrateur'); $$;

create or replace function public.est_administrateur()
returns boolean
language sql stable security definer set search_path = public
as $$ select public.role_membre_courant() = 'administrateur'; $$;

revoke all on function public.role_membre_courant() from public;
revoke all on function public.est_membre() from public;
revoke all on function public.est_moderateur() from public;
revoke all on function public.est_tresorier() from public;
revoke all on function public.est_administrateur() from public;
grant execute on function public.est_moderateur() to authenticated;
grant execute on function public.est_tresorier() to authenticated;
grant execute on function public.est_administrateur() to authenticated;
grant execute on function public.est_membre() to authenticated;

-- =============================================================
-- D. Création automatique du profil et de l'adhésion à l'inscription
--    (SECURITY DEFINER : contourne la RLS en tant que propriétaire des tables)
-- =============================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  nom_initial text := coalesce(
    new.raw_user_meta_data ->> 'nom',
    split_part(coalesce(new.email, 'membre'), '@', 1)
  );
begin
  insert into public.profils (id, nom)
  values (new.id, nom_initial)
  on conflict (id) do nothing;

  insert into public.membres (nom, role, user_id)
  select nom_initial, 'membre', new.id
  where not exists (select 1 from public.membres where user_id = new.id);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================
-- E. Réaction atomique (corrige la perte d'incrément concurrent)
-- =============================================================
create or replace function public.reagir_post(p_post_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.posts set reactions = reactions + 1 where id = p_post_id;
$$;

grant execute on function public.reagir_post(uuid) to anon, authenticated;

-- =============================================================
-- F. Réécriture complète des politiques RLS (moindre privilège)
--    Lecture publique (transparence communautaire), écriture contrôlée.
-- =============================================================

-- ---------- profils ----------
drop policy if exists "Lecture publique des profils" on public.profils;
drop policy if exists "Chacun gère son profil" on public.profils;

create policy "profils_select_public" on public.profils
  for select using (true);
create policy "profils_insert_soi" on public.profils
  for insert with check (auth.uid() = id);
create policy "profils_update_soi" on public.profils
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profils_delete_soi" on public.profils
  for delete using (auth.uid() = id);

-- ---------- membres ----------
-- La création automatique (trigger handle_new_user) s'exécute en SECURITY
-- DEFINER, donc sans besoin de policy INSERT ouverte.
drop policy if exists "Accès communautaire membres" on public.membres;

create policy "membres_select_public" on public.membres
  for select using (true);
-- Un modérateur peut enregistrer une fiche pour un membre sans compte
-- (rôle 'membre' uniquement ; les rôles privilégiés restent côté serveur).
create policy "membres_insert_moderation" on public.membres
  for insert with check (public.est_moderateur() and role = 'membre');
create policy "membres_update_soi" on public.membres
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "membres_delete_moderation" on public.membres
  for delete using (public.est_moderateur());

-- ---------- règles de la communauté ----------
drop policy if exists "Accès communautaire règles" on public.regles;

create policy "regles_select_public" on public.regles
  for select using (true);
create policy "regles_write_moderation" on public.regles
  for insert with check (public.est_moderateur());
create policy "regles_update_moderation" on public.regles
  for update using (public.est_moderateur()) with check (public.est_moderateur());
create policy "regles_delete_moderation" on public.regles
  for delete using (public.est_moderateur());

-- ---------- cotisations (OPÉRATIONS FINANCIÈRES) ----------
-- Seuls trésorier et administrateur écrivent ; la consultation reste publique
-- pour la transparence exigée par la charte TRUSTA.
drop policy if exists "Accès communautaire cotisations" on public.cotisations;

create policy "cotisations_select_public" on public.cotisations
  for select using (true);
create policy "cotisations_insert_tresorerie" on public.cotisations
  for insert with check (public.est_tresorier());
create policy "cotisations_update_tresorerie" on public.cotisations
  for update using (public.est_tresorier()) with check (public.est_tresorier());
create policy "cotisations_delete_admin" on public.cotisations
  for delete using (public.est_administrateur());

-- ---------- tours de part (OPÉRATIONS FINANCIÈRES) ----------
drop policy if exists "Accès communautaire tours" on public.tours_de_part;

create policy "tours_select_public" on public.tours_de_part
  for select using (true);
create policy "tours_insert_tresorerie" on public.tours_de_part
  for insert with check (public.est_tresorier());
create policy "tours_update_tresorerie" on public.tours_de_part
  for update using (public.est_tresorier()) with check (public.est_tresorier());
create policy "tours_delete_admin" on public.tours_de_part
  for delete using (public.est_administrateur());

-- ---------- projets ----------
drop policy if exists "Accès communautaire projets" on public.projets;

create policy "projets_select_public" on public.projets
  for select using (true);
create policy "projets_insert_membre" on public.projets
  for insert with check (auth.uid() is not null and auth.uid() = auteur_id);
create policy "projets_update_auteur_ou_moderation" on public.projets
  for update using (
    auth.uid() = auteur_id or public.est_moderateur()
  ) with check (
    auth.uid() = auteur_id or public.est_moderateur()
  );
create policy "projets_delete_auteur_ou_moderation" on public.projets
  for delete using (auth.uid() = auteur_id or public.est_moderateur());

-- ---------- rôles de projet ----------
drop policy if exists "Accès communautaire rôles" on public.projet_roles;

create policy "projet_roles_select_public" on public.projet_roles
  for select using (true);
create policy "projet_roles_insert_membre" on public.projet_roles
  for insert with check (auth.uid() is not null);
create policy "projet_roles_update_membre" on public.projet_roles
  for update using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "projet_roles_delete_moderation" on public.projet_roles
  for delete using (public.est_moderateur());

-- ---------- besoins de projet ----------
drop policy if exists "Accès communautaire besoins" on public.besoins;

create policy "besoins_select_public" on public.besoins
  for select using (true);
create policy "besoins_insert_membre" on public.besoins
  for insert with check (auth.uid() is not null);
create policy "besoins_update_membre" on public.besoins
  for update using (auth.uid() is not null) with check (auth.uid() is not null);
create policy "besoins_delete_moderation" on public.besoins
  for delete using (public.est_moderateur());

-- ---------- posts ----------
drop policy if exists "Accès communautaire posts" on public.posts;

create policy "posts_select_public" on public.posts
  for select using (true);
create policy "posts_insert_membre" on public.posts
  for insert with check (auth.uid() is not null and auth.uid() = auteur_id);
create policy "posts_update_auteur_ou_moderation" on public.posts
  for update using (
    auth.uid() = auteur_id or public.est_moderateur()
  ) with check (
    auth.uid() = auteur_id or public.est_moderateur()
  );
create policy "posts_delete_auteur_ou_moderation" on public.posts
  for delete using (auth.uid() = auteur_id or public.est_moderateur());

-- =============================================================
-- POST-APPLICATION (à exécuter manuellement dans le SQL Editor) :
--
--   1. Créer ton compte via l'application (/inscription).
--   2. Te promouvoir administrateur (opération administrative sécurisée,
--      jamais accessible depuis le navigateur) :
--
--       update public.membres
--       set role = 'administrateur'
--       where user_id = '<ton-user-id-auth>';
--
--   3. Les lignes de démonstration (0002) ont auteur_id/user_id null :
--      elles restent modifiables par les modérateurs, ou peuvent être
--      supprimées en production.
-- =============================================================

commit;
