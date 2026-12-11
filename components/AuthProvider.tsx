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
import { creerClientSupabase } from "@/lib/supabase";
import type { Groupe, Membre, Profil } from "@/lib/types";

const supabase = creerClientSupabase();

const profilVide: Profil = { nom: "", quartier: "", telephone: "", competences: "", bio: "", photoUrl: "" };

export interface ResultatAuth {
  erreur?: string;
  message?: string;
}

interface ContexteAuth {
  pret: boolean;
  utilisateur: User | null;
  profil: Profil;
  monRole: Membre["role"] | null;
  inscription: (email: string, motDePasse: string, nom: string) => Promise<ResultatAuth>;
  connexion: (email: string, motDePasse: string) => Promise<ResultatAuth>;
  deconnexion: () => Promise<void>;
  majProfil: (profil: Profil) => Promise<ResultatAuth>;
  changerPhoto: (fichier: File | null, urlManuelle?: string) => Promise<ResultatAuth>;
  monGroupe: Groupe | null;
  creerMonGroupe: (nom: string) => Promise<ResultatAuth>;
  rejoindreGroupe: (code: string) => Promise<ResultatAuth>;
  quitterGroupe: () => Promise<void>;
  ajouterMembreGroupe: (profilId: string) => Promise<ResultatAuth>;
  supprimerProfil: () => Promise<ResultatAuth>;
}

const Ctx = createContext<ContexteAuth | null>(null);

function traduireErreur(message: string): string {
  if (message.includes("Invalid login credentials")) return "Email ou mot de passe incorrect.";
  if (message.includes("User already registered")) return "Un compte existe déjà avec cet email.";
  if (message.toLowerCase().includes("password"))
    return "Le mot de passe doit contenir au moins 6 caractères.";
  if (message.toLowerCase().includes("email"))
    return "Adresse email invalide.";
  return message;
}

async function chargerOuCreerProfil(
  utilisateur: User,
): Promise<{ profil: Profil; role: Membre["role"] | null }> {
  const { data } = await supabase!
    .from("profils")
    .select("nom, quartier, telephone, competences, bio, photo_url")
    .eq("id", utilisateur.id)
    .maybeSingle();

  const profil: Profil = data
    ? {
        nom: data.nom ?? "",
        quartier: data.quartier ?? "",
        telephone: data.telephone ?? "",
        competences: data.competences ?? "",
        bio: data.bio ?? "",
        photoUrl: data.photo_url ?? "",
      }
    : await creerProfil(utilisateur);

  let { data: membre } = await supabase!
    .from("membres")
    .select("role")
    .eq("nom", profil.nom)
    .maybeSingle();

  // Compte sans ligne membre (ex. créée avant un échec d'inscription) : on
  // inscrit automatiquement le membre pour qu'il apparaisse dans la Communauté.
  if (!membre) {
    await supabase!
      .from("membres")
      .insert({ nom: profil.nom, role: "membre" });
    membre = { role: "membre" as Membre["role"] };
  }

  return { profil, role: membre.role };
}

async function creerProfil(utilisateur: User): Promise<Profil> {
  const nom =
    (utilisateur.user_metadata?.full_name as string | undefined) ||
    (utilisateur.user_metadata?.name as string | undefined) ||
    (utilisateur.user_metadata?.nom as string | undefined) ||
    utilisateur.email?.split("@")[0] ||
    "Membre TRUSTA";
  const profil: Profil = { ...profilVide, nom };
  await supabase!
    .from("profils")
    .upsert({
      id: utilisateur.id,
      nom,
      quartier: null,
      telephone: null,
      competences: null,
      bio: null,
    });
  return profil;
}

