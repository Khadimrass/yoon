import { useEffect, useRef } from "react";
import { type IdAliment, IDS, mots } from "../lib/aliments";
import { t } from "../lib/langue";

/** La barre des 18 aliments. */
export function Aliments({ choisi, choisir }: { choisi: IdAliment; choisir: (id: IdAliment) => void }) {
  const barre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = barre.current!;
    const c = b.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (c && b.scrollWidth > b.clientWidth) b.scrollTo?.({ left: c.offsetLeft - (b.clientWidth - c.offsetWidth) / 2 });
  }, [choisi]);
  return (
    <section className="aliments" aria-label={t("Choisir un aliment", "Pick a food")} ref={barre}>
      {IDS.map((id) => (
        <button key={id} type="button" aria-pressed={id === choisi} onClick={() => choisir(id)}>
          <img src={`/img/${id}.webp`} alt="" width="48" height="48" />
          {mots(id).titre}
        </button>
      ))}
    </section>
  );
}
