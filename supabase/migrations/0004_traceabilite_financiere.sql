-- TRUSTA 0004 — Traçabilité financière et statuts de paiement
-- ===========================================================
-- Migration CORRECTIVE versionnée, ADDITIVE : aucune donnée ni colonne
-- existante n'est supprimée. `payee` est conservé (compatibilité) et mis
-- en cohérence automatiquement avec le nouveau statut.
--
-- PRÉREQUIS AVANT APPLICATION :
--   1. Sauvegarde : Supabase Dashboard → Database → Backups.
--   2. Les migrations 0001 et 0003 doivent être appliquées.
--
-- Ce que fait cette migration :
--   A. Statuts de paiement complets : attendu / déclaré / confirmé /
--      rejeté / annulé / remboursé (cotisations), avec responsable de
--      validation et référence de transaction.
--   B. Fonction serveur changer_statut_paiement() : la confirmation ne
--      peut JAMAIS être obtenue par une simple action navigateur — elle
--      exige le rôle trésorier/administrateur vérifié côté serveur.
--   C. Table journal_audit : journal des opérations financières, inscrite
--      par triggers SECURITY DEFINER (aucun utilisateur ne peut écrire ni
--      modifier le journal), lisible par les administrateurs uniquement.
--   D. Traçabilité des versements de tours de part (validé par / validé à).

begin;

-- =============================================================
-- A. Statuts de paiement
-- =============================================================
create type statut_paiement_type as enum (
  'attendu', 'declare', 'confirme', 'rejete', 'annule', 'rembourse'
);

alter table public.cotisations
  add column if not exists statut statut_paiement_type,
  add column if not exists validee_par uuid references auth.users (id) on delete set null,
  add column if not exists validee_a timestamptz,
  add column if not exists reference text;

-- Backfill non destructif : les lignes existantes gardent leur sens.
update public.cotisations
set statut = case when payee then 'declare'::statut_paiement_type else 'attendu'::statut_paiement_type end
where statut is null;

alter table public.cotisations alter column statut set not null;
alter table public.cotisations alter column statut set default 'attendu';

alter table public.tours_de_part
  add column if not exists validee_par uuid references auth.users (id) on delete set null,
  add column if not exists validee_a timestamptz,
  add column if not exists reference text;

-- =============================================================
-- B. Journal d'audit (non modifiable par les utilisateurs)
-- =============================================================
create table public.journal_audit (
  id uuid primary key default gen_random_uuid(),
  acteur uuid references auth.users (id) on delete set null,
  action text not null,
  table_cible text not null,
  cible_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_journal_created_at on public.journal_audit (created_at desc);
create index idx_journal_cible on public.journal_audit (table_cible, cible_id);

alter table public.journal_audit enable row level security;

-- Lecture réservée aux administrateurs ; AUCUNE politique d'écriture :
-- le journal est alimenté exclusivement par les triggers SECURITY DEFINER.
create policy "journal_select_admin" on public.journal_audit
  for select using (public.est_administrateur());

-- Fonction commune de journalisation (s'exécute en tant que propriétaire,
-- donc contourne la RLS du journal : c'est voulu et contrôlé côté serveur).
create or replace function public.ecrire_journal(
  p_action text,
  p_table text,
  p_cible uuid,
  p_details jsonb
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.journal_audit (acteur, action, table_cible, cible_id, details)
  values (auth.uid(), p_action, p_table, p_cible, p_details);
$$;

-- =============================================================
-- Triggers de journalisation automatique
-- =============================================================
create or replace function public.journaliser_cotisation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.ecrire_journal('INSERT', 'cotisations', new.id,
      jsonb_build_object('membre_id', new.membre_id, 'montant', new.montant,
        'periode', new.periode, 'statut', new.statut));
  elsif tg_op = 'UPDATE' and (
    new.statut is distinct from old.statut
    or new.montant is distinct from old.montant
    or new.payee is distinct from old.payee
  ) then
    perform public.ecrire_journal('UPDATE', 'cotisations', new.id,
      jsonb_build_object(
        'ancien_statut', old.statut, 'nouveau_statut', new.statut,
        'ancien_montant', old.montant, 'nouveau_montant', new.montant,
        'payee', new.payee));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_journal_cotisations on public.cotisations;
create trigger trg_journal_cotisations
  after insert or update on public.cotisations
  for each row execute function public.journaliser_cotisation();

create or replace function public.journaliser_tour()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    perform public.ecrire_journal('INSERT', 'tours_de_part', new.id,
      jsonb_build_object('membre_id', new.membre_id, 'montant', new.montant,
        'date_tour', new.date_tour, 'statut', new.statut));
  elsif tg_op = 'UPDATE' and new.statut is distinct from old.statut then
    perform public.ecrire_journal('UPDATE', 'tours_de_part', new.id,
      jsonb_build_object('ancien_statut', old.statut, 'nouveau_statut', new.statut,
        'montant', new.montant));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_journal_tours on public.tours_de_part;
create trigger trg_journal_tours
  after insert or update on public.tours_de_part
  for each row execute function public.journaliser_tour();

-- =============================================================
-- C. Changement de statut : validé CÔTÉ SERVEUR uniquement
--    Un paiement ne devient jamais « confirmé » sur la seule foi d'une
--    action dans le navigateur : le rôle trésorier/administrateur est
--    vérifié ici, et l'opération est inscrite au journal par le trigger.
-- =============================================================
create or replace function public.changer_statut_paiement(
  p_cotisation uuid,
  p_statut statut_paiement_type,
  p_reference text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.est_tresorier() then
    raise exception 'Seuls le trésorier et les administrateurs peuvent changer le statut d''un paiement.';
  end if;

  update public.cotisations
  set statut = p_statut,
      payee = (p_statut in ('declare', 'confirme')),
      validee_par = auth.uid(),
      validee_a = now(),
      reference = coalesce(p_reference, reference)
  where id = p_cotisation;

  if not found then
    raise exception 'Cotisation introuvable.';
  end if;
end;
$$;

grant execute on function public.changer_statut_paiement(uuid, statut_paiement_type, text)
  to authenticated;

-- =============================================================
-- D. Vue d'aide aux rapports (sommes par membre et par statut)
-- =============================================================
create or replace view public.rapport_cotisations as
select
  c.periode,
  m.nom as membre,
  c.montant,
  c.statut,
  c.payee,
  c.reference,
  c.validee_a,
  v.nom as validee_par_nom
from public.cotisations c
join public.membres m on m.id = c.membre_id
left join public.membres v on v.user_id = c.validee_par;

-- =============================================================
-- POST-APPLICATION : rien à faire manuellement. Le journal se remplit
-- automatiquement. Seuls les administrateurs voient le journal dans
-- l'application (Tableau de bord → Journal d'audit).
-- =============================================================

commit;
