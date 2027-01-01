import { useCallback, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Aliments } from "../composants/Barre";
import { Annees } from "../composants/Annees";
import { Choix } from "../composants/Choix";
import { Erreur } from "../composants/Erreur";
import { Grains } from "../composants/Grains";
import type { Flux as Trajet } from "../globe/globe";
import { milieu } from "../globe/sphere";
import { aliment, estAliment, estPluriel, type IdAliment, IDS, mots } from "../lib/aliments";
import { classement, combienPour, evolution, grains, type Part, partenaires, type Sens, somme, unite, volumes } from "../lib/calculs";
import { type Monde, useFlux } from "../lib/donnees";
import { court, nombre, pourcent, tonnes } from "../lib/format";
import { langue, t, titrer } from "../lib/langue";
import { a, de, le, majuscule, nomPays } from "../lib/pays";
import { type Scene, useScene } from "../lib/scene";

const TAILLE = 0.07;
/** Les longs trajets ou les grains peu nombreux restent visibles. */
export const tailleGrain = (id: IdAliment, n: number) => TAILLE * aliment(id).taille * Math.min(1.35, Math.max(0.8, (150 / Math.max(n, 1)) ** 0.35));

/** Le titre des petites barres : ce qu'elles montrent, et de combien ça a changé. */
function tendance(pays: number | null, sens: Sens, v: number[], i: number, annees: number[], complete: number): string {
  const quoi = pays === null ? t("Commerce mondial", "World trade") : sens === "vente" ? t("Ventes du pays", "The country’s sales") : t("Achats du pays", "The country’s purchases");
  const x = annees[i] > complete ? null : evolution(v, i);
  const debut = annees[0];
  if (x === null) return `${quoi}${t(", de ", ", ")}${debut} ${t("à", "to")} ${annees.at(-1)}`;
  const quand = t(` depuis ${debut}`, ` since ${debut}`);
  const accord = pays === null ? "" : sens === "vente" ? "es" : "s";
  if (x >= 1.95) return quoi + t(` multiplié${accord} par ${nombre(x, 2)}`, ` up ${nombre(x, 2)}-fold`) + quand;
  if (x > 1.05) return quoi + t(" en hausse de ", " up ") + pourcent(x - 1) + quand;
  if (x < 0.95) return quoi + t(" en baisse de ", " down ") + pourcent(1 - x) + quand;
  return quoi + t(" presque stable", " almost flat") + (t(accord && "s", "")) + quand;
}

