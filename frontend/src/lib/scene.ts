import { createContext, useContext, useEffect } from "react";
import type { Couche, Tete } from "../globe/globe";
import type { LonLat } from "../globe/sphere";
import { ALIMENTS, type Theme } from "./aliments";

/** Ce que le globe doit montrer. Chaque page décrit sa scène, un seul globe la dessine. */
export interface Scene {
  theme: Theme;
  /** Change quand il faut tourner vers un autre endroit. */
  cle: string;
  vue: LonLat;
  couches: Couche[];
  /** Couleur de chaque pays, par son code M49. */
  peints: Map<string, string>;
  /** Les pays qui ont un visage. */
  tetes: Tete[];
  /** Ce que dit le globe à qui ne le voit pas. */
  description: string;
  /** La petite étiquette au survol d'un pays, par son code M49. */
  etiquette: (m49: string) => string | null;
  choisir: (m49: string) => void;
}
export const SCENE_VIDE: Scene = {
  theme: ALIMENTS.cacao.theme,
  cle: "",
  vue: [-6, 24],
  couches: [],
  peints: new Map(),
  tetes: [],
  description: "",
  etiquette: () => null,
  choisir: () => {},
};
export const ContexteScene = createContext<(s: Scene | null) => void>(() => {});

/** null : cette page n'a pas de globe. undefined : ses chiffres arrivent, on garde le globe tel quel en attendant. */
export function useScene(scene: Scene | null | undefined) {
  const poser = useContext(ContexteScene);
  useEffect(() => {
    if (scene !== undefined) poser(scene);
  }, [poser, scene]);
}
