"use client";

import Link from "next/link";
import { useAuth } from "@/components/AuthProvider";
import { useTrusta } from "@/components/StoreProvider";
import type { TypeNotification } from "@/lib/types";

const icones: Record<TypeNotification, string> = {
  message: "💬",
  signalement: "🛡️",
  role: "🎖️",
  systeme: "📣",
};

export default function NotificationsPage() {
  const { notifications, pret, modeDemo, marquerNotificationsLues } = useTrusta();
  const { utilisateur, modeAuth } = useAuth();

  const nonLues = notifications.filter((n) => !n.lu).length;

  if (!pret && !modeDemo) {
    return <p className="text-sm text-[#1c2b25]/60">Chargement des notifications…</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-[#0b3d2e]">Notifications</h1>
          <p className="text-sm text-[#1c2b25]/60 mt-1">
            {nonLues > 0 ? `${nonLues} non lue${nonLues > 1 ? "s" : ""}` : "Tout est à jour."}
          </p>
        </div>
        {nonLues > 0 && (
          <button className="btn-contour !py-1.5 !text-xs" onClick={marquerNotificationsLues}>
            Tout marquer lu
          </button>
        )}
      </header>

      {modeAuth && !utilisateur ? (
        <div className="carte">
          <p className="text-sm text-[#1c2b25]/70">
            Connecte-toi pour recevoir tes notifications (nouveaux messages, signalements,
            changements de rôle).
          </p>
        </div>
      ) : notifications.length === 0 ? (
        <div className="carte">
          <p className="text-sm text-[#1c2b25]/60">
            Aucune notification pour le moment.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {notifications.map((n) => {
            const corps = (
              <>
                <span className="text-xl">{icones[n.type] ?? "📣"}</span>
                <div className="flex-1">
                  <p
                    className={`text-sm ${n.lu ? "text-[#1c2b25]/60" : "font-semibold text-[#1c2b25]"}`}
                  >
                    {n.titre}
                  </p>
                  <p className="text-xs text-[#1c2b25]/50 mt-0.5">
                    {new Date(n.date).toLocaleString("fr-FR", {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </p>
                </div>
                {!n.lu && <span className="w-2 h-2 rounded-full bg-[#d4af37] shrink-0" />}
              </>
            );
            return (
              <li key={n.id}>
                {n.lien ? (
                  <Link
                    href={n.lien}
                    className={`carte !p-3 flex items-center gap-3 transition hover:border-[#d4af37] ${
                      n.lu ? "" : "border-l-4 border-l-[#d4af37]"
                    }`}
                  >
                    {corps}
                  </Link>
                ) : (
                  <div
                    className={`carte !p-3 flex items-center gap-3 ${n.lu ? "" : "border-l-4 border-l-[#d4af37]"}`}
                  >
                    {corps}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
