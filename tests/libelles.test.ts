import { describe, expect, it } from "vitest";
import {
  libellesRoleMembre,
  libellesStatutMembre,
  libellesStatutPaiement,
  libellesStatutSignalement,
  libellesTypeSignalement,
  type RoleMembre,
  type StatutMembre,
  type StatutPaiement,
  type StatutSignalement,
  type TypeSignalement,
} from "@/lib/types";
import { etatInitial } from "@/lib/donnees";

/** Garde-fous de cohérence : chaque valeur d'un type doit avoir un libellé
 * français, sinon l'interface afficherait des clés brutes. */

describe("libellés de référence", () => {
  it("chaque statut de paiement a un libellé", () => {
    const valeurs: StatutPaiement[] = [
      "attendu",
      "declare",
      "confirme",
      "rejete",
      "annule",
      "rembourse",
    ];
    for (const v of valeurs) expect(libellesStatutPaiement[v]).toBeTruthy();
  });

  it("chaque rôle a un libellé", () => {
    const valeurs: RoleMembre[] = ["membre", "moderateur", "tresorier", "administrateur"];
    for (const v of valeurs) expect(libellesRoleMembre[v]).toBeTruthy();
  });

  it("chaque statut de membre a un libellé", () => {
    const valeurs: StatutMembre[] = ["actif", "suspendu"];
    for (const v of valeurs) expect(libellesStatutMembre[v]).toBeTruthy();
  });

  it("chaque statut de signalement a un libellé", () => {
    const valeurs: StatutSignalement[] = ["ouvert", "traite", "rejete"];
    for (const v of valeurs) expect(libellesStatutSignalement[v]).toBeTruthy();
  });

  it("chaque type de signalement a un libellé", () => {
    const valeurs: TypeSignalement[] = ["post", "projet", "membre", "autre"];
    for (const v of valeurs) expect(libellesTypeSignalement[v]).toBeTruthy();
  });
});

describe("données de démonstration (mode local)", () => {
  it("respectent la structure attendue de l'état", () => {
    expect(Array.isArray(etatInitial.posts)).toBe(true);
    expect(Array.isArray(etatInitial.membres)).toBe(true);
    expect(Array.isArray(etatInitial.cotisations)).toBe(true);
    expect(Array.isArray(etatInitial.signalements)).toBe(true);
    expect(Array.isArray(etatInitial.conversations)).toBe(true);
    expect(Array.isArray(etatInitial.messages)).toBe(true);
    expect(Array.isArray(etatInitial.notifications)).toBe(true);
  });

  it("chaque cotisation de démo porte un statut valide", () => {
    for (const c of etatInitial.cotisations) {
      expect(libellesStatutPaiement[c.statut]).toBeTruthy();
      // Cohérence : déclarée/confirmée ⇒ payee vrai.
      if (c.statut === "declare" || c.statut === "confirme") {
        expect(c.payee).toBe(true);
      }
      if (c.statut === "attendu") {
        expect(c.payee).toBe(false);
      }
    }
  });
});
