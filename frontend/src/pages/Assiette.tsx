import { geoDistance } from "d3-geo";
import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plats } from "../composants/Barre";
import { Choix } from "../composants/Choix";
import { Erreur } from "../composants/Erreur";
import type { Couche } from "../globe/globe";
import { milieu } from "../globe/sphere";
import { estPlat, type IdPlat, ingredient, motsPlat, PLATS } from "../lib/aliments";
import { origines } from "../lib/calculs";
import { type Monde, useAssiettes } from "../lib/donnees";
import { nombre, pourcent } from "../lib/format";
import { langue, t, titrer } from "../lib/langue";
import { a, de, nomPays } from "../lib/pays";
import { type Scene, useScene } from "../lib/scene";

const GRAINS = 25; // par ingrédient : un grain vaut 4 % de ce qu'on y mange

export function Assiette({ monde }: { monde: Monde }) {
  const params = useParams();
  const aller = useNavigate();
  const plat: IdPlat = estPlat(params.plat) ? params.plat : "thieboudienne";
  const { pays: liste, parIso } = monde;
  const pays = parIso.get(params.pays ?? "") ?? parIso.get(PLATS[plat].pays)!;
  const { donnee, erreur, recommencer } = useAssiettes();
  const { theme } = PLATS[plat];

  const lignes = useMemo(
    () =>
      donnee?.plats[plat].map((id) => {
        const x = donnee.ingredients[id];
        const p = x.pays[String(pays)];
        return { id, connue: x.recolte_connue, de: p ? origines(p, x.recolte_connue) : [] };
      }),
    [donnee, plat, pays],
  );
  /** La plus grosse origine étrangère de chaque ingrédient, mise bout à bout, à vol d'oiseau. */
  const route = useMemo(
    () => (lignes ?? []).reduce((s, x) => s + (x.de[0]?.pays == null ? 0 : geoDistance(liste[x.de[0].pays].lieu, liste[pays].lieu) * 6371), 0),
    [lignes, liste, pays],
  );

  const l = langue();
  const scene = useMemo((): Scene | undefined => {
    if (!lignes) return undefined;
    const peints = new Map<string, string>();
    const couches = lignes.map((x): Couche => {
      const { forme, taille } = ingredient(x.id);
      const venus = x.de.filter((o) => o.pays !== null);
      for (const o of venus) if (o.part >= 0.02) peints.set(liste[o.pays!].m49, theme.lie);
      return {
        forme,
        taille: 0.078 * taille,
        flux: venus.map((o) => ({ cle: `${x.id}-${o.pays}`, de: liste[o.pays!].lieu, vers: liste[pays].lieu, grains: Math.round(o.part * GRAINS) })).filter((f) => f.grains > 0),
      };
    });
    peints.set(liste[pays].m49, theme.vif);
    const loin = lignes.flatMap((x) => x.de.slice(0, 2)).filter((o) => o.pays !== null);
    return {
      theme,
      cle: `assiette/${plat}/${pays}`,
      vue: milieu(liste[pays].lieu, loin.map((o) => ({ lieu: liste[o.pays!].lieu, part: o.part / lignes.length }))),
      couches,
      peints,
      tetes: [{ m49: liste[pays].m49, humeur: "joie" }],
      description: t(`Un globe où les ingrédients convergent vers ${nomPays(liste[pays].iso)}.`, `A globe where the ingredients converge on ${nomPays(liste[pays].iso)}.`),
      etiquette: (m49) => {
        const i = liste.findIndex((p) => p.m49 === m49);
        const vendus = lignes.filter((x) => x.de.some((o) => o.pays === i && o.part >= 0.01)).map((x) => ingredient(x.id).nom.toLowerCase());
        return i < 0 ? null : nomPays(liste[i].iso) + (vendus.length ? ` : ${vendus.join(", ")}`.replace(" : ", t(" : ", ": ")) : "");
      },
      choisir: (m49) => {
        const p = liste.find((x) => x.m49 === m49);
        if (p) aller(`/assiette/${plat}/${p.iso.toLowerCase()}`);
      },
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [lignes, liste, pays, plat, theme, aller, l]);
  useScene(scene);

  if (erreur && !donnee) return <Erreur recommencer={recommencer} />;
  if (!donnee || !lignes) return <main id="contenu" aria-busy="true" />;
  const iso = liste[pays].iso;
  const [article, nom] = motsPlat(plat);
  const ici = lignes.filter((x) => x.de[0]?.pays === null).length;
  titrer(t(`${article}${nom} ${a(iso)}${nomPays(iso)} | Yoon`, `${article}${nom} in ${a(iso)}${nomPays(iso)} | Yoon`), t("D’où vient chaque ingrédient d’un plat, pays par pays.", "Where each ingredient of a dish comes from, country by country."));

  const origine = (o: { pays: number | null; part: number }) => (o.pays === null ? t("d’ici", "local") : t(de(liste[o.pays].iso) + nomPays(liste[o.pays].iso), `from ${de(liste[o.pays].iso)}${nomPays(liste[o.pays].iso)}`));

  return (
    <>
      <main id="contenu" className="colonne">
        <h1>
          {article}
          <Choix mot={nom} titre={t("Quel plat ?", "Which dish?")} chercher={false} options={(Object.keys(PLATS) as IdPlat[]).map((x) => ({ id: x, nom: motsPlat(x)[1] }))} choisir={(x) => aller(`/assiette/${x}/${params.pays ?? PLATS[x as IdPlat].pays}`)} />{" "}
          <span className="lie">
            {t("", "in ")}
            {a(iso)}
            <Choix mot={nomPays(iso)} titre={t("Mangé où ?", "Eaten where?")} options={liste.map((p) => ({ id: p.iso.toLowerCase(), nom: nomPays(p.iso) })).sort((x, y) => x.nom.localeCompare(y.nom, l))} choisir={(x) => aller(`/assiette/${plat}/${x}`)} />
          </span>
        </h1>
        <p className="phrase">
          {ici === 0
            ? t("Aucun de ses ingrédients suivis ici ne vient d’abord du pays.", "None of the ingredients tracked here comes mainly from the country itself.")
            : ici === lignes.length
              ? t("Tous ses ingrédients suivis ici viennent d’abord du pays.", "All the ingredients tracked here come mainly from the country itself.")
              : t(`${ici} de ses ${lignes.length} ingrédients ${ici > 1 ? "viennent" : "vient"} d’abord du pays.`, `${ici} of its ${lignes.length} ingredients ${ici > 1 ? "come" : "comes"} mainly from the country itself.`)}
          {route > 500 && t(` Les autres ont fait environ ${nombre(route, 2)} km, à vol d’oiseau et mis bout à bout.`, ` The others travelled about ${nombre(route, 2)} km end to end, as the crow flies.`)}
        </p>
        <ul className="ingredients">
          {lignes.map((x) => {
            const { nom: n, forme } = ingredient(x.id);
            const [premier, ...suite] = x.de;
            return (
              <li key={x.id}>
                <img src={`/img/${forme}.webp`} alt="" width="82" height="82" />
                <div>
                  <h2>
                    {n}
                    {!x.connue && premier && <small> {t("(achats du pays)", "(purchases only)")}</small>}
                  </h2>
                  {premier ? (
                    <>
                      <p className="fort">
                        {pourcent(premier.part)} {origine(premier)}
                      </p>
                      <p>
                        {suite
                          .filter((o) => o.part >= 0.01)
                          .slice(0, 2)
                          .map((o) => `${pourcent(o.part)} ${origine(o)}`)
                          .join(t(" et ", " and ")) || t("et presque rien d’ailleurs", "and hardly any from elsewhere")}
                      </p>
                    </>
                  ) : (
                    <p>{t("Rien de déclaré", "Nothing reported")}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <p className="note">
          {t(
            `Chiffres de ${donnee.annee} : la récolte gardée dans le pays, plus ses achats. Le poisson et les épices ne sont pas suivis.`,
            `Figures for ${donnee.annee}: the harvest kept in the country, plus its purchases. Fish and spices are not tracked.`,
          )}
        </p>
      </main>
      <Plats choisi={plat} choisir={(x) => aller(`/assiette/${x}/${params.pays ?? PLATS[x].pays}`)} />
    </>
  );
}
