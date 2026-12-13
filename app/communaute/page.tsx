"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";
import { exporterCSV } from "@/lib/export";
import {
  libellesStatutPaiement,
  type Membre,
  type StatutPaiement,
} from "@/lib/types";

const libellesRole: Record<Membre["role"], string> = {
  membre: "Membre",
  moderateur: "Modérateur",
  tresorier: "Trésorier",
  administrateur: "Administrateur",
};

function NotePermission({ texte }: { texte: string }) {
  return (
    <p className="text-xs font-semibold text-[#1c2b25]/60 mt-2">🔒 {texte}</p>
  );
}

const couleursStatut: Record<StatutPaiement, string> = {
  attendu: "bg-amber-100 text-amber-800 border border-amber-300",
  declare: "bg-sky-100 text-sky-800 border border-sky-300",
  confirme: "bg-emerald-100 text-emerald-800 border border-emerald-300",
  rejete: "bg-red-100 text-red-800 border border-red-300",
  annule: "bg-gray-100 text-gray-700 border border-gray-300",
  rembourse: "bg-purple-100 text-purple-800 border border-purple-300",
};

export default function CommunautePage() {
  const {
    membres,
    ajouterMembre,
    supprimerMembre,
    cotisations,
    ajouterCotisation,
    changerStatutCotisation,
    tours,
    ajouterTour,
    verserTour,
    regles,
    ajouterRegle,
    supprimerRegle,
    pret,
    modeDemo,
  } = useTrusta();

  const chargement = !pret && !modeDemo;

  const { permissions, modeAuth } = useAuth();

  const [nom, setNom] = useState("");
  const [role, setRole] = useState<Membre["role"]>("membre");
  const [quartier, setQuartier] = useState("");
  const [telephone, setTelephone] = useState("");

  const [cotMembre, setCotMembre] = useState("");
  const [cotMontant, setCotMontant] = useState("");
  const [cotPeriode, setCotPeriode] = useState("");

  const [tourBeneficiaire, setTourBeneficiaire] = useState("");
  const [tourMontant, setTourMontant] = useState("");
  const [tourDate, setTourDate] = useState("");

  const [nouvelleRegle, setNouvelleRegle] = useState("");

  // Filtres finances : historique par membre, par période, par statut.
  const [filtreMembre, setFiltreMembre] = useState("");
  const [filtrePeriode, setFiltrePeriode] = useState("");
  const [filtreStatut, setFiltreStatut] = useState<StatutPaiement | "tous">("tous");

  const periodes = useMemo(
    () => Array.from(new Set(cotisations.map((c) => c.periode))).sort(),
    [cotisations],
  );

  const cotisationsFiltrees = useMemo(
    () =>
      cotisations.filter(
        (c) =>
          (!filtreMembre || c.membre === filtreMembre) &&
          (!filtrePeriode || c.periode === filtrePeriode) &&
          (filtreStatut === "tous" || c.statut === filtreStatut),
      ),
    [cotisations, filtreMembre, filtrePeriode, filtreStatut],
  );

  const totalCaisse = cotisations
    .filter((c) => c.statut === "confirme" || c.statut === "declare")
    .reduce((s, c) => s + c.montant, 0);

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-3xl font-black">
          la <span className="text-[#d4af37]">Communauté</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 max-w-2xl">
          Gestion des membres, des cotisations, des tours de part et des règles qui font confiance :
          ici, ta parole vaut de l&apos;or.
        </p>
        <div className="flex flex-wrap gap-6 mt-4 text-sm">
          <span><strong className="text-[#d4af37] text-xl">{membres.length}</strong> membres</span>
          <span><strong className="text-[#d4af37] text-xl">{totalCaisse.toLocaleString("fr-FR")} F</strong> en caisse</span>
          <span><strong className="text-[#d4af37] text-xl">{tours.filter((t) => t.statut === "a_venir").length}</strong> tours à venir</span>
        </div>
      </section>

      {chargement && <p className="text-sm text-[#1c2b25]/60">Chargement des données de la communauté…</p>}

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Membres</h2>
        <div className="carte overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-[#f1e9d6] text-left">
              <tr>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Nom</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Rôle</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Quartier</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Membre depuis</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {membres.map((m) => (
                <tr key={m.id} className="border-t border-[#e6dcc2]">
                  <td className="px-4 py-3 font-semibold text-[#0b3d2e]">{m.nom}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${m.role === "moderateur" ? "bg-[#d4af37] text-[#062a1f]" : m.role === "tresorier" ? "bg-[#0b3d2e] text-[#faf6ec]" : "bg-white text-[#0b3d2e] border border-[#d8ceb2]"}`}>
                      {libellesRole[m.role]}
                    </span>
                  </td>
                  <td className="px-4 py-3">{m.quartier || "—"}</td>
                  <td className="px-4 py-3">{m.depuis}</td>
                  <td className="px-4 py-3 text-right">
                    {permissions.moderer && (
                      <button
                        className="text-red-700 hover:underline text-xs font-semibold"
                        onClick={() => supprimerMembre(m.id)}
                      >
                        Supprimer
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {permissions.moderer ? (
        <form
          className="carte mt-4 grid sm:grid-cols-5 gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nom.trim()) return;
            ajouterMembre({ nom: nom.trim(), role, quartier: quartier.trim() || undefined, telephone: telephone.trim() || undefined });
            setNom("");
            setQuartier("");
            setTelephone("");
            setRole("membre");
          }}
        >
          <div className="sm:col-span-1">
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Nom</label>
            <input className="champ" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom du membre" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Rôle</label>
            <select
              className="champ"
              value={role}
              onChange={(e) => setRole(e.target.value as Membre["role"])}
              disabled={modeAuth}
              title={modeAuth ? "Les rôles privilégiés sont attribués uniquement par les administrateurs." : undefined}
            >
              <option value="membre">Membre</option>
              {!modeAuth && <option value="moderateur">Modérateur</option>}
              {!modeAuth && <option value="tresorier">Trésorier</option>}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Quartier</label>
            <input className="champ" value={quartier} onChange={(e) => setQuartier(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Téléphone</label>
            <input className="champ" value={telephone} onChange={(e) => setTelephone(e.target.value)} />
          </div>
          <button type="submit" className="btn-or">Ajouter le membre</button>
        </form>
        ) : (
          <NotePermission texte="L'ajout et la suppression de membres sont réservés aux modérateurs." />
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Cotisations</h2>

        <div className="carte flex flex-wrap items-end gap-3 mb-4 !py-3">
          <div>
            <label className="block text-xs font-semibold mb-1 text-[#0b3d2e]">Membre</label>
            <select className="champ !w-auto" value={filtreMembre} onChange={(e) => setFiltreMembre(e.target.value)}>
              <option value="">Tous</option>
              {membres.map((m) => (
                <option key={m.id} value={m.nom}>{m.nom}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 text-[#0b3d2e]">Période</label>
            <select className="champ !w-auto" value={filtrePeriode} onChange={(e) => setFiltrePeriode(e.target.value)}>
              <option value="">Toutes</option>
              {periodes.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1 text-[#0b3d2e]">Statut</label>
            <select
              className="champ !w-auto"
              value={filtreStatut}
              onChange={(e) => setFiltreStatut(e.target.value as StatutPaiement | "tous")}
            >
              <option value="tous">Tous</option>
              {(Object.keys(libellesStatutPaiement) as StatutPaiement[]).map((s) => (
                <option key={s} value={s}>{libellesStatutPaiement[s]}</option>
              ))}
            </select>
          </div>
          <button
            type="button"
            className="btn-contour !py-1.5 !text-sm"
            onClick={() =>
              exporterCSV(`cotisations-trusta-${new Date().toISOString().slice(0, 10)}.csv`, [
                ["Membre", "Montant (F)", "Période", "Statut", "Référence", "Validée le"],
                ...cotisationsFiltrees.map((c) => [
                  c.membre,
                  c.montant,
                  c.periode,
                  libellesStatutPaiement[c.statut],
                  c.reference ?? "",
                  c.valideeA ?? "",
                ]),
              ])
            }
          >
            ⬇ Exporter en CSV
          </button>
        </div>

        <div className="carte overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-[#f1e9d6] text-left">
              <tr>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Membre</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Montant</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Période</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Statut</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Validée</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {cotisationsFiltrees.map((c) => (
                <tr key={c.id} className="border-t border-[#e6dcc2]">
                  <td className="px-4 py-3 font-semibold text-[#0b3d2e]">{c.membre}</td>
                  <td className="px-4 py-3">{c.montant.toLocaleString("fr-FR")} F</td>
                  <td className="px-4 py-3">{c.periode}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${couleursStatut[c.statut]}`}>
                      {libellesStatutPaiement[c.statut]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#1c2b25]/60">
                    {c.valideeA ? new Date(c.valideeA).toLocaleDateString("fr-FR") : "—"}
                    {c.reference ? ` · ${c.reference}` : ""}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {permissions.gererFinances && (
                      <select
                        className="champ !w-auto !py-1 text-xs"
                        value={c.statut}
                        onChange={(e) =>
                          changerStatutCotisation(c.id, e.target.value as StatutPaiement)
                        }
                        aria-label={`Statut de la cotisation de ${c.membre}`}
                      >
                        {(Object.keys(libellesStatutPaiement) as StatutPaiement[]).map((s) => (
                          <option key={s} value={s}>{libellesStatutPaiement[s]}</option>
                        ))}
                      </select>
                    )}
                  </td>
                </tr>
              ))}
              {cotisationsFiltrees.length === 0 && !chargement && (
                <tr>
                  <td colSpan={6} className="px-4 py-4 text-sm text-[#1c2b25]/60 text-center">
                    Aucune cotisation ne correspond à ces filtres.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-[#1c2b25]/60">
          « Déclaré » = paiement annoncé par le membre. « Confirmé » = validé par le trésorier
          côté serveur, inscrit au journal d&apos;audit. L&apos;intégration d&apos;un prestataire de
          paiement (confirmation automatique par preuve du prestataire) est prévue ultérieurement.
        </p>

        {permissions.gererFinances ? (
        <form
          className="carte mt-4 grid sm:grid-cols-4 gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const montant = Number(cotMontant);
            if (!cotMembre.trim() || !montant || !cotPeriode.trim()) return;
            ajouterCotisation({ membre: cotMembre.trim(), montant, periode: cotPeriode.trim(), statut: "attendu", payee: false });
            setCotMembre("");
            setCotMontant("");
          }}
        >
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Membre</label>
            <select className="champ" value={cotMembre} onChange={(e) => setCotMembre(e.target.value)}>
              <option value="">Choisir…</option>
              {membres.map((m) => (
                <option key={m.id} value={m.nom}>{m.nom}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Montant (F)</label>
            <input className="champ" type="number" min="0" value={cotMontant} onChange={(e) => setCotMontant(e.target.value)} placeholder="5000" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Période</label>
            <input className="champ" value={cotPeriode} onChange={(e) => setCotPeriode(e.target.value)} placeholder="Janvier 2027" />
          </div>
          <button type="submit" className="btn-or">Ajouter la cotisation</button>
        </form>
        ) : (
          <NotePermission texte="Les cotisations sont réservées au trésorier et aux administrateurs." />
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Tours de part</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {tours
            .slice()
            .sort((a, b) => a.date.localeCompare(b.date))
            .map((t) => (
              <div key={t.id} className="carte flex items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-[#0b3d2e]">{t.beneficiaire}</p>
                  <p className="text-xs text-[#1c2b25]/60">
                    {t.date} · {t.montant.toLocaleString("fr-FR")} F
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`badge ${t.statut === "verse" ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-amber-100 text-amber-800 border border-amber-300"}`}>
                    {t.statut === "verse" ? "Versé" : "À venir"}
                  </span>
                  {permissions.gererFinances && (
                    <button className="btn-contour !py-1 !px-2 text-xs" onClick={() => verserTour(t.id)}>
                      {t.statut === "verse" ? "Annuler" : "Marquer versé"}
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>

        {permissions.gererFinances ? (
        <form
          className="carte mt-4 grid sm:grid-cols-4 gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const montant = Number(tourMontant);
            if (!tourBeneficiaire.trim() || !montant || !tourDate) return;
            ajouterTour({ beneficiaire: tourBeneficiaire.trim(), montant, date: tourDate, statut: "a_venir" });
            setTourBeneficiaire("");
            setTourMontant("");
            setTourDate("");
          }}
        >
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Bénéficiaire</label>
            <select className="champ" value={tourBeneficiaire} onChange={(e) => setTourBeneficiaire(e.target.value)}>
              <option value="">Choisir…</option>
              {membres.map((m) => (
                <option key={m.id} value={m.nom}>{m.nom}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Montant (F)</label>
            <input className="champ" type="number" min="0" value={tourMontant} onChange={(e) => setTourMontant(e.target.value)} placeholder="25000" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Date</label>
            <input className="champ" type="date" value={tourDate} onChange={(e) => setTourDate(e.target.value)} />
          </div>
          <button type="submit" className="btn-or">Ajouter le tour</button>
        </form>
        ) : (
          <NotePermission texte="Les tours de part sont réservés au trésorier et aux administrateurs." />
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Règles de la communauté</h2>
        <ul className="space-y-2">
          {regles.map((r) => (
            <li key={r.id} className="carte flex items-start justify-between gap-3 !py-3">
              <p className="text-sm"><span className="mr-2 text-[#d4af37]">◆</span>{r.texte}</p>
              {permissions.moderer && (
                <button className="text-red-700 hover:underline text-xs font-semibold shrink-0" onClick={() => supprimerRegle(r.id)}>
                  Supprimer
                </button>
              )}
            </li>
          ))}
        </ul>
        {permissions.moderer ? (
        <form
          className="carte mt-4 flex flex-wrap gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!nouvelleRegle.trim()) return;
            ajouterRegle(nouvelleRegle.trim());
            setNouvelleRegle("");
          }}
        >
          <div className="flex-1 min-w-60">
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Nouvelle règle</label>
            <input className="champ" value={nouvelleRegle} onChange={(e) => setNouvelleRegle(e.target.value)} placeholder="Ex : Toute cotisation est déclarée devant tous." />
          </div>
          <button type="submit" className="btn-or">Ajouter la règle</button>
        </form>
        ) : (
          <NotePermission texte="La gestion des règles est réservée aux modérateurs." />
        )}
      </section>
    </div>
  );
}
