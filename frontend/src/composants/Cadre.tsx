import { type CSSProperties, type ReactNode, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import type { Theme } from "../lib/aliments";
import type { Monde as Donnees } from "../lib/donnees";
import { changerLangue, langue, t } from "../lib/langue";
import { ContexteScene, type Scene, SCENE_VIDE } from "../lib/scene";
import { Monde } from "./Monde";
import { Outils } from "./Outils";

function Langues() {
  return (
    <div className="langues" role="group" aria-label={t("Langue", "Language")}>
      {(["fr", "en"] as const).map((l) => (
        <button key={l} type="button" lang={l} aria-label={l === "fr" ? "FR, français" : "EN, English"} aria-pressed={langue() === l} onClick={() => changerLangue(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}

const variables = (c: Theme) => ({ "--fond": c.fond, "--encre": c.encre, "--vif": c.vif }) as CSSProperties;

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
          <span className="visage" aria-hidden="true">
            y<i />
            <i />n
          </span>
          <span className="cache">Yoon</span>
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
        <Outils monde={monde} />
        <Langues />
      </header>
      <div className={scene ? "corps" : "corps texte"}>
        {scene && <Monde scene={derniere} pays={monde.pays} />}
        <ContexteScene value={poser}>{children}</ContexteScene>
      </div>
    </div>
  );
}
