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
    pluriel: false, feminin: false, depart: "ci", taille: 1, theme: theme("F0C4A4 4F2318 FBE9D8 DDA37E C98D67 FFF4E6 F0597F"),
  },
  cafe: {
    fr: { titre: "Café", article: "Le ", nom: "café", grain: "grain" },
    en: { titre: "Coffee", article: "", nom: "coffee", grain: "bean" },
    pluriel: false, feminin: false, depart: "br", taille: 0.95, theme: theme("D2B097 3B1D12 F3E4D5 AF8568 95694D FBF1E4 E8583A"),
  },
  the: {
    fr: { titre: "Thé", article: "Le ", nom: "thé", grain: "feuille" },
    en: { titre: "Tea", article: "", nom: "tea", grain: "leaf" },
    pluriel: false, feminin: false, depart: "ke", taille: 1.15, theme: theme("B4E0AE 1E4A2A E9F8E0 8CCB8B 72B474 F8FFEC F0567A"),
  },
  riz: {
    fr: { titre: "Riz", article: "Le ", nom: "riz", grain: "grain" },
    en: { titre: "Rice", article: "", nom: "rice", grain: "grain" },
    pluriel: false, feminin: false, depart: "in", taille: 1.35, theme: theme("D8F1EE 2A4A5E B0E1F2 B4DD97 97C67A F3FBDA F0567A"),
  },
  ble: {
    fr: { titre: "Blé", article: "Le ", nom: "blé", grain: "grain" },
    en: { titre: "Wheat", article: "", nom: "wheat", grain: "grain" },
    pluriel: false, feminin: false, depart: "ru", taille: 1, theme: theme("F9DB97 5A3B12 FFF4D4 E3B866 CB9C48 FFFAEA E2557F"),
  },
  mais: {
    fr: { titre: "Maïs", article: "Le ", nom: "maïs", grain: "grain" },
    en: { titre: "Corn", article: "", nom: "corn", grain: "kernel" },
    pluriel: false, feminin: false, depart: "br", taille: 0.95, theme: theme("FFDC6B 574000 FFF6CF A5D47B 87BB5C F1FAD3 F0573F"),
  },
  banane: {
    fr: { titre: "Banane", article: "Les ", nom: "bananes", grain: "banane" },
    en: { titre: "Banana", article: "", nom: "bananas", grain: "banana" },
    pluriel: true, feminin: true, depart: "ec", taille: 1.7, theme: theme("FFED8F 5A4700 FFE066 A5DA97 84C076 EBF9D8 F0567A"),
  },
  mangue: {
    fr: { titre: "Mangue", article: "Les ", nom: "mangues", grain: "mangue" },
    en: { titre: "Mango", article: "", nom: "mangoes", grain: "mango" },
    pluriel: true, feminin: true, depart: "pe", taille: 1.05, theme: theme("FFB99A 6B2A1A FFE2A2 A5D98A 86C06B EAF8D2 D43F86"),
  },
  orange: {
    fr: { titre: "Orange", article: "Les ", nom: "oranges", grain: "orange" },
    en: { titre: "Orange", article: "", nom: "oranges", grain: "orange" },
    pluriel: true, feminin: true, depart: "eg", taille: 0.85, theme: theme("FFC583 6A3208 FFEBCB A2D687 82BD67 E9F7D0 EE4D66"),
  },
  oignon: {
    fr: { titre: "Oignon", article: "Les ", nom: "oignons", grain: "oignon" },
    en: { titre: "Onion", article: "", nom: "onions", grain: "onion" },
    pluriel: true, feminin: false, depart: "nl", taille: 0.95, theme: theme("E6BCE1 5A2352 FAE8F7 BBDD9B 9BC47A EFF8DC D43F8E"),
  },
  tomate: {
    fr: { titre: "Tomate", article: "Les ", nom: "tomates", grain: "tomate" },
    en: { titre: "Tomato", article: "", nom: "tomatoes", grain: "tomato" },
    pluriel: true, feminin: true, depart: "ma", taille: 0.95, theme: theme("FFABA6 6B1F22 FFE1DC A0D58E 7FBD6C E6F6D8 D92C48"),
  },
  patate: {
    fr: { titre: "Patate", article: "Les ", nom: "patates", grain: "patate" },
    en: { titre: "Potato", article: "", nom: "potatoes", grain: "potato" },
    pluriel: true, feminin: true, depart: "fr", taille: 1, theme: theme("F0D8AC 5A4018 FCF3DD BCD592 9DBB70 EFF6D8 E2557F"),
  },
  arachide: {
    fr: { titre: "Arachide", article: "Les ", nom: "arachides", grain: "arachide" },
    en: { titre: "Peanut", article: "", nom: "peanuts", grain: "peanut" },
    pluriel: true, feminin: true, depart: "sn", taille: 1.15, theme: theme("F2C894 5E3714 FEEFD5 B1D486 91B865 EBF5D3 DE4F74"),
  },
  soja: {
    fr: { titre: "Soja", article: "Le ", nom: "soja", grain: "grain" },
    en: { titre: "Soy", article: "", nom: "soybeans", grain: "bean" },
    pluriel: false, feminin: false, depart: "br", taille: 0.85, theme: theme("CFE49B 3B4E14 F3F9DB 9FCA76 7FB056 EAF6CF F0603F"),
  },
  huile: {
    fr: { titre: "Palme", article: "L’", nom: "huile de palme", grain: "fruit" },
    en: { titre: "Palm oil", article: "", nom: "palm oil", grain: "fruit" },
    pluriel: false, feminin: true, depart: "id", taille: 1, theme: theme("FFB48C 6A2412 FFE6D0 9BCF86 7CB566 E5F5D4 D2335A"),
  },
  sucre: {
    fr: { titre: "Sucre", article: "Le ", nom: "sucre", grain: "morceau" },
    en: { titre: "Sugar", article: "", nom: "sugar", grain: "cube" },
    pluriel: false, feminin: false, depart: "br", taille: 0.95, theme: theme("FBDDEA 5B3550 CBEAFB C6E4B0 A5CB8C EEF8E2 EE5A97"),
  },
  poivre: {
    fr: { titre: "Poivre", article: "Le ", nom: "poivre", grain: "grain" },
    en: { titre: "Pepper", article: "", nom: "pepper", grain: "peppercorn" },
    pluriel: false, feminin: false, depart: "vn", taille: 0.8, theme: theme("C9C2D4 37303F ECE8F2 ABA2BA 9087A2 F9F6FC E8506B"),
  },
  vanille: {
    fr: { titre: "Vanille", article: "La ", nom: "vanille", grain: "gousse" },
    en: { titre: "Vanilla", article: "", nom: "vanilla", grain: "pod" },
    pluriel: false, feminin: true, depart: "mg", taille: 1.9, theme: theme("FFF0C4 5C4320 FFE3A0 C1DB9C A2C17A EFF6DC EE5F7D"),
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

/** Les plats, avec un pays où on les mange, trois ingrédients qui les résument et des couleurs qui leur ressemblent. */
export const PLATS = {
  thieboudienne: { fr: ["Un ", "thiéboudienne"], en: ["A ", "thieboudienne"], pays: "sn", montre: ["riz", "carotte", "chou"], theme: theme("B9E4F4 25465E 8DD0EE B1DE89 90C468 F0FACF F0523F") },
  yassa: { fr: ["Un ", "yassa au poulet"], en: ["A ", "chicken yassa"], pays: "sn", montre: ["poulet", "oignon", "citron"], theme: ALIMENTS.oignon.theme },
  mafe: { fr: ["Un ", "mafé"], en: ["A ", "mafe"], pays: "ml", montre: ["arachide", "boeuf", "riz"], theme: ALIMENTS.arachide.theme },
  jollof: { fr: ["Un ", "riz jollof"], en: ["A ", "jollof rice"], pays: "ng", montre: ["riz", "tomate", "piment"], theme: ALIMENTS.huile.theme },
  couscous: { fr: ["Un ", "couscous"], en: ["A ", "couscous"], pays: "ma", montre: ["ble", "carotte", "poischiche"], theme: ALIMENTS.ble.theme },
  lentilles: { fr: ["Une ", "soupe de lentilles"], en: ["A ", "lentil soup"], pays: "tr", montre: ["lentille", "oignon", "beurre"], theme: ALIMENTS.orange.theme },
  menemen: { fr: ["Un ", "menemen"], en: ["A ", "menemen"], pays: "tr", montre: ["oeuf", "tomate", "piment"], theme: ALIMENTS.banane.theme },
  pizza: { fr: ["Une ", "pizza"], en: ["A ", "pizza"], pays: "it", montre: ["ble", "fromage", "olive"], theme: ALIMENTS.tomate.theme },
  dejeuner: { fr: ["Un ", "petit déjeuner"], en: ["A ", "breakfast"], pays: "fr", montre: ["cafe", "beurre", "orange"], theme: ALIMENTS.cafe.theme },
  chocolat: { fr: ["Une ", "tablette de chocolat"], en: ["A ", "chocolate bar"], pays: "be", montre: ["cacao", "sucre", "vanille"], theme: ALIMENTS.cacao.theme },
} satisfies Record<string, { fr: [string, string]; en: [string, string]; pays: string; montre: IdIngredient[]; theme: Theme }>;
export type IdPlat = keyof typeof PLATS;
export const estPlat = (id: string | undefined): id is IdPlat => id !== undefined && Object.hasOwn(PLATS, id);
export const motsPlat = (id: IdPlat) => t(PLATS[id].fr, PLATS[id].en);
