import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import type { Theme } from "../lib/aliments";
import type { Monde as Donnees } from "../lib/donnees";
import { changerLangue, langue, t } from "../lib/langue";
import { ContexteScene, type Scene, SCENE_VIDE } from "../lib/scene";
import { Monde } from "./Monde";

function Langues() {
  return (
    <div className="langues" role="group" aria-label={t("Langue", "Language")}>
      {(["fr", "en"] as const).map((l) => (
        <button key={l} type="button" lang={l} aria-label={l === "fr" ? "Français" : "English"} aria-pressed={langue() === l} onClick={() => changerLangue(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

/** Une teinte claire et une teinte sombre du contour : les grains restent lisibles sur un fond de leur couleur. */
export function variables(c: Theme): CSSProperties {
  const encreSombre = parseInt(c.encre.slice(1, 3), 16) < 128;
  return {
    "--fond": c.fond,
    "--encre": c.encre,
    "--vif": c.vif,
    "--contour": encreSombre ? `drop-shadow(0 0 .6px ${c.encre}) drop-shadow(0 1px .8px ${c.encre}99)` : `drop-shadow(0 0 .7px ${c.encre}) drop-shadow(0 0 .7px ${c.encre}99)`,
    "--ombre": encreSombre ? "drop-shadow(0 1px 1px rgba(20,12,8,.45))" : "drop-shadow(0 0 1px rgba(255,240,225,.95))",
  } as CSSProperties;
}

/** L'en-tête, le globe commun à toutes les pages, et la page. */
export function Cadre({ monde, children }: { monde: Donnees; children: ReactNode }) {
  const [scene, poser] = useState<Scene | null>(SCENE_VIDE);
  const [derniere, garder] = useState(SCENE_VIDE);
  if (scene && scene !== derniere) garder(scene);
  const { theme } = derniere;
  const { pathname } = useLocation();
  const suivre = !/^\/(et-si|assiette|methode)/.test(pathname);
  // Sur « Et si », on garde l'aliment et le pays qu'on regardait
  const [, aliment, pays] = pathname.replace(/^\/et-si/, "").split("/");
  const suite = !/^\/(assiette|methode)/.test(pathname) && aliment && pays && pays !== "monde" ? `/${aliment}/${pays}` : "/cacao/ci";

  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.fond);
    document.documentElement.style.backgroundColor = theme.fond;
  }, [theme]);

  return (
    <div className="page" id="page" style={variables(theme)}>
      <a className="evitement" href="#contenu">
        {t("Aller au contenu", "Skip to content")}
      </a>
      <header className="entete">
        <Link to="/" className="marque">
          yoon
        </Link>
        <nav aria-label={t("Pages", "Pages")}>
          <Link to={suite} aria-current={suivre ? "page" : undefined}>
            {t("Suivre", "Follow")}
          </Link>
          <NavLink to={`/et-si${suite}`} aria-current={pathname.startsWith("/et-si") ? "page" : undefined}>
            {t("Et si", "What if")}
          </NavLink>
          <NavLink to="/assiette">
            <span className="large">{t("Mon assiette", "My plate")}</span>
            <span className="etroit">{t("Assiette", "Plate")}</span>
          </NavLink>
          <NavLink to="/methode">{t("Méthode", "Method")}</NavLink>
        </nav>
        <Langues />
      </header>
      <div className={scene ? "corps" : "corps texte"}>
        {scene && <Monde scene={derniere} pays={monde.pays} />}
        <ContexteScene value={poser}>{children}</ContexteScene>
      </div>
    </div>
  );
}
