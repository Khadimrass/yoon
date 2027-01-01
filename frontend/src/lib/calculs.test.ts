import { arret, classement, combienPour, evolution, grains, origines, partenaires, rond, unite, volumes } from "./calculs";
import type { Flux } from "./donnees";

// Pays 0 et 1 vendent ; 2 et 3 achètent. Deux années.
const flux: Flux = {
  monde: [100, 200],
  couples: [
    [0, 2, 50, 90],
    [0, 3, 30, 10],
    [1, 2, 20, 10],
    [1, 3, 0, 90],
  ],
  recoltes: null,
};

it("classe clients et fournisseurs, sans ceux qui n'ont rien échangé", () => {
  expect(partenaires(flux, 0, "vente", 1)).toEqual([{ pays: 2, tonnes: 90 }, { pays: 3, tonnes: 10 }]);
  expect(partenaires(flux, 3, "achat", 0)).toEqual([{ pays: 0, tonnes: 30 }]);
  expect(classement(flux, "vente", 0)).toEqual([{ pays: 0, tonnes: 80 }, { pays: 1, tonnes: 20 }]);
});

it("suit un pays ou le monde, année par année", () => {
  expect(volumes(flux, 0, "vente")).toEqual([80, 100]);
  expect(volumes(flux, 3, "achat")).toEqual([30, 100]);
  expect(volumes(flux, null, "vente")).toEqual([100, 200]);
});

it("ne compare que ce qui se compare", () => {
  expect(evolution([10, 11, 9, 10, 12, 15, 30], 6)).toBe(3);
  expect(evolution([10, 11, 9, 10, 12, 15, 30], 3)).toBeNull(); // trop tôt
  expect(evolution([0, 11, 9, 10, 12, 15, 30], 6)).toBeNull(); // rien au départ
  expect(evolution([90, 11, 9, 10, 12, 15, 30], 6)).toBeNull(); // un pic au départ
});

it("compte les pays qu'il faut pour atteindre une part", () => {
  const l = [50, 30, 15, 5].map((tonnes, pays) => ({ pays, tonnes }));
  expect([0.5, 0.75, 1].map((p) => combienPour(l, p))).toEqual([1, 2, 4]);
});

it("mesure ce que chaque client perdrait, les plus dépendants d'abord", () => {
  const c = arret(flux, 0, 1);
  expect(c.map((x) => x.pays)).toEqual([2, 3]);
  expect(c[0]).toMatchObject({ achetait: 100, perdu: 90, part: 0.9 });
  expect(c[1].part).toBeCloseTo(0.1);
});

it("donne au grain une valeur ronde, et assez grande pour ne pas noyer le globe", () => {
  expect([rond(5.1), rond(4990), rond(0.9), rond(13)]).toEqual([6, 5000, 1, 15]);
  expect(unite(309_448, 1_339_000)).toBe(8000);
  expect(grains(309_448, 8000)).toBe(39);
  for (const total of [70, 4_000, 9e6, 2e8]) expect(total / unite(total / 10, total)).toBeLessThanOrEqual(346);
});

describe("l'assiette", () => {
  it("met la récolte gardée au pays avec les achats", () => {
    const o = origines({ achete: 50, de: [[7, 40], [8, 10]], recolte: 80, vend: 30 }, true);
    expect(o).toEqual([{ pays: null, part: 0.5 }, { pays: 7, part: 0.4 }, { pays: 8, part: 0.1 }]);
  });
  it("ne compte pas de récolte quand tout est revendu, ou quand elle n'est pas publiée", () => {
    expect(origines({ achete: 10, de: [[7, 10]], recolte: 5, vend: 9 }, true)).toEqual([{ pays: 7, part: 1 }]);
    expect(origines({ achete: 10, de: [[7, 10]], recolte: 90 }, false)).toEqual([{ pays: 7, part: 1 }]);
    expect(origines({ achete: 0, de: [] }, true)).toEqual([]);
  });
});
