import type { Flux } from "./donnees";

/** Un partenaire et ce qu'il échange. */
export interface Part {
  pays: number;
  tonnes: number;
}
export type Sens = "vente" | "achat";

const trier = (m: Map<number, number>): Part[] => [...m].map(([pays, tonnes]) => ({ pays, tonnes })).filter((p) => p.tonnes > 0).sort((a, b) => b.tonnes - a.tonnes);
export const somme = (l: Part[]) => l.reduce((s, p) => s + p.tonnes, 0);

/** Les clients d'un pays (vente) ou ses fournisseurs (achat), du plus gros au plus petit. `i` est le rang de l'année. */
export function partenaires(flux: Flux, pays: number, sens: Sens, i: number): Part[] {
  const m = new Map<number, number>();
  for (const c of flux.couples) if ((sens === "vente" ? c[0] : c[1]) === pays) m.set(sens === "vente" ? c[1] : c[0], c[i + 2]);
  return trier(m);
}

/** Tous les vendeurs (ou acheteurs) du monde. */
export function classement(flux: Flux, sens: Sens, i: number): Part[] {
  const m = new Map<number, number>();
  for (const c of flux.couples) {
    const p = sens === "vente" ? c[0] : c[1];
    m.set(p, (m.get(p) ?? 0) + c[i + 2]);
  }
  return trier(m);
}

/** Ce qu'un pays vend ou achète, année par année. Sans pays : le commerce mondial. */
export function volumes(flux: Flux, pays: number | null, sens: Sens): number[] {
  if (pays === null) return flux.monde;
  const t = flux.monde.map(() => 0);
  for (const c of flux.couples) if ((sens === "vente" ? c[0] : c[1]) === pays) for (let i = 0; i < t.length; i++) t[i] += c[i + 2];
  return t;
}

/** Combien de fois le volume de la première année. null quand comparer n'a pas de sens : trop peu d'années, ou un départ presque nul ou isolé. */
export function evolution(v: number[], i: number): number | null {
  const debut = v.slice(0, 5).sort((a, b) => a - b)[2];
  if (i < 5 || v[i] <= 0 || v[0] < 0.01 * Math.max(...v) || v[0] < 0.4 * debut || v[0] > 2.5 * debut) return null;
  return v[i] / v[0];
}

/** Combien de pays suffisent pour atteindre cette part du total. */
export function combienPour(liste: Part[], part: number): number {
  const but = somme(liste) * part;
  let s = 0;
  return liste.findIndex((p) => (s += p.tonnes) >= but) + 1;
}

export interface Choc {
  pays: number;
  achetait: number;
  perdu: number;
  part: number;
}
/** Si ce pays gardait tout : ce que chaque acheteur perdrait de ses achats. Les plus dépendants d'abord. */
export function arret(flux: Flux, vendeur: number, i: number): Choc[] {
  const total = new Map(classement(flux, "achat", i).map((p) => [p.pays, p.tonnes]));
  return partenaires(flux, vendeur, "vente", i)
    .map(({ pays, tonnes }) => ({ pays, perdu: tonnes, achetait: total.get(pays)!, part: tonnes / total.get(pays)! }))
    .sort((a, b) => b.part - a.part);
}

/** Un nombre rond, facile à lire : 1 ; 1,5 ; 2 ; 2,5 ; 3 ; 4 ; 5 ; 6 ou 8, fois une puissance de dix. */
export function rond(x: number): number {
  const e = 10 ** Math.floor(Math.log10(x));
  return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((k) => k * e >= x * 0.985)! * e;
}

export const PAR_LIGNE = 20;
/** Ce que vaut un grain : le plus gros échange tient sur deux lignes, et le globe ne déborde pas. */
export const unite = (plusGros: number, total: number, maxGrains = 340) => rond(Math.max(plusGros / (2 * PAR_LIGNE), total / maxGrains, 0.1));
export const grains = (tonnes: number, u: number) => Math.round(tonnes / u);

/** Ce qu'un pays mange d'un ingrédient : ce qu'il récolte et garde, et ce qu'il achète. */
export interface Panier {
  achete: number;
  de: [number, number][];
  vend?: number;
  recolte?: number;
}
export interface Origine {
  /** null : le pays lui-même. */
  pays: number | null;
  part: number;
}
/** D'où vient ce qu'on y mange. Sans récolte publiée, on ne parle que des achats. */
export function origines(p: Panier, recolteConnue: boolean): Origine[] {
  const local = recolteConnue ? Math.max(0, (p.recolte ?? 0) - (p.vend ?? 0)) : 0;
  const total = local + p.achete;
  if (total <= 0) return [];
  const l: Origine[] = p.de.map(([pays, t]) => ({ pays, part: t / total }));
  if (local > 0) l.push({ pays: null, part: local / total });
  return l.sort((a, b) => b.part - a.part);
}
