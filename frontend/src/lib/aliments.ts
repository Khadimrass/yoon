import type { Forme } from "../globe/formes";
import { t } from "./langue";

/** Les couleurs d'une page. Le fond suit l'aliment choisi, tout le reste s'accorde avec lui. */
export interface Theme {
  fond: string;
  encre: string;
  mer: string;
  terre: string;
  frontiere: string;
  /** Les pays qui échangent avec le pays choisi. */
  lie: string;
  /** Le pays choisi, et ce qui se touche. */
  vif: string;
}
interface Mots {
  /** Sous l'image. */
  titre: string;
  article: string;
  nom: string;
  grain: string;
}
interface Aliment {
  fr: Mots;
  en: Mots;
  pluriel: boolean;
  feminin: boolean;
  /** Le pays montré quand on choisit l'aliment. */
  depart: string;
  taille: number;
  theme: Theme;
}

const theme = (s: string): Theme => {
  const [fond, encre, mer, terre, frontiere, lie, vif] = s.split(" ").map((c) => `#${c}`);
  return { fond, encre, mer, terre, frontiere, lie, vif };
};

export const ALIMENTS = {
  cacao: {
    fr: { titre: "Cacao", article: "Le ", nom: "cacao", grain: "fève" },
    en: { titre: "Cocoa", article: "", nom: "cocoa", grain: "bean" },
    pluriel: false, feminin: false, depart: "ci", taille: 1, theme: theme("B97850 2A1007 D9A47C F0CFAE D39B70 FFF3E2 B0124F"),
  },
  cafe: {
    fr: { titre: "Café", article: "Le ", nom: "café", grain: "grain" },
    en: { titre: "Coffee", article: "", nom: "coffee", grain: "bean" },
    pluriel: false, feminin: false, depart: "br", taille: 0.95, theme: theme("4E2A1B FFF0DF 8A5A3E C99D78 9A6846 F6E3CD F2A33A"),
  },
  the: {
    fr: { titre: "Thé", article: "Le ", nom: "thé", grain: "feuille" },
    en: { titre: "Tea", article: "", nom: "tea", grain: "leaf" },
    pluriel: false, feminin: false, depart: "ke", taille: 1.15, theme: theme("5FAF6B 0B2A14 A5D79C E6F1B4 9CCF8C FFFFFF D6431B"),
  },
  riz: {
    fr: { titre: "Riz", article: "Le ", nom: "riz", grain: "grain" },
    en: { titre: "Rice", article: "", nom: "rice", grain: "grain" },
    pluriel: false, feminin: false, depart: "in", taille: 1.35, theme: theme("DDEFD0 0E3340 7CC3DB 86BF45 6CA332 DDF0A6 E8461E"),
  },
  ble: {
    fr: { titre: "Blé", article: "Le ", nom: "blé", grain: "grain" },
    en: { titre: "Wheat", article: "", nom: "wheat", grain: "grain" },
    pluriel: false, feminin: false, depart: "ru", taille: 1, theme: theme("E5B65A 352207 F6DDA0 A9B95C 8D9E42 E6EBB4 B5301C"),
  },
  mais: {
    fr: { titre: "Maïs", article: "Le ", nom: "maïs", grain: "grain" },
    en: { titre: "Corn", article: "", nom: "corn", grain: "kernel" },
    pluriel: false, feminin: false, depart: "br", taille: 0.95, theme: theme("F9B916 332200 FFEDB3 7FB03A 66952A D5E9A2 C9321F"),
  },
  banane: {
    fr: { titre: "Banane", article: "Les ", nom: "bananes", grain: "banane" },
    en: { titre: "Banana", article: "", nom: "bananas", grain: "banana" },
    pluriel: true, feminin: true, depart: "ec", taille: 1.7, theme: theme("FFE04A 332900 FFC928 72B954 599F3D D5EFA9 D6336C"),
  },
  mangue: {
    fr: { titre: "Mangue", article: "Les ", nom: "mangues", grain: "mangue" },
    en: { titre: "Mango", article: "", nom: "mangoes", grain: "mango" },
    pluriel: true, feminin: true, depart: "pe", taille: 1.05, theme: theme("FF8066 3D0E08 FFC95C 8CBF52 72A53B E1F2B5 9C1458"),
  },
  orange: {
    fr: { titre: "Orange", article: "Les ", nom: "oranges", grain: "orange" },
    en: { titre: "Orange", article: "", nom: "oranges", grain: "orange" },
    pluriel: true, feminin: true, depart: "eg", taille: 0.85, theme: theme("FF9A2E 3A1700 FFD08A 6FAE4A 589535 D9EEB0 C22A3A"),
  },
  oignon: {
    fr: { titre: "Oignon", article: "Les ", nom: "oignons", grain: "oignon" },
    en: { titre: "Onion", article: "", nom: "onions", grain: "onion" },
    pluriel: true, feminin: false, depart: "nl", taille: 0.95, theme: theme("C77BA6 33061F F2D3E3 A5C979 89AF5C E3F1C6 7A1048"),
  },
  tomate: {
    fr: { titre: "Tomate", article: "Les ", nom: "tomates", grain: "tomate" },
    en: { titre: "Tomato", article: "", nom: "tomatoes", grain: "tomato" },
    pluriel: true, feminin: true, depart: "ma", taille: 0.95, theme: theme("D0302C FFFFFF F7AC9C 6CB155 549A3E D8EFBC FFD23F"),
  },
  patate: {
    fr: { titre: "Patate", article: "Les ", nom: "patates", grain: "patate" },
    en: { titre: "Potato", article: "", nom: "potatoes", grain: "potato" },
    pluriel: true, feminin: true, depart: "fr", taille: 1, theme: theme("E2BE85 33210A F7E8C8 9BB86A 81A04F DDE9BC B5301C"),
  },
  arachide: {
    fr: { titre: "Arachide", article: "Les ", nom: "arachides", grain: "arachide" },
    en: { titre: "Peanut", article: "", nom: "peanuts", grain: "peanut" },
    pluriel: true, feminin: true, depart: "sn", taille: 1.15, theme: theme("D99A5C 331A05 F8E0C0 8FB25A 759843 DAE8B4 B0124F"),
  },
  soja: {
    fr: { titre: "Soja", article: "Le ", nom: "soja", grain: "grain" },
    en: { titre: "Soy", article: "", nom: "soybeans", grain: "bean" },
    pluriel: false, feminin: false, depart: "br", taille: 0.85, theme: theme("A9C66C 1E2E08 E8F0C9 78A84A 608F34 D3E7A6 D6431B"),
  },
  huile: {
    fr: { titre: "Palme", article: "L’", nom: "huile de palme", grain: "fruit" },
    en: { titre: "Palm oil", article: "", nom: "palm oil", grain: "fruit" },
    pluriel: false, feminin: true, depart: "id", taille: 1, theme: theme("E0562A 2A0804 FFC593 5E9E4B 488637 CFE8B2 7A0F2E"),
  },
  sucre: {
    fr: { titre: "Sucre", article: "Le ", nom: "sucre", grain: "morceau" },
    en: { titre: "Sugar", article: "", nom: "sugar", grain: "cube" },
    pluriel: false, feminin: false, depart: "br", taille: 0.95, theme: theme("F1F4F1 1B2B33 A9DCEB A8CF72 8EB757 E2F1C4 E0357A"),
  },
  poivre: {
    fr: { titre: "Poivre", article: "Le ", nom: "poivre", grain: "grain" },
    en: { titre: "Pepper", article: "", nom: "pepper", grain: "peppercorn" },
    pluriel: false, feminin: false, depart: "vn", taille: 0.8, theme: theme("3A3431 F8EFE7 978A81 C2B6A9 A3968A F6ECE0 E0483A"),
  },
  vanille: {
    fr: { titre: "Vanille", article: "La ", nom: "vanille", grain: "gousse" },
    en: { titre: "Vanilla", article: "", nom: "vanilla", grain: "pod" },
    pluriel: false, feminin: true, depart: "mg", taille: 1.9, theme: theme("F3E2A9 332008 FFF7DD A9C06A 90A951 E2EBBB B0124F"),
  },
} satisfies Record<string, Aliment>;

