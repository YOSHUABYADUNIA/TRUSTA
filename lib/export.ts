"use client";

import { construireFichierCSV } from "@/lib/csv";

/**
 * Export CSV (ouvrable dans Excel / LibreOffice) côté navigateur.
 * Pas de dépendance externe ; la construction du contenu est factorisée
 * dans lib/csv.ts (pure, couverte par les tests).
 */
export function exporterCSV(nomFichier: string, lignes: (string | number)[][]): void {
  const blob = new Blob([construireFichierCSV(lignes)], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nomFichier;
  document.body.appendChild(lien);
  lien.click();
  document.body.removeChild(lien);
  URL.revokeObjectURL(url);
}
