"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";

export default function MessagesPage() {
  const {
    conversations,
    messages,
    membres,
    pret,
    modeDemo,
    enCours,
    creerConversation,
    envoyerMessage,
    marquerConversationLue,
  } = useTrusta();
  const { utilisateur, modeAuth } = useAuth();

  const [idActive, setIdActive] = useState<string | null>(null);
  const [brouillon, setBrouillon] = useState("");
  const [selection, setSelection] = useState<string[]>([]);
  const [titreGroupe, setTitreGroupe] = useState("");
  const basDePage = useRef<HTMLDivElement | null>(null);

  // Deep lien depuis les notifications (/messages?c=<id>) : dérivé au rendu
  // (uniquement après chargement, donc jamais pendant l'hydratation).
  const cibleLien = pret
    ? new URLSearchParams(window.location.search).get("c")
    : null;
  const idEffectif = idActive ?? cibleLien;

  // Marquer la conversation ouverte comme lue.
  useEffect(() => {
    if (idEffectif) marquerConversationLue(idEffectif);
  }, [idEffectif, marquerConversationLue]);

  // Suivre le dernier message affiché.
  useEffect(() => {
    basDePage.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, idEffectif]);

  const monId = utilisateur?.id ?? (modeDemo ? "demo-moi" : null);

  const conversationActive = conversations.find((c) => c.id === idEffectif) ?? null;
  const messagesActifs = useMemo(
    () => messages.filter((m) => m.conversationId === idEffectif),
    [messages, idEffectif],
  );

  const titreConversation = (c: (typeof conversations)[number]): string =>
    c.titre ??
    (c.participants
      .filter((p) => p.userId !== monId)
      .map((p) => p.nom)
      .join(", ") ||
      "Conversation");

  const nonLues = (c: (typeof conversations)[number]): boolean =>
    Boolean(c.dernierMessageA && (!c.dernierLuA || c.dernierMessageA > c.dernierLuA));

  // Membres joignables : identité réelle (user_id) en production,
  // identifiants de démonstration en mode local.
  const joignables = membres.filter((m) =>
    modeDemo ? m.id !== undefined : Boolean(m.userId && m.userId !== utilisateur?.id),
  );

  if (!pret && !modeDemo) {
    return <p className="text-sm text-[#1c2b25]/60">Chargement de la messagerie…</p>;
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-[#0b3d2e]">Messages</h1>
        <p className="text-sm text-[#1c2b25]/60 mt-1">
          Conversations privées entre membres. Personne en dehors des participants ne peut
          les consulter.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ------- Liste des conversations ------- */}
        <section className="space-y-3 lg:col-span-1">
          <h2 className="text-lg font-bold text-[#0b3d2e]">Conversations</h2>
          {conversations.length === 0 && (
            <p className="text-sm text-[#1c2b25]/60">
              Aucune conversation. Démarre-en une avec un membre ci-dessous.
            </p>
          )}
          <ul className="space-y-2">
            {conversations.map((c) => (
              <li key={c.id}>
                <button
                  onClick={() => setIdActive(c.id)}
                  className={`w-full text-left carte !p-3 transition ${
                    idEffectif === c.id ? "ring-2 ring-[#d4af37]" : "hover:border-[#d4af37]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#0b3d2e] truncate">
                      {c.type === "groupe" ? "👥 " : ""}
                      {titreConversation(c)}
                    </span>
                    {nonLues(c) && (
                      <span className="badge bg-[#d4af37] text-[#062a1f] shrink-0">Nouveau</span>
                    )}
                  </div>
                  {c.dernierMessageA && (
                    <p className="text-xs text-[#1c2b25]/50 mt-1">
                      {new Date(c.dernierMessageA).toLocaleString("fr-FR", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </p>
                  )}
                </button>
              </li>
            ))}
          </ul>

          {/* Nouvelle conversation */}
          <details className="carte">
            <summary className="cursor-pointer text-sm font-semibold text-[#0b3d2e]">
              ➕ Nouvelle conversation
            </summary>
            <div className="mt-3 space-y-3">
              {joignables.length === 0 ? (
                <p className="text-xs text-[#1c2b25]/60">
                  Aucun membre joignable pour le moment (les membres doivent être reliés à
                  un compte).
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {joignables.map((m) => {
                      const cle = modeDemo ? `demo-${m.id}` : (m.userId as string);
                      const actif = selection.includes(cle);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() =>
                            setSelection((s) =>
                              s.includes(cle) ? s.filter((x) => x !== cle) : [...s, cle],
                            )
                          }
                          className={`badge border ${
                            actif
                              ? "bg-[#0b3d2e] text-[#e9cf7a] border-[#0b3d2e]"
                              : "bg-white text-[#0b3d2e] border-[#d8ceb2]"
                          }`}
                        >
                          {m.nom}
                        </button>
                      );
                    })}
                  </div>
                  {selection.length > 1 && (
                    <input
                      className="champ"
                      placeholder="Titre du groupe (facultatif)"
                      value={titreGroupe}
                      onChange={(e) => setTitreGroupe(e.target.value)}
                    />
                  )}
                  <button
                    className="btn-vert w-full !text-xs"
                    disabled={selection.length === 0 || enCours}
                    onClick={() => {
                      creerConversation(selection, titreGroupe || undefined);
                      setSelection([]);
                      setTitreGroupe("");
                    }}
                  >
                    Ouvrir la conversation ({selection.length} sélectionné
                    {selection.length > 1 ? "s" : ""})
                  </button>
                </>
              )}
            </div>
          </details>
        </section>

        {/* ------- Fil de discussion ------- */}
        <section className="lg:col-span-2">
          {modeAuth && !utilisateur ? (
            <div className="carte">
              <p className="text-sm text-[#1c2b25]/70">
                Connecte-toi pour consulter tes conversations et envoyer des messages.
              </p>
            </div>
          ) : !conversationActive ? (
            <div className="carte flex items-center justify-center min-h-64">
              <p className="text-sm text-[#1c2b25]/60">
                Sélectionne une conversation pour lire et répondre.
              </p>
            </div>
          ) : (
            <div className="carte flex flex-col !p-0 overflow-hidden">
              <header className="px-4 py-3 border-b border-[#f1e9d6] bg-[#faf6ec]">
                <p className="font-bold text-[#0b3d2e]">
                  {conversationActive.type === "groupe" ? "👥 " : ""}
                  {titreConversation(conversationActive)}
                </p>
                <p className="text-xs text-[#1c2b25]/50">
                  {conversationActive.participants.length} participant
                  {conversationActive.participants.length > 1 ? "s" : ""}
                </p>
              </header>

              <div className="flex-1 space-y-3 p-4 max-h-[28rem] overflow-y-auto">
                {messagesActifs.length === 0 && (
                  <p className="text-sm text-[#1c2b25]/50 text-center py-8">
                    Aucun message pour l&apos;instant. Écris le premier !
                  </p>
                )}
                {messagesActifs.map((m) => {
                  const moi = m.auteurId === monId;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${moi ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                          moi
                            ? "bg-[#0b3d2e] text-[#faf6ec] rounded-br-sm"
                            : "bg-[#f1e9d6] text-[#1c2b25] rounded-bl-sm"
                        }`}
                      >
                        {!moi && (
                          <p className="text-xs font-bold text-[#135641] mb-0.5">{m.auteur}</p>
                        )}
                        <p className="whitespace-pre-line">{m.contenu}</p>
                        <p
                          className={`text-[10px] mt-1 ${moi ? "text-[#e9cf7a]/70" : "text-[#1c2b25]/50"}`}
                        >
                          {new Date(m.date).toLocaleString("fr-FR", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={basDePage} />
              </div>

              <form
                className="flex items-center gap-2 border-t border-[#f1e9d6] p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!brouillon.trim()) return;
                  envoyerMessage(conversationActive.id, brouillon);
                  setBrouillon("");
                }}
              >
                <input
                  className="champ"
                  placeholder="Ton message…"
                  value={brouillon}
                  maxLength={4000}
                  onChange={(e) => setBrouillon(e.target.value)}
                />
                <button className="btn-or shrink-0" disabled={!brouillon.trim() || enCours}>
                  Envoyer
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
