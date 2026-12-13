"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";

const liens = [
  { href: "/tableau-de-bord", libelle: "Tableau de bord" },
  { href: "/", libelle: "Accueil" },
  { href: "/projets", libelle: "Projets & Actions" },
  { href: "/messages", libelle: "Messages" },
  { href: "/groupe", libelle: "Mon Trusta" },
  { href: "/communaute", libelle: "Communauté" },
  { href: "/profil", libelle: "Profil" },
];

const libellesRole: Record<string, string> = {
  membre: "Membre",
  moderateur: "Modérateur",
  tresorier: "Trésorier",
  administrateur: "Administrateur",
};

export default function Navbar() {
  const pathname = usePathname();
  const { utilisateur, profil, deconnexion } = useAuth();
  const [ouvert, setOuvert] = useState(false);
  const { utilisateur, ficheMembre, deconnexion } = useAuth();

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
          {liens.map((l) => (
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
          {utilisateur ? (
            <div className="flex items-center gap-2 ml-2">
              <Link
                href="/profil"
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-[#135641] text-sm font-semibold"
                title={utilisateur.email ?? ""}
              >
                {profil.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={profil.photoUrl}
                    alt=""
                    className="w-6 h-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid place-items-center w-6 h-6 rounded-full bg-[#d4af37] text-[#062a1f] text-xs font-black">
                    {profil.nom ? profil.nom.trim().charAt(0).toUpperCase() : "?"}
                  </span>
                )}
                {profil.nom || "Mon profil"}
              </Link>
              <button
                onClick={() => deconnexion()}
                className="px-3 py-2 rounded-lg text-sm font-medium text-[#faf6ec]/85 hover:bg-[#135641]"
              >
                Déconnexion
              </button>
            </div>
          ) : (
            <Link href="/connexion" className="btn-or ml-2 !py-1.5">
              Se connecter
            </Link>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-2">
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
          {liens.map((l) => (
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
