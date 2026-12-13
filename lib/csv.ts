/**
 * Construction d'un CSV (ouvrable dans Excel / LibreOffice), pure et
 * testable : séparateur `;`, échappement des guillemets/retours à la
 * ligne, BOM UTF-8 pour les accents sous Excel.
 */

export function echapperValeurCSV(valeur: string | number): string {
  const s = String(valeur);
  if (/[";\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function construireCSV(lignes: (string | number)[][]): string {
  return lignes.map((l) => l.map(echapperValeurCSV).join(";")).join("\r\n");
}

/** Ligne complète avec BOM (à écrire telle quelle dans un fichier). */
export function construireFichierCSV(lignes: (string | number)[][]): string {
  return `\uFEFF${construireCSV(lignes)}`;
}
