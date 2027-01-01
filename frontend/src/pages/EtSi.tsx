import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Aliments } from "../composants/Barre";
import { Choix } from "../composants/Choix";
import { Erreur } from "../composants/Erreur";
import { Grains } from "../composants/Grains";
import type { Flux as Trajet } from "../globe/globe";
import { milieu } from "../globe/sphere";
import { aliment, estAliment, type IdAliment, IDS, mots, toutSon } from "../lib/aliments";
import { arret, classement, grains, partenaires, somme, unite } from "../lib/calculs";
import { perte } from "../lib/couleurs";
import { type Monde, useFlux } from "../lib/donnees";
import { court, pourcent, tonnes } from "../lib/format";
import { langue, t, titrer } from "../lib/langue";
import { le, majuscule, nomPays, pluriel } from "../lib/pays";
import { type Scene, useScene } from "../lib/scene";
import { tailleGrain } from "./Suivre";

export function EtSi({ monde }: { monde: Monde }) {
  const params = useParams();
  const aller = useNavigate();
  const id: IdAliment = estAliment(params.aliment) ? params.aliment : "cacao";
  const { pays: liste, parIso, annees, complete } = monde;
  const pays = parIso.get(params.pays ?? "") ?? parIso.get(aliment(id).depart)!;
  const { donnee: flux, cle, erreur, recommencer } = useFlux(id);
  const [garde, garder] = useState(true);
  const rang = annees.indexOf(complete);
  const pret = cle === id ? flux : undefined;
  const { theme } = aliment(id);

  const calcul = useMemo(() => {
    if (!pret) return null;
    const vendeurs = classement(pret, "vente", rang);
    const total = somme(vendeurs);
    const chocs = arret(pret, pays, rang);
    const perdu = chocs.reduce((s, c) => s + c.perdu, 0);
    // Les plus dépendants, parmi les pays qui en achètent vraiment
    const visibles = chocs.filter((c) => c.achetait > 0.004 * total).slice(0, 5);
    return { chocs, visibles: visibles.length >= 3 ? visibles : chocs.slice(0, 5), perdu, reste: total - perdu, vendeurs, total };
  }, [pret, pays, rang]);

  const l = langue();
  const scene = useMemo((): Scene | undefined => {
    if (!pret || !calcul) return undefined;
    const clients = new Map(calcul.chocs.map((c) => [c.pays, c]));
    // Ce qui continue d'arriver chez ses clients, et ce qui s'arrête
    const gardes = pret.couples.filter((c) => clients.has(c[1]) && (garde ? c[0] !== pays : c[0] === pays) && c[rang + 2] > 0);
    const u = unite(calcul.chocs.reduce((m, c) => Math.max(m, c.perdu), 0), calcul.total, 240);
    const trajets: Trajet[] = gardes.map((c) => ({ cle: `${c[0]}-${c[1]}`, de: liste[c[0]].lieu, vers: liste[c[1]].lieu, grains: grains(c[rang + 2], u) })).filter((x) => x.grains > 0);
    const peints = new Map(calcul.chocs.filter((c) => c.achetait > 0.0005 * calcul.total).map((c) => [liste[c.pays].m49, garde ? perte(theme.lie, theme.vif, c.part) : theme.lie]));
    peints.set(liste[pays].m49, garde ? "#FFFFFF" : theme.vif);
    return {
      theme,
      cle: `etsi/${id}/${pays}`,
      vue: milieu(liste[pays].lieu, calcul.visibles.map((c) => ({ lieu: liste[c.pays].lieu, part: 0.3 }))),
      couches: [{ forme: id, taille: tailleGrain(id, trajets.reduce((s, x) => s + x.grains, 0)), flux: trajets }],
      peints,
      tetes: garde ? calcul.visibles.map((c) => ({ m49: liste[c.pays].m49, humeur: "peine" as const })) : [{ m49: liste[pays].m49, humeur: "joie" as const }],
      description: t("Un globe où les pays qui perdraient le plus sont les plus foncés.", "A globe where the countries that would lose the most are the darkest."),
      etiquette: (m49) => {
        const i = liste.findIndex((p) => p.m49 === m49);
        const c = clients.get(i);
        return i < 0 ? null : nomPays(liste[i].iso) + (c ? t(`, perdrait ${pourcent(c.part)}`, `, would lose ${pourcent(c.part)}`) : "");
      },
      choisir: (m49) => {
        const i = liste.findIndex((p) => p.m49 === m49);
        if (i >= 0 && partenaires(pret, i, "vente", rang).length) aller(`/et-si/${id}/${liste[i].iso.toLowerCase()}`);
      },
    };
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, calcul, garde, id, pays, rang, liste, theme, aller, l]);
  useScene(scene);

  if (erreur && !pret) return <Erreur recommencer={recommencer} />;
  if (!calcul) return <main id="contenu" aria-busy="true" />;
  const iso = liste[pays].iso;
  const m = mots(id);
  const plusieurs = pluriel(iso) || (l === "en" && /^(NL|US|PH|AE|BS|MV|SC)$/.test(iso));
  const [pire] = calcul.visibles;
  const doux = calcul.visibles.at(-1);
  const effort = calcul.reste > 0 ? calcul.perdu / calcul.reste : Infinity;
  titrer(
    t(`Et si ${le(iso)}${nomPays(iso)} gardait tout ? | Yoon`, `What if ${le(iso)}${nomPays(iso)} kept everything? | Yoon`),
    t(`Qui manquerait de ${m.nom} si un pays arrêtait d’en vendre.`, `Who would run short of ${m.nom} if one country stopped selling.`),
  );
  const nom = (i: number) => majuscule(le(liste[i].iso) + nomPays(liste[i].iso));
  const perdrait = (i: number) => (pluriel(liste[i].iso) ? "perdraient" : "perdrait");

  const motPays = (
    <Choix
      mot={nomPays(iso)}
      titre={t("Quel pays garderait tout ?", "Which country would keep everything?")}
      options={calcul.vendeurs.map((v) => ({ id: liste[v.pays].iso.toLowerCase(), nom: nomPays(liste[v.pays].iso), detail: t(`vend ${court(v.tonnes)}`, `sells ${court(v.tonnes)}`) }))}
      choisir={(x) => aller(`/et-si/${id}/${x}`)}
    />
  );
  const motAliment = (
    <Choix
      mot={m.nom}
      titre={t("Quel aliment ?", "Which food?")}
      chercher={false}
      options={IDS.map((x) => ({ id: x, nom: mots(x).titre, image: `/img/${x}.webp` }))}
      choisir={(x) => aller(`/et-si/${x}/${aliment(x as IdAliment).depart}`)}
    />
  );

  return (
    <>
      <main id="contenu" className="colonne">
        <h1>
          {t(
            <>
              Et si <span className="lie">{le(iso)}{motPays}</span> gardai{plusieurs ? "en" : ""}t {toutSon(id, plusieurs)}
              {motAliment}
            </>,
            <>
              What if <span className="lie">{le(iso)}{motPays}</span> kept {toutSon(id, plusieurs)}
              {motAliment}
            </>,
          )}
        </h1>
        {!pire ? (
          <p className="phrase">{t("Rien ne changerait : ce pays n’en vend pas.", "Nothing would change: this country does not sell any.")}</p>
        ) : (
          <>
            <p className="phrase">
              {t(
                <>
                  {nom(pire.pays)} {perdrait(pire.pays)} <strong>{pourcent(pire.part)}</strong> de {pluriel(liste[pire.pays].iso) ? "leurs" : "ses"} achats
                  {doux && doux !== pire && <>, {le(liste[doux.pays].iso) + nomPays(liste[doux.pays].iso)} {pourcent(doux.part)}</>}.{" "}
                  {effort < 3 ? <>Pour compenser, les autres vendeurs devraient en exporter {pourcent(effort)} de plus.</> : <>Aucun autre pays n’en vend assez pour compenser.</>}
                </>,
                <>
                  {nom(pire.pays)} would lose <strong>{pourcent(pire.part)}</strong> of its purchases
                  {doux && doux !== pire && <>, {le(liste[doux.pays].iso) + nomPays(liste[doux.pays].iso)} {pourcent(doux.part)}</>}.{" "}
                  {effort < 3 ? <>To make up for it, the other sellers would have to export {pourcent(effort)} more.</> : <>No other country sells enough to make up for it.</>}
                </>,
              )}
            </p>
            <ol className="liste chocs">
              {calcul.visibles.map((c) => {
                const n = Math.round(c.part * 20);
                return (
                  <li key={c.pays}>
                    <span className="nom">
                      <i aria-hidden="true" style={{ background: perte(theme.lie, theme.vif, c.part) }} />
                      {nomPays(liste[c.pays].iso)}
                    </span>
                    <strong>{garde ? `− ${pourcent(c.part)}` : court(c.perdu)}</strong>
                    <span className="serie">
                      <Grains forme={id} n={n} triste={garde} />
                      <Grains forme={id} n={20 - n} />
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="note">
              {t(
                `Chaque rangée compte 20 grains : tout ce que le pays a acheté en ${complete}. ${garde ? "Les grains tristes viendraient à manquer." : ""}`,
                `Each row has 20 grains: everything the country bought in ${complete}. ${garde ? "The sad ones would go missing." : ""}`,
              )}
            </p>
            <p className="note">
              {t(
                `Au total, ${tonnes(calcul.perdu)} disparaîtraient du marché. C’est le premier choc, avant que les prix et les autres vendeurs réagissent.`,
                `In all, ${tonnes(calcul.perdu)} would leave the market. This is the first shock, before prices and other sellers react.`,
              )}
            </p>
          </>
        )}
      </main>
      <aside className="bas">
        <div className="bascule" role="group" aria-label={t("Comparer", "Compare")}>
          <button type="button" aria-pressed={!garde} onClick={() => garder(false)}>
            {t("Aujourd’hui", "Today")}
          </button>
          <button type="button" aria-pressed={garde} onClick={() => garder(true)}>
            {t("S’il gardait tout", "If it kept everything")}
          </button>
        </div>
      </aside>
      <Aliments choisi={id} choisir={(x) => aller(`/et-si/${x}/${aliment(x).depart}`)} />
    </>
  );
}