async function chargerGroupe(utilisateur: User): Promise<Groupe | null> {
  const { data } = await supabase!
    .from("groupe_membres")
    .select("groupes(id, nom, code_invitation, createur_id)")
    .eq("utilisateur_id", utilisateur.id)
    .maybeSingle();
  const g =
    (data as unknown as {
      groupes: { id: string; nom: string; code_invitation: string; createur_id: string } | null;
    } | null)?.groupes ?? null;
  return g
    ? { id: g.id, nom: g.nom, codeInvitation: g.code_invitation, createurId: g.createur_id }
    : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [pret, setPret] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profil, setProfil] = useState<Profil>(profilVide);
  const [monRole, setMonRole] = useState<Membre["role"] | null>(null);
  const [monGroupe, setMonGroupe] = useState<Groupe | null>(null);

  const utilisateur = session?.user ?? null;

  useEffect(() => {
    if (!supabase) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPret(true);
      return;
    }
    let annule = false;
    (async () => {
      const { data } = await supabase!.auth.getSession();
      const sessionInitiale = data.session;
      if (annule) return;
      setSession(sessionInitiale);
      if (sessionInitiale?.user) {
        const { profil: p, role } = await chargerOuCreerProfil(sessionInitiale.user);
        const groupe = await chargerGroupe(sessionInitiale.user);
        if (annule) return;
        setProfil(p);
        setMonRole(role);
        setMonGroupe(groupe);
      }
      setPret(true);
    })();

    const { data: abonnement } = supabase!.auth.onAuthStateChange((_evt, nouvelleSession) => {
      setSession(nouvelleSession);
      if (nouvelleSession?.user) {
        (async () => {
          const { profil: p, role } = await chargerOuCreerProfil(nouvelleSession.user);
          const groupe = await chargerGroupe(nouvelleSession.user);
          setProfil(p);
          setMonRole(role);
          setMonGroupe(groupe);
        })();
      } else {
        setProfil(profilVide);
        setMonRole(null);
        setMonGroupe(null);
      }
    });

    return () => {
      annule = true;
      abonnement.subscription.unsubscribe();
    };
  }, []);

  const inscription = useCallback<ContexteAuth["inscription"]>(async (email, motDePasse, nom) => {
    if (!supabase) return { erreur: "Supabase n'est pas configuré." };
    const { data, error } = await supabase.auth.signUp({
      email,
      password: motDePasse,
      options: { data: { nom } },
    });
    if (error) return { erreur: traduireErreur(error.message) };
    if (!data.session) {
      return {
        message:
          "Compte créé ! Vérifie ta boîte mail pour confirmer ton adresse, puis connecte-toi.",
      };
    }
    const { error: errProfil } = await supabase
      .from("profils")
      .upsert({
        id: data.user!.id,
        nom: nom.trim(),
        quartier: null,
        telephone: null,
        competences: null,
        bio: null,
      });
    if (errProfil) return { erreur: errProfil.message };
    const { error: errMembre } = await supabase
      .from("membres")
      .insert({ nom: nom.trim(), role: "membre" });
    if (errMembre) return { erreur: errMembre.message };
    setMonRole("membre");
    return {};
  }, []);

  const connexion = useCallback<ContexteAuth["connexion"]>(async (email, motDePasse) => {
    if (!supabase) return { erreur: "Supabase n'est pas configuré." };
    const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
    if (error) return { erreur: traduireErreur(error.message) };
    return {};
  }, []);

  const deconnexion = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const majProfil = useCallback<ContexteAuth["majProfil"]>(async (nouveauProfil) => {
    if (!supabase || !session?.user) return { erreur: "Connexion requise." };
    const { error } = await supabase.from("profils").upsert({
      id: session.user.id,
      nom: nouveauProfil.nom.trim(),
      quartier: nouveauProfil.quartier.trim() || null,
      telephone: nouveauProfil.telephone.trim() || null,
      competences: nouveauProfil.competences.trim() || null,
      bio: nouveauProfil.bio.trim() || null,
      photo_url: nouveauProfil.photoUrl?.trim() || null,
    });
    if (error) return { erreur: error.message };
    // Renommage : on met à jour la ligne membre liée pour ne pas perdre le rôle.
    if (profil.nom && profil.nom !== nouveauProfil.nom.trim()) {
      await supabase
        .from("membres")
        .update({ nom: nouveauProfil.nom.trim() })
        .eq("nom", profil.nom);
    }
    setProfil(nouveauProfil);
    const { data: membre } = await supabase
      .from("membres")
      .select("role")
      .eq("nom", nouveauProfil.nom.trim())
      .maybeSingle();
    setMonRole((membre?.role as Membre["role"] | undefined) ?? null);
    return {};
  }, [session, profil.nom]);

  const changerPhoto = useCallback<ContexteAuth["changerPhoto"]>(
    async (fichier, urlManuelle) => {
      if (!supabase || !session?.user) return { erreur: "Connexion requise." };

      let url = urlManuelle?.trim() ?? "";

      if (fichier) {
        const extension = fichier.name.split(".").pop()?.toLowerCase() || "jpg";
        const chemin = `${session.user.id}/avatar.${extension}`;
        const { error: errEnvoi } = await supabase.storage
          .from("avatars")
          .upload(chemin, fichier, { upsert: true, cacheControl: "3600" });
        if (errEnvoi) {
          return {
            erreur:
              'Envoi impossible. Vérifie que le bucket "avatars" existe (migration 0006). Tu peux aussi coller une URL d\'image.',
          };
        }
        const { data: publique } = supabase.storage.from("avatars").getPublicUrl(chemin);
        url = publique.publicUrl;
      }

      if (!url) return { erreur: "Choisis une photo ou colle une URL d'image." };

      const { error } = await supabase
        .from("profils")
        .update({ photo_url: url })
        .eq("id", session.user.id);
      if (error) return { erreur: error.message };
      setProfil((precedent) => ({ ...precedent, photoUrl: url }));
      return {};
    },
    [session],
  );

  const creerMonGroupe = useCallback<ContexteAuth["creerMonGroupe"]>(
    async (nom) => {
      if (!supabase || !session?.user) return { erreur: "Connexion requise." };
      if (!nom.trim() || nom.trim().length < 2) {
        return { erreur: "Le nom du groupe doit contenir au moins 2 caractères." };
      }
      const { data, error } = await supabase.rpc("creer_groupe", { p_nom: nom.trim() });
      if (error) return { erreur: traduireErreur(error.message) };
      const g = data as { id: string; nom: string; code_invitation: string; createur_id: string };
      setMonGroupe({ id: g.id, nom: g.nom, codeInvitation: g.code_invitation, createurId: g.createur_id });
      return {};
    },
    [session],
  );

  const rejoindreGroupe = useCallback<ContexteAuth["rejoindreGroupe"]>(
    async (code) => {
      if (!supabase || !session?.user) return { erreur: "Connexion requise." };
      if (!code.trim()) return { erreur: "Entre le code d'invitation que tu as reçu." };
      const { data, error } = await supabase.rpc("rejoindre_groupe_par_code", { p_code: code.trim() });
      if (error) return { erreur: traduireErreur(error.message) };
      const g = data as { id: string; nom: string; code_invitation: string; createur_id: string };
      setMonGroupe({ id: g.id, nom: g.nom, codeInvitation: g.code_invitation, createurId: g.createur_id });
      return {};
    },
    [session],
  );

  const quitterGroupe = useCallback(async () => {
    if (!supabase || !session?.user || !monGroupe) return;
    await supabase
      .from("groupe_membres")
      .delete()
      .eq("groupe_id", monGroupe.id)
      .eq("utilisateur_id", session.user.id);
    setMonGroupe(null);
  }, [session, monGroupe]);

  const ajouterMembreGroupe = useCallback<ContexteAuth["ajouterMembreGroupe"]>(
    async (profilId) => {
      if (!supabase || !monGroupe) return { erreur: "Crée ou rejoins d'abord un groupe." };
      const { error } = await supabase
        .from("groupe_membres")
        .insert({ groupe_id: monGroupe.id, utilisateur_id: profilId, role: "membre" });
      if (error) return { erreur: traduireErreur(error.message) };
      return {};
    },
    [monGroupe],
  );

  const supprimerProfil = useCallback<ContexteAuth["supprimerProfil"]>(async () => {
    if (!supabase || !session?.user) return { erreur: "Connexion requise." };
    const { error: errMembre } = await supabase
      .from("membres")
      .delete()
      .eq("nom", profil.nom);
    if (errMembre) return { erreur: errMembre.message };
    const { error } = await supabase.from("profils").delete().eq("id", session.user.id);
    if (error) return { erreur: error.message };
    await supabase.auth.signOut();
    return {};
  }, [session, profil]);

  return (
    <Ctx.Provider
      value={{
        pret,
        utilisateur,
        profil,
        monRole,
        inscription,
        connexion,
        deconnexion,
        majProfil,
        changerPhoto,
        monGroupe,
        creerMonGroupe,
        rejoindreGroupe,
        quitterGroupe,
        ajouterMembreGroupe,
        supprimerProfil,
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
