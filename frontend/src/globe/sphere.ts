import { geoDistance } from "d3-geo";
import { Vector3 } from "three";

export type LonLat = [number, number];

/** Longitude et latitude vers la sphère, dans le même repère que les pays en relief. */
export function versSphere([lon, lat]: LonLat, rayon = 1, sortie = new Vector3()): Vector3 {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((90 - lon) * Math.PI) / 180;
  return sortie.set(rayon * Math.sin(phi) * Math.cos(theta), rayon * Math.cos(phi), rayon * Math.sin(phi) * Math.sin(theta));
}

export function versLonLat(p: Vector3): LonLat {
  const r = p.length();
  const lon = 90 - (Math.atan2(p.z, p.x) * 180) / Math.PI;
  return [((lon + 540) % 360) - 180, 90 - (Math.acos(p.y / r) * 180) / Math.PI];
}

/** Où regarder pour voir à la fois le pays choisi et ceux qui comptent le plus. */
export function milieu(depart: LonLat, autres: { lieu: LonLat; part: number }[]): LonLat {
  const m = versSphere(depart, 1.1);
  for (const { lieu, part } of autres) m.addScaledVector(versSphere(lieu), part);
  if (m.lengthSq() < 0.01) return depart;
  const [lon, lat] = versLonLat(m);
  return [lon, Math.max(-20, Math.min(34, lat))];
}

/** Un trajet au-dessus du globe, au plus court. Plus il est long, plus il monte. */
export class Trajet {
  readonly angle: number;
  private a = new Vector3();
  private b = new Vector3();
  private cote = new Vector3();
  private hauteur: number;
  private sol = 1.03;

  constructor(depart: LonLat, arrivee: LonLat) {
    versSphere(depart, 1, this.a);
    versSphere(arrivee, 1, this.b);
    this.angle = Math.max(geoDistance(depart, arrivee), 0.02);
    this.cote.crossVectors(this.a, this.b);
    if (this.cote.lengthSq() < 1e-6) this.cote.set(0, 1, 0);
    this.cote.normalize();
    this.hauteur = 0.02 + 0.16 * this.angle;
  }

  /** t va de 0 (départ) à 1 (arrivée) ; ecart décale sur le côté, comme la largeur d'une rivière. */
  point(t: number, ecart: number, sortie: Vector3): Vector3 {
    const s = Math.sin(this.angle);
    sortie.copy(this.a).multiplyScalar(Math.sin((1 - t) * this.angle) / s);
    sortie.addScaledVector(this.b, Math.sin(t * this.angle) / s);
    const arche = Math.sin(Math.PI * t);
    sortie.addScaledVector(this.cote, ecart * Math.sqrt(Math.max(arche, 0)));
    return sortie.normalize().multiplyScalar(this.sol + this.hauteur * arche);
  }
}
