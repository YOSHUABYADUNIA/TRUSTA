"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { creerClientSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import type { MembreGroupe } from "@/lib/types";

function initials(nom: string) {
  return nom.trim().charAt(0).toUpperCase() || "?";
}

export default function GroupePage() {
  const { utilisateur, pret, monGroupe, creerMonGroupe, rejoindreGroupe, quitterGroupe, ajouterMembreGroupe } =
    useAuth();
  const [nomGroupe, setNomGroupe] = useState("");
  const [code, setCode] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const [membres, setMembres] = useState<MembreGroupe[]>([]);
  const [disponibles, setDisponibles] = useState<{ id: string; nom: string }[]>([]);
  const [aAjouter, setAAjouter] = useState("");
  const [copie, setCopie] = useState(false);
  const [chargement, setChargement] = useState(false);

  const estAdmin = monGroupe?.createurId === utilisateur?.id;

  const chargerMembres = useCallback(async () => {
    const supabase = creerClientSupabase();
    if (!supabase || !monGroupe) return;
    setChargement(true);
    const { data } = await supabase
      .from("groupe_membres")
      .select("utilisateur_id, role, profils(nom, photo_url)")
      .eq("groupe_id", monGroupe.id);
    const lignes = (data ?? []) as unknown as {
      utilisateur_id: string;
      role: string;
      profils: { nom: string | null; photo_url: string | null } | null;
    }[];
    const liste: MembreGroupe[] = lignes.map(
      (m: { utilisateur_id: string; role: string; profils: { nom: string | null; photo_url: string | null } | null }) => ({
        utilisateurId: m.utilisateur_id,
        nom: m.profils?.nom ?? "Membre",
        photoUrl: m.profils?.photo_url ?? "",
        role: m.role === "admin" ? "admin" : "membre",
      }),
    );
    setMembres(liste);
    const { data: profils } = await supabase.from("profils").select("id, nom");
    const ids = new Set(liste.map((m) => m.utilisateurId));
    setDisponibles(
      (profils ?? [])
        .filter((p: { id: string; nom: string | null }) => !ids.has(p.id))
        .map((p: { id: string; nom: string | null }) => ({ id: p.id, nom: p.nom ?? "Membre" })),
    );
    setChargement(false);
  }, [monGroupe]);

  useEffect(() => {
    if (monGroupe) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      chargerMembres();
    }
  }, [monGroupe, chargerMembres]);

  const ajouter = async () => {
    if (!aAjouter) return;
    setEnCours(true);
    setErreur("");
    const resultat = await ajouterMembreGroupe(aAjouter);
    setEnCours(false);
    if (resultat.erreur) setErreur(resultat.erreur);
    else {
      setAAjouter("");
      chargerMembres();
    }
  };

  const retirer = async (utilisateurId: string) => {
    const supabase = creerClientSupabase();
    if (!supabase || !monGroupe) return;
    await supabase
      .from("groupe_membres")
      .delete()
      .eq("groupe_id", monGroupe.id)
      .eq("utilisateur_id", utilisateurId);
    chargerMembres();
  };

  const supprimerGroupe = async () => {
    const supabase = creerClientSupabase();
    if (!supabase || !monGroupe) return;
    await supabase.from("groupes").delete().eq("id", monGroupe.id);
    window.location.reload();
  };

  const copierCode = async () => {
    if (!monGroupe) return;
    try {
      await navigator.clipboard.writeText(monGroupe.codeInvitation);
      setCopie(true);
      setTimeout(() => setCopie(false), 2000);
    } catch {
      setCopie(false);
    }
  };

  const proposerAjout = useMemo(
    () => disponibles.filter((d) => d.id !== utilisateur?.id),
    [disponibles, utilisateur],
  );

  if (!pret) {
    return <p className="text-sm text-[#1c2b25]/60">Chargement…</p>;
  }

  if (!utilisateur) {
    return (
      <div className="max-w-md mx-auto carte text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0b3d2e]">Connexion requise</h1>
        <p className="text-sm text-[#1c2b25]/70">
          Connecte-toi pour créer ton groupe Trusta ou rejoindre celui qui t&apos;a invité.
        </p>
        <Link href="/connexion" className="btn-or">Se connecter / S&apos;inscrire</Link>
      </div>
    );
  }

  // ─── Pas encore de groupe : les deux propositions ───
  if (!monGroupe) {
    return (
      <div className="space-y-6">
        <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
          <h1 className="text-3xl font-black">
            Bienvenue dans la <span className="text-[#d4af37]">famille</span> !
          </h1>
          <p className="mt-2 text-[#faf6ec]/85 max-w-2xl text-sm">
            Un compte TRUSTA vit au sein d&apos;un groupe. Choisis : tu as reçu un code
            d&apos;invitation ou tu crées ton propre Trusta.
          </p>
        </section>

        <div className="grid md:grid-cols-2 gap-6">
          <form
            className="carte space-y-4 flex flex-col"
            onSubmit={async (e) => {
              e.preventDefault();
              setEnCours(true);
              setErreur("");
              const resultat = await creerMonGroupe(nomGroupe);
              setEnCours(false);
              if (resultat.erreur) setErreur(resultat.erreur);
            }}
          >
            <h2 className="text-xl font-bold text-[#0b3d2e]">🌱 Créer mon Trusta</h2>
            <p className="text-sm text-[#1c2b25]/70">
              Tu deviens l&apos;administrateur de ton groupe : tu pourras y ajouter des membres et
              partager un code d&apos;invitation.
            </p>
            <input
              className="champ"
              value={nomGroupe}
              onChange={(e) => setNomGroupe(e.target.value)}
              placeholder="Nom du groupe (ex : Quartier Ngor)"
              minLength={2}
              maxLength={60}
              required
            />
            <button type="submit" className="btn-or w-full" disabled={enCours}>
              {enCours ? "Création…" : "Créer mon groupe"}
            </button>
          </form>

          <form
            className="carte space-y-4 flex flex-col"
            onSubmit={async (e) => {
              e.preventDefault();
              setEnCours(true);
              setErreur("");
              const resultat = await rejoindreGroupe(code);
              setEnCours(false);
              if (resultat.erreur) setErreur(resultat.erreur);
            }}
          >
            <h2 className="text-xl font-bold text-[#0b3d2e]">🤝 Rejoindre un groupe</h2>
            <p className="text-sm text-[#1c2b25]/70">
              Un membre t&apos;a invité ? Entre le code d&apos;invitation qu&apos;il t&apos;a
              partagé pour rejoindre son Trusta.
            </p>
            <input
              className="champ font-mono tracking-widest uppercase"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Code (ex : A3F9C2)"
              maxLength={6}
              required
            />
            <button type="submit" className="btn-vert w-full" disabled={enCours}>
              {enCours ? "Connexion…" : "Rejoindre avec le code"}
            </button>
          </form>
        </div>

        {erreur && <p className="text-sm font-semibold text-red-700 text-center">{erreur}</p>}
      </div>
    );
  }

  // ─── Groupe existant ───
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-black">
              {monGroupe.nom} <span className="text-[#d4af37]">·</span>{" "}
              <span className="text-base font-semibold text-[#faf6ec]/70">
                {estAdmin ? "ton Trusta (admin)" : "ton Trusta"}
              </span>
            </h1>
            <p className="mt-2 text-[#faf6ec]/85 text-sm">
              Ta parole vaut de l&apos;or : invite les tiens et faites grandir le groupe.
            </p>
          </div>
          <button type="button" className="btn-contour" onClick={() => chargerMembres()}>
            ↻ Actualiser
          </button>
        </div>
      </section>

      <section className="carte flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-[#1c2b25]/60 font-semibold">
            Code d&apos;invitation
          </p>
          <p className="text-2xl font-mono font-black tracking-[0.3em] text-[#0b3d2e]">
            {monGroupe.codeInvitation}
          </p>
        </div>
        <button type="button" className="btn-or" onClick={copierCode}>
          {copie ? "✓ Copié !" : "Copier le code"}
        </button>
      </section>

      {estAdmin && (
        <section className="carte space-y-3">
          <h2 className="font-bold text-[#0b3d2e]">Ajouter un membre</h2>
          {proposerAjout.length === 0 ? (
            <p className="text-sm text-[#1c2b25]/60">
              Aucun autre membre TRUSTA disponible. Partage plutôt ton code d&apos;invitation !
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              <select
                className="champ flex-1 min-w-[200px]"
                value={aAjouter}
                onChange={(e) => setAAjouter(e.target.value)}
              >
                <option value="">Choisir un membre…</option>
                {proposerAjout.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nom}
                  </option>
                ))}
              </select>
              <button type="button" className="btn-vert" onClick={ajouter} disabled={enCours || !aAjouter}>
                Ajouter au groupe
              </button>
            </div>
          )}
          {erreur && <p className="text-sm font-semibold text-red-700">{erreur}</p>}
        </section>
      )}

      <section className="carte space-y-3">
        <h2 className="font-bold text-[#0b3d2e]">
          Membres du groupe ({membres.length}) {chargement && <span className="text-xs font-normal">chargement…</span>}
        </h2>
        <ul className="divide-y divide-[#e4dcc2]">
          {membres.map((m) => (
            <li key={m.utilisateurId} className="flex items-center gap-3 py-2">
              {m.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.photoUrl} alt="" className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <span className="grid place-items-center w-9 h-9 rounded-full bg-[#0b3d2e] text-[#d4af37] text-sm font-black">
                  {initials(m.nom)}
                </span>
              )}
              <span className="flex-1 font-semibold text-[#1c2b25]">{m.nom}</span>
              {m.role === "admin" && (
                <span className="badge bg-[#d4af37] text-[#062a1f]">Admin</span>
              )}
              {estAdmin && m.utilisateurId !== utilisateur.id && (
                <button
                  type="button"
                  className="text-xs font-semibold text-red-700 hover:underline"
                  onClick={() => retirer(m.utilisateurId)}
                >
                  Retirer
                </button>
              )}
            </li>
          ))}
        </ul>
        <div className="pt-2">
          {estAdmin ? (
            <button
              type="button"
              className="text-sm font-semibold text-red-700 hover:underline"
              onClick={supprimerGroupe}
            >
              Supprimer le groupe
            </button>
          ) : (
            <button
              type="button"
              className="text-sm font-semibold text-red-700 hover:underline"
              onClick={() => quitterGroupe()}
            >
              Quitter le groupe
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
