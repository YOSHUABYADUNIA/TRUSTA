import { describe, expect, it } from "vitest";
import { construireCSV, construireFichierCSV, echapperValeurCSV } from "@/lib/csv";

describe("echapperValeurCSV", () => {
  it("ne modifie pas une valeur simple", () => {
    expect(echapperValeurCSV("Fatou N.")).toBe("Fatou N.");
  });

  it("laisse les nombres tels quels", () => {
    expect(echapperValeurCSV(5000)).toBe("5000");
  });

  it("échappe les guillemets en les doublant", () => {
    expect(echapperValeurCSV('l"or')).toBe('"l""or"');
  });

  it("entoure d'un champ contenant un point-virgule", () => {
    expect(echapperValeurCSV("a;b")).toBe('"a;b"');
  });

  it("entoure d'un champ contenant un retour à la ligne", () => {
    expect(echapperValeurCSV("ligne1\nligne2")).toBe('"ligne1\nligne2"');
  });
});

describe("construireCSV", () => {
  it("sépare les champs par des points-virgules et les lignes par CRLF", () => {
    const csv = construireCSV([
      ["Membre", "Montant"],
      ["Awa D.", 5000],
    ]);
    expect(csv).toBe("Membre;Montant\r\nAwa D.;5000");
  });

  it("échappe et préserve les champs complexes", () => {
    const csv = construireCSV([
      ["Motif", 1],
      ['Elle a dit "merci"; vraiment', 2],
    ]);
    const lignes = csv.split("\r\n");
    expect(lignes[0]).toBe("Motif;1");
    expect(lignes[1]).toBe('"Elle a dit ""merci""; vraiment";2');
  });

  it("gère un tableau vide", () => {
    expect(construireCSV([])).toBe("");
  });
});

describe("construireFichierCSV", () => {
  it("préfixe le BOM UTF-8 pour Excel", () => {
    const fichier = construireFichierCSV([["Période"], ["Décembre 2026"]]);
    expect(fichier.charCodeAt(0)).toBe(0xfeff);
    expect(fichier.slice(1)).toBe("Période\r\nDécembre 2026");
  });
});
