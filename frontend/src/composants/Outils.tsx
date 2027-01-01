import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { estAliment, estPlat, type IdAliment, type IdPlat, IDS, PLATS } from "../lib/aliments";
import { classement } from "../lib/calculs";
import { type Flux, lire, type Monde } from "../lib/donnees";
import { langue, t } from "../lib/langue";

const auHasard = <T,>(l: T[]): T => l[Math.floor(Math.random() * l.length)];

/** Un autre aliment et un de ses grands vendeurs, ou un autre plat : la page n'est jamais vide. */
async function surprise(monde: Monde, pathname: string): Promise<string> {
  const [page, ...reste] = pathname.split("/").filter(Boolean);
  if (page === "assiette") {
    const plat = auHasard((Object.keys(PLATS) as IdPlat[]).filter((x) => x !== (estPlat(reste[0]) ? reste[0] : "thieboudienne")));
    return `/assiette/${plat}/${auHasard([...new Set(Object.values(PLATS).map((p) => p.pays))])}`;
  }
  const actuel = page === "et-si" ? reste[0] : page;
  const id: IdAliment = auHasard(IDS.filter((x) => x !== (estAliment(actuel) ? actuel : "cacao")));
  const vendeurs = classement(await lire<Flux>(id), "vente", monde.annees.indexOf(monde.complete)).slice(0, 12);
  return `${page === "et-si" ? "/et-si" : ""}/${id}/${monde.pays[auHasard(vendeurs).pays].iso.toLowerCase()}`;
}

/** Tirer une page au hasard, et partager celle qu'on regarde. */
export function Outils({ monde }: { monde: Monde }) {
  const { pathname, search } = useLocation();
  const aller = useNavigate();
  const [message, dire] = useState("");
  useEffect(() => {
    if (!message) return;
    const m = setTimeout(() => dire(""), 2500);
    return () => clearTimeout(m);
  }, [message]);

  const partager = async () => {
    const q = new URLSearchParams(search);
    q.set("lang", langue());
    const url = `${location.origin}${pathname}?${q}`;
    // Le menu de partage est fait pour le doigt. Avec une souris, copier le lien va plus vite
    if (navigator.share && matchMedia("(pointer: coarse)").matches) return navigator.share({ title: document.title, url }).catch(() => {});
    await navigator.clipboard.writeText(url).then(
      () => dire(t("Lien copié", "Link copied")),
      () => dire(t("Copie impossible : le lien est dans la barre d’adresse", "Could not copy: the link is in the address bar")),
    );
  };

  return (
    <div className="outils">
      <button type="button" title={t("Au hasard", "Surprise me")} onClick={() => void surprise(monde, pathname).then(aller, () => {})}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22">
          <rect x="1.5" y="1.5" width="19" height="19" rx="6" fill="currentColor" />
          <g fill="var(--fond)">
            <circle cx="7" cy="7.6" r="1.9" />
            <circle cx="15" cy="7.6" r="1.9" />
          </g>
          <path d="M6.6 13c1.9 3 6.9 3 8.8 0" fill="none" stroke="var(--fond)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span>{t("Au hasard", "Surprise me")}</span>
      </button>
      <button type="button" title={t("Partager", "Share")} onClick={() => void partager()}>
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M11 14V3M6.8 6.8 11 2.6l4.2 4.2M4 12v4.4a2.6 2.6 0 0 0 2.6 2.6h8.8a2.6 2.6 0 0 0 2.6-2.6V12" />
        </svg>
        <span>{t("Partager", "Share")}</span>
      </button>
      <p role="status">{message}</p>
    </div>
  );
}
