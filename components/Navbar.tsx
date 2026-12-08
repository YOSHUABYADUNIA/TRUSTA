"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const liens = [
  { href: "/", libelle: "Accueil" },
  { href: "/projets", libelle: "Projets & Actions" },
  { href: "/communaute", libelle: "Communauté" },
  { href: "/profil", libelle: "Profil" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [ouvert, setOuvert] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#0b3d2e] text-[#faf6ec] shadow-md">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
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
        </nav>

        <button
          aria-label="Menu"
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
        </nav>
      )}
    </header>
  );
}
