import { Vector3 } from "three";
import { type LonLat, milieu, Trajet, versLonLat, versSphere } from "./sphere";

it.each<LonLat[]>([[[0, 0]], [[-5.6, 7.6]], [[179, -40]], [[-122, 65]]])("aller et retour entre la carte et la sphère : %s", (p) => {
  const [lon, lat] = versLonLat(versSphere(p));
  expect(lon).toBeCloseTo(p[0], 4);
  expect(lat).toBeCloseTo(p[1], 4);
});

it("un trajet part du sol, monte et redescend", () => {
  const t = new Trajet([-5.6, 7.6], [5, 52]);
  const h = [0, 0.5, 1].map((u) => t.point(u, 0, new Vector3()).length());
  expect(h[0]).toBeCloseTo(h[2], 5);
  expect(h[1]).toBeGreaterThan(h[0] + 0.05);
  expect(versLonLat(t.point(1, 0.05, new Vector3()))[1]).toBeCloseTo(52, 3);
});

it("reste défini pour deux points opposés ou confondus", () => {
  for (const arrivee of [[180, 0], [0, 0]] as LonLat[]) {
    const p = new Trajet([0, 0], arrivee).point(0.5, 0.02, new Vector3());
    expect(Number.isFinite(p.length())).toBe(true);
  }
});

it("regarde entre le pays et ses clients, sans basculer vers les pôles", () => {
  const [lon, lat] = milieu([-5, 7], [{ lieu: [5, 52], part: 1 }]);
  expect(lon).toBeGreaterThan(-5);
  expect(lat).toBeGreaterThan(20);
  expect(milieu([20, 80], [])[1]).toBe(34);
});
