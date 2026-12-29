import type { Forme } from "../globe/formes";
import { PAR_LIGNE } from "../lib/calculs";

/** Une rangée de grains : le même compte que sur le globe, posé à plat. */
export function Grains({ forme, n, triste = false }: { forme: Forme; n: number; triste?: boolean }) {
  if (n < 1) return null;
  const reste = n % PAR_LIGNE;
  const pleines = Math.floor(n / PAR_LIGNE);
  const bloc = (combien: number, lignes: number) => (
    <span
      className={triste ? "grains tristes" : "grains"}
      style={{ width: `calc(${combien} * var(--cote))`, height: `calc(${lignes} * var(--cote))`, backgroundImage: `url(/img/${forme}${triste ? "-triste" : ""}.webp)` }}
    />
  );
  return (
    <span className="rangee" aria-hidden="true">
      {pleines > 0 && bloc(PAR_LIGNE, pleines)}
      {reste > 0 && bloc(reste, 1)}
    </span>
  );
}
