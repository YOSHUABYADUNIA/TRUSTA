import { createClient } from "@supabase/supabase-js";

export function creerClientSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cleAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cleAnon) return null;
  return createClient(url, cleAnon);
}
