-- 0007 — Groupes "Mon Trusta" : créer un groupe ou rejoindre par code d'invitation
-- À exécuter dans le SQL Editor Supabase (après 0001 → 0006).

-- ============================================================
-- 1. Tables : groupes + groupe_membres
-- ============================================================
CREATE TABLE IF NOT EXISTS public.groupes (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom             text NOT NULL CHECK (char_length(trim(nom)) BETWEEN 2 AND 60),
  code_invitation text NOT NULL UNIQUE,
  createur_id     uuid NOT NULL REFERENCES public.profils(id) ON DELETE CASCADE,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.groupe_membres (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  groupe_id      uuid NOT NULL REFERENCES public.groupes(id) ON DELETE CASCADE,
  utilisateur_id uuid NOT NULL REFERENCES public.profils(id) ON DELETE CASCADE,
  role           text NOT NULL DEFAULT 'membre' CHECK (role IN ('admin', 'membre')),
  joined_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (groupe_id, utilisateur_id)
);

CREATE INDEX IF NOT EXISTS idx_groupe_membres_utilisateur ON public.groupe_membres (utilisateur_id);

ALTER TABLE public.groupes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groupe_membres ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 2. Fonctions (security definer pour éviter la récursion RLS)
-- ============================================================
CREATE OR REPLACE FUNCTION public.est_membre_groupe(p_groupe uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.groupe_membres gm
    WHERE gm.groupe_id = p_groupe AND gm.utilisateur_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.est_admin_groupe(p_groupe uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.groupe_membres gm
    WHERE gm.groupe_id = p_groupe AND gm.utilisateur_id = auth.uid() AND gm.role = 'admin'
  );
$$;

-- Créer son groupe : renvoie la ligne du groupe créé (code généré automatiquement)
CREATE OR REPLACE FUNCTION public.creer_groupe(p_nom text)
RETURNS public.groupes
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  g public.groupes;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Connexion requise';
  END IF;
  IF EXISTS (SELECT 1 FROM public.groupe_membres WHERE utilisateur_id = auth.uid()) THEN
    RAISE EXCEPTION 'Tu fais déjà partie d''un groupe Trusta';
  END IF;
  INSERT INTO public.groupes (nom, code_invitation, createur_id)
  VALUES (
    trim(p_nom),
    upper(substring(replace(gen_random_uuid()::text, '-', ''), 1, 6)),
    auth.uid()
  )
  RETURNING * INTO g;
  INSERT INTO public.groupe_membres (groupe_id, utilisateur_id, role)
  VALUES (g.id, auth.uid(), 'admin');
  RETURN g;
END $$;

-- Rejoindre un groupe via son code d'invitation
CREATE OR REPLACE FUNCTION public.rejoindre_groupe_par_code(p_code text)
RETURNS public.groupes
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  g public.groupes;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Connexion requise';
  END IF;
  IF EXISTS (SELECT 1 FROM public.groupe_membres WHERE utilisateur_id = auth.uid()) THEN
    RAISE EXCEPTION 'Tu fais déjà partie d''un groupe Trusta';
  END IF;
  SELECT * INTO g FROM public.groupes WHERE code_invitation = upper(trim(p_code));
  IF g.id IS NULL THEN
    RAISE EXCEPTION 'Code d''invitation invalide';
  END IF;
  INSERT INTO public.groupe_membres (groupe_id, utilisateur_id, role)
  VALUES (g.id, auth.uid(), 'membre')
  ON CONFLICT (groupe_id, utilisateur_id) DO NOTHING;
  RETURN g;
END $$;

REVOKE EXECUTE ON FUNCTION public.creer_groupe(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.rejoindre_groupe_par_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.creer_groupe(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.rejoindre_groupe_par_code(text) TO authenticated;

-- ============================================================
-- 3. Policies groupes / groupe_membres
-- ============================================================
DROP POLICY IF EXISTS "Lecture du groupe par ses membres" ON public.groupes;
CREATE POLICY "Lecture du groupe par ses membres" ON public.groupes
  FOR SELECT TO authenticated
  USING (public.est_membre_groupe(id));

DROP POLICY IF EXISTS "Création de son groupe" ON public.groupes;
CREATE POLICY "Création de son groupe" ON public.groupes
  FOR INSERT TO authenticated
  WITH CHECK (createur_id = auth.uid());

DROP POLICY IF EXISTS "Modification par le créateur" ON public.groupes;
CREATE POLICY "Modification par le créateur" ON public.groupes
  FOR UPDATE TO authenticated
  USING (createur_id = auth.uid())
  WITH CHECK (createur_id = auth.uid());

DROP POLICY IF EXISTS "Suppression par le créateur" ON public.groupes;
CREATE POLICY "Suppression par le créateur" ON public.groupes
  FOR DELETE TO authenticated
  USING (createur_id = auth.uid());

DROP POLICY IF EXISTS "Lecture des membres du groupe" ON public.groupe_membres;
CREATE POLICY "Lecture des membres du groupe" ON public.groupe_membres
  FOR SELECT TO authenticated
  USING (public.est_membre_groupe(groupe_id));

-- Un membre peut rejoindre lui-même ; l'admin peut ajouter d'autres membres
DROP POLICY IF EXISTS "Rejoindre ou ajout par l'admin" ON public.groupe_membres;
CREATE POLICY "Rejoindre ou ajout par l'admin" ON public.groupe_membres
  FOR INSERT TO authenticated
  WITH CHECK (utilisateur_id = auth.uid() OR public.est_admin_groupe(groupe_id));

DROP POLICY IF EXISTS "Admin gère les rôles du groupe" ON public.groupe_membres;
CREATE POLICY "Admin gère les rôles du groupe" ON public.groupe_membres
  FOR UPDATE TO authenticated
  USING (public.est_admin_groupe(groupe_id))
  WITH CHECK (public.est_admin_groupe(groupe_id));

-- L'admin retire un membre ; chacun peut quitter le groupe de lui-même
DROP POLICY IF EXISTS "Retrait par l'admin ou départ volontaire" ON public.groupe_membres;
CREATE POLICY "Retrait par l'admin ou départ volontaire" ON public.groupe_membres
  FOR DELETE TO authenticated
  USING (public.est_admin_groupe(groupe_id) OR utilisateur_id = auth.uid());

-- ============================================================
-- 4. Chaque post / projet appartient à un groupe
-- ============================================================
ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS groupe_id uuid REFERENCES public.groupes(id) ON DELETE SET NULL;
ALTER TABLE public.projets
  ADD COLUMN IF NOT EXISTS groupe_id uuid REFERENCES public.groupes(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_posts_groupe   ON public.posts (groupe_id);
CREATE INDEX IF NOT EXISTS idx_projets_groupe ON public.projets (groupe_id);

-- Les posts/projets ne sont visibles que par les membres du groupe
-- (ou ceux publiés sans groupe, pour la compatibilité).
DROP POLICY IF EXISTS "Lecture publique des posts" ON public.posts;
CREATE POLICY "Lecture des posts du groupe" ON public.posts
  FOR SELECT TO authenticated
  USING (groupe_id IS NULL OR public.est_membre_groupe(groupe_id));

DROP POLICY IF EXISTS "Lecture publique des projets" ON public.projets;
CREATE POLICY "Lecture des projets du groupe" ON public.projets
  FOR SELECT TO authenticated
  USING (groupe_id IS NULL OR public.est_membre_groupe(groupe_id));
