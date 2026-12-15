"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { clientSupabase } from "@/lib/supabase";
import type { RoleMembre, StatutMembre } from "@/lib/types";

/**
 * Identité et permissions.
 *
 * L'identité provient exclusivement de Supabase Auth (auth.uid()) : jamais du
 * nom ni de l'e-mail. Les rôles sont lus en base (public.membres.role) via
 * l'UUID du compte — leur attribution ne peut se faire que par une opération
 * administrative côté serveur (SQL Editor / service_role, voir migration 0003).
 *
 * En mode démonstration (Supabase non configuré), toutes les permissions sont
 * ouvertes car tout reste dans le localStorage du navigateur.
 */
export interface Permissions {
  /** Publier un post, créer un projet, prendre un besoin, se porter volontaire. */
  publier: boolean;
  /** Modérer : résoudre/modérer les posts, gérer membres et règles. */
  moderer: boolean;
  /** Opérations financières : cotisations et tours de part. */
  gererFinances: boolean;
  /** Administration complète. */
  administrer: boolean;
}

const permissionsLocal: Permissions = {
  publier: true,
  moderer: true,
  gererFinances: true,
  administrer: true,
};

const permissionsInvite: Permissions = {
  publier: false,
  moderer: false,
  gererFinances: false,
  administrer: false,
};

function permissionsPour(role: RoleMembre | null): Permissions {
  if (!role) return permissionsInvite;
  return {
    publier: true,
    moderer: role === "moderateur" || role === "administrateur",
    gererFinances: role === "tresorier" || role === "administrateur",
    administrer: role === "administrateur",
  };
}

export interface FicheMembre {
  membreId: string;
  nom: string;
  role: RoleMembre;
  /** Suspension administrative (migration 0005/0007) : bloque les écritures. */
  statut?: StatutMembre;
}

interface ContexteAuth {
  /** true une fois la session initiale résolue (évite les flashs d'UI). */
  charge: boolean;
  session: Session | null;
  utilisateur: User | null;
  /** Fiche membre liée au compte Auth (rôle, id). */
  ficheMembre: FicheMembre | null;
  permissions: Permissions;
  /** Compte suspendu par l'administration : écritures bloquées. */
  compteSuspendu: boolean;
  /** Supabase est configuré : l'authentification est réelle. */
  modeAuth: boolean;
  inscription: (
    email: string,
    motDePasse: string,
    nom: string,
  ) => Promise<{ erreur?: string; confirmationRequise: boolean }>;
  connexion: (email: string, motDePasse: string) => Promise<{ erreur?: string }>;
  deconnexion: () => Promise<void>;
  demanderReinitialisation: (email: string) => Promise<{ erreur?: string }>;
  changerMotDePasse: (motDePasse: string) => Promise<{ erreur?: string }>;
}

