"use client";

import { useState } from "react";
import { useTrusta } from "@/components/StoreProvider";
import type { Profil } from "@/lib/types";

const champsVides: Profil = { nom: "", quartier: "", telephone: "", competences: "", bio: "" };

function FormulaireProfil({ profil }: { profil: Profil }) {
  const { majProfil, supprimerProfil } = useTrusta();
  const [form, setForm] = useState<Profil>(profil);
  const [confirmation, setConfirmation] = useState("");
  const [confirmerSuppression, setConfirmerSuppression] = useState(false);

  const set = (k: keyof Profil) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <form
      className="carte space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!form.nom.trim()) return;
        majProfil({
          nom: form.nom.trim(),
          quartier: form.quartier.trim(),
          telephone: form.telephone.trim(),
          competences: form.competences.trim(),
          bio: form.bio.trim(),
        });
        setConfirmation("Profil enregistré. Ta parole vaut de l'or !");
      }}
    >
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Nom complet *</label>
          <input className="champ" value={form.nom} onChange={set("nom")} placeholder="Ex : Awa Diop" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Quartier</label>
          <input className="champ" value={form.quartier} onChange={set("quartier")} placeholder="Ex : Ngor" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Téléphone</label>
          <input className="champ" value={form.telephone} onChange={set("telephone")} placeholder="+221 77 000 00 00" />
        </div>
        <div>
          <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Compétences</label>
          <input className="champ" value={form.competences} onChange={set("competences")} placeholder="Ex : maçonnerie, couture, comptabilité…" />
        </div>
      </div>
      <div>
        <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Présentation</label>
        <textarea className="champ" rows={3} value={form.bio} onChange={set("bio")} placeholder="Quelques mots sur toi et ce que tu apportes à la communauté…" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn-or">Enregistrer</button>
        {!confirmerSuppression ? (
          <button type="button" className="text-red-700 hover:underline text-sm font-semibold" onClick={() => setConfirmerSuppression(true)}>
            Supprimer mon profil
          </button>
        ) : (
          <>
            <span className="text-sm font-semibold text-red-700">Confirmer la suppression ?</span>
            <button
              type="button"
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
              onClick={() => {
                supprimerProfil();
                setForm(champsVides);
                setConfirmerSuppression(false);
                setConfirmation("Profil supprimé.");
              }}
            >
              Oui, supprimer
            </button>
            <button type="button" className="text-xs font-semibold text-[#0b3d2e] hover:underline" onClick={() => setConfirmerSuppression(false)}>
              Annuler
            </button>
          </>
        )}
      </div>
      {confirmation && <p className="text-sm font-semibold text-emerald-700">{confirmation}</p>}
    </form>
  );
}

export default function ProfilPage() {
  const { profil, posts, projets } = useTrusta();

  const complet = Object.values(profil).some((v) => v.trim() !== "");
  const mesPosts = profil.nom ? posts.filter((p) => p.auteur === profil.nom).length : 0;
  const mesProjets = profil.nom ? projets.filter((p) => p.auteur === profil.nom).length : 0;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-8">
        <h1 className="text-3xl font-black">
          Mon <span className="text-[#d4af37]">Profil</span>
        </h1>
        <p className="mt-2 text-[#faf6ec]/85 max-w-2xl">
          Ta parole vaut de l&apos;or : un profil complet renforce la confiance de la communauté.
        </p>
      </section>

      <section className="grid md:grid-cols-3 gap-4">
        <div className="carte text-center">
          <div className="mx-auto grid place-items-center w-16 h-16 rounded-full bg-[#0b3d2e] text-[#d4af37] text-2xl font-black">
            {profil.nom ? profil.nom.trim().charAt(0).toUpperCase() : "?"}
          </div>
          <p className="mt-3 font-bold text-[#0b3d2e]">{profil.nom || "Profil non complété"}</p>
          <p className="text-xs text-[#1c2b25]/60">{profil.quartier || "Quartier non renseigné"}</p>
        </div>
        <div className="carte">
          <p className="text-xs uppercase tracking-wide text-[#1c2b25]/60">Publications</p>
          <p className="text-3xl font-black text-[#0b3d2e]">{mesPosts}</p>
        </div>
        <div className="carte">
          <p className="text-xs uppercase tracking-wide text-[#1c2b25]/60">Projets lancés</p>
          <p className="text-3xl font-black text-[#0b3d2e]">{mesProjets}</p>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">
          {complet ? "Modifier mon profil" : "Compléter mon profil"}
        </h2>
        <FormulaireProfil key={JSON.stringify(profil)} profil={profil} />
      </section>
    </div>
  );
}
