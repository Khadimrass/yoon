import monde from "../../public/donnees/monde.json";
import { ALIMENTS, IDS, mots, toutSon } from "./aliments";
import { melanger } from "./couleurs";
import { court, pourcent, tonnes } from "./format";
import { changerLangue, deviner } from "./langue";
import { a, de, le, nomPays } from "./pays";

const phrase = (f: (iso: string) => string, iso: string) => f(iso) + nomPays(iso);

describe("les pays en français", () => {
  it.each([
    ["CI", "de Côte d’Ivoire", "en Côte d’Ivoire", "la Côte d’Ivoire"],
    ["NL", "des Pays-Bas", "aux Pays-Bas", "les Pays-Bas"],
    ["KE", "du Kenya", "au Kenya", "le Kenya"],
    ["IN", "d’Inde", "en Inde", "l’Inde"],
    ["IR", "d’Iran", "en Iran", "l’Iran"],
    ["CU", "de Cuba", "à Cuba", "Cuba"],
    ["YE", "du Yémen", "au Yémen", "le Yémen"],
    ["HU", "de Hongrie", "en Hongrie", "la Hongrie"],
    ["HT", "d’Haïti", "à Haïti", "Haïti"],
    ["GB", "du Royaume-Uni", "au Royaume-Uni", "le Royaume-Uni"],
  ])("%s", (iso, ...attendu) => expect([de, a, le].map((f) => phrase(f, iso))).toEqual(attendu));
});

it("tous les pays des données ont un nom dans les deux langues", () => {
  for (const l of ["fr", "en"] as const) {
    changerLangue(l);
    for (const [, iso] of monde.pays) expect(nomPays(iso as string)).not.toBe(iso);
  }
});

it("met l'article en anglais seulement où il faut", () => {
  changerLangue("en");
  expect(["NL", "KE", "US", "CZ"].map((i) => phrase(le, i))).toEqual(["the Netherlands", "Kenya", "the United States", "Czechia"]);
});

it("accorde « tout son » avec l'aliment et le pays", () => {
  expect([toutSon("cacao", false), toutSon("vanille", false), toutSon("huile", false), toutSon("oignon", false), toutSon("banane", true), toutSon("riz", true)]).toEqual([
    "tout son ", "toute sa ", "toute son ", "tous ses ", "toutes leurs ", "tout leur ",
  ]);
});

it("écrit les quantités dans les deux langues", () => {
  expect([tonnes(309_448), tonnes(1_339_000), tonnes(74_703_200), court(1_339_000), pourcent(0.231), pourcent(0.004), pourcent(0.996)]).toEqual([
    "309 000 tonnes", "1,3 million de tonnes", "75 millions de tonnes", "1,3 Mt", "23 %", "moins de 1 %", "99 %",
  ].map((s) => s.replace(/(\d|1) (?=\d{3}|million|tonnes|Mt|%)/g, "$1\u00a0")));
  changerLangue("en");
  expect([tonnes(309_448), tonnes(1_339_000), pourcent(0.231)]).toEqual(["309,000\u00a0tonnes", "1.3\u00a0million\u00a0tonnes".replace("million\u00a0", "million "), "23%"]);
});

it("n'a pas de français dans les mots anglais", () => {
  changerLangue("en");
  for (const id of IDS) expect(JSON.stringify(mots(id))).not.toMatch(/[éèêàœ’]|\b(le|la|les|grain de)\b/i);
});

it("suit l'adresse, puis le choix gardé, puis le navigateur", () => {
  expect([deviner("?lang=en", "fr", "fr"), deviner("", "fr", "en-US"), deviner("", null, "fr-SN"), deviner("", null, "tr-TR")]).toEqual(["en", "fr", "fr", "en"]);
});

/** Contraste entre le texte et le fond, selon la règle des WCAG. */
function contraste(x: string, y: string): number {
  const lum = (c: string) =>
    [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const [a1, b1] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (a1 + 0.05) / (b1 + 0.05);
}
it.each(IDS)("le texte se lit sur le fond : %s", (id) => {
  const { fond, encre, vif } = ALIMENTS[id].theme;
  expect(contraste(fond, encre)).toBeGreaterThanOrEqual(4.5);
  // Les mots qui se touchent sont grands : 3 suffit
  expect(contraste(fond, melanger(encre, vif, 0.62))).toBeGreaterThanOrEqual(3);
});
