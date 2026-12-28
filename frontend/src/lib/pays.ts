import { langue } from "./langue";

/** Le genre des noms de pays en français. Ceux qui manquent sont féminins : la Turquie, l'Inde. */
const liste = (s: string) => new Set(s.split(" "));
const MASCULINS = liste(
  "GB CR LR AF AO BD BJ BT BW BR BF BI KH CM CA CV CL CG CD GA GT GH GY HN IR IQ JP KZ KE KG KW LA LS LB LI LU MW ML MA MX MZ MM NE NG NP NI PK PA PY PE PT QA RW SV SN SD SS SR SZ TJ TD TG TM VE VN YE ZW UY UG UZ DK EC GL ME BZ BN TL VU EH LK AZ",
);
const PLURIELS = liste("US NL PH AE BS MV SC KM SB MH FO KY VG VI TC MP FK CK FJ PW FM KI PS BM WS");
/** Sans article : à Cuba, de Cuba. */
const NUS = liste("CU CY MT MG HT MU SG BH OM IL HK MO TW PR NR NU TV ST KN VC LC AG DJ AD MC SM YT AW CW GI RE TT NF TO");
const EN_AVEC_THE = liste("US NL PH AE BS MV SC KM SB MH FO KY VG VI TC MP FK CK GB DO CF CD PS GM");
/** Îles féminines où l'on va « à la » et non « en ». */
const A_LA = liste("BB GD DM");

const noms = { fr: new Intl.DisplayNames(["fr"], { type: "region" }), en: new Intl.DisplayNames(["en"], { type: "region" }) };
const NOMS_FR: Record<string, string> = { CD: "Congo-Kinshasa", HK: "Hong Kong", MO: "Macao", PS: "Territoires palestiniens", MM: "Myanmar", FM: "États fédérés de Micronésie" };
const NOMS_EN: Record<string, string> = { CD: "DR Congo", CG: "Congo-Brazzaville", HK: "Hong Kong", MO: "Macao", TR: "Turkey", PS: "Palestinian Territories", MM: "Myanmar" };

export function nomPays(iso: string): string {
  const fr = langue() === "fr";
  return (fr ? NOMS_FR : NOMS_EN)[iso] ?? (fr ? noms.fr : noms.en).of(iso) ?? iso;
}

const voyelle = (nom: string) => /^[aeiouyéèêîôâ]/i.test(nom) || nom === "Haïti";
type Genre = "m" | "f" | "p" | "nu";
const genre = (iso: string): Genre => (NUS.has(iso) ? "nu" : PLURIELS.has(iso) ? "p" : MASCULINS.has(iso) ? "m" : "f");
/** Le « y » de Yémen ne s'élide pas. */
const elide = (iso: string) => voyelle(nomPays(iso)) && iso !== "YE";

/** Ce qui se met devant le nom : « de », « du », « d'», « des ». En anglais : « », « the ». */
export function de(iso: string): string {
  if (langue() === "en") return EN_AVEC_THE.has(iso) ? "the " : "";
  const g = genre(iso);
  if (g === "p") return "des ";
  if (elide(iso)) return "d’";
  return g === "m" ? "du " : A_LA.has(iso) ? "de la " : "de ";
}

/** « en Turquie », « au Kenya », « aux Pays-Bas », « à Cuba ». En anglais : « to Turkey » se compose avec `de`. */
export function a(iso: string): string {
  if (langue() === "en") return EN_AVEC_THE.has(iso) ? "the " : "";
  const g = genre(iso);
  if (g === "p") return "aux ";
  if (g === "nu") return iso === "IL" ? "en " : "à ";
  if (g === "m") return elide(iso) ? "en " : "au ";
  return A_LA.has(iso) ? "à la " : "en ";
}

/** « la Turquie », « le Kenya », « l'Inde », « les Pays-Bas », « Cuba ». */
export function le(iso: string): string {
  if (langue() === "en") return EN_AVEC_THE.has(iso) ? "the " : "";
  const g = genre(iso);
  if (g === "nu") return "";
  if (g === "p") return "les ";
  if (elide(iso)) return "l’";
  return g === "m" ? "le " : "la ";
}
export const pluriel = (iso: string) => langue() === "fr" && genre(iso) === "p";
export const majuscule = (s: string) => s.charAt(0).toLocaleUpperCase(langue()) + s.slice(1);
