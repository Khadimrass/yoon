const lire = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

/** Entre deux couleurs. part = 0 : la première ; 1 : la seconde. */
export function melanger(a: string, b: string, part: number): string {
  const [x, y] = [lire(a), lire(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * Math.min(1, Math.max(0, part))).toString(16).padStart(2, "0")).join("")}`;
}
/** Du clair au très foncé, en passant par la couleur vive : plus c'est foncé, plus la perte est grande. */
export const perte = (clair: string, vif: string, part: number) => (part < 0.4 ? melanger(clair, vif, part / 0.4) : melanger(vif, melanger(vif, "#3A1030", 0.72), (part - 0.4) / 0.6));