export type IdAliment = keyof typeof ALIMENTS;
export const IDS = Object.keys(ALIMENTS) as IdAliment[];
export const aliment = (id: IdAliment): Aliment => ALIMENTS[id];
export const estAliment = (id: string | undefined): id is IdAliment => id !== undefined && Object.hasOwn(ALIMENTS, id);
export const mots = (id: IdAliment): Mots => t(ALIMENTS[id].fr, ALIMENTS[id].en);
/** En anglais, « rice comes » mais « bananas come ». */
export const estPluriel = (id: IdAliment) => ALIMENTS[id].pluriel || (t(false, true) && id === "soja");

/** « tout son cacao », « toutes ses bananes », et « tous leurs oignons » quand le pays est au pluriel. */
export function toutSon(id: IdAliment, plusieurs: boolean): string {
  const { feminin: f, pluriel: p } = ALIMENTS[id];
  if (t(false, true)) return plusieurs ? "all their " : "all its ";
  const tout = p ? (f ? "toutes" : "tous") : f ? "toute" : "tout";
  if (plusieurs) return `${tout} leur${p ? "s" : ""} `;
  return `${tout} ${p ? "ses" : f && !/^[aeiouh]/.test(ALIMENTS[id].fr.nom) ? "sa" : "son"} `;
}

