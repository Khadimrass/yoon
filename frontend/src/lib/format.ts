import { langue, t } from "./langue";

const local = () => t("fr-FR", "en-US");
export const nombre = (x: number, chiffres = 3) => new Intl.NumberFormat(local(), { maximumSignificantDigits: chiffres }).format(x).replace(/\u202f/g, "\u00a0");

/** « 1,3 million de tonnes », « 309 000 tonnes ». */
export function tonnes(x: number): string {
  if (x >= 1e6) {
    const m = x / 1e6;
    const n = nombre(m, m < 100 ? 2 : 3);
    return t(`${n}\u00a0million${m >= 1.95 ? "s" : ""} de tonnes`, `${n}\u00a0million tonnes`);
  }
  return `${nombre(x)}\u00a0${t(x < 2 ? "tonne" : "tonnes", x === 1 ? "tonne" : "tonnes")}`;
}
/** « 1,3 Mt », « 309 000 t ». */
export const court = (x: number) => (x >= 1e6 ? `${nombre(x / 1e6, x < 1e8 ? 2 : 3)}\u00a0Mt` : `${nombre(x)}\u00a0t`);

export function pourcent(x: number): string {
  const p = 100 * x;
  const n = p > 0 && p < 1 ? t("moins de 1", "less than 1") : p > 99 && p < 100 ? "99" : String(Math.round(p));
  return langue() === "fr" ? `${n}\u00a0%` : `${n}%`;
}
