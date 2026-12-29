import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import {
  AmbientLight,
  BufferGeometry,
  CircleGeometry,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  Scene,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import ConicPolygonGeometry from "three-conic-polygon-geometry";
import { geoArea } from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import carte from "world-atlas/countries-110m.json";
import { type Forme, former } from "./formes";
import { type LonLat, Trajet, versLonLat, versSphere } from "./sphere";
import { type Humeur, visage } from "./visage";

export interface Couleurs {
  mer: string;
  terre: string;
  frontiere: string;
}
export interface Flux {
  cle: string;
  de: LonLat;
  vers: LonLat;
  grains: number;
}
/** Un aliment et ses trajets : une assiette en fait circuler plusieurs à la fois. */
export interface Couche {
  forme: Forme;
  taille: number;
  flux: Flux[];
}
/** Un pays qui a un visage. */
export interface Tete {
  m49: string;
  humeur: Humeur;
}
interface Grain {
  t: Trajet;
  phase: number;
  ecart: number;
  roulis: number;
  taille: number;
}

const RELIEF = 1.013;
const VITESSE = 0.03; // radians par seconde : la même pour tous, un long trajet dure plus longtemps
const topologie = carte as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const PAYS = (feature(topologie, topologie.objects.countries) as FeatureCollection<Polygon | MultiPolygon>).features;
/** Les pays assez grands pour être dessinés sur cette carte. Les autres ont un point. */
export const DESSINES = new Set(PAYS.map((p) => String(p.id)));

/** La taille d'un visage suit celle du pays, sans devenir minuscule ni envahir le globe. */
const TAILLES = new Map(PAYS.map((p) => [String(p.id), Math.min(0.17, Math.max(0.075, 0.55 * Math.sqrt(geoArea(p))))]));

/** Un nombre fixe, tiré d'un texte : le même trajet donne toujours la même rivière. */
function graine(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}
const frac = (x: number) => x - Math.floor(x);
const Z = new Vector3(0, 0, 1);
const Y = new Vector3(0, 1, 0);
const X = new Vector3(1, 0, 0);

const EST = new Vector3();
const NORD = new Vector3();
const DEHORS = new Vector3();
const BASE = new Matrix4();
/** L'orientation d'un objet posé là : z vers le nord, y vers le ciel. Son visage reste à l'endroit. */
function debout(p: Vector3, sortie: Quaternion): Quaternion {
  DEHORS.copy(p).normalize();
  EST.crossVectors(DEHORS, Y);
  if (EST.lengthSq() < 1e-6) EST.set(1, 0, 0);
  EST.normalize();
  NORD.crossVectors(EST, DEHORS);
  return sortie.setFromRotationMatrix(BASE.makeBasis(EST, DEHORS, NORD));
}

export class Globe {
  readonly camera = new PerspectiveCamera(24, 1, 0.1, 20);
  readonly rendu: WebGLRenderer;
  private scene = new Scene();
  private monde = new Group();
  private terres: Mesh<BufferGeometry, MeshStandardMaterial>[] = [];
  private matieres: Record<"mer" | "terre", MeshStandardMaterial>;
  private peintures = new Map<string, MeshStandardMaterial>();
  private traits = new LineBasicMaterial();
  private points = new Group();
  private tetes = new Group();
  private nuages = new Group();
  private couches: { mesh: InstancedMesh; grains: Grain[] }[] = [];
  private vises = { mer: new Color(), terre: new Color(), frontiere: new Color() };
  private direction = new Quaternion();
  /** Longitude et latitude au centre de l'écran. */
  private vue: LonLat = [0, 0];
  private colore = false;

  constructor(canvas: HTMLCanvasElement, ombres = 2048) {
    this.rendu = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.rendu.shadowMap.enabled = ombres > 0;
    this.rendu.shadowMap.type = PCFShadowMap;
    this.camera.position.set(0, 0, 6);
    const matiere = () => new MeshStandardMaterial({ roughness: 0.85 });
    this.matieres = { mer: matiere(), terre: matiere() };

    const mer = new Mesh(new SphereGeometry(1, 96, 64), this.matieres.mer);
    mer.receiveShadow = true;
    this.monde.add(mer);
    for (const p of PAYS) {
      for (const morceau of p.geometry.type === "Polygon" ? [p.geometry.coordinates] : p.geometry.coordinates) {
        const terre = new Mesh(new ConicPolygonGeometry(morceau as never, 0.995, RELIEF, false, true, true, 5) as BufferGeometry, this.matieres.terre);
        terre.castShadow = terre.receiveShadow = true;
        terre.userData.pays = String(p.id);
        this.monde.add(terre);
        this.terres.push(terre);
      }
    }
    this.monde.add(new LineSegments(this.frontieres(), this.traits), this.points, this.tetes);
    this.semerNuages();

    const soleil = new DirectionalLight("#ffffff", 1.55);
    soleil.position.set(-2.4, 2.8, 4);
    soleil.castShadow = ombres > 0;
    soleil.shadow.mapSize.set(ombres, ombres);
    Object.assign(soleil.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 1, far: 9 });
    soleil.shadow.normalBias = 0.012;
    soleil.shadow.radius = 3;
    this.scene.add(this.monde, soleil, new HemisphereLight("#ffffff", "#ffffff", 1), new AmbientLight("#ffffff", 0.85));
  }

  /** Quelques nuages ronds, loin des trajets les plus chargés. */
  private semerNuages() {
    const boules = [[0, 0, 1], [0.95, -0.12, 0.7], [-0.95, -0.12, 0.75], [0.35, 0.5, 0.7], [-0.45, 0.42, 0.62]].map(([x, z, k]) => new SphereGeometry(k, 14, 10).scale(1, 0.62, 0.86).translate(x, 0, z));
    const nuage = mergeGeometries(boules);
    const matiere = new MeshStandardMaterial({ color: "#ffffff", emissive: "#ffffff", emissiveIntensity: 0.28, roughness: 1 });
    const lieux: [number, number, number][] = [[-38, 58, 0.055], [62, 62, 0.045], [150, 52, 0.055], [-135, 48, 0.05], [-22, -34, 0.055], [78, -36, 0.06], [172, -30, 0.05], [-105, -32, 0.055], [118, -52, 0.045]];
    for (const [lon, lat, taille] of lieux) {
      const n = new Mesh(nuage, matiere);
      n.castShadow = true;
      versSphere([lon, lat], 1.11, n.position);
      debout(n.position, this.r);
      n.quaternion.copy(this.r);
      n.scale.setScalar(taille);
      this.nuages.add(n);
    }
    this.scene.add(this.nuages);
  }

  private frontieres(): BufferGeometry {
    const lignes = mesh(topologie, topologie.objects.countries, (a, b) => a !== b).coordinates as LonLat[][];
    const pts: number[] = [];
    const v = new Vector3();
    for (const l of lignes) for (let i = 1; i < l.length; i++) for (const q of [l[i - 1], l[i]]) pts.push(...versSphere(q, RELIEF + 0.001, v).toArray());
    return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(pts, 3));
  }

  colorer(c: Couleurs) {
    for (const k of ["mer", "terre", "frontiere"] as const) this.vises[k].set(c[k]);
    if (!this.colore) this.approcher(1);
    this.colore = true;
  }

  /** Colore des pays ; les autres reprennent la couleur de la terre. Les tout petits reçoivent un point. */
  peindre(couleurs: Map<string, string>, lieux: Map<string, LonLat>) {
    for (const t of this.terres) {
      const c = couleurs.get(t.userData.pays as string);
      t.material = c ? this.peinture(c) : this.matieres.terre;
    }
    for (const p of [...this.points.children] as Mesh[]) {
      this.points.remove(p);
      p.geometry.dispose();
    }
    for (const [id, c] of couleurs) {
      const lieu = lieux.get(id);
      if (DESSINES.has(id) || !lieu) continue;
      const point = new Mesh(new CircleGeometry(0.02, 24), this.peinture(c));
      versSphere(lieu, RELIEF + 0.002, point.position);
      point.quaternion.setFromUnitVectors(Z, point.position.clone().normalize());
      point.userData.pays = id;
      this.points.add(point);
    }
  }
  /** Donne un visage à quelques pays. */
  animer(tetes: Tete[], lieux: Map<string, LonLat>) {
    for (const t of [...this.tetes.children] as Mesh[]) {
      this.tetes.remove(t);
      t.geometry.dispose();
    }
    for (const { m49, humeur } of tetes) {
      const lieu = lieux.get(m49);
      if (!lieu) continue;
      const plat = new CircleGeometry(1, 8).rotateX(-Math.PI / 2);
      const t = new Mesh(mergeGeometries(visage(plat, { z: 0, taille: 1, clair: true, humeur })), this.traitsVisage);
      versSphere(lieu, RELIEF + 0.004, t.position);
      debout(t.position, t.quaternion);
      t.scale.setScalar(1.9 * (TAILLES.get(m49) ?? 0.075));
      t.renderOrder = 2;
      this.tetes.add(t);
    }
  }
  private traitsVisage = new MeshBasicMaterial({ vertexColors: true, depthTest: false });
  private peinture(c: string): MeshStandardMaterial {
    let m = this.peintures.get(c);
    if (!m) this.peintures.set(c, (m = new MeshStandardMaterial({ color: c, roughness: 0.85 })));
    return m;
  }

  /** Une seule matière pour tous les grains : la jeter à chaque année obligerait à recompiler les shaders, et figerait l'écran. */
  private matiereGrain = new MeshStandardMaterial({ roughness: 0.42, vertexColors: true });

  circuler(couches: Couche[]) {
    for (const { mesh } of this.couches) {
      this.monde.remove(mesh);
      mesh.dispose();
    }
    const max = Math.max(...couches.flatMap((c) => c.flux.map((f) => f.grains)), 1);
    const teinte = new Color();
    this.couches = couches.map(({ forme, taille, flux }) => {
      const grains = flux.flatMap((f) => {
        const t = new Trajet(f.de, f.vers);
        const large = 0.016 + 0.07 * Math.sqrt(f.grains / max);
        const g = graine(f.cle);
        // Le nombre d'or répartit les grains sans les aligner, et chacun garde sa place quand leur nombre change
        return Array.from({ length: f.grains }, (_, i): Grain => {
          const h = (k: number) => frac(Math.sin((i + 1) * 12.9898 + k * 78.233 + g * 43.7) * 43758.5453);
          return { t, phase: frac(g + i * 0.618034), ecart: (h(1) + h(2) - 1) * large, roulis: h(3) * Math.PI * 2, taille: taille * (0.85 + 0.3 * h(4)) };
        });
      });
      const mesh = new InstancedMesh(former(forme), this.matiereGrain, Math.max(grains.length, 1));
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      mesh.count = grains.length;
      // Aucun grain n'a tout à fait la même teinte
      grains.forEach((g, i) => mesh.setColorAt(i, teinte.setScalar(0.94 + 0.12 * frac(g.roulis * 7))));
      this.monde.add(mesh);
      return { mesh, grains };
    });
  }

  regarder(p: LonLat, tout_de_suite = false) {
    this.vue = [p[0], Math.max(-62, Math.min(62, p[1]))];
    this.orienter();
    if (tout_de_suite) this.monde.quaternion.copy(this.direction);
  }
  /** Fait tourner le globe à la main, en pixels. */
  tirer(dx: number, dy: number) {
    const k = 78 / this.rendu.domElement.clientHeight;
    this.regarder([this.vue[0] - dx * k, this.vue[1] + dy * k]);
  }
  private orienter() {
    const [lon, lat] = this.vue;
    this.direction.setFromAxisAngle(X, (lat * Math.PI) / 180).multiply(new Quaternion().setFromAxisAngle(Y, (-lon * Math.PI) / 180));
  }

  /** Rapproche les couleurs et la direction de ce qui est demandé. 1 : tout de suite. */
  approcher(part: number) {
    this.matieres.mer.color.lerp(this.vises.mer, part);
    this.matieres.terre.color.lerp(this.vises.terre, part);
    this.traits.color.lerp(this.vises.frontiere, part);
    this.monde.quaternion.slerp(this.direction, part);
  }

  private p = new Vector3();
  private haut = new Vector3();
  private e = new Vector3();
  private m = new Matrix4();
  private r = new Quaternion();
  private s = new Quaternion();
  /** Place les grains à l'instant s, en secondes, puis dessine. */
  dessiner(s: number) {
    const { p, haut, e, m, r } = this;
    for (const { mesh, grains } of this.couches) {
      for (let i = 0; i < grains.length; i++) {
        const g = grains[i];
        const u = frac(g.phase + (s * VITESSE) / g.t.angle);
        g.t.point(u, g.ecart, p);
        // Chacun avance debout, en sautillant et en se dandinant
        const pas = s * 4.2 + g.roulis;
        const saut = Math.abs(Math.sin(pas));
        p.multiplyScalar(1 + 0.011 * saut);
        debout(p, r);
        r.multiply(this.s.setFromAxisAngle(Y, 0.2 * Math.sin(pas) + 0.12 * Math.sin(g.roulis * 3)));
        const k = g.taille * Math.min(1, u / 0.04, (1 - u) / 0.04);
        mesh.setMatrixAt(i, m.compose(p, r, e.set(k * (1.06 - 0.09 * saut), k, k * (0.94 + 0.1 * saut))));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    // Un visage de l'autre côté du globe ne doit pas se voir au travers
    for (const t of this.tetes.children) t.visible = haut.copy(t.position).applyQuaternion(this.monde.quaternion).z > 0.3;
    this.nuages.quaternion.copy(this.monde.quaternion).multiply(this.s.setFromAxisAngle(Y, s * 0.006));
    this.rendu.render(this.scene, this.camera);
  }

  taille(cote: number, densite: number) {
    this.rendu.setPixelRatio(densite);
    this.rendu.setSize(cote, cote, false);
  }

  private rayon = new Raycaster();
  /** Le pays sous ce point de l'écran (de -1 à 1). En mer, le petit pays le plus proche. */
  sous(x: number, y: number, petits: Map<string, LonLat>): string | null {
    this.rayon.setFromCamera(new Vector2(x, y), this.camera);
    const [touche] = this.rayon.intersectObjects(this.monde.children.filter((o) => o instanceof Mesh && !(o instanceof InstancedMesh)), false);
    if (!touche) return null;
    if (touche.object.userData.pays) return touche.object.userData.pays as string;
    const [lon, lat] = versLonLat(this.monde.worldToLocal(touche.point.clone()));
    let proche: string | null = null;
    let d = 2.2;
    for (const [id, [a, b]] of petits) {
      const ici = Math.hypot((((a - lon + 540) % 360) - 180) * Math.cos((lat * Math.PI) / 180), b - lat);
      if (ici < d) [proche, d] = [id, ici];
    }
    return proche;
  }

  fermer() {
    this.circuler([]);
    this.scene.traverse((o) => o instanceof Mesh && o.geometry.dispose());
    this.rendu.dispose();
  }
}
