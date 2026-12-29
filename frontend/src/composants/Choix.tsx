import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { t } from "../lib/langue";

export interface Option {
  id: string;
  nom: string;
  detail?: string;
  image?: string;
}
const simple = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Un mot du titre, ou un bouton, qui ouvre une liste où l'on peut chercher. */
export function Choix({ mot, titre, options, choisir, chercher = true, classe = "mot" }: { mot: ReactNode; titre: string; options: Option[]; choisir: (id: string) => void; chercher?: boolean; classe?: string }) {
  const [ouvert, ouvrir] = useState(false);
  return (
    <>
      <button type="button" className={classe} aria-haspopup="dialog" title={titre} onClick={() => ouvrir(true)}>
        {mot}
      </button>
      {/* Hors du titre : un lecteur d'écran lirait sinon toute la liste avec lui */}
      {ouvert &&
        createPortal(
          <Liste titre={titre} options={options} chercher={chercher} fermer={() => ouvrir(false)} choisir={(id) => (ouvrir(false), choisir(id))} />,
          document.getElementById("page") ?? document.body,
        )}
    </>
  );
}

function Liste({ titre, options, choisir, chercher, fermer }: { titre: string; options: Option[]; choisir: (id: string) => void; chercher: boolean; fermer: () => void }) {
  const boite = useRef<HTMLDialogElement>(null);
  const idTitre = useId();
  const [texte, ecrire] = useState("");
  useEffect(() => {
    const d = boite.current!;
    d.showModal();
    // Avec une souris, on peut taper tout de suite ; sur téléphone, le clavier cacherait la liste
    if (matchMedia("(hover: hover)").matches) d.querySelector("input")?.focus();
    return () => d.close();
  }, []);
  const vues = options.filter((o) => simple(o.nom).includes(simple(texte.trim())));
  return (
    <dialog ref={boite} aria-labelledby={idTitre} onClose={fermer} onClick={(e) => e.target === boite.current && fermer()}>
      <div className="boite">
        <header>
          <h2 id={idTitre}>{titre}</h2>
          <button type="button" className="fermer" aria-label={t("Fermer", "Close")} onClick={fermer}>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M4 4l12 12M16 4 4 16" />
            </svg>
          </button>
        </header>
        {chercher && (
          <input
            type="search"
            value={texte}
            placeholder={t("Chercher", "Search")}
            aria-label={t("Chercher", "Search")}
            onChange={(e) => ecrire(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && vues[0] && choisir(vues[0].id)}
          />
        )}
        <ul className={options[0]?.image ? "images" : undefined}>
          {vues.map((o) => (
            <li key={o.id}>
              <button type="button" onClick={() => choisir(o.id)}>
                {o.image && <img src={o.image} alt="" width="48" height="48" loading="lazy" />}
                <span>{o.nom}</span>
                {o.detail && <span className="detail">{o.detail}</span>}
              </button>
            </li>
          ))}
        </ul>
        {vues.length === 0 && <p>{t("Rien ne correspond.", "Nothing matches.")}</p>}
      </div>
    </dialog>
  );
}
