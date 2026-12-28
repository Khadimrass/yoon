import { useEffect, useState } from "react";
import type { IdAliment, IdIngredient, IdPlat } from "./aliments";
import type { Panier } from "./calculs";

export interface Pays {
  m49: string;
  iso: string;
  lieu: [number, number];
}
export interface Monde {
  annees: number[];
  /** Dernière année où presque tous les pays ont déclaré. */
  complete: number;
  pays: Pays[];
  parIso: Map<string, number>;
  constat: { echanges: number; accord_a_10_pct: number; parts: Record<string, number>; ecartes: [string, number, string, string, number][] };
}
export interface Flux {
  monde: number[];
  /** vendeur, acheteur, puis les tonnes de chaque année. */
  couples: [number, number, ...number[]][];
  recoltes: Record<string, number[]> | null;
}
export interface Assiettes {
  annee: number;
  plats: Record<IdPlat, IdIngredient[]>;
  ingredients: Record<IdIngredient, { recolte_connue: boolean; pays: Record<string, Panier> }>;
}

const memoire = new Map<string, Promise<unknown>>();
/** Un fichier n'est demandé qu'une fois. Un échec n'est pas gardé : on peut réessayer. */
export function lire<T>(nom: string): Promise<T> {
  let p = memoire.get(nom);
  if (!p) {
    p = fetch(`/donnees/${nom}.json`).then((r) => {
      if (!r.ok || !r.headers.get("content-type")?.includes("json")) throw new Error(`${nom} : ${r.status}`);
      return r.json();
    });
    p.catch(() => memoire.delete(nom));
    memoire.set(nom, p);
  }
  return p as Promise<T>;
}

interface MondeBrut extends Omit<Monde, "pays" | "parIso"> {
  pays: [string, string, number, number][];
}
export const lireMonde = () =>
  lire<MondeBrut>("monde").then((m): Monde => {
    const pays = m.pays.map(([m49, iso, lon, lat]): Pays => ({ m49, iso, lieu: [lon, lat] }));
    return { ...m, pays, parIso: new Map(pays.map((p, i) => [p.iso.toLowerCase(), i])) };
  });

export type Etat<T> = { donnee?: T; cle?: string; erreur?: boolean };
/** Garde l'ancienne donnée pendant le chargement de la suivante : l'écran ne se vide jamais. */
export function useDonnee<T>(cle: string, charger: () => Promise<T>): Etat<T> & { recommencer: () => void } {
  const [etat, poser] = useState<Etat<T>>({});
  const [essai, reessayer] = useState(0);
  useEffect(() => {
    let vivant = true;
    charger().then(
      (donnee) => vivant && poser({ donnee, cle }),
      () => vivant && poser((e) => ({ ...e, erreur: true })),
    );
    return () => void (vivant = false);
    // `charger` change à chaque rendu : seule la clé compte
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, essai]);
  return { ...etat, recommencer: () => (poser((e) => ({ ...e, erreur: false })), reessayer((n) => n + 1)) };
}
export const useMonde = () => useDonnee("monde", lireMonde);
export const useFlux = (id: IdAliment) => useDonnee(id, () => lire<Flux>(id));
export const useAssiettes = () => useDonnee("assiette", () => lire<Assiettes>("assiette"));
