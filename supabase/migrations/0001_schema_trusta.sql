-- TRUSTA — Schéma initial Supabase
-- À appliquer dans le SQL Editor de Supabase ou via `supabase db push`.

create extension if not exists "pgcrypto";

-- =============================
-- Types énumérés
-- =============================
create type intention_type as enum ('entraide', 'info', 'alerte', 'idee');
create type statut_post_type as enum ('ouvert', 'resolu');
create type statut_projet_type as enum ('en_cours', 'termine');
create type besoin_type as enum ('materiel', 'tache', 'besoin');
create type role_membre_type as enum ('membre', 'moderateur', 'tresorier');
create type statut_tour_type as enum ('a_venir', 'verse');

-- =============================
-- Profils (extension de auth.users)
-- =============================
create table public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  nom text not null,
  quartier text,
  telephone text,
  competences text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =============================
-- Communauté
-- =============================
create table public.membres (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  role role_membre_type not null default 'membre',
  quartier text,
  telephone text,
  depuis date not null default current_date,
  created_at timestamptz not null default now()
);

create table public.regles (
  id uuid primary key default gen_random_uuid(),
  texte text not null,
  created_at timestamptz not null default now()
);

-- =============================
-- Cotisations et tours de part
-- =============================
create table public.cotisations (
  id uuid primary key default gen_random_uuid(),
  membre_id uuid not null references public.membres (id) on delete cascade,
  montant numeric(12, 2) not null check (montant >= 0),
  periode text not null,
  payee boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.tours_de_part (
  id uuid primary key default gen_random_uuid(),
  membre_id uuid not null references public.membres (id) on delete cascade,
  montant numeric(12, 2) not null check (montant >= 0),
  date_tour date not null,
  statut statut_tour_type not null default 'a_venir',
  created_at timestamptz not null default now()
);

-- =============================
-- Projets & actions
-- =============================
create table public.projets (
  id uuid primary key default gen_random_uuid(),
  titre text not null,
  description text not null,
  auteur text not null,
  statut statut_projet_type not null default 'en_cours',
  created_at timestamptz not null default now()
);

create table public.projet_roles (
  id uuid primary key default gen_random_uuid(),
  projet_id uuid not null references public.projets (id) on delete cascade,
  nom text not null,
  occupe_par text
);

create table public.besoins (
  id uuid primary key default gen_random_uuid(),
  projet_id uuid not null references public.projets (id) on delete cascade,
  type besoin_type not null,
  libelle text not null,
  quantite text,
  pris_par text
);

-- =============================
-- Fil d'information (Accueil)
-- =============================
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  auteur text not null,
  intention intention_type not null,
  titre text not null,
  contenu text not null,
  statut statut_post_type not null default 'ouvert',
  reactions integer not null default 0 check (reactions >= 0),
  converti_en_projet uuid references public.projets (id) on delete set null,
  created_at timestamptz not null default now()
);

-- =============================
-- Index
-- =============================
create index idx_posts_intention on public.posts (intention);
create index idx_posts_statut on public.posts (statut);
create index idx_posts_created_at on public.posts (created_at desc);
create index idx_cotisations_membre on public.cotisations (membre_id);
create index idx_tours_membre on public.tours_de_part (membre_id);
create index idx_tours_date on public.tours_de_part (date_tour);
create index idx_projet_roles_projet on public.projet_roles (projet_id);
create index idx_besoins_projet on public.besoins (projet_id);

-- =============================
-- updated_at automatique
-- =============================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profils_updated_at
  before update on public.profils
  for each row execute function public.set_updated_at();

-- =============================
-- Row Level Security
-- Réseau communautaire de confiance : lecture et écriture ouvertes
-- aux membres connectés ou invités tant que l'authentification n'est
-- pas activée. À durcir après l'activation de Supabase Auth.
-- =============================
alter table public.profils enable row level security;
alter table public.membres enable row level security;
alter table public.regles enable row level security;
alter table public.cotisations enable row level security;
alter table public.tours_de_part enable row level security;
alter table public.projets enable row level security;
alter table public.projet_roles enable row level security;
alter table public.besoins enable row level security;
alter table public.posts enable row level security;

create policy "Lecture publique des profils" on public.profils for select using (true);
create policy "Chacun gère son profil" on public.profils for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "Accès communautaire membres" on public.membres for all using (true) with check (true);
create policy "Accès communautaire règles" on public.regles for all using (true) with check (true);
create policy "Accès communautaire cotisations" on public.cotisations for all using (true) with check (true);
create policy "Accès communautaire tours" on public.tours_de_part for all using (true) with check (true);
create policy "Accès communautaire projets" on public.projets for all using (true) with check (true);
create policy "Accès communautaire rôles" on public.projet_roles for all using (true) with check (true);
create policy "Accès communautaire besoins" on public.besoins for all using (true) with check (true);
create policy "Accès communautaire posts" on public.posts for all using (true) with check (true);
