"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";

const liens = [
  { href: "/tableau-de-bord", libelle: "Tableau de bord" },
  { href: "/", libelle: "Accueil" },
  { href: "/projets", libelle: "Projets & Actions" },
  { href: "/communaute", libelle: "Communauté" },
  { href: "/messages", libelle: "Messages" },
  { href: "/profil", libelle: "Profil" },
];

const lienAdministration = { href: "/administration", libelle: "Administration" };

const libellesRole: Record<string, string> = {
  membre: "Membre",
  moderateur: "Modérateur",
  tresorier: "Trésorier",
  administrateur: "Administrateur",
};

export default function Navbar() {
  const pathname = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const { utilisateur, ficheMembre, deconnexion, permissions } = useAuth();
  const { notifications } = useTrusta();
  const nonLues = notifications.filter((n) => !n.lu).length;

  // Lien Administration visible uniquement pour la modération et au-delà
  // (en mode démonstration, toutes les permissions sont actives).
  const liensVisibles = permissions.moderer ? [...liens, lienAdministration] : liens;

  const badgeRole = ficheMembre && (
    <span className="inline-flex items-center rounded-full bg-[#135641] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#e9cf7a]">
      {libellesRole[ficheMembre.role] ?? ficheMembre.role}
    </span>
  );

  const boutonSession = utilisateur ? (
    <button
      onClick={() => void deconnexion()}
      className="rounded-lg border border-[#135641] px-3 py-1.5 text-sm font-semibold text-[#faf6ec]/90 hover:bg-[#135641]"
    >
      Déconnexion
    </button>
  ) : (
    <Link href="/connexion" className="btn-or !px-3 !py-1.5 !text-sm">
      Connexion
    </Link>
  );

  return (
    <header className="sticky top-0 z-50 bg-[#0b3d2e] text-[#faf6ec] shadow-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid place-items-center w-9 h-9 rounded-lg bg-[#d4af37] text-[#062a1f] font-black text-lg">
            T
          </span>
          <span className="text-xl font-bold tracking-widest">
            TRUS<span className="text-[#d4af37]">T</span>A
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {liensVisibles.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                pathname === l.href
                  ? "bg-[#d4af37] text-[#062a1f]"
                  : "text-[#faf6ec]/85 hover:bg-[#135641] hover:text-white"
              }`}
            >
              {l.libelle}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <Link
            href="/notifications"
            aria-label={`Notifications (${nonLues} non lues)`}
            className="relative p-2 rounded-lg hover:bg-[#135641]"
          >
            <span aria-hidden>🔔</span>
            {nonLues > 0 && (
              <span className="absolute -top-0.5 -right-0.5 grid place-items-center min-w-4 h-4 px-1 rounded-full bg-[#d4af37] text-[10px] font-bold text-[#062a1f]">
                {nonLues > 9 ? "9+" : nonLues}
              </span>
            )}
          </Link>
          {badgeRole}
          {boutonSession}
        </div>

        <button
          aria-label="Menu"
          aria-expanded={ouvert}
          className="md:hidden p-2 rounded-lg hover:bg-[#135641]"
          onClick={() => setOuvert((o) => !o)}
        >
          <span className="block w-6 h-0.5 bg-[#faf6ec] mb-1.5" />
          <span className="block w-6 h-0.5 bg-[#faf6ec] mb-1.5" />
          <span className="block w-6 h-0.5 bg-[#faf6ec]" />
        </button>
      </div>

      {ouvert && (
        <nav className="md:hidden border-t border-[#135641] bg-[#0b3d2e]">
          {liensVisibles.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOuvert(false)}
              className={`block px-4 py-3 text-sm font-medium ${
                pathname === l.href ? "bg-[#d4af37] text-[#062a1f]" : "text-[#faf6ec]/85"
              }`}
            >
              {l.libelle}
            </Link>
          ))}
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-t border-[#135641]">
            <Link
              href="/notifications"
              onClick={() => setOuvert(false)}
              className="text-sm font-medium text-[#faf6ec]/85"
            >
              🔔 Notifications{nonLues > 0 ? ` (${nonLues})` : ""}
            </Link>
            {utilisateur ? (
              <span className="flex items-center gap-2 text-sm text-[#faf6ec]/85">
                <span className="truncate max-w-36">{utilisateur.email}</span>
                {badgeRole}
              </span>
            ) : (
              <Link
                href="/inscription"
                onClick={() => setOuvert(false)}
                className="text-sm font-semibold text-[#e9cf7a] underline"
              >
                Créer un compte
              </Link>
            )}
            {boutonSession}
          </div>
        </nav>
      )}
    </header>
  );
}