export function Suivre({ monde }: { monde: Monde }) {
  const params = useParams();
  const id: IdAliment = estAliment(params.aliment) ? params.aliment : "cacao";
  const [adresse] = useSearchParams();
  const aller = useNavigate();
  const { donnee: flux, cle, erreur, recommencer } = useFlux(id);

  const { annees, pays: liste, parIso } = monde;
  const demande = params.pays ?? aliment(id).depart;
  const pays = demande === "monde" ? null : (parIso.get(demande) ?? parIso.get(aliment(id).depart)!);
  const trouve = annees.indexOf(Number(adresse.get("an")));
  const rang = trouve >= 0 ? trouve : annees.indexOf(monde.complete);
  // Pendant le chargement, on garde l'écran d'avant plutôt qu'une page vide
  const pret = cle === id ? flux : undefined;

  const vue = useMemo(() => {
    if (!pret) return null;
    const volume = (s: Sens, i: number) => (pays === null ? classement(pret, "vente", i) : partenaires(pret, pays, s, i));
    const ventes = pays === null ? 0 : somme(volume("vente", rang));
    const achats = pays === null ? 0 : somme(volume("achat", rang));
    const voulu = adresse.get("sens");
    const sens: Sens = pays === null || voulu === "vente" ? "vente" : voulu === "achat" ? "achat" : ventes >= achats ? "vente" : "achat";
    const parts = volume(sens, rang);
    // Un grain vaut la même chose toutes les années : on voit les volumes grandir
    let plusGros = 0;
    let total = 0;
    annees.forEach((_, i) => {
      const l = volume(sens, i);
      plusGros = Math.max(plusGros, l[0]?.tonnes ?? 0);
      total = Math.max(total, somme(l));
    });
    return { sens, parAnnee: volumes(pret, pays, sens), parts, ventes, achats, u: unite(pays === null ? Math.max(plusGros, 1) : plusGros, total) };
  }, [pret, pays, rang, adresse, annees]);

  const lien = useCallback(
    (al: IdAliment, p: string, extra: { sens?: Sens; an?: number } = {}) => {
      const q = new URLSearchParams();
      const an = extra.an ?? annees[rang];
      if (an !== monde.complete) q.set("an", String(an));
      if (extra.sens) q.set("sens", extra.sens);
      const s = q.toString();
      return `/${al}/${p}${s ? `?${s}` : ""}`;
    },
    [annees, rang, monde.complete],
  );
  const iso = pays === null ? "monde" : liste[pays].iso.toLowerCase();
  const l = langue();

  const scene = useMemo((): Scene | undefined => {
    if (!pret || !vue) return undefined;
    const { theme } = aliment(id);
    const { sens, parts, u } = vue;
    const trajets: Trajet[] = [];
    if (pays === null) {
      for (const c of pret.couples) {
        const n = grains(c[rang + 2], u);
        if (n) trajets.push({ cle: `${c[0]}-${c[1]}`, de: liste[c[0]].lieu, vers: liste[c[1]].lieu, grains: n });
      }
    } else {
      for (const p of parts) {
        const n = grains(p.tonnes, u);
        const [v, ac] = sens === "vente" ? [pays, p.pays] : [p.pays, pays];
        if (n) trajets.push({ cle: `${v}-${ac}`, de: liste[v].lieu, vers: liste[ac].lieu, grains: n });
      }
    }
    const total = somme(parts);
    const peints = new Map<string, string>();
    if (pays === null) parts.slice(0, combienPour(parts, 0.75)).forEach((p) => peints.set(liste[p.pays].m49, theme.vif));
    else {
      for (const p of parts) if (p.tonnes > 0.0005 * total) peints.set(liste[p.pays].m49, theme.lie);
      peints.set(liste[pays].m49, theme.vif);
    }
    const parCode = new Map(parts.map((p) => [liste[p.pays].m49, p.tonnes]));
    const nombre = trajets.reduce((s, x) => s + x.grains, 0);
    const centre = liste[pays ?? parts[0]?.pays ?? 0].lieu;
    return {
      theme,
      cle: `${id}/${iso}/${sens}`,
      vue: milieu(centre, parts.slice(0, 5).map((p) => ({ lieu: liste[p.pays].lieu, part: p.tonnes / total }))),
      couches: [{ forme: id, taille: tailleGrain(id, nombre), flux: trajets }],
      peints,
      tetes: pays === null ? parts.slice(0, 3).map((p) => ({ m49: liste[p.pays].m49, humeur: "joie" })) : [{ m49: liste[pays].m49, humeur: "joie" }],
      description: t(
        `Un globe où circulent des grains : ${parts.slice(0, 3).map((p) => `${nomPays(liste[p.pays].iso)}, ${tonnes(p.tonnes)}`).join(" ; ")}.`,
        `A globe with flowing grains: ${parts.slice(0, 3).map((p) => `${nomPays(liste[p.pays].iso)}, ${tonnes(p.tonnes)}`).join("; ")}.`,
      ),
      etiquette: (m49) => {
        const p = liste.find((x) => x.m49 === m49);
        const q = parCode.get(m49);
        return p ? nomPays(p.iso) + (q ? `, ${court(q)}` : "") : null;
      },
      choisir: (m49) => {
        const p = liste.find((x) => x.m49 === m49);
        if (p) aller(lien(id, p.iso.toLowerCase()));
      },
    };
    // `l` : les textes du globe suivent la langue
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, vue, id, pays, rang, iso, liste, aller, lien, l]);
  useScene(scene);

  const [dernier, garder] = useState<{ id: IdAliment; pays: number | null; rang: number; vue: NonNullable<typeof vue>; flux: NonNullable<typeof pret> }>();
  if (pret && vue && (dernier?.vue !== vue || dernier.id !== id)) garder({ id, pays, rang, vue, flux: pret });
  if (erreur && !pret) return <Erreur recommencer={recommencer} />;
  if (!dernier) return <main id="contenu" aria-busy="true" />;

  const m = mots(dernier.id);
  const { sens, parts, u } = dernier.vue;
  const plus = estPluriel(dernier.id);
  const total = somme(parts);
  const an = annees[dernier.rang];
  const premier: Part | undefined = parts[0];
  const p = dernier.pays === null ? null : liste[dernier.pays].iso;
  const top = premier && liste[premier.pays].iso;
  const mm = (n: string) => t(n, m.article ? n : majuscule(n));

  titrer(
    `${majuscule(m.nom)}${p ? ` : ${nomPays(p)}` : ""} | Yoon`.replace(" : ", t(" : ", ": ")),
    t(`${m.titre} : d’où il vient et où il va, pays par pays, de ${annees[0]} à ${annees.at(-1)}.`, `${m.titre}: where it comes from and where it goes, country by country, from ${annees[0]} to ${annees.at(-1)}.`),
  );

  const motAliment = (
    <Choix
      mot={sens === "achat" || p === null || l === "en" ? mm(m.nom) : m.nom}
      titre={t("Quel aliment ?", "Which food?")}
      chercher={false}
      options={IDS.map((x) => ({ id: x, nom: mots(x).titre, image: `/img/${x}.webp` }))}
      choisir={(x) => aller(lien(x as IdAliment, aliment(x as IdAliment).depart))}
    />
  );
  const optionsPays = () => {
    const v = new Map(classement(dernier.flux, "vente", dernier.rang).map((x) => [x.pays, x.tonnes]));
    const ac = new Map(classement(dernier.flux, "achat", dernier.rang).map((x) => [x.pays, x.tonnes]));
    const tous = [...new Set([...v.keys(), ...ac.keys()])].sort((x, y) => Math.max(v.get(y) ?? 0, ac.get(y) ?? 0) - Math.max(v.get(x) ?? 0, ac.get(x) ?? 0));
    return [
      { id: "monde", nom: t("Le monde entier", "The whole world") },
      ...tous.map((x) => {
        const [vend, achete] = [v.get(x) ?? 0, ac.get(x) ?? 0];
        return { id: liste[x].iso.toLowerCase(), nom: nomPays(liste[x].iso), detail: vend >= achete ? t(`vend ${court(vend)}`, `sells ${court(vend)}`) : t(`achète ${court(achete)}`, `buys ${court(achete)}`) };
      }),
    ];
  };
  const motPays = (
    <Choix mot={p ? nomPays(p) : t("monde entier", "whole world")} titre={t("Quel pays ?", "Which country?")} options={optionsPays()} choisir={(x) => aller(lien(dernier.id, x))} />
  );

  const recolte = p && dernier.flux.recoltes ? (dernier.flux.recoltes[String(dernier.pays)]?.[dernier.rang] ?? 0) : null;
  const revend = sens === "vente" && recolte !== null && recolte < 0.2 * total;
  const autreSens: Sens = sens === "vente" ? "achat" : "vente";
  const autreVolume = autreSens === "vente" ? dernier.vue.ventes : dernier.vue.achats;
  const provisoire = an > monde.complete;

  return (
    <>
      <main id="contenu" className="colonne" aria-busy={!pret}>
        <h1>
          {p === null ? (
            t(
              <>
                {m.article}
                {motAliment} du {motPays} vien{plus ? "nen" : ""}t d’abord {top && de(top)}
                {top && nomPays(top)}
              </>,
              <>
                {motAliment} across the {motPays} come{plus ? "" : "s"} first from {top && de(top)}
                {top && nomPays(top)}
              </>,
            )
          ) : !premier ? (
            t(
              <>
                {m.article}
                {motAliment} et <span className="lie">{le(p)}{motPays}</span> : rien de déclaré en {an}
              </>,
              <>
                {motAliment} and <span className="lie">{le(p)}{motPays}</span>: nothing reported in {an}
              </>,
            )
          ) : sens === "vente" ? (
            t(
              <>
                {m.article}
                {motAliment} <span className="lie">{de(p)}{motPays}</span> part{plus ? "ent" : ""} d’abord {a(top!)}
                {nomPays(top!)}
              </>,
              <>
                {motAliment} from <span className="lie">{de(p)}{motPays}</span> go{plus ? "" : "es"} first to {a(top!)}
                {nomPays(top!)}
              </>,
            )
          ) : (
            t(
              <>
                {m.article}
                {motAliment} qui arrive{plus ? "nt" : ""} <span className="lie">{a(p)}{motPays}</span> vien{plus ? "nen" : ""}t d’abord {de(top!)}
                {nomPays(top!)}
              </>,
              <>
                {motAliment} arriving in <span className="lie">{a(p)}{motPays}</span> come{plus ? "" : "s"} first from {de(top!)}
                {nomPays(top!)}
              </>,
            )
          )}
        </h1>

        {premier && (
          <p className="phrase">
            {p === null ? (
              <>
                <strong>{tonnes(dernier.flux.monde[dernier.rang])}</strong> {t(`ont changé de pays en ${an}. `, `crossed a border in ${an}. `)}
                {t(`${combienPour(parts, 0.75)} pays en vendent les trois quarts.`, `${combienPour(parts, 0.75)} countries sell three quarters of them.`)}
              </>
            ) : sens === "vente" ? (
              <>
                <strong>{tonnes(premier.tonnes)}</strong> {t(`y sont arrivées en ${an}, soit `, `arrived there in ${an}, or `)}
                {pourcent(premier.tonnes / total)}
                {t(" de ce que le pays vend.", " of what the country sells.")}
                {revend && t(" On n’en récolte presque pas sur place : ce sont surtout des reventes.", " Hardly any is grown locally: most of it is resold.")}
              </>
            ) : (
              <>
                <strong>{tonnes(premier.tonnes)}</strong> {t(`en sont venues en ${an}, soit `, `came from there in ${an}, or `)}
                {pourcent(premier.tonnes / total)}
                {t(" des achats du pays.", " of the country’s purchases.")}
              </>
            )}
            {provisoire && t(` Chiffres provisoires : tous les pays n’ont pas encore déclaré ${an}.`, ` Provisional figures: not every country has reported ${an} yet.`)}
          </p>
        )}

        <ol className="liste">
          {parts.slice(0, 6).map((x) => (
            <li key={x.pays}>
              <button type="button" onClick={() => aller(lien(dernier.id, liste[x.pays].iso.toLowerCase()))}>
                <span className="nom">{nomPays(liste[x.pays].iso)}</span>
                <span>{court(x.tonnes)}</span>
                <Grains forme={dernier.id} n={grains(x.tonnes, u)} />
              </button>
            </li>
          ))}
        </ol>
        <div className="liens">
          {parts.length > 6 && (
            <Choix
              classe="pilule"
              mot={t(`Voir les ${parts.length} pays`, `See all ${parts.length} countries`)}
              titre={p && sens === "vente" ? t(`${parts.length} pays acheteurs`, `${parts.length} buying countries`) : t(`${parts.length} pays vendeurs`, `${parts.length} selling countries`)}
              options={parts.map((x) => ({ id: liste[x.pays].iso.toLowerCase(), nom: nomPays(liste[x.pays].iso), detail: court(x.tonnes) }))}
              choisir={(x) => aller(lien(dernier.id, x))}
            />
          )}
          {p && autreVolume > 0 && (
            <button type="button" className="pilule" onClick={() => aller(lien(dernier.id, iso, { sens: autreSens }))}>
              {autreSens === "achat" ? t("Voir ce que le pays achète", "See what the country buys") : t("Voir ce que le pays vend", "See what the country sells")}
            </button>
          )}
        </div>
      </main>

      <aside className="bas" aria-label={t("Légende et année", "Key and year")}>
        {premier && (
          <p className="unite">
            <img src={`/img/${dernier.id}.webp`} alt="" width="42" height="42" />1 {m.grain} = {tonnes(u)}
          </p>
        )}
        <Annees
          image={`/img/${dernier.id}.webp`}
          annees={annees}
          rang={rang}
          volumes={dernier.vue.parAnnee}
          legende={tendance(dernier.pays, sens, dernier.vue.parAnnee, dernier.rang, annees, monde.complete)}
          complete={monde.complete}
          choisir={(i) => aller(lien(id, iso, { an: annees[i], sens: (adresse.get("sens") as Sens) ?? undefined }), { replace: true, preventScrollReset: true })}
        />
      </aside>
      <Aliments choisi={id} choisir={(x) => aller(lien(x, aliment(x).depart))} />
    </>
  );
}
