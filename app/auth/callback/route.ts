import { NextResponse } from "next/server";
import { clientSupabase } from "@/lib/supabase";

/**
 * Callback Supabase Auth : confirmation d'e-mail (inscription) et
 * réinitialisation de mot de passe (?next=/nouveau-mot-de-passe).
 *
 * Sécurité : la destination `next` est strictement restreinte aux chemins
 * internes de l'application. Les URLs protocol-relatives (« //evil.com »)
 * et absolues externes (« https://… ») sont rejetées (anti open redirect).
 */
function cheminInterne(suivant: string | null): string {
  if (!suivant) return "/";
  if (!suivant.startsWith("/") || suivant.startsWith("//") || suivant.includes("://")) {
    return "/";
  }
  return suivant;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const suivant = cheminInterne(searchParams.get("next"));

  if (code && clientSupabase) {
    const { error } = await clientSupabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${suivant}`);
    }
  }
  return NextResponse.redirect(`${origin}/connexion`);
}
