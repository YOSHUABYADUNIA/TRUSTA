# TRUSTA

**Find your Kindred — ici c'est ta famille, ta parole vaut de l'or.**

TRUSTA est la plateforme du réseau communautaire : la communauté s'informe, s'entraide et cotise
pour faire des projets. Une information se transforme directement en action ou en projet communautaire.

## Stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS v4
- Supabase (prêt à brancher via variables d'environnement)
- Déploiement : Vercel

## Branding

- Vert profond `#0b3d2e` · Vert foncé `#062a1f` · Vert clair `#135641`
- Or `#d4af37` · Or clair `#e9cf7a`
- Blanc crème `#faf6ec` · Crème foncé `#f1e9d6`

## Pages

1. **Accueil** (`/`) — le fil d'information par intention : *entraide, info utile, alerte locale,
   idée de projet*. Chaque demande d'entraide porte un badge **Ouvert** qui devient **Résolu** une
   fois l'aide trouvée. Une idée de projet soutenue par plusieurs membres peut être basculée en
   **projet commun** par le modérateur ou l'auteur de l'idée.
2. **Projets & Actions** (`/projets`) — concrétiser les idées : projets, rôles, matériel, tâches,
   besoins et bénévoles qui se portent volontaires.
3. **Communauté** (`/communaute`) — ajouter / supprimer des membres, ajouter et suivre les
   cotisations, partager les tours de part et définir les règles à suivre.
4. **Messages** (`/messages`) — échanger des messages privés entre membres connectés
   (badge de messages non lus, conversation par membre).
5. **Mon Trusta** (`/groupe`) — après la création du compte, deux propositions :
   **créer son groupe** (devenir admin, ajouter des membres, partager le code) ou
   **rejoindre le groupe qui vous a invité** via un **code d'invitation**. Les posts
   et projets ne sont visibles que par les membres du groupe (RLS).
6. **Profil** (`/profil`) — compléter, modifier ou supprimer son profil, avec photo
   de profil (upload vers Supabase Storage ou URL d'image).

## Démarrage

```bash
npm install
cp .env.example .env.local   # optionnel : renseigner les clés Supabase
npm run dev
```

Ouvrir [http://localhost:3000](http://localhost:3000).

> Sans clés Supabase, les données de démonstration sont conservées dans le `localStorage` du
> navigateur. Dès que `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` sont définies
> (`.env.local` ou Vercel), l'application charge et enregistre automatiquement les posts, projets,
> rôles, besoins, membres, cotisations, tours de part et règles dans les tables Supabase.

## Authentification

Inscription / connexion par **email + mot de passe**, via Supabase Auth (page `/connexion`).
Chaque compte est lié à une ligne de `public.profils` (même `id` que `auth.users`) et rejoint
automatiquement la table `public.membres` à l'inscription.

> La connexion Google a été retirée (configuration Google Cloud non disponible).

## Schéma Supabase

Les migrations SQL se trouvent dans `supabase/migrations/` :

- `0001_schema_trusta.sql` — tables (`profils`, `membres`, `regles`, `cotisations`,
  `tours_de_part`, `projets`, `projet_roles`, `besoins`, `posts`), types énumérés, index,
  trigger `updated_at` et politiques RLS.
- `0002_seed_demo.sql` — jeu de données de démonstration (optionnel).
- `0003_auth_rls.sql` — lecture publique, écriture réservée aux membres connectés,
  profils gérés par leur propriétaire.
- `0004_rls_roles.sql` — durcissement : `user_id` sur posts/projets, modification/suppression
  par l'auteur ou le créateur, cotisations et tours réservés au trésorier/modérateur,
  règles et gestion des membres réservées au modérateur.
- `0005_nettoyage_demo.sql` — supprime les données de démonstration (projet 100 % réel).
- `0006_messages_avatars.sql` — table `messages` (messagerie privée entre membres,
  RLS : chacun ne voit que ses propres messages), colonne `photo_url` sur `profils`
  et bucket Storage public `avatars` (un dossier par utilisateur).
- `0007_groupes_trusta.sql` — groupes "Mon Trusta" : tables `groupes` et
  `groupe_membres` (admin/membre), fonctions `creer_groupe` et
  `rejoindre_groupe_par_code` (security definer), code d'invitation à 6 caractères,
  colonne `groupe_id` sur posts/projets avec lecture restreinte aux membres du groupe.

### Application du schéma

**Option A — SQL Editor (le plus simple)**

1. Créer le projet sur [supabase.com](https://supabase.com).
2. Ouvrir **SQL Editor → New query**.
3. Coller le contenu de `0001_schema_trusta.sql` puis **Run** (répéter avec `0002_seed_demo.sql` si souhaité).

**Option B — Supabase CLI**

```bash
npm install -g supabase
supabase link --project-ref <référence-du-projet>
supabase db push
```

Récupérer ensuite **Project URL** et **anon public key** (Settings → API) dans `.env.local` :

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<référence>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<clé-anon>
```

> Sécurité : lecture publique (transparence communautaire), écriture réservée aux comptes
> vérifiés, et actions sensibles limitées par rôle (`moderateur`, `tresorier`) ou par
> propriétaire — voir `0003_auth_rls.sql` et `0004_rls_roles.sql`.

## Déploiement Vercel

1. Pousser le dépôt sur GitHub.
2. Importer le projet sur [Vercel](https://vercel.com/new).
3. Ajouter les variables d'environnement Supabase si utilisées.
