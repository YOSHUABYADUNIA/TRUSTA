"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";

function CarteStat({
  libelle,
  valeur,
  detail,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
}) {
  return (
    <div className="carte">
      <p className="text-xs uppercase tracking-wide text-[#1c2b25]/60">{libelle}</p>
      <p className="text-3xl font-black text-[#0b3d2e] mt-1">{valeur}</p>
      {detail && <p className="text-xs text-[#1c2b25]/60 mt-1">{detail}</p>}
    </div>
  );
}

export default function TableauDeBordPage() {
  const { posts, projets, membres, cotisations, tours, pret, modeDemo } = useTrusta();
  const { utilisateur, permissions, modeAuth } = useAuth();
  const chargement = !pret && !modeDemo;

  const stats = useMemo(() => {
    const payees = cotisations.filter((c) => c.payee);
    const impayees = cotisations.filter((c) => !c.payee);
    const collecte = payees.reduce((s, c) => s + c.montant, 0);
    const attendu = impayees.reduce((s, c) => s + c.montant, 0);
    const besoinsEnAttente = projets.flatMap((p) => p.besoins.filter((b) => !b.prisPar));
    const prochainsTours = tours
      .filter((t) => t.statut === "a_venir")
      .sort((a, b) => a.date.localeCompare(b.date));
    return {
      collecte,
      attendu,
      tauxRecouvrement:
        collecte + attendu > 0 ? Math.round((collecte / (collecte + attendu)) * 100) : null,
      projetsActifs: projets.filter((p) => p.statut === "en_cours").length,
      projetsTermines: projets.filter((p) => p.statut === "termine").length,
      besoinsEnAttente,
      prochainsTours,
      postsOuverts: posts.filter((p) => p.statut === "ouvert").length,
      activiteRecente: posts.slice(0, 5),
    };
  }, [cotisations, posts, projets, tours]);

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-3xl font-black">
          Tableau de <span className="text-[#d4af37]">bord</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 max-w-2xl">
          La vitalité de la communauté en un coup d&apos;œil : membres, projets, finances et
          besoins. Toutes les valeurs proviennent des données réelles de la communauté.
        </p>
      </section>

      {chargement ? (
        <p className="text-sm text-[#1c2b25]/60">Chargement des statistiques…</p>
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <CarteStat
              libelle="Membres"
              valeur={String(membres.length)}
              detail={modeAuth && utilisateur ? `Connecté : ${utilisateur.email}` : undefined}
            />
            <CarteStat
              libelle="Projets actifs"
              valeur={String(stats.projetsActifs)}
              detail={`${stats.projetsTermines} terminé(s) · ${projets.length} au total`}
            />
            <CarteStat
              libelle="Cotisations collectées"
              valeur={`${stats.collecte.toLocaleString("fr-FR")} F`}
              detail={
                stats.tauxRecouvrement !== null
                  ? `Taux de recouvrement : ${stats.tauxRecouvrement} %`
                  : undefined
              }
            />
            <CarteStat
              libelle="Besoins en attente"
              valeur={String(stats.besoinsEnAttente.length)}
              detail="Matériel, tâches et besoins non pris en charge"
            />
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="carte">
              <h2 className="font-bold text-[#0b3d2e]">Finances</h2>
              <ul className="mt-3 space-y-2 text-sm">
                <li className="flex justify-between gap-3">
                  <span>Encaissé (cotisations payées)</span>
                  <strong className="text-[#0b3d2e]">
                    {stats.collecte.toLocaleString("fr-FR")} F
                  </strong>
                </li>
                <li className="flex justify-between gap-3">
                  <span>En attente de paiement</span>
                  <strong className="text-amber-700">
                    {stats.attendu.toLocaleString("fr-FR")} F
                  </strong>
                </li>
                <li className="flex justify-between gap-3">
                  <span>Tours de part à venir</span>
                  <strong className="text-[#0b3d2e]">{stats.prochainsTours.length}</strong>
                </li>
                {stats.prochainsTours[0] && (
                  <li className="flex justify-between gap-3 border-t border-[#e6dcc2] pt-2">
                    <span>Prochain tour</span>
                    <strong className="text-[#0b3d2e]">
                      {stats.prochainsTours[0].beneficiaire} · {stats.prochainsTours[0].date}
                    </strong>
                  </li>
                )}
              </ul>
              <p className="mt-3 text-xs text-[#1c2b25]/60">
                Export PDF/Excel et traçabilité complète des paiements : à venir (phase finances).
              </p>
            </div>

            <div className="carte">
              <h2 className="font-bold text-[#0b3d2e]">Besoins en attente</h2>
              {stats.besoinsEnAttente.length === 0 ? (
                <p className="mt-3 text-sm text-[#1c2b25]/60">
                  Aucun besoin en attente — tous sont pris en charge. 🎉
                </p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {stats.besoinsEnAttente.slice(0, 5).map((b) => (
                    <li key={b.id} className="flex flex-wrap items-center gap-2">
                      <span className="badge bg-[#e9cf7a] text-[#062a1f]">{b.type}</span>
                      <span>
                        {b.libelle}
                        {b.quantite ? ` (${b.quantite})` : ""}
                      </span>
                    </li>
                  ))}
                  {stats.besoinsEnAttente.length > 5 && (
                    <li className="text-xs text-[#1c2b25]/60">
                      + {stats.besoinsEnAttente.length - 5} autre(s)
                    </li>
                  )}
                </ul>
              )}
              <Link
                href="/projets"
                className="mt-3 inline-flex text-sm font-semibold text-[#0b3d2e] underline decoration-[#d4af37]"
              >
                Voir les projets →
              </Link>
            </div>
          </section>

          <section className="carte">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-[#0b3d2e]">Activité récente</h2>
              <span className="badge bg-amber-100 text-amber-800 border border-amber-300">
                {stats.postsOuverts} demande(s) ouverte(s)
              </span>
            </div>
            {stats.activiteRecente.length === 0 ? (
              <p className="mt-3 text-sm text-[#1c2b25]/60">Aucune activité pour l&apos;instant.</p>
            ) : (
              <ul className="mt-3 divide-y divide-[#e6dcc2] text-sm">
                {stats.activiteRecente.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <span className="font-semibold text-[#0b3d2e]">{p.titre}</span>
                    <span className="text-xs text-[#1c2b25]/60">
                      {p.auteur} · {p.date}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/"
              className="mt-3 inline-flex text-sm font-semibold text-[#0b3d2e] underline decoration-[#d4af37]"
            >
              Voir le fil complet →
            </Link>
          </section>

          {!permissions.gererFinances && (
            <p className="text-xs text-[#1c2b25]/60">
              🔒 Les actions financières (valider un paiement, créer un tour) sont réservées au
              trésorier et aux administrateurs.
            </p>
          )}
        </>
      )}
    </div>
  );
}
