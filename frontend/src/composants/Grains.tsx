import type { Forme } from "../globe/formes";

const PAR_LIGNE = 31;

/** Une rangée de grains : le même compte que sur le globe, posé à plat. `large` : une rangée de 20, plus grosse. */
export function Grains({ forme, n, large = false, pales = false }: { forme: Forme; n: number; large?: boolean; pales?: boolean }) {
  if (n < 1) return null;
  const reste = n % PAR_LIGNE;
  const pleines = Math.floor(n / PAR_LIGNE);
  const bloc = (combien: number, lignes: number) => (
    <span className="grains" style={{ width: `calc(${combien} * var(--cote))`, height: `calc(${lignes} * var(--cote))`, backgroundImage: `url(/img/${forme}.webp)`, opacity: pales ? 0.28 : undefined }} />
  );
  return (
    <span className={large ? "rangee large-grain" : "rangee"} aria-hidden="true">
      {pleines > 0 && bloc(PAR_LIGNE, pleines)}
      {reste > 0 && bloc(reste, 1)}
    </span>
  );
}
