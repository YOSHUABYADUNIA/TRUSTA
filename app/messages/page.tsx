"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { creerClientSupabase } from "@/lib/supabase";
import { useAuth } from "@/components/AuthProvider";
import type { Message } from "@/lib/types";

interface Contact {
  id: string;
  nom: string;
  photoUrl: string;
}

export default function MessagesPage() {
  const { utilisateur, pret } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectionne, setSelectionne] = useState<string | null>(null);
  const [texte, setTexte] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");
  const [chargement, setChargement] = useState(true);

  const charger = useCallback(async () => {
    const supabase = creerClientSupabase();
    if (!supabase || !utilisateur) return;
    const { data: profils } = await supabase
      .from("profils")
      .select("id, nom, photo_url")
      .neq("id", utilisateur.id);
    setContacts(
      (profils ?? []).map((p: { id: string; nom: string | null; photo_url: string | null }) => ({
        id: p.id,
        nom: p.nom ?? "Membre",
        photoUrl: p.photo_url ?? "",
      })),
    );
    const { data: msgs } = await supabase
      .from("messages")
      .select("id, expediteur_id, destinataire_id, contenu, lu, created_at")
      .order("created_at", { ascending: true });
    setMessages(
      (msgs ?? []).map((m: Record<string, unknown>) => ({
        id: String(m.id),
        expediteurId: String(m.expediteur_id),
        destinataireId: String(m.destinataire_id),
        contenu: String(m.contenu),
        lu: Boolean(m.lu),
        date: String(m.created_at),
      })),
    );
    setChargement(false);
  }, [utilisateur]);

  useEffect(() => {
    if (pret && utilisateur) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      charger();
    }
  }, [pret, utilisateur, charger]);

  const nonLus = useMemo(() => {
    const compteur: Record<string, number> = {};
    for (const m of messages) {
      if (m.destinataireId === utilisateur?.id && !m.lu) {
        compteur[m.expediteurId] = (compteur[m.expediteurId] ?? 0) + 1;
      }
    }
    return compteur;
  }, [messages, utilisateur]);

  const conversation = useMemo(
    () =>
      selectionne
        ? messages.filter(
            (m) =>
              (m.expediteurId === selectionne && m.destinataireId === utilisateur?.id) ||
              (m.expediteurId === utilisateur?.id && m.destinataireId === selectionne),
          )
        : [],
    [messages, selectionne, utilisateur],
  );

  const contactActif = contacts.find((c) => c.id === selectionne) ?? null;

  const marquerLus = useCallback(
    async (idContact: string) => {
      const supabase = creerClientSupabase();
      if (!supabase || !utilisateur) return;
      const aMarquer = messages
        .filter((m) => m.expediteurId === idContact && m.destinataireId === utilisateur.id && !m.lu)
        .map((m) => m.id);
      if (aMarquer.length === 0) return;
      await supabase.from("messages").update({ lu: true }).in("id", aMarquer);
      setMessages((prec) =>
        prec.map((m) => (aMarquer.includes(m.id) ? { ...m, lu: true } : m)),
      );
    },
    [messages, utilisateur],
  );

  const choisirContact = (id: string) => {
    setSelectionne(id);
    setErreur("");
    marquerLus(id);
  };

  const envoyer = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = creerClientSupabase();
    if (!supabase || !utilisateur || !selectionne) return;
    const contenu = texte.trim();
    if (!contenu) return;
    setEnCours(true);
    setErreur("");
    const { data, error } = await supabase
      .from("messages")
      .insert({ expediteur_id: utilisateur.id, destinataire_id: selectionne, contenu })
      .select("id, created_at")
      .single();
    setEnCours(false);
    if (error || !data) {
      setErreur(error?.message ?? "Envoi impossible.");
      return;
    }
    setMessages((prec) => [
      ...prec,
      {
        id: String(data.id),
        expediteurId: utilisateur.id,
        destinataireId: selectionne,
        contenu,
        lu: false,
        date: String(data.created_at),
      },
    ]);
    setTexte("");
  };

  if (!pret) {
    return <p className="text-sm text-[#1c2b25]/60">Chargement des messages…</p>;
  }

  if (!utilisateur) {
    return (
      <div className="max-w-md mx-auto carte text-center space-y-4">
        <h1 className="text-2xl font-bold text-[#0b3d2e]">Connexion requise</h1>
        <p className="text-sm text-[#1c2b25]/70">
          Connecte-toi pour échanger des messages avec les autres membres.
        </p>
        <Link href="/connexion" className="btn-or">Se connecter / S&apos;inscrire</Link>
      </div>
    );
  }

  if (chargement) {
    return <p className="text-sm text-[#1c2b25]/60">Chargement des messages…</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-[#0b3d2e]">Messages</h1>
          <p className="text-sm text-[#1c2b25]/70">
            Échange directement avec les membres de ta famille TRUSTA.
          </p>
        </div>
        <button type="button" className="btn-contour" onClick={() => charger()}>
          ↻ Actualiser
        </button>
      </div>

      <div className="grid md:grid-cols-[280px_1fr] gap-6">
        <aside className="carte p-3 h-fit">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#0b3d2e] mb-2">
            Membres ({contacts.length})
          </h2>
          {contacts.length === 0 ? (
            <p className="text-sm text-[#1c2b25]/60">
              Aucun autre membre pour le moment. Invite ta communauté !
            </p>
          ) : (
            <ul className="space-y-1">
              {contacts.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => choisirContact(c.id)}
                    className={`w-full flex items-center gap-2 px-2 py-2 rounded-lg text-left text-sm font-medium transition ${
                      selectionne === c.id
                        ? "bg-[#d4af37] text-[#062a1f]"
                        : "hover:bg-[#f1e9d6] text-[#1c2b25]"
                    }`}
                  >
                    {c.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.photoUrl} alt="" className="w-7 h-7 rounded-full object-cover" />
                    ) : (
                      <span className="grid place-items-center w-7 h-7 rounded-full bg-[#0b3d2e] text-[#faf6ec] text-xs font-black">
                        {c.nom.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="flex-1 truncate">{c.nom}</span>
                    {nonLus[c.id] > 0 && (
                      <span className="rounded-full bg-[#0b3d2e] text-[#faf6ec] text-xs font-bold px-2 py-0.5">
                        {nonLus[c.id]}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="carte p-4 min-h-[420px] flex flex-col">
          {!selectionne ? (
            <p className="text-sm text-[#1c2b25]/60 m-auto text-center">
              Choisis un membre à gauche pour commencer la conversation.
            </p>
          ) : (
            <>
              <h2 className="font-bold text-[#0b3d2e] border-b border-[#e4dcc2] pb-2 mb-3">
                Conversation avec {contactActif?.nom ?? "ce membre"}
              </h2>
              <div className="flex-1 space-y-2 overflow-y-auto max-h-[420px] mb-4 pr-1">
                {conversation.length === 0 ? (
                  <p className="text-sm text-[#1c2b25]/60">
                    Aucun message. Envoie le premier — ta parole vaut de l&apos;or !
                  </p>
                ) : (
                  conversation.map((m) => {
                    const moi = m.expediteurId === utilisateur.id;
                    return (
                      <div key={m.id} className={`flex ${moi ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                            moi
                              ? "bg-[#0b3d2e] text-[#faf6ec] rounded-br-sm"
                              : "bg-[#f1e9d6] text-[#1c2b25] rounded-bl-sm"
                          }`}
                        >
                          <p className="whitespace-pre-wrap break-words">{m.contenu}</p>
                          <p className={`text-[10px] mt-1 ${moi ? "text-[#e9cf7a]" : "text-[#1c2b25]/50"}`}>
                            {new Date(m.date).toLocaleString("fr-FR", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {moi ? " · envoyé" : ""}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              <form onSubmit={envoyer} className="flex gap-2">
                <input
                  className="champ flex-1"
                  value={texte}
                  onChange={(e) => setTexte(e.target.value)}
                  placeholder="Ton message…"
                  maxLength={2000}
                  required
                />
                <button type="submit" className="btn-or" disabled={enCours}>
                  {enCours ? "…" : "Envoyer"}
                </button>
              </form>
              {erreur && <p className="text-sm font-semibold text-red-700 mt-2">{erreur}</p>}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
