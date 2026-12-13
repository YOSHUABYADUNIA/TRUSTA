"use client";

import { useEffect, useState } from "react";
import { clientSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";
import {
  libellesRoleMembre,
  libellesStatutMembre,
  libellesStatutSignalement,
  libellesTypeSignalement,
  type RoleMembre,
  type StatutSignalement,
} from "@/lib/types";

interface EntreeJournal {
  id: string;
  action: string;
  table_cible: string;
  details: Record<string, unknown>;
  created_at: string;
}

const libellesAction: Record<string, string> = {
  INSERT: "Création",
  UPDATE: "Modification",
  DELETE: "Suppression",
  CHANGEMENT_ROLE: "Changement de rôle",
  SUSPENSION: "Suspension",
  REACTIVATION: "Réactivation",
  SIGNALEMENT_TRAITE: "Signalement traité",
  SIGNALEMENT_REJETE: "Signalement rejeté",
};

const couleursSignalement: Record<StatutSignalement, string> = {
  ouvert: "bg-amber-100 text-amber-800 border border-amber-300",
  traite: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  rejete: "bg-gray-100 text-gray-700 border border-gray-300",
};

export default function AdministrationPage() {
  const { utilisateur, permissions, modeAuth } = useAuth();
  const {
    membres,
    signalements,
    pret,
    enCours,
    modeDemo,
    changerRoleMembre,
    changerStatutMembre,
    traiterSignalement,
  } = useTrusta();

  const chargement = !pret && !modeDemo;
  // Journal d'audit : lecture côté client (la RLS ne renvoie les lignes
  // qu'aux administrateurs ; les autres voient une liste vide).
  const [journal, setJournal] = useState<EntreeJournal[] | null>(
    // modeDemo est calculé de façon synchrone : [] évite un setState dans l'effet.
    modeDemo ? [] : null,
  );

  useEffect(() => {
    if (!clientSupabase || !permissions.administrer) return;
    let annule = false;
    (async () => {
      const { data, error } = await clientSupabase!
        .from("journal_audit")
        .select("id, action, table_cible, details, created_at")
        .order("created_at", { ascending: false })
        .limit(20);
      if (annule) return;
      if (error) {
        console.error("TRUSTA · journal d'audit :", error.message);
        return;
      }
      setJournal((data as EntreeJournal[]) ?? []);
    })();
    return () => {
      annule = true;
    };
  }, [permissions.administrer, modeDemo]);

  if (chargement) {
    return <p className="text-sm text-[#1c2b25]/60">Chargement de l&apos;espace d&apos;administration…</p>;
  }

  if (!permissions.moderer) {
    return (
      <div className="carte">
        <h1 className="text-2xl font-bold text-[#0b3d2e]">Administration</h1>
        <p className="mt-3 text-sm text-[#1c2b25]/70">
          Cet espace est réservé à la modération et à l&apos;administration de la communauté.
          {modeAuth && !utilisateur && " Connecte-toi avec un compte autorisé."}
        </p>
      </div>
    );
  }

  const signalementsOuverts = signalements.filter((s) => s.statut === "ouvert");
  const signalementsClos = signalements.filter((s) => s.statut !== "ouvert");

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold text-[#0b3d2e]">Administration</h1>
        <p className="text-sm text-[#1c2b25]/60 mt-1">
          Chaque action est contrôlée côté serveur et inscrite au journal d&apos;audit.
        </p>
      </header>

      {/* ---------------- Signalements (modération) ---------------- */}
      <section className="space-y-3">
        <h2 className="text-xl font-bold text-[#0b3d2e]">
          Signalements{" "}
          <span className="badge bg-[#0b3d2e] text-[#e9cf7a]">
            {signalementsOuverts.length} ouvert{signalementsOuverts.length > 1 ? "s" : ""}
          </span>
        </h2>

        {signalementsOuverts.length === 0 && (
          <p className="text-sm text-[#1c2b25]/60">
            Aucun signalement en attente. La communauté veille, tout est calme.
          </p>
        )}

        <div className="space-y-3">
          {signalementsOuverts.map((s) => (
            <article key={s.id} className="carte">
              <div className="flex flex-wrap items-center gap-2">
                <span className="badge bg-[#135641] text-[#faf6ec]">
                  {libellesTypeSignalement[s.type]}
                </span>
                <span className="text-xs text-[#1c2b25]/60">
                  par {s.signaleur} · {s.date}
                </span>
              </div>
              <p className="mt-2 text-sm text-[#1c2b25]">{s.motif}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="btn-vert !py-1.5 !text-xs"
                  disabled={enCours}
                  onClick={() => traiterSignalement(s.id, "traite")}
                >
                  Marquer traité
                </button>
                <button
                  className="btn-contour !py-1.5 !text-xs"
                  disabled={enCours}
                  onClick={() => traiterSignalement(s.id, "rejete")}
                >
                  Rejeter
                </button>
              </div>
            </article>
          ))}
        </div>

        {signalementsClos.length > 0 && (
          <details className="carte">
            <summary className="cursor-pointer text-sm font-semibold text-[#0b3d2e]">
              Signalements clos ({signalementsClos.length})
            </summary>
            <ul className="mt-3 space-y-2">
              {signalementsClos.map((s) => (
                <li key={s.id} className="text-xs text-[#1c2b25]/70 border-t border-[#f1e9d6] pt-2">
                  <span className={`badge ${couleursSignalement[s.statut]}`}>
                    {libellesStatutSignalement[s.statut]}
                  </span>{" "}
                  {libellesTypeSignalement[s.type]} · {s.motif.slice(0, 80)}
                  {s.motif.length > 80 ? "…" : ""}
                  {s.traitePar && ` · par ${s.traitePar}`}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {/* ---------------- Membres, rôles et suspension (administrateur) ---------------- */}
      {permissions.administrer && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-[#0b3d2e]">Membres, rôles et comptes</h2>
          <p className="text-xs text-[#1c2b25]/60">
            Les rôles privilégiés et les suspensions sont validés côté serveur (RPC) et
            journalisés. Tu ne peux pas modifier ton propre rôle ni ton propre statut.
          </p>
          <div className="carte overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#e6dcc2] bg-[#faf6ec] text-left text-xs uppercase tracking-wide text-[#1c2b25]/60">
                  <th className="px-4 py-3">Membre</th>
                  <th className="px-4 py-3">Rôle</th>
                  <th className="px-4 py-3">Compte</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {membres.map((m) => {
                  const estSoi = Boolean(m.userId && utilisateur && m.userId === utilisateur.id);
                  return (
                    <tr key={m.id} className="border-b border-[#f1e9d6] last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#1c2b25]">{m.nom}</p>
                        <p className="text-xs text-[#1c2b25]/60">{m.quartier ?? "—"}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          className="champ !w-auto !py-1.5 !text-xs"
                          value={m.role}
                          disabled={estSoi || enCours}
                          aria-label={`Rôle de ${m.nom}`}
                          onChange={(ev) => changerRoleMembre(m.id, ev.target.value as RoleMembre)}
                        >
                          {Object.entries(libellesRoleMembre).map(([valeur, libelle]) => (
                            <option key={valeur} value={valeur}>
                              {libelle}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`badge ${
                            (m.statut ?? "actif") === "actif"
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : "bg-red-100 text-red-800 border border-red-300"
                          }`}
                        >
                          {libellesStatutMembre[m.statut ?? "actif"]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          className="btn-contour !py-1.5 !text-xs"
                          disabled={estSoi || enCours}
                          onClick={() =>
                            changerStatutMembre(
                              m.id,
                              (m.statut ?? "actif") === "actif" ? "suspendu" : "actif",
                            )
                          }
                        >
                          {(m.statut ?? "actif") === "actif" ? "Suspendre" : "Réactiver"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ---------------- Journal d'audit (administrateur) ---------------- */}
      {permissions.administrer && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-[#0b3d2e]">Journal d&apos;audit</h2>
          {journal === null ? (
            <p className="text-sm text-[#1c2b25]/60">Journal indisponible.</p>
          ) : journal.length === 0 ? (
            <p className="text-sm text-[#1c2b25]/60">
              Aucune entrée (ou accès administrateur requis pour la lecture).
            </p>
          ) : (
            <ul className="carte divide-y divide-[#f1e9d6] p-0">
              {journal.map((e) => (
                <li key={e.id} className="px-4 py-3 text-sm">
                  <span className="font-semibold text-[#0b3d2e]">
                    {libellesAction[e.action] ?? e.action}
                  </span>{" "}
                  <span className="text-[#1c2b25]/60">
                    · {e.table_cible} ·{" "}
                    {new Date(e.created_at).toLocaleString("fr-FR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                  <p className="text-xs text-[#1c2b25]/60 mt-0.5 break-all">
                    {JSON.stringify(e.details)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {modeDemo && (
            <p className="text-xs text-[#1c2b25]/60">
              Mode démonstration : le journal reflète les opérations locales de cette session.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
