"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { intentions, useTrusta } from "@/components/StoreProvider";
import type { Intention, Post } from "@/lib/types";

function BadgePost({ post }: { post: Post }) {
  const conf = intentions.find((i) => i.valeur === post.intention)!;
  return <span className={`badge ${conf.couleur}`}>{conf.libelle}</span>;
}

function CartePost({ post }: { post: Post }) {
  const { resoudrePost, reagirPost, transformerEnProjet, signalerContenu } = useTrusta();
  const { utilisateur, permissions, modeAuth } = useAuth();
  const [message, setMessage] = useState("");
  const estAuteur = Boolean(post.auteurId && utilisateur && post.auteurId === utilisateur.id);
  const peutModererCePost =
    !modeAuth || permissions.moderer || Boolean(post.auteurId && utilisateur && post.auteurId === utilisateur.id);
  const peutConvertir =
    !modeAuth || permissions.moderer || Boolean(post.auteurId && utilisateur && post.auteurId === utilisateur.id);

  return (
    <article className="carte">
      <div className="flex items-start justify-between gap-3 mb-2">
        <BadgePost post={post} />
        <span
          className={`badge ${
            post.statut === "ouvert"
              ? "bg-amber-100 text-amber-800 border border-amber-300"
              : "bg-emerald-100 text-emerald-800 border border-emerald-300"
          }`}
        >
          {post.statut === "ouvert" ? "Ouvert" : "Résolu"}
        </span>
      </div>
      <h3 className="text-lg font-bold text-[#0b3d2e]">{post.titre}</h3>
      <p className="text-sm text-[#1c2b25]/80 mt-1 whitespace-pre-line">{post.contenu}</p>
      <div className="flex flex-wrap items-center gap-3 mt-4 text-xs text-[#1c2b25]/60">
        <span className="font-semibold text-[#0b3d2e]">{post.auteur}</span>
        <span>{post.date}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 mt-4">
        <button className="btn-contour !py-1.5" onClick={() => reagirPost(post.id)}>
          👍 Soutenir ({post.reactions})
        </button>
        {peutModererCePost && (
          <button className="btn-vert !py-1.5" onClick={() => resoudrePost(post.id)}>
            {post.statut === "ouvert" ? "Marquer résolu" : "Rouvrir"}
          </button>
        )}
        {!estAuteur && (
          <button
            className="btn-contour !py-1.5"
            onClick={() => {
              const motif = window.prompt(
                "Motif du signalement (3 à 500 caractères) :",
              );
              if (motif === null) return;
              signalerContenu("post", post.id, motif);
              setMessage("Signalement transmis à la modération. Merci.");
            }}
          >
            🚩 Signaler
          </button>
        )}
        {post.intention === "idee" && !post.convertiEnProjet && peutConvertir && (
          <button
            className="btn-or !py-1.5"
            onClick={() => {
              transformerEnProjet(post);
              setMessage("Idée convertie en projet commun !");
            }}
          >
            ⚡ Créer un projet commun
          </button>
        )}
        {post.intention === "idee" && post.convertiEnProjet && (
          <Link href="/projets" className="text-sm font-semibold text-[#0b3d2e] underline decoration-[#d4af37]">
            Voir le projet créé →
          </Link>
        )}
        {message && <span className="text-xs font-semibold text-emerald-700">{message}</span>}
      </div>
    </article>
  );
}

