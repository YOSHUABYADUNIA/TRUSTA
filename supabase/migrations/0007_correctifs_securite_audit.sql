-- =============================================================
-- TRUSTA · Migration 0007 — Correctifs de sécurité issus de l'audit
--
-- Correctifs appliqués (audit expert post-fusion) :
--   A. ESCALADE DE PRIVILÈGES (critique) : la policy membres_update_soi
--      autorisait un membre à modifier sa propre fiche Y COMPRIS `role`
--      (et `statut`, `user_id`). Un simple UPDATE suffisait à se nommer
--      administrateur. Correctif : privilèges de colonnes — les membres
--      ne peuvent modifier que nom, quartier, telephone, depuis.
--   B. INTRUSION MESSAGERIE (critique) : conversation_membres_update
--      permettait de changer le `conversation_id` de sa propre ligne et
--      donc de s'inviter dans une conversation privée inconnue.
--      Correctif : seule la colonne dernier_lu_a est modifiable.
--   C. SUSPENSION INOPÉRANTE : role_membre_courant() ignorait `statut`.
--      Correctif : un membre suspendu n'a plus aucun rôle effectif et
--      les écritures de contenu exigent est_membre_actif().
--   D. AUTO-ADHÉSION CASSÉE : la policy d'insertion exigeait modérateur,
--      ce qui bloquait l'auto-création de fiche pour les comptes anciens.
--      Correctif : insertion libre en son nom, rôle forcé 'membre'.
--   E. RÉACTIONS : reagir_post() retiré aux visiteurs anonymes (spam) ;
--      la colonne posts.reactions n'est plus modifiable par les clients
--      (seule la RPC SECURITY DEFINER la met à jour).
--
-- Migration corrective versionnée : aucune donnée n'est supprimée.
-- À exécuter après 0003 → 0006, avec sauvegarde préalable.
-- =============================================================

begin;