const Ctx = createContext<ContexteAuth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [charge, setCharge] = useState(() => !clientSupabase);
  const [session, setSession] = useState<Session | null>(null);
  const [ficheMembre, setFicheMembre] = useState<FicheMembre | null>(null);

  const chargerFicheMembre = useCallback(async (utilisateur: User) => {
    if (!clientSupabase) return;
    const { data, error } = await clientSupabase
      .from("membres")
      .select("id, nom, role, statut")
      .eq("user_id", utilisateur.id)
      .maybeSingle();
    if (error) {
      console.error("TRUSTA · chargement du rôle impossible :", error.message);
      setFicheMembre(null);
      return;
    }
    if (data) {
      setFicheMembre({
        membreId: data.id,
        nom: data.nom,
        role: data.role as RoleMembre,
        statut: (data.statut as StatutMembre | null) ?? "actif",
      });
      return;
    }
    // Compte sans fiche membre (créé avant la migration 0003) : auto-adhésion
    // garantie comme simple membre, jamais avec un rôle privilégié.
    const nom =
      (utilisateur.user_metadata?.nom as string | undefined) ||
      utilisateur.email?.split("@")[0] ||
      "Membre TRUSTA";
    const { data: cree, error: errInsert } = await clientSupabase
      .from("membres")
      .insert({ nom, role: "membre", statut: "actif", user_id: utilisateur.id })
      .select("id, nom, role, statut")
      .single();
    if (errInsert) {
      console.error("TRUSTA · auto-adhésion impossible :", errInsert.message);
      setFicheMembre(null);
      return;
    }
    setFicheMembre({
      membreId: cree.id,
      nom: cree.nom,
      role: cree.role as RoleMembre,
      statut: (cree.statut as StatutMembre | null) ?? "actif",
    });
  }, []);

  useEffect(() => {
    if (!clientSupabase) return;
    let annule = false;
    clientSupabase.auth.getSession().then(async ({ data }) => {
      if (annule) return;
      setSession(data.session ?? null);
      if (data.session?.user) await chargerFicheMembre(data.session.user);
      if (!annule) setCharge(true);
    });
    const { data: ecoute } = clientSupabase.auth.onAuthStateChange((evenement, nouvelleSession) => {
      if (annule) return;
      setSession(nouvelleSession);
      if (evenement === "SIGNED_OUT") setFicheMembre(null);
      if (evenement === "SIGNED_IN" && nouvelleSession?.user) {
        void chargerFicheMembre(nouvelleSession.user);
      }
    });
    return () => {
      annule = true;
      ecoute.subscription.unsubscribe();
    };
  }, [chargerFicheMembre]);

  const inscription = useCallback<ContexteAuth["inscription"]>(async (email, motDePasse, nom) => {
    if (!clientSupabase) return { erreur: "Supabase n'est pas configuré.", confirmationRequise: false };
    const { data, error } = await clientSupabase.auth.signUp({
      email,
      password: motDePasse,
      options: {
        data: { nom },
        emailRedirectTo:
          typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
      },
    });
    if (error) return { erreur: error.message, confirmationRequise: false };
    return { confirmationRequise: !data.session };
  }, []);

  const connexion = useCallback<ContexteAuth["connexion"]>(async (email, motDePasse) => {
    if (!clientSupabase) return { erreur: "Supabase n'est pas configuré." };
    const { error } = await clientSupabase.auth.signInWithPassword({ email, password: motDePasse });
    if (error) return { erreur: error.message };
    return {};
  }, []);

  const deconnexion = useCallback(async () => {
    if (!clientSupabase) return;
    await clientSupabase.auth.signOut();
    setSession(null);
    setFicheMembre(null);
  }, []);

  const demanderReinitialisation = useCallback<ContexteAuth["demanderReinitialisation"]>(
    async (email) => {
      if (!clientSupabase) return { erreur: "Supabase n'est pas configuré." };
      const { error } = await clientSupabase.auth.resetPasswordForEmail(email, {
        redirectTo:
          typeof window !== "undefined"
            ? `${window.location.origin}/auth/callback?next=/nouveau-mot-de-passe`
            : undefined,
      });
      if (error) return { erreur: error.message };
      return {};
    },
    [],
  );

  const changerMotDePasse = useCallback<ContexteAuth["changerMotDePasse"]>(async (motDePasse) => {
    if (!clientSupabase) return { erreur: "Supabase n'est pas configuré." };
    const { error } = await clientSupabase.auth.updateUser({ password: motDePasse });
    if (error) return { erreur: error.message };
    return {};
  }, []);

  const modeAuth = Boolean(clientSupabase);

  // Un compte suspendu perd toutes les permissions côté interface.
  // (Le serveur l'applique aussi : migration 0007, est_membre_actif.)
  const compteSuspendu = ficheMembre?.statut === "suspendu";
  const permissions = !modeAuth
    ? permissionsLocal
    : compteSuspendu
      ? permissionsInvite
      : permissionsPour(ficheMembre?.role ?? null);

  return (
    <Ctx.Provider
      value={{
        charge,
        session,
        utilisateur: session?.user ?? null,
        ficheMembre,
        permissions,
        compteSuspendu,
        modeAuth,
        inscription,
        connexion,
        deconnexion,
        demanderReinitialisation,
        changerMotDePasse,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
}