/** Les autres ingrédients des plats : un nom, une forme. */
const AUTRES = {
  concentre: { fr: "Concentré de tomate", en: "Tomato paste", forme: "tomate" },
  carotte: { fr: "Carotte", en: "Carrot", forme: "carotte" },
  chou: { fr: "Chou", en: "Cabbage", forme: "chou" },
  aubergine: { fr: "Aubergine", en: "Eggplant", forme: "aubergine" },
  piment: { fr: "Piment et poivron", en: "Peppers", forme: "piment" },
  citron: { fr: "Citron", en: "Lemon", forme: "citron" },
  poischiche: { fr: "Pois chiche", en: "Chickpea", forme: "poischiche" },
  lentille: { fr: "Lentille", en: "Lentil", forme: "lentille" },
  olive: { fr: "Huile d’olive", en: "Olive oil", forme: "olive" },
  huilesoja: { fr: "Huile de soja", en: "Soybean oil", forme: "goutte" },
  poulet: { fr: "Poulet", en: "Chicken", forme: "poulet" },
  boeuf: { fr: "Bœuf", en: "Beef", forme: "boeuf" },
  agneau: { fr: "Agneau", en: "Lamb", forme: "agneau" },
  oeuf: { fr: "Œuf", en: "Egg", forme: "oeuf" },
  fromage: { fr: "Fromage", en: "Cheese", forme: "fromage" },
  beurre: { fr: "Beurre", en: "Butter", forme: "beurre" },
} satisfies Record<string, { fr: string; en: string; forme: Forme }>;

export type IdIngredient = IdAliment | keyof typeof AUTRES;
export function ingredient(id: IdIngredient): { nom: string; forme: Forme; taille: number } {
  if (estAliment(id)) {
    const nom = id === "huile" ? t("Huile de palme", "Palm oil") : mots(id).titre;
    return { nom, forme: id, taille: ALIMENTS[id].taille };
  }
  const x = AUTRES[id];
  return { nom: t(x.fr, x.en), forme: x.forme, taille: 1.05 };
}

/** Les plats, avec un pays où on les mange et des couleurs qui leur ressemblent. */
export const PLATS = {
  thieboudienne: { fr: ["Un ", "thiéboudienne"], en: ["A ", "thieboudienne"], pays: "sn", theme: theme("A6DCEB 0E3340 5FB8D9 8CC63F 6FA62B D7EC9A D6431B") },
  yassa: { fr: ["Un ", "yassa au poulet"], en: ["A ", "chicken yassa"], pays: "sn", theme: ALIMENTS.oignon.theme },
  mafe: { fr: ["Un ", "mafé"], en: ["A ", "mafe"], pays: "ml", theme: ALIMENTS.arachide.theme },
  jollof: { fr: ["Un ", "riz jollof"], en: ["A ", "jollof rice"], pays: "ng", theme: ALIMENTS.huile.theme },
  couscous: { fr: ["Un ", "couscous"], en: ["A ", "couscous"], pays: "ma", theme: ALIMENTS.ble.theme },
  lentilles: { fr: ["Une ", "soupe de lentilles"], en: ["A ", "lentil soup"], pays: "tr", theme: ALIMENTS.orange.theme },
  menemen: { fr: ["Un ", "menemen"], en: ["A ", "menemen"], pays: "tr", theme: ALIMENTS.banane.theme },
  pizza: { fr: ["Une ", "pizza"], en: ["A ", "pizza"], pays: "it", theme: ALIMENTS.tomate.theme },
  dejeuner: { fr: ["Un ", "petit déjeuner"], en: ["A ", "breakfast"], pays: "fr", theme: ALIMENTS.cafe.theme },
  chocolat: { fr: ["Une ", "tablette de chocolat"], en: ["A ", "chocolate bar"], pays: "be", theme: ALIMENTS.cacao.theme },
} satisfies Record<string, { fr: [string, string]; en: [string, string]; pays: string; theme: Theme }>;
export type IdPlat = keyof typeof PLATS;
export const estPlat = (id: string | undefined): id is IdPlat => id !== undefined && Object.hasOwn(PLATS, id);
export const motsPlat = (id: IdPlat) => t(PLATS[id].fr, PLATS[id].en);
