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

> Les données de démonstration sont conservées dans le `localStorage` du navigateur. Les clés
> Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`) activent le client dans
> `lib/supabase.ts` pour brancher la persistance distante.

## Déploiement Vercel

1. Pousser le dépôt sur GitHub.
2. Importer le projet sur [Vercel](https://vercel.com/new).
3. Ajouter les variables d'environnement Supabase si utilisées.
