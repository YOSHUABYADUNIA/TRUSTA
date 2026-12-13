"use client";

import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";
import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";
import type { Membre } from "@/lib/types";

const libellesRole: Record<Membre["role"], string> = {
  membre: "Membre",
  moderateur: "Modérateur",
  tresorier: "Trésorier",
  administrateur: "Administrateur",
};

function BandeauRole({ texte, connecte }: { texte: string; connecte: boolean }) {
  return (
    <div className="carte !py-3 bg-[#f1e9d6] text-sm text-[#1c2b25]/80">
      {texte}{" "}
      {!connecte && (
        <Link href="/connexion" className="font-semibold text-[#0b3d2e] underline decoration-[#d4af37]">
          Se connecter
        </Link>
      )}
    </div>
  );
}

export default function CommunautePage() {
  const {
    membres,
    ajouterMembre,
    supprimerMembre,
    cotisations,
    ajouterCotisation,
    basculerCotisation,
    tours,
    ajouterTour,
    verserTour,
    regles,
    ajouterRegle,
    supprimerRegle,
    pret,
    modeDemo,
  } = useTrusta();
  const { utilisateur, monRole } = useAuth();

  const estModerateur = monRole === "moderateur";
  const gereFinances = monRole === "tresorier" || estModerateur;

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

  const totalCaisse = cotisations.filter((c) => c.payee).reduce((s, c) => s + c.montant, 0);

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
                    {estModerateur ? (
                      <button
                        className="text-red-700 hover:underline text-xs font-semibold"
                        onClick={() => supprimerMembre(m.id)}
                      >
                        Supprimer
                      </button>
                    ) : (
                      <span className="text-xs text-[#1c2b25]/40">Réservé au modérateur</span>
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
            if (!nom.trim() || !utilisateur) return;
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
        {!gereFinances && (
          <BandeauRole texte="La gestion des cotisations est réservée au trésorier et au modérateur." connecte={!!utilisateur} />
        )}
        <div className="carte overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="bg-[#f1e9d6] text-left">
              <tr>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Membre</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Montant</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Période</th>
                <th className="px-4 py-3 font-semibold text-[#0b3d2e]">Statut</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {cotisations.map((c) => (
                <tr key={c.id} className="border-t border-[#e6dcc2]">
                  <td className="px-4 py-3 font-semibold text-[#0b3d2e]">{c.membre}</td>
                  <td className="px-4 py-3">{c.montant.toLocaleString("fr-FR")} F</td>
                  <td className="px-4 py-3">{c.periode}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${c.payee ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-amber-100 text-amber-800 border border-amber-300"}`}>
                      {c.payee ? "Payée" : "En attente"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {permissions.gererFinances && (
                      <button className="text-[#0b3d2e] hover:underline text-xs font-semibold" onClick={() => basculerCotisation(c.id)}>
                        {c.payee ? "Marquer impayée" : "Marquer payée"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {permissions.gererFinances ? (
        <form
          className="carte mt-4 grid sm:grid-cols-4 gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const montant = Number(cotMontant);
            if (!gereFinances || !cotMembre.trim() || !montant || !cotPeriode.trim()) return;
            ajouterCotisation({ membre: cotMembre.trim(), montant, periode: cotPeriode.trim(), payee: false });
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
          <button type="submit" className="btn-or" disabled={!gereFinances}>Ajouter la cotisation</button>
        </form>
        ) : (
          <NotePermission texte="Les cotisations sont réservées au trésorier et aux administrateurs." />
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Tours de part</h2>
        {!gereFinances && (
          <BandeauRole texte="La gestion des tours de part est réservée au trésorier et au modérateur." connecte={!!utilisateur} />
        )}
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
            if (!gereFinances || !tourBeneficiaire.trim() || !montant || !tourDate) return;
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
          <button type="submit" className="btn-or" disabled={!gereFinances}>Ajouter le tour</button>
        </form>
        ) : (
          <NotePermission texte="Les tours de part sont réservés au trésorier et aux administrateurs." />
        )}
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Règles de la communauté</h2>
        {!estModerateur && (
          <BandeauRole texte="Les règles de la communauté sont fixées par le modérateur." connecte={!!utilisateur} />
        )}
        <ul className="space-y-2">
          {regles.map((r) => (
            <li key={r.id} className="carte flex items-start justify-between gap-3 !py-3">
              <p className="text-sm"><span className="mr-2 text-[#d4af37]">◆</span>{r.texte}</p>
              {estModerateur && (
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
            if (!estModerateur || !nouvelleRegle.trim()) return;
            ajouterRegle(nouvelleRegle.trim());
            setNouvelleRegle("");
          }}
        >
          <div className="flex-1 min-w-60">
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Nouvelle règle</label>
            <input className="champ" value={nouvelleRegle} onChange={(e) => setNouvelleRegle(e.target.value)} placeholder="Ex : Toute cotisation est déclarée devant tous." />
          </div>
          <button type="submit" className="btn-or" disabled={!estModerateur}>Ajouter la règle</button>
        </form>
        ) : (
          <NotePermission texte="La gestion des règles est réservée aux modérateurs." />
        )}
      </section>
    </div>
  );
}
