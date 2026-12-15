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
4. **Profil** (`/profil`) — compléter, modifier ou supprimer son profil.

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
> rôles, besoins, membres, cotisations, tours de part et règles dans les tables Supabase
> (le profil reste local tant que Supabase Auth n'est pas activé).

## Schéma Supabase

Les migrations SQL se trouvent dans `supabase/migrations/` :

- `0001_schema_trusta.sql` — tables (`profils`, `membres`, `regles`, `cotisations`,
  `tours_de_part`, `projets`, `projet_roles`, `besoins`, `posts`), types énumérés, index,
  trigger `updated_at` et politiques RLS.
- `0002_seed_demo.sql` — jeu de données de démonstration (optionnel).
- `0003_securite_identite_roles.sql` — identité (`auth.uid()`), rôles serveur, RLS
  moindre privilège, trigger d'adhésion automatique, réactions atomiques.
- `0004_traceabilite_financiere.sql` — statuts de paiement (attendu/déclaré/confirmé/
  rejeté/annulé/remboursé) validés par RPC trésorier, journal d'audit, vue de rapport.
- `0005_administration_moderation.sql` — gestion des rôles et suspensions par RPC
  administrateur, table `signalements` traitée par la modération.
- `0006_messagerie_notifications.sql` — conversations cloisonnées par RLS, messages,
  notifications par triggers, préparation du temps réel.
- `0007_correctifs_securite_audit.sql` — correctifs d'audit : interdiction de modifier
  son propre rôle (privilèges de colonnes), cloisonnement strict des conversations,
  suspension effective, auto-adhésion en son nom, compteur de réactions protégé.

> **Ordre d'application obligatoire** : 0001 → 0003 → 0004 → 0005 → 0006 → 0007
> (0002 uniquement en développement). **Sauvegarde de la base avant chaque migration.**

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

> Sécurité : appliquer impérativement la migration `0003_securite_identite_roles.sql` (voir
> ci-dessous). Les politiques ouvertes de `0001` y sont remplacées par des politiques
> du moindre privilège (une règle par opération SELECT / INSERT / UPDATE / DELETE).

## Authentification et rôles (migration 0003)

`0003_securite_identite_roles.sql` sécurise l'identité et les rôles :

- Identité = `auth.uid()` (Supabase Auth), jamais un nom ni un e-mail :
  `membres.user_id`, `posts.auteur_id`, `projets.auteur_id`.
- Rôles : `membre`, `moderateur`, `tresorier`, `administrateur` — lus en base
  via des fonctions SQL `SECURITY DEFINER` (`est_moderateur()`, `est_tresorier()`,
  `est_administrateur()`). L'attribution des rôles privilégiés n'est jamais
  possible depuis le navigateur.
- Création automatique du profil + adhésion « membre » à l'inscription
  (trigger `handle_new_user`).
- Finances (cotisations, tours de part) : écriture réservée au trésorier et à
  l'administrateur ; lecture publique pour la transparence.
- Réactions atomiques via la fonction SQL `reagir_post()`.

### Application

1. **Sauvegarde** préalable (Dashboard → Database → Backups).
2. Exécuter le contenu de `0003_securite_identite_roles.sql` dans le **SQL Editor**.
3. Activer **Authentication → Sign In / Up → Email** (magic link ou mot de passe).
4. Ajouter `<https://ton-domaine>/auth/callback` dans **Authentication → URL Configuration →
   Redirect URLs**.
5. Créer ton compte via `/inscription`, puis te promouvoir administrateur (opération
   administrative côté serveur uniquement) :

   ```sql
   update public.membres set role = 'administrateur' where user_id = '<ton-user-id-auth>';
   ```

> Ne jamais exposer `SUPABASE_SERVICE_ROLE_KEY` côté client. Seules
> `NEXT_PUBLIC_SUPABASE_URL` et `NEXT_PUBLIC_SUPABASE_ANON_KEY` (publiques par
> conception) sont utilisées ; la sécurité repose sur les politiques RLS.

## Déploiement Vercel

1. Pousser le dépôt sur GitHub.
2. Importer le projet sur [Vercel](https://vercel.com/new).
3. Ajouter les variables d'environnement Supabase si utilisées.
