-- =============================================================
-- TRUSTA · Migration 0005 — Administration, modération et signalements
--
-- Objectifs (phase 7 de la mission) :
--   A. Suspension de comptes : membres.statut ('actif' | 'suspendu'),
--      modifié uniquement par une RPC serveur réservée aux administrateurs.
--   B. Gestion des rôles : attribution/révocation de rôle via une RPC
--      serveur réservée aux administrateurs (jamais depuis le navigateur).
--   C. Signalements : table dédiée, alimentée par les membres connectés,
--      traitée uniquement par les modérateurs via RPC journalisée.
--   D. Chaque action administrative est inscrite dans journal_audit
--      (lecture admin uniquement, aucune écriture client possible).
--
-- Migration additive : aucune donnée n'est supprimée ou réécrite.
-- À exécuter APRÈS 0003 et 0004, avec sauvegarde préalable.
-- =============================================================

begin;

-- -------------------------------------------------------------
-- A. Statut du membre (suspension)
-- -------------------------------------------------------------
alter table public.membres
  add column if not exists statut text not null default 'actif'
  check (statut in ('actif', 'suspendu'));

-- -------------------------------------------------------------
-- B. RPC d'administration — contrôle serveur systématique
-- -------------------------------------------------------------

-- Changement de rôle : réservé aux administrateurs.
-- Interdictions :
--   - un administrateur ne peut pas modifier son propre rôle
--     (empêche de supprimer le dernier administrateur par erreur) ;
--   - la cible doit exister.
create or replace function public.changer_role_membre(
  p_membre_id uuid,
  p_role public.role_membre_type
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cible public.membres;
begin
  if not public.est_administrateur() then
    raise exception 'Seul un administrateur peut attribuer un rôle.';
  end if;

  if p_role not in ('membre', 'moderateur', 'tresorier', 'administrateur') then
    raise exception 'Rôle invalide.';
  end if;

  select * into cible from public.membres where id = p_membre_id;
  if cible.id is null then
    raise exception 'Membre introuvable.';
  end if;

  if cible.user_id is not null and cible.user_id = auth.uid() then
    raise exception 'Un administrateur ne peut pas modifier son propre rôle.';
  end if;

  update public.membres
    set role = p_role
    where id = p_membre_id;

  perform public.ecrire_journal(
    'CHANGEMENT_ROLE',
    'membres',
    p_membre_id,
    jsonb_build_object(
      'role_precedent', cible.role,
      'role_nouveau', p_role,
      'membre', cible.nom
    )
  );
end;
$$;

-- Suspension / réactivation : réservé aux administrateurs.
-- Interdictions : se suspendre soi-même ; compte inexistant.
create or replace function public.changer_statut_membre(
  p_membre_id uuid,
  p_statut text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cible public.membres;
begin
  if not public.est_administrateur() then
    raise exception 'Seul un administrateur peut suspendre ou réactiver un compte.';
  end if;

  if p_statut not in ('actif', 'suspendu') then
    raise exception 'Statut invalide.';
  end if;

  select * into cible from public.membres where id = p_membre_id;
  if cible.id is null then
    raise exception 'Membre introuvable.';
  end if;

  if cible.user_id is not null and cible.user_id = auth.uid() then
    raise exception 'Un administrateur ne peut pas suspendre son propre compte.';
  end if;

  update public.membres
    set statut = p_statut
    where id = p_membre_id;

  perform public.ecrire_journal(
    case when p_statut = 'suspendu' then 'SUSPENSION' else 'REACTIVATION' end,
    'membres',
    p_membre_id,
    jsonb_build_object('membre', cible.nom, 'statut', p_statut)
  );
end;
$$;

grant execute on function public.changer_role_membre(uuid, public.role_membre_type) to authenticated;
grant execute on function public.changer_statut_membre(uuid, text) to authenticated;

-- -------------------------------------------------------------
-- C. Signalements
-- -------------------------------------------------------------
create table if not exists public.signalements (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('post', 'projet', 'membre', 'autre')),
  cible_id uuid,
  signaleur_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  motif text not null check (char_length(trim(motif)) between 3 and 500),
  statut text not null default 'ouvert' check (statut in ('ouvert', 'traite', 'rejete')),
  traite_par uuid references auth.users(id),
  traite_a timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_signalements_statut
  on public.signalements (statut, created_at desc);
create index if not exists idx_signalements_cible
  on public.signalements (type, cible_id);

alter table public.signalements enable row level security;

-- Lecture : le signaleur voit ses propres signalements, la modération voit tout.
create policy "signalements_select_soi_ou_moderation" on public.signalements
  for select using (auth.uid() = signaleur_id or public.est_moderateur());

-- Insertion : tout membre connecté signale en son propre nom.
create policy "signalements_insert_membre" on public.signalements
  for insert with check (
    auth.uid() is not null
    and auth.uid() = signaleur_id
    and statut = 'ouvert'
    and traite_par is null
    and traite_a is null
  );

-- Aucune policy UPDATE ni DELETE : la résolution passe exclusivement par la
-- RPC ci-dessous, contrôlée côté serveur et journalisée.

-- RPC de signalement : validation du motif et du type côté serveur.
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

-- Traitement d'un signalement : réservé à la modération, journalisé.
create or replace function public.traiter_signalement(
  p_signalement_id uuid,
  p_statut text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cible public.signalements;
begin
  if not public.est_moderateur() then
    raise exception 'Le traitement des signalements est réservé à la modération.';
  end if;

  if p_statut not in ('traite', 'rejete') then
    raise exception 'Statut de traitement invalide.';
  end if;

  select * into cible from public.signalements where id = p_signalement_id;
  if cible.id is null then
    raise exception 'Signalement introuvable.';
  end if;
  if cible.statut <> 'ouvert' then
    raise exception 'Ce signalement a déjà été traité.';
  end if;

  update public.signalements
    set statut = p_statut,
        traite_par = auth.uid(),
        traite_a = now()
    where id = p_signalement_id;

  perform public.ecrire_journal(
    case when p_statut = 'traite' then 'SIGNALEMENT_TRAITE' else 'SIGNALEMENT_REJETE' end,
    'signalements',
    p_signalement_id,
    jsonb_build_object('type', cible.type, 'motif', cible.motif)
  );
end;
$$;

grant execute on function public.signaler_contenu(text, uuid, text) to authenticated;
grant execute on function public.traiter_signalement(uuid, text) to authenticated;

-- -------------------------------------------------------------
-- D. Journal : nouvelles actions documentées
--    (SUSPENSION, REACTIVATION, CHANGEMENT_ROLE, SIGNALEMENT_*)
--    La table journal_audit (0004) reste en lecture admin uniquement,
--    sans aucune policy d'écriture : seule ecrire_journal (SECURITY
--    DEFINER, appelée par les triggers et RPC ci-dessus) y écrit.
-- -------------------------------------------------------------

commit;

-- =============================================================
-- POST-APPLICATION (à exécuter manuellement dans le SQL Editor) :
--   1. Sauvegarde préalable obligatoire (Supabase → Database → Backups).
--   2. Rien d'autre : les RPC sont prêtes, la page /administration
--      les appelle avec la session de l'utilisateur connecté.
-- =============================================================
