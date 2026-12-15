"use client";

import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";

/** Bandeaux globaux : mode démonstration, suspension, messages d'erreur. */
export function BandeauMessages() {
  const { erreur, reinitialiserErreur, modeDemo } = useTrusta();
  const { compteSuspendu, modeAuth } = useAuth();
  return (
    <>
      {modeAuth && compteSuspendu && (
        <div
          role="alert"
          className="bg-red-700 text-white text-xs sm:text-sm font-semibold text-center px-4 py-2"
        >
          Ton compte est suspendu par l&apos;administration : tu peux consulter la communauté,
          mais tu ne peux plus publier, cotiser ni écrire tant que ton compte n&apos;est pas
          réactivé.
        </div>
      )}
      {modeDemo && (
        <div className="bg-[#e9cf7a] text-[#062a1f] text-xs sm:text-sm font-semibold text-center px-4 py-2">
          Mode démonstration : Supabase n&apos;est pas configuré, les données restent locales à ton
          navigateur et ne sont pas partagées avec la communauté.
        </div>
      )}
      {erreur && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 bg-red-50 border-b border-red-200 text-red-800 text-sm px-4 py-2"
        >
          <span>{erreur}</span>
          <button
            onClick={reinitialiserErreur}
            aria-label="Fermer le message d'erreur"
            className="shrink-0 font-bold hover:underline"
          >
            ✕
          </button>
        </div>
      )}
    </>
  );
}
