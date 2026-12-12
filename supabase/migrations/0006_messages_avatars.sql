-- 0006 — Messagerie entre membres + photo de profil
-- À exécuter dans le SQL Editor Supabase (après 0001 → 0005).

-- ============================================================
-- 1. Photo de profil : colonne photo_url sur profils
-- ============================================================
ALTER TABLE public.profils
  ADD COLUMN IF NOT EXISTS photo_url text;

-- ============================================================
-- 2. Table messages (échanges privés entre membres connectés)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expediteur_id   uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  destinataire_id uuid NOT NULL REFERENCES public.profils(id) ON DELETE CASCADE,
  contenu         text NOT NULL CHECK (char_length(trim(contenu)) BETWEEN 1 AND 2000),
  lu              boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_expediteur   ON public.messages (expediteur_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_destinataire ON public.messages (destinataire_id, created_at DESC);

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

-- Lecture : uniquement ses propres messages (envoyés ou reçus)
DROP POLICY IF EXISTS "messages_lecture_soimeme" ON public.messages;
CREATE POLICY "messages_lecture_soimeme" ON public.messages
  FOR SELECT TO authenticated
  USING (expediteur_id = auth.uid() OR destinataire_id = auth.uid());

-- Envoi : on ne peut écrire qu'en son nom
DROP POLICY IF EXISTS "messages_envoi_soimeme" ON public.messages;
CREATE POLICY "messages_envoi_soimeme" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (expediteur_id = auth.uid());

-- Marquer comme lu : uniquement le destinataire
DROP POLICY IF EXISTS "messages_marquer_lu" ON public.messages;
CREATE POLICY "messages_marquer_lu" ON public.messages
  FOR UPDATE TO authenticated
  USING (destinataire_id = auth.uid())
  WITH CHECK (destinataire_id = auth.uid());

DROP POLICY IF EXISTS "messages_supprimer_soimeme" ON public.messages;
CREATE POLICY "messages_supprimer_soimeme" ON public.messages
  FOR DELETE TO authenticated
  USING (expediteur_id = auth.uid() OR destinataire_id = auth.uid());

-- ============================================================
-- 3. Bucket Storage "avatars" public + policies par utilisateur
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Chacun gère uniquement ses fichiers : avatars/<son user id>/...
DROP POLICY IF EXISTS "avatars_lecture_publique" ON storage.objects;
CREATE POLICY "avatars_lecture_publique" ON storage.objects
  FOR SELECT TO public
  USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_ecriture_soimeme" ON storage.objects;
CREATE POLICY "avatars_ecriture_soimeme" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_maj_soimeme" ON storage.objects;
CREATE POLICY "avatars_maj_soimeme" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "avatars_suppression_soimeme" ON storage.objects;
CREATE POLICY "avatars_suppression_soimeme" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
