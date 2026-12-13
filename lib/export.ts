"use client";

/**
 * Export CSV (ouvrable dans Excel / LibreOffice) côté navigateur.
 * Pas de dépendance externe ; encodage BOM pour les accents en Excel.
 */
export function exporterCSV(nomFichier: string, lignes: (string | number)[][]): void {
  const echapper = (valeur: string | number): string => {
    const s = String(valeur);
    if (/[";\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = lignes.map((l) => l.map(echapper).join(";")).join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = nomFichier;
  document.body.appendChild(lien);
  lien.click();
  document.body.removeChild(lien);
  URL.revokeObjectURL(url);
}
