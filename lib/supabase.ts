import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Client Supabase unique partagé par toute l'application.
 * Renvoie null tant que les variables d'environnement ne sont pas définies :
 * dans ce cas l'application tourne en mode démonstration locale (localStorage).
 *
 * Important : seule la clé publique (anon) est utilisée ici. Elle est
 * volontairement publique ; la sécurité est garantie par les politiques RLS
 * de Supabase (voir supabase/migrations/0003_securite_identite_roles.sql).
 * Ne jamais placer SUPABASE_SERVICE_ROLE_KEY côté client.
 */
export const clientSupabase: SupabaseClient | null = creerClientSupabase();

export function creerClientSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cleAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cleAnon) return null;
  return createClient(url, cleAnon);
}
