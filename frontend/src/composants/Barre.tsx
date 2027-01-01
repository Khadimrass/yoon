import { useEffect, useRef } from "react";
import { type IdAliment, IDS, type IdPlat, ingredient, mots, motsPlat, PLATS } from "../lib/aliments";
import { t } from "../lib/langue";
import { majuscule } from "../lib/pays";

interface Bouton<T extends string> {
  id: T;
  nom: string;
  images: string[];
}

/** La barre du bas : on change d'aliment ou de plat d'un clic. */
function Barre<T extends string>({ titre, boutons, choisi, choisir }: { titre: string; boutons: Bouton<T>[]; choisi: T; choisir: (id: T) => void }) {
  const barre = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = barre.current!;
    const c = b.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (c && b.scrollWidth > b.clientWidth) b.scrollTo?.({ left: c.offsetLeft - (b.clientWidth - c.offsetWidth) / 2 });
  }, [choisi]);
  return (
    <section className="aliments" aria-label={titre} ref={barre}>
      {boutons.map(({ id, nom, images }) => (
        <button key={id} type="button" aria-pressed={id === choisi} className={images.length > 1 ? "plat" : undefined} onClick={() => choisir(id)}>
          <span className="images">
            {images.map((x) => (
              <img key={x} src={`/img/${x}.webp`} alt="" width="48" height="48" />
            ))}
          </span>
          {nom}
        </button>
      ))}
    </section>
  );
}

export const Aliments = (p: { choisi: IdAliment; choisir: (id: IdAliment) => void }) => (
  <Barre {...p} titre={t("Choisir un aliment", "Pick a food")} boutons={IDS.map((id) => ({ id, nom: mots(id).titre, images: [id] }))} />
);

/** Chaque plat montre trois de ses ingrédients. */
export const Plats = (p: { choisi: IdPlat; choisir: (id: IdPlat) => void }) => (
  <Barre
    {...p}
    titre={t("Choisir un plat", "Pick a dish")}
    boutons={(Object.keys(PLATS) as IdPlat[]).map((id) => ({ id, nom: majuscule(motsPlat(id)[1]), images: PLATS[id].montre.map((x) => ingredient(x).forme) }))}
  />
);
