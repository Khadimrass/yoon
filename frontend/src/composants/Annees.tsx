import { type PointerEvent, useEffect, useRef, useState } from "react";
import { court } from "../lib/format";
import { t } from "../lib/langue";

interface Props {
  annees: number[];
  rang: number;
  image: string;
  /** Les tonnes de chaque année : une petite barre au-dessus de chacune. */
  volumes: number[];
  legende: string;
  /** Dernière année complète : les suivantes sont provisoires, donc plus pâles. */
  complete: number;
  choisir: (i: number) => void;
}

/** Les volumes de chaque année, la barre pour en choisir une, et un bouton pour les faire défiler. */
export function Annees({ annees, rang, image, volumes, legende, complete, choisir }: Props) {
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
  const sommet = Math.max(...volumes, 1e-9);
  const viser = (e: PointerEvent<HTMLDivElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    jouer(false);
    choisir(Math.min(dernier, Math.max(0, Math.floor((annees.length * (e.clientX - left)) / width))));
  };
  return (
    <div className="annees">
      <p className="tendance">{legende}</p>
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
      <div className="temps">
        {/* Un raccourci pour la souris et le doigt : au clavier, la barre du dessous dit la même chose */}
        <div className="colline" aria-hidden="true" onPointerDown={viser}>
          {annees.map((an, i) => (
            <i key={an} className={i === rang ? "ici" : an > complete ? "provisoire" : undefined} title={`${an}${t(" : ", ": ")}${court(volumes[i])}`}>
              <b style={{ height: `${(100 * volumes[i]) / sommet}%` }} />
            </i>
          ))}
        </div>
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
      </div>
      <output>
        {annees[rang]}
        <small>{court(volumes[rang])}</small>
      </output>
    </div>
  );
}