-- -------------------------------------------------------------
-- A. membres : interdire la modification de role/statut/user_id
--    (corrige l'escalade de privilèges — CRITIQUE)
-- -------------------------------------------------------------
revoke update on table public.membres from authenticated;
grant update (nom, quartier, telephone, depuis) on public.membres to authenticated;

-- -------------------------------------------------------------
-- B. conversation_membres : interdire le changement de conversation
--    (corrige l'intrusion dans les messages privés — CRITIQUE)
-- -------------------------------------------------------------
revoke update on table public.conversation_membres from authenticated;
grant update (dernier_lu_a) on public.conversation_membres to authenticated;

-- -------------------------------------------------------------
-- C. Suspension effective
-- -------------------------------------------------------------
create or replace function public.est_membre_actif()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.membres
    where user_id = auth.uid() and statut = 'actif'
  );
$$;

revoke all on function public.est_membre_actif() from public;
grant execute on function public.est_membre_actif() to authenticated;

-- Un membre suspendu perd son rôle effectif (est_moderateur(),
-- est_tresorier(), est_administrateur() renvoient false).
create or replace function public.role_membre_courant()
returns role_membre_type
language sql
stable
security definer
set search_path = public
as $$
  select role from public.membres
  where user_id = auth.uid() and statut = 'actif'
  limit 1;
$$;

-- Les écritures de contenu exigent un compte actif.
drop policy if exists "posts_insert_membre" on public.posts;
create policy "posts_insert_membre" on public.posts
  for insert with check (
    auth.uid() is not null
    and auth.uid() = auteur_id
    and public.est_membre_actif()
  );

drop policy if exists "posts_update_auteur_ou_moderation" on public.posts;
create policy "posts_update_auteur_ou_moderation" on public.posts
  for update using (
    auth.uid() = auteur_id or public.est_moderateur()
  ) with check (
    auth.uid() = auteur_id or public.est_moderateur()
  );

drop policy if exists "posts_delete_auteur_ou_moderation" on public.posts;
create policy "posts_delete_auteur_ou_moderation" on public.posts
  for delete using (auth.uid() = auteur_id or public.est_moderateur());

drop policy if exists "projets_insert_membre" on public.projets;
create policy "projets_insert_membre" on public.projets
  for insert with check (
    auth.uid() is not null
    and auth.uid() = auteur_id
    and public.est_membre_actif()
  );

drop policy if exists "projets_update_auteur_ou_moderation" on public.projets;
create policy "projets_update_auteur_ou_moderation" on public.projets
  for update using (
    auth.uid() = auteur_id or public.est_moderateur()
  ) with check (
    auth.uid() = auteur_id or public.est_moderateur()
  );

drop policy if exists "projets_delete_auteur_ou_moderation" on public.projets;
create policy "projets_delete_auteur_ou_moderation" on public.projets
  for delete using (auth.uid() = auteur_id or public.est_moderateur());

drop policy if exists "projet_roles_insert_membre" on public.projet_roles;
create policy "projet_roles_insert_membre" on public.projet_roles
  for insert with check (public.est_membre_actif());

drop policy if exists "projet_roles_update_membre" on public.projet_roles;
create policy "projet_roles_update_membre" on public.projet_roles
  for update using (public.est_membre_actif()) with check (public.est_membre_actif());

drop policy if exists "besoins_insert_membre" on public.besoins;
create policy "besoins_insert_membre" on public.besoins
  for insert with check (public.est_membre_actif());

drop policy if exists "besoins_update_membre" on public.besoins
  for update using (public.est_membre_actif()) with check (public.est_membre_actif());

-- La messagerie exige aussi un compte actif.
drop policy if exists "messages_insert_participant" on public.messages;
create policy "messages_insert_participant" on public.messages
  for insert with check (
    auth.uid() = auteur_id
    and public.est_participant_conversation(conversation_id)
    and public.est_membre_actif()
  );

-- -------------------------------------------------------------
-- D. Auto-adhésion en son nom (corrige les comptes bloqués en « invité »)
-- -------------------------------------------------------------
drop policy if exists "membres_insert_moderation" on public.membres;
create policy "membres_insert_moderation" on public.membres
  for insert with check (public.est_moderateur() and role = 'membre');

create policy "membres_insert_soi" on public.membres
  for insert with check (
    role = 'membre'
    and user_id = auth.uid()
  );

-- -------------------------------------------------------------
-- E. Réactions : compte requis, compteur protégé
-- -------------------------------------------------------------
revoke execute on function public.reagir_post(uuid) from anon;

-- La colonne reactions n'est plus modifiable directement : seule la
-- RPC reagir_post (SECURITY DEFINER, incrément atomique) la change.
-- Les auteurs et modérateurs conservent le droit sur le contenu.
revoke update on table public.posts from authenticated;
grant update (titre, contenu, intention, statut, converti_en_projet, auteur)
  on public.posts to authenticated;

-- Le signalement exige aussi un compte actif.
create or replace function public.signaler_contenu(
  p_type text,
  p_cible_id uuid,
  p_motif text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  motif_propre text := trim(coalesce(p_motif, ''));
  nouveau_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Connecte-toi pour signaler un contenu.';
  end if;

  if not public.est_membre_actif() then
    raise exception 'Ton compte est suspendu : signalement impossible.';
  end if;

  if p_type not in ('post', 'projet', 'membre', 'autre') then
    raise exception 'Type de signalement invalide.';
  end if;

  if char_length(motif_propre) < 3 or char_length(motif_propre) > 500 then
    raise exception 'Le motif doit contenir entre 3 et 500 caractères.';
  end if;

  insert into public.signalements (type, cible_id, signaleur_id, motif)
    values (p_type, p_cible_id, auth.uid(), motif_propre)
    returning id into nouveau_id;

  return nouveau_id;
end;
$$;

commit;

-- =============================================================
-- POST-APPLICATION :
--   1. Sauvegarde préalable obligatoire.
--   2. Aucune action manuelle : les correctifs sont immédiats.
--   3. Si un membre avait déjà abusé de la faille (rôle promu
--      par lui-même), vérifier :
--        select nom, role, user_id from public.membres where role <> 'membre';
-- =============================================================
