import { type BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, Mesh, MeshBasicMaterial, Quaternion, QuadraticBezierCurve3, Raycaster, SphereGeometry, TubeGeometry, Vector3, DoubleSide } from "three";

export type Humeur = "joie" | "peine";
export interface Pose {
  /** Hauteur du visage sur l'aliment, de -0,5 (bas) à 0,5 (haut). */
  z: number;
  taille: number;
  /** Un cerne blanc autour des yeux, pour les aliments foncés. */
  clair: boolean;
  humeur: Humeur;
}

const NOIR = "#33202A";
const ROSE = "#FF8FA8";
const Y = new Vector3(0, 1, 0);
const BAS = new Vector3(0, -1, 0);

function teindre(g: BufferGeometry, couleur: string): BufferGeometry {
  const c = new Color(couleur);
  const n = g.attributes.position.count;
  g.setAttribute("color", new Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3));
  g.deleteAttribute("uv");
  return g.index ? g.toNonIndexed() : g;
}

/** Deux yeux qui brillent, deux joues et une bouche, posés sur la surface vue de face (depuis y). */
export function visage(corps: BufferGeometry, { z, taille, clair, humeur }: Pose): BufferGeometry[] {
  const cible = new Mesh(corps, new MeshBasicMaterial({ side: DoubleSide }));
  const rayon = new Raycaster();
  /** Le point de la surface en face de (x, z), et son orientation. */
  const surface = (x: number, h: number) => {
    rayon.set(new Vector3(x, 3, h), BAS);
    const [t] = rayon.intersectObject(cible);
    const normale = t?.face?.normal.clone() ?? Y.clone();
    if (normale.y < 0) normale.negate();
    // Mi-surface, mi-face : le visage suit la rondeur sans se tordre dans les creux
    return { p: t?.point ?? new Vector3(x, 0.1, h), q: new Quaternion().setFromUnitVectors(Y, normale.lerp(Y, 0.5).normalize()) };
  };
  const poser = (g: BufferGeometry, x: number, h: number, dessus = 0) => {
    const { p, q } = surface(x, h);
    return g.applyQuaternion(q).translate(p.x, p.y + dessus, p.z);
  };
  const boule = (l: number, h: number, epais: number) => new SphereGeometry(1, 14, 10).scale(l, epais, h);

  const k = taille;
  // Une banane n'a pas son milieu en x = 0 : on cherche les deux bords à la hauteur des yeux
  const bords = Array.from({ length: 61 }, (_, i) => (i - 30) / 40).filter((x) => {
    rayon.set(new Vector3(x, 3, z), BAS);
    return rayon.intersectObject(cible).length > 0;
  });
  const milieu = ((bords[0] ?? 0) + (bords.at(-1) ?? 0)) / 2;
  const demi = ((bords.at(-1) ?? 0.5) - (bords[0] ?? -0.5)) / 2;
  const joue = Math.min(0.245 * k, demi - 0.055 * k);
  const morceaux: BufferGeometry[] = [];
  for (const cote of [-1, 1]) {
    const x = milieu + cote * 0.15 * k;
    const h = z + 0.05 * k;
    if (clair) morceaux.push(teindre(poser(boule(0.068 * k, 0.086 * k, 0.018 * k), x, h), "#FFF6EC"));
    morceaux.push(teindre(poser(boule(0.05 * k, 0.068 * k, 0.026 * k), x, h, clair ? 0.012 * k : 0), NOIR));
    morceaux.push(teindre(poser(boule(0.021 * k, 0.023 * k, 0.012 * k), x + 0.016 * k, h + 0.026 * k, 0.026 * k), "#FFFFFF"));
    morceaux.push(teindre(poser(new CircleGeometry(0.05 * k, 16).rotateX(-Math.PI / 2).scale(1.25, 1, 0.85), milieu + cote * joue, z - 0.05 * k, 0.012 * k), ROSE));
    if (humeur === "peine") morceaux.push(teindre(poser(boule(0.02 * k, 0.034 * k, 0.014 * k), milieu + cote * 0.17 * k, z - 0.055 * k, 0.018 * k), "#8FD8FF"));
  }
  // La bouche : un arc, dans un sens ou dans l'autre
  const creux = humeur === "joie" ? -0.05 : 0.045;
  const niveau = z - (humeur === "joie" ? 0.03 : 0.075) * k;
  const y = Math.max(...[-0.05, 0, 0.05].map((x) => surface(milieu + x * k, niveau).p.y)) + 0.012 * k; // par-dessus le sillon du café
  const bouche = new QuadraticBezierCurve3(new Vector3(milieu - 0.05 * k, y, niveau), new Vector3(milieu, y + 0.004 * k, niveau + 2 * creux * k), new Vector3(milieu + 0.05 * k, y, niveau));
  morceaux.push(teindre(new TubeGeometry(bouche, 10, 0.013 * k, 6), clair ? "#FFF6EC" : NOIR));
  return morceaux;
}