export default function AccueilPage() {
  const { posts, ajouterPost, profil, pret, modeDemo } = useTrusta();
  const { utilisateur, modeAuth } = useAuth();
  const chargement = !pret && !modeDemo;
  const [filtre, setFiltre] = useState<Intention | "tous">("tous");
  const [intention, setIntention] = useState<Intention>("entraide");
  const [auteur, setAuteur] = useState("");
  const [titre, setTitre] = useState("");
  const [contenu, setContenu] = useState("");

  const postsFiltres = useMemo(
    () => (filtre === "tous" ? posts : posts.filter((p) => p.intention === filtre)),
    [posts, filtre],
  );

  // Pagination simple du fil (mission, phase 8) : 8 publications affichées,
  // bouton « Afficher plus » au lieu de tout rendre d'un coup.
  const [nbAffiches, setNbAffiches] = useState(8);
  const postsAffiches = postsFiltres.slice(0, nbAffiches);
  const resteAfficher = postsFiltres.length - postsAffiches.length;

  const compte = (i: Intention) => posts.filter((p) => p.intention === i).length;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-[#0b3d2e] text-[#faf6ec] px-6 py-10 sm:px-10">
        <p className="uppercase tracking-[0.3em] text-[#d4af37] text-xs font-bold">Réseau communautaire</p>
        <h1 className="mt-3 text-3xl sm:text-4xl font-black">
          Ici, une information devient une <span className="text-[#d4af37]">action</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-[#faf6ec]/85">
          TRUSTA est l&apos;espace où ta communauté s&apos;informe, s&apos;entraide et cotise pour réaliser de
          vrais projets. Find your Kindred : ici c&apos;est ta famille, ta parole vaut de l&apos;or.
        </p>
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/projets" className="btn-or">Découvrir les projets</Link>
          <Link href="/communaute" className="btn-contour !border-[#d4af37] !text-[#e9cf7a] hover:!bg-[#d4af37] hover:!text-[#062a1f]">
            Rejoindre la communauté
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-2xl font-bold text-[#0b3d2e] mb-4">Publier une information</h2>
        {!modeAuth || utilisateur ? null : (
          <div className="carte mb-4 flex flex-wrap items-center justify-between gap-3 bg-[#f1e9d6]">
            <p className="text-sm text-[#1c2b25]/80">
              Connecte-toi pour publier une information, soutenir et créer des projets.
            </p>
            <div className="flex gap-2">
              <Link href="/connexion" className="btn-vert !py-1.5 !text-sm">Se connecter</Link>
              <Link href="/inscription" className="btn-contour !py-1.5 !text-sm">Créer un compte</Link>
            </div>
          </div>
        )}
        <form
          className="carte space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!titre.trim() || !contenu.trim()) return;
            ajouterPost({ auteur: auteur.trim() || profil.nom.trim() || "Membre TRUSTA", intention, titre, contenu });
            setTitre("");
            setContenu("");
          }}
        >
          <div className="grid sm:grid-cols-2 gap-4">
            {modeAuth && utilisateur ? null : (
              <div>
                <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Ton nom</label>
                <input className="champ" value={auteur} onChange={(e) => setAuteur(e.target.value)} placeholder={profil.nom || "Ex : Awa D."} />
              </div>
            )}
            <div>
              <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Intention</label>
              <select className="champ" value={intention} onChange={(e) => setIntention(e.target.value as Intention)}>
                {intentions.map((i) => (
                  <option key={i.valeur} value={i.valeur}>{i.libelle}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Titre</label>
            <input className="champ" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex : Recherche aide pour réparer la pompe du quartier" />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1 text-[#0b3d2e]">Détails</label>
            <textarea className="champ" rows={3} value={contenu} onChange={(e) => setContenu(e.target.value)} placeholder="Explique ta demande, ton alerte ou ton idée..." />
          </div>
          <div className="flex items-center gap-3">
            <button type="submit" className="btn-or" disabled={modeAuth && !utilisateur}>Publier</button>
            {intention === "idee" && (
              <span className="text-xs text-[#1c2b25]/60">
                Les autres membres soutiennent ton idée, puis le modérateur ou toi pouvez la basculer en projet commun.
              </span>
            )}
          </div>
        </form>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-2xl font-bold text-[#0b3d2e]">Fil d&apos;information de la communauté</h2>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFiltre("tous")}
              className={`badge cursor-pointer border ${filtre === "tous" ? "bg-[#0b3d2e] text-[#faf6ec] border-[#0b3d2e]" : "bg-white text-[#0b3d2e] border-[#d8ceb2]"}`}
            >
              Tous
            </button>
            {intentions.map((i) => (
              <button
                key={i.valeur}
                onClick={() => setFiltre(i.valeur)}
                className={`badge cursor-pointer border ${filtre === i.valeur ? i.couleur : "bg-white text-[#0b3d2e] border-[#d8ceb2]"}`}
              >
                {i.libelle} ({compte(i.valeur)})
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {postsAffiches.map((p) => (
            <CartePost key={p.id} post={p} />
          ))}
          {chargement && (
            <p className="text-sm text-[#1c2b25]/60">Chargement du fil de la communauté…</p>
          )}
          {!chargement && postsFiltres.length === 0 && (
            <p className="text-sm text-[#1c2b25]/60">Aucune information pour cette intention.</p>
          )}
        </div>
        {resteAfficher > 0 && (
          <div className="flex justify-center">
            <button
              className="btn-contour"
              onClick={() => setNbAffiches((n) => n + 8)}
            >
              Afficher plus ({resteAfficher} restant{resteAfficher > 1 ? "s" : ""})
            </button>
          </div>
        )}
      </section>

      <section className="carte bg-[#f1e9d6]">
        <h3 className="font-bold text-[#0b3d2e]">Parcours membre : de l&apos;idée à l&apos;action</h3>
        <ol className="mt-3 grid gap-3 sm:grid-cols-4 text-sm">
          {[
            ["1. Publier", "Un membre partage une info, une demande d'entraide ou une idée."],
            ["2. Mobiliser", "La communauté soutient et réagit : l'idée gagne des soutiens."],
            ["3. Basculer", "Le modérateur ou l'auteur transforme l'idée en projet commun."],
            ["4. Agir", "Rôles, matériel, tâches et bénévoles s'organisent dans Projets & Actions."],
          ].map(([t, d]) => (
            <li key={t} className="rounded-lg border border-[#e6dcc2] bg-white p-4">
              <p className="font-bold text-[#0b3d2e]">{t}</p>
              <p className="mt-1 text-[#1c2b25]/75">{d}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
