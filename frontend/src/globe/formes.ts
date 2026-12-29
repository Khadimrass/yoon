import { type BufferGeometry, BoxGeometry, Color, Float32BufferAttribute, SphereGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { type Humeur, visage } from "./visage";

type Deforme = (p: Vector3) => void;
type Teinte = (p: Vector3, n: Vector3) => string | [string, string, number];

const cloche = (x: number, l: number) => Math.exp(-(x * x) / (l * l));
/** De petites bosses régulières, sans hasard. */
const bosses = (p: Vector3, f: number) => Math.sin(p.x * f + 1) * Math.sin(p.y * f + 2) * Math.sin(p.z * f + 3);

/** Part d'une boule (ou d'un cube), la déforme, la colore. L'aliment est couché le long de z, y vers le haut. */
function modeler(deforme: Deforme, teinte: Teinte, l = 20, h = 14, base?: BufferGeometry): BufferGeometry {
  const g = base ?? new SphereGeometry(0.5, l, h).rotateX(Math.PI / 2);
  const pos = g.attributes.position;
  const depart = Array.from({ length: pos.count }, (_, i) => new Vector3().fromBufferAttribute(pos, i));
  depart.forEach((d, i) => {
    const p = d.clone();
    deforme(p);
    pos.setXYZ(i, p.x, p.y, p.z);
  });
  g.computeVertexNormals();
  const couleurs: number[] = [];
  const n = new Vector3();
  depart.forEach((d, i) => {
    const t = teinte(d, n.fromBufferAttribute(g.attributes.normal, i));
    const c = typeof t === "string" ? new Color(t) : new Color(t[0]).lerp(new Color(t[1]), Math.min(1, Math.max(0, t[2])));
    couleurs.push(c.r, c.g, c.b);
  });
  g.setAttribute("color", new Float32BufferAttribute(couleurs, 3));
  g.deleteAttribute("uv");
  return g;
}

/** Les formes nues. z est le haut de l'aliment, y son devant : c'est là qu'ira le visage. */
const NUES = {
  cacao: () => modeler((p) => { p.x *= 0.62 + 0.14 * p.z; p.y *= 0.42; }, (p) => ["#6B2B1C", "#8E4630", bosses(p, 9) + 0.4]),
  cafe: () =>
    modeler((p) => {
      p.x *= 0.72;
      const dos = p.y <= 0;
      p.y *= dos ? 0.62 : 0.34;
      if (!dos) p.y -= 0.17 * cloche(p.x - 0.05 * Math.sin(p.z * 7), 0.05) * (1 - 3.4 * p.z * p.z);
    }, (p) => ["#4A2415", "#2A120A", p.y > 0 ? cloche(p.x - 0.05 * Math.sin(p.z * 7), 0.07) : 0], 40, 26),
  riz: () => modeler((p) => { const l = 0.3 * (1 - 0.35 * Math.abs(p.z)); p.x *= l; p.y *= l; }, () => "#FFFDF2", 10, 10),
  ble: () => modeler((p) => { p.x *= 0.5; p.y *= 0.42; if (p.y > 0) p.y -= 0.08 * cloche(p.x, 0.05); }, (p) => ["#E3A53A", "#B26F18", p.y > 0 ? cloche(p.x, 0.07) : 0.1], 20, 12),
  mais: () => modeler((p) => { const l = 0.5 + 0.42 * (p.z + 0.5); p.x = Math.sign(p.x) * Math.pow(Math.abs(p.x) * 2, 0.7) * 0.5 * l; p.y *= 0.5 * l; }, (p) => ["#FFC21A", "#FFF0C0", (-p.z - 0.2) * 3]),
  the: () => modeler((p) => { p.x *= 0.46 * (1 - 1.1 * p.z * p.z); p.y = p.y * 0.1 + 0.5 * p.z * p.z + 0.9 * p.x * p.x; }, (p) => ["#2F7D3A", "#A9CF6B", cloche(p.x, 0.05)], 24, 18),
  banane: () =>
    modeler((p) => {
      const e = 0.3 * Math.pow(1 - Math.pow(Math.abs(p.z * 2), 3.4) * 0.86, 0.75);
      const r = Math.hypot(p.x, p.y) || 1;
      const plein = Math.sqrt(Math.max(0.0001, 0.25 - p.z * p.z)) || 1;
      p.x *= (e * 0.5) / plein; p.y *= (e * 0.5) / plein;
      if (r) p.y += 0.85 * p.z * p.z - 0.1;
    }, (p) => (p.z > 0.47 ? "#5B4718" : p.z < -0.485 ? "#3B2A10" : ["#FFD21F", "#B9C832", (p.z - 0.3) * 4]), 14, 30),
  sucre: () => modeler((p) => { p.multiplyScalar(0.8 + 0.02 * bosses(p, 30)); }, () => "#FFFFFF", 0, 0, new BoxGeometry(0.72, 0.72, 0.72, 1, 1, 1)),
  huile: () => modeler((p) => { p.x *= 0.66 - 0.22 * p.z; p.y *= 0.66 - 0.22 * p.z; }, (p) => ["#E8461E", "#3A0E12", (p.z - 0.05) * 3.2]),
  soja: () => modeler((p) => { p.x *= 0.8; p.y *= 0.8; p.z *= 0.92; }, (p) => (p.y > 0.42 && Math.abs(p.z) < 0.18 ? "#6B4A22" : "#EBCB82"), 20, 16),
  arachide: () => modeler((p) => { const l = 0.44 + 0.11 * Math.cos(p.z * 4 * Math.PI + Math.PI) + 0.035 * Math.sin(p.z * 60) * 0.6; p.x *= l * 1.05; p.y *= l; }, (p) => ["#D9A45C", "#A8712F", 0.5 + 0.5 * Math.sin(p.z * 60) * Math.sin(Math.atan2(p.y, p.x) * 8)], 24, 34),
  oignon: () => modeler((p) => { const t = Math.max(0, p.z * 2); const l = 0.98 * (1 - 0.92 * Math.pow(t, 5)); p.x *= l; p.y *= l; p.z = p.z * 0.82 + 0.28 * Math.pow(t, 8); }, (p) => (p.z > 0.47 ? "#C99A4B" : ["#C4507E", "#8E2657", 0.5 + 0.5 * Math.sin(Math.atan2(p.y, p.x) * 12)]), 36, 24),
  tomate: () => modeler((p) => { const a = Math.atan2(p.y, p.x); const l = 1 + 0.035 * Math.cos(a * 5); p.x *= l; p.y *= l; p.z *= 0.78; const r = Math.hypot(p.x, p.y); if (p.z > 0) p.z -= 0.13 * cloche(r, 0.16); }, (p) => { const a = Math.atan2(p.y, p.x); return p.z > 0 && Math.hypot(p.x, p.y) < 0.13 + 0.12 * Math.max(0, Math.cos(a * 5)) ? "#2E7D32" : "#E5301F"; }, 40, 30),
  patate: () => modeler((p) => { p.x *= 0.72; p.y *= 0.6; p.multiplyScalar(1 + 0.09 * bosses(p, 6)); }, (p) => ["#D8A860", "#A9763A", bosses(p, 17) * 1.6]),
  orange: () => modeler((p) => { p.multiplyScalar(0.92 + 0.006 * Math.sin(p.x * 70) * Math.sin(p.y * 70)); }, (p) => (p.z > 0.485 ? "#3E7D2B" : "#FF8A12"), 28, 22),
  mangue: () => modeler((p) => { p.x *= 0.66; p.y *= 0.74; p.y += 0.12 * p.z; p.multiplyScalar(1 - 0.12 * p.z); }, (p) => (p.y > 0 ? ["#FFB01F", "#E23B2E", p.y * 2.4 + p.z * 0.6] : ["#FFB01F", "#7BA834", -p.y * 1.6 - p.z * 0.4]), 24, 18),
  poivre: () => modeler((p) => { p.multiplyScalar(0.9 + 0.12 * bosses(p, 13)); }, (p) => ["#2B2320", "#5A4A40", bosses(p, 13) + 0.35], 26, 20),
  vanille: () => modeler((p) => { p.x *= 0.09; p.y *= 0.07; p.x += 0.07 * Math.sin(p.z * 5); p.z *= 1.25; }, (p) => ["#3A2014", "#5C3420", bosses(p, 20) + 0.4], 8, 24),
  carotte: () => modeler((p) => { const l = 0.34 * (0.62 - 0.9 * p.z) * (1 + 0.04 * Math.sin(p.z * 40)); p.x *= Math.max(0.1, l * 1.35 + 0.05); p.y *= Math.max(0.1, l * 1.35 + 0.05); if (p.z < -0.42) p.z -= 0.12 * cloche(Math.hypot(p.x, p.y), 0.07); }, (p) => (p.z < -0.45 ? "#3F8F3A" : ["#F57C1F", "#D85F10", 0.5 + 0.5 * Math.sin(p.z * 40)]), 16, 30),
  chou: () => modeler((p) => { p.multiplyScalar(0.94 + 0.05 * Math.sin(Math.atan2(p.y, p.x) * 7 + p.z * 9)); }, (p) => ["#B5DC8C", "#E4F3C8", Math.sin(Math.atan2(p.y, p.x) * 5 + p.z * 4) ** 6], 40, 26),
  aubergine: () => modeler((p) => { const l = 0.6 + 0.34 * Math.sin((0.5 - p.z) * 2.4 - 0.4); p.x *= l; p.y *= l; p.y += 0.16 * p.z * p.z; }, (p) => (p.z > 0.4 ? "#4F8A3C" : ["#4B1E5E", "#2E103D", bosses(p, 5) + 0.3]), 22, 24),
  piment: () => modeler((p) => { const l = 0.3 * (0.75 + 0.9 * p.z); p.x *= Math.max(l, 0.04); p.y *= Math.max(l, 0.04); p.y += 0.5 * p.z * p.z; }, (p) => (p.z > 0.44 ? "#3E8E3A" : "#DB2B1E"), 14, 26),
  citron: () => modeler((p) => { const l = 0.72 * (1 - 0.12 * cloche(Math.abs(p.z) - 0.46, 0.06)); p.x *= l; p.y *= l; p.z += Math.sign(p.z) * 0.1 * Math.max(0, Math.abs(p.z) - 0.42) * 10 * 0.8; }, () => "#FFE033", 22, 26),
  poischiche: () => modeler((p) => { p.multiplyScalar(0.86 + 0.06 * bosses(p, 8)); if (p.z > 0.36) p.z += (p.z - 0.36) * 0.9; }, (p) => ["#E6C07A", "#C99A4C", bosses(p, 14) + 0.4], 22, 18),
  lentille: () => modeler((p) => { p.y *= 0.34; }, (p) => ["#C97B3A", "#8F4E20", Math.hypot(p.x, p.z) * 1.4 - 0.2], 22, 12),
  olive: () => modeler((p) => { p.x *= 0.68; p.y *= 0.68; }, (p) => (p.z > 0.47 ? "#C2453B" : ["#8E9E34", "#5E6E1E", bosses(p, 6) + 0.3]), 18, 16),
  goutte: () => modeler((p) => { const l = 0.78 * Math.pow(Math.max(0, 0.5 - p.z), 0.45); p.x *= l; p.y *= l; }, (p) => ["#F6C228", "#FFE99A", (p.y + p.x) * 1.2], 20, 26),
  poulet: () => modeler((p) => { const l = p.z > 0.05 ? 0.16 + 0.05 * Math.sign(Math.max(0, p.z - 0.4)) : 0.16 + 0.62 * Math.sin(Math.min(1, (0.05 - p.z) / 0.3) * 1.5); p.x *= l; p.y *= l; p.z *= 1.15; }, (p) => (p.z > 0.08 ? "#FFF3DE" : ["#D98A3E", "#A85A1E", bosses(p, 12) + 0.4]), 22, 34),
  boeuf: () => modeler((p) => { p.y *= 0.3; p.x *= 0.78 + 0.2 * Math.sin(p.z * 5 + 1); }, (p) => (Math.hypot(p.x, p.z) > 0.43 ? "#FFE3D3" : ["#C2322D", "#F2B8A6", Math.sin(p.x * 26 + p.z * 11) ** 12]), 40, 26),
  agneau: () => modeler((p) => { p.y *= 0.28; const fin = p.z > 0.02 ? 0.2 : 0.8; p.x *= fin; }, (p) => (p.z > 0.04 ? "#FFF3DE" : Math.hypot(p.x, p.z + 0.1) > 0.36 ? "#F6D3BE" : "#B23A3F"), 30, 30),
  oeuf: () => modeler((p) => { const l = 0.76 - 0.16 * p.z; p.x *= l; p.y *= l; }, () => "#F3D3B0", 22, 18),
  fromage: () => modeler((p) => { p.x *= 0.5 - p.z; }, (p) => (Math.sin(p.z * 17 + 2) * Math.sin(p.x * 13 + p.y * 17) > 0.72 ? "#E0A21E" : "#FFD04A"), 0, 0, new BoxGeometry(0.95, 0.5, 1, 12, 8, 14)),
  beurre: () => modeler(() => {}, (p) => (p.z > 0.33 ? "#FFF6D2" : "#FFE48A"), 0, 0, new BoxGeometry(0.5, 0.4, 0.98, 1, 1, 6)),
} as const;

export type Forme = keyof typeof NUES;

/** Où poser le visage : sa hauteur, sa taille, et `clair` quand l'aliment est trop foncé pour des yeux noirs. */
const POSES: Partial<Record<Forme, { z?: number; taille?: number; clair?: boolean; tour?: [number, number, number]; gros?: [number, number, number] }>> = {
  cacao: { clair: true },
  cafe: { clair: true, taille: 1.1 },
  riz: { taille: 0.5, z: 0.06, gros: [1.55, 1.55, 1] },
  ble: { taille: 0.75, gros: [1.25, 1.2, 1] },
  mais: { taille: 1, z: 0.12 },
  the: { taille: 0.72, gros: [1.25, 1, 1] },
  banane: { taille: 0.55, tour: [0, 0, Math.PI / 2], gros: [1.25, 1.25, 1] },
  sucre: { taille: 0.95 },
  huile: { z: -0.12, taille: 0.95 },
  arachide: { z: -0.24, taille: 0.8 },
  oignon: { z: -0.14, taille: 1.15 },
  tomate: { z: -0.1, taille: 1.15, tour: [-0.55, 0, 0] },
  soja: { taille: 1.15, z: -0.04, tour: [0, 0, 1.25] },
  patate: { taille: 0.95 },
  orange: { z: -0.06, taille: 1.2, tour: [-0.6, 0, 0] },
  mangue: { z: -0.06 },
  poivre: { clair: true, taille: 1.2 },
  vanille: { clair: true, z: 0.05, taille: 0.42, gros: [2.6, 2.6, 0.92] },
  carotte: { z: 0.17, taille: 0.8, tour: [0, Math.PI, 0], gros: [1.2, 1.2, 1] },
  chou: { z: -0.06, taille: 1.2 },
  aubergine: { clair: true, z: -0.2, taille: 0.95 },
  piment: { z: 0.2, taille: 0.62, tour: [0, 0, Math.PI / 2], gros: [1.35, 1.35, 1] },
  citron: { taille: 1 },
  poischiche: { z: -0.08, taille: 1.1 },
  lentille: { taille: 1.15 },
  olive: { z: -0.06, taille: 0.95 },
  goutte: { z: -0.2, taille: 1 },
  poulet: { z: -0.26, taille: 1 },
  boeuf: { taille: 1.05 },
  agneau: { z: -0.18, taille: 0.95 },
  oeuf: { z: -0.08, taille: 1.1 },
  fromage: { z: -0.22, taille: 1.05 },
  beurre: { taille: 0.8 },
};

const faites = new Map<string, BufferGeometry>();
/** L'aliment avec son visage, en une seule géométrie : mille grains restent un seul appel de dessin. */
export function former(forme: Forme, humeur: Humeur = "joie"): BufferGeometry {
  const cle = `${forme}/${humeur}`;
  let g = faites.get(cle);
  if (!g) {
    const { tour, gros, z = 0, taille = 1, clair = false } = POSES[forme] ?? {};
    const nue = NUES[forme]() as BufferGeometry;
    if (tour) nue.rotateX(tour[0]).rotateY(tour[1]).rotateZ(tour[2]);
    if (gros) nue.scale(...gros);
    nue.computeBoundingBox();
    nue.translate(0, 0, -(nue.boundingBox!.min.z + nue.boundingBox!.max.z) / 2);
    faites.set(cle, (g = mergeGeometries([nue.index ? nue.toNonIndexed() : nue, ...visage(nue, { z, taille, clair, humeur })])));
  }
  return g;
}
export const TOUTES = Object.keys(NUES) as Forme[];
