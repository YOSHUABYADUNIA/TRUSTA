import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center text-center py-20 px-4">
      <p className="text-7xl font-black text-[#0b3d2e]">
        4<span className="text-[#d4af37]">0</span>4
      </p>
      <h1 className="mt-4 text-2xl font-bold text-[#1c2b25]">Page introuvable</h1>
      <p className="mt-2 max-w-md text-sm text-[#1c2b25]/70">
        La page que vous recherchez n&apos;existe pas ou a été déplacée. Votre parole vaut de
        l&apos;or, mais cette adresse, elle, ne mène nulle part.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className="btn-or">
          Retour à l&apos;accueil
        </Link>
        <Link href="/tableau-de-bord" className="btn-contour">
          Tableau de bord
        </Link>
      </div>
    </div>
  );
}
