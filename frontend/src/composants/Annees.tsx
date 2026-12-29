import { useEffect, useRef, useState } from "react";
import { t } from "../lib/langue";

/** La barre des années, et un bouton pour les faire défiler. */
export function Annees({ annees, rang, image, choisir }: { annees: number[]; rang: number; image: string; choisir: (i: number) => void }) {
  const [joue, jouer] = useState(false);
  const suivre = useRef(choisir);
  useEffect(() => void (suivre.current = choisir));
  const dernier = annees.length - 1;
  useEffect(() => {
    if (!joue) return;
    if (rang >= dernier) return jouer(false);
    const m = setTimeout(() => suivre.current(rang + 1), 550);
    return () => clearTimeout(m);
  }, [joue, rang, dernier]);
  return (
    <div className="annees">
      <button
        type="button"
        aria-label={joue ? t("Arrêter", "Pause") : t("Faire défiler les années", "Play through the years")}
        onClick={() => {
          if (!joue && rang >= dernier) choisir(0);
          jouer(!joue);
        }}
      >
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 18 18" fill="currentColor">
          <path d={joue ? "M4 3h3.6v12H4zM10.4 3H14v12h-3.6z" : "M5 2.6v12.8L15.4 9Z"} />
        </svg>
      </button>
      <input
        type="range"
        min={0}
        max={dernier}
        value={rang}
        aria-label={t("Année", "Year")}
        aria-valuetext={String(annees[rang])}
        style={{ "--part": `${(100 * rang) / dernier}%`, "--curseur": `url(${image})` } as React.CSSProperties}
        onChange={(e) => (jouer(false), choisir(Number(e.target.value)))}
      />
      <output>{annees[rang]}</output>
    </div>
  );
}
