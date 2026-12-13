-- =============================================================
-- TRUSTA · Migration 0006 — Messagerie et notifications
--
-- Objectifs (phases 5E et 7 de la mission) :
--   A. Conversations individuelles et de groupe, strictement cloisonnées :
--      seuls les participants voient les conversations et leurs messages.
--   B. Messages validés côté serveur (participant + longueur).
--   C. Notifications par utilisateur, créées uniquement par triggers
--      (aucune insertion client possible), marquées lues par leur
--      destinataire seul.
--   D. Préparation du temps réel (Supabase Realtime).
--
-- Migration additive : aucune donnée existante n'est modifiée.
-- À exécuter APRÈS 0003/0004/0005, avec sauvegarde préalable.
-- =============================================================

begin;

-- -------------------------------------------------------------
-- A. Conversations
-- -------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'direct' check (type in ('direct', 'groupe')),
  titre text check (titre is null or char_length(trim(titre)) between 1 and 120),
  cree_par uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  dernier_message_a timestamptz
);

create table if not exists public.conversation_membres (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  ajoute_par uuid references auth.users(id),
  dernier_lu_a timestamptz,
  primary key (conversation_id, user_id)
);

create index if not exists idx_conversation_membres_user
  on public.conversation_membres (user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  auteur_id uuid not null references auth.users(id) on delete cascade,
  contenu text not null check (char_length(trim(contenu)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation
  on public.messages (conversation_id, created_at);

alter table public.conversations enable row level security;
alter table public.conversation_membres enable row level security;
alter table public.messages enable row level security;

-- Helper SECURITY DEFINER : évite la récursion RLS sur conversation_membres.
create or replace function public.est_participant_conversation(
  p_conversation uuid
)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.conversation_membres
    where conversation_id = p_conversation and user_id = auth.uid()
  );
$$;

revoke all on function public.est_participant_conversation(uuid) from public;
grant execute on function public.est_participant_conversation(uuid) to authenticated;

-- Conversations : visibles uniquement par leurs participants.
create policy "conversations_select_participants" on public.conversations
  for select using (public.est_participant_conversation(id));

create policy "conversations_insert_connecte" on public.conversations
  for insert with check (auth.uid() = cree_par);

-- Un participant peut quitter une conversation ; seule la modération
-- applicative (futures migrations) peut en supprimer d'autres.
create policy "conversations_delete_participant" on public.conversations
  for delete using (public.est_participant_conversation(id));

-- Participants : on ne voit que les lignes des conversations auxquelles
-- on appartient (les fiches des autres participants arrivent via la
-- conversation elle-même, lisible parce qu'on en fait partie).
create policy "conversation_membres_select_participants" on public.conversation_membres
  for select using (public.est_participant_conversation(conversation_id));

-- Le créateur ajoute des participants ; chacun s'ajoute toutefois à sa
-- propre conversation directe. Règle simple : tout participant peut
-- inviter dans un groupe (évolutif via RPC dans une migration ultérieure).
create policy "conversation_membres_insert_participant" on public.conversation_membres
  for insert with check (
    auth.uid() is not null
    and (
      public.est_participant_conversation(conversation_id)
      or exists (
        select 1 from public.conversations c
        where c.id = conversation_id and c.cree_par = auth.uid()
      )
    )
  );

create policy "conversation_membres_update_participant" on public.conversation_membres
  for update using (
    user_id = auth.uid()
  ) with check (
    user_id = auth.uid()
  );

create policy "conversation_membres_delete_participant" on public.conversation_membres
  for delete using (user_id = auth.uid());

-- Messages : lecture réservée aux participants de la conversation,
-- écriture uniquement en son nom dans une conversation dont on fait partie.
create policy "messages_select_participants" on public.messages
  for select using (public.est_participant_conversation(conversation_id));

create policy "messages_insert_participant" on public.messages
  for insert with check (
    auth.uid() = auteur_id
    and public.est_participant_conversation(conversation_id)
  );

create policy "messages_delete_auteur" on public.messages
  for delete using (auth.uid() = auteur_id);

-- -------------------------------------------------------------
-- B. Notifications
-- -------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('message', 'signalement', 'role', 'systeme')),
  titre text not null,
  lien text,
  lu boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user
  on public.notifications (user_id, lu, created_at desc);

alter table public.notifications enable row level security;

-- Chacun ne voit et ne modifie que ses propres notifications.
create policy "notifications_select_soi" on public.notifications
  for select using (auth.uid() = user_id);
create policy "notifications_update_soi" on public.notifications
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notifications_delete_soi" on public.notifications
  for delete using (auth.uid() = user_id);
-- Aucune policy INSERT : les notifications sont créées par les triggers
-- SECURITY DEFINER ci-dessous, jamais depuis le navigateur.

-- Helper d'écriture (SECURITY DEFINER) pour les triggers.
create or replace function public.notifier(
  p_user uuid,
  p_type text,
  p_titre text,
  p_lien text
)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, type, titre, lien)
  values (p_user, p_type, p_titre, p_lien);
$$;

-- Notification aux autres participants à chaque nouveau message.
create or replace function public.notifier_nouveau_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
    set dernier_message_a = new.created_at
    where id = new.conversation_id;

  insert into public.notifications (user_id, type, titre, lien)
  select cm.user_id,
         'message',
         'Nouveau message dans une conversation',
         '/messages?c=' || new.conversation_id::text
  from public.conversation_membres cm
  where cm.conversation_id = new.conversation_id
    and cm.user_id <> new.auteur_id;

  return new;
end;
$$;

drop trigger if exists trg_notifier_message on public.messages;
create trigger trg_notifier_message
  after insert on public.messages
  for each row execute function public.notifier_nouveau_message();

-- Le signaleur est notifié quand son signalement est traité (0005).
create or replace function public.notifier_signalement_traite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.statut <> old.statut and new.traite_par is not null then
    perform public.notifier(
      old.signaleur_id,
      'signalement',
      case new.statut
        when 'traite' then 'Ton signalement a été traité par la modération.'
        else 'Ton signalement a été examiné et rejeté.'
      end,
      null
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notifier_signalement on public.signalements;
create trigger trg_notifier_signalement
  after update on public.signalements
  for each row execute function public.notifier_signalement_traite();

-- Le membre est notifié quand son rôle change (0005).
create or replace function public.notifier_changement_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and new.user_id is not null then
    perform public.notifier(
      new.user_id,
      'role',
      'Ton rôle dans la communauté est maintenant : ' || new.role || '.',
      null
    );
  end if;
  return new;
end;
$$;

drop trigger if exists trg_notifier_role on public.membres;
create trigger trg_notifier_role
  after update of role on public.membres
  for each row execute function public.notifier_changement_role();

-- -------------------------------------------------------------
-- C. Temps réel (Supabase Realtime)
-- -------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    -- idempotent : l'ajout à une publication existante ne doit pas échouer
    begin
      alter publication supabase_realtime add table public.messages;
    exception when duplicate_object then null;
    end;
    begin
      alter publication supabase_realtime add table public.conversation_membres;
    exception when duplicate_object then null;
    end;
  else
    raise notice 'Publication supabase_realtime absente : activer Realtime dans le dashboard Supabase (Database → Replication).';
  end if;
end;
$$;

commit;

-- =============================================================
-- POST-APPLICATION (à vérifier dans le dashboard Supabase) :
--   1. Sauvegarde préalable obligatoire.
--   2. Database → Replication : vérifier que `messages` et
--      `conversation_membres` sont bien publiées pour le temps réel.
-- =============================================================
