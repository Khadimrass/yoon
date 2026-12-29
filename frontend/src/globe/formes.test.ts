import { existsSync } from "node:fs";
import { former, TOUTES } from "./formes";

it.each(TOUTES)("%s a un visage, devant, et ses deux images", (forme) => {
  const g = former(forme);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  expect([min.x, max.x, min.z, max.z].every((v) => Number.isFinite(v) && Math.abs(v) < 0.9)).toBe(true);
  // Le visage est du côté du regard (y positif) : c'est le point le plus sombre des yeux
  const [pos, col] = [g.attributes.position, g.attributes.color];
  const yeux = Array.from({ length: pos.count }, (_, i) => i).filter((i) => Math.abs(col.getX(i) - 0.0331) < 0.001 && Math.abs(col.getY(i) - 0.0144) < 0.001);
  expect(yeux.length).toBeGreaterThan(100);
  expect(yeux.reduce((s, i) => s + pos.getY(i), 0)).toBeGreaterThan(0);
  expect(existsSync(`public/img/${forme}.webp`) && existsSync(`public/img/${forme}-triste.webp`)).toBe(true);
});

it("la peine change la bouche et ajoute des larmes", () => {
  expect(former("cacao", "peine").attributes.position.count).toBeGreaterThan(former("cacao").attributes.position.count);
});
