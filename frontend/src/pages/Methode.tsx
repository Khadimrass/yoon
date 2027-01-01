import type { ReactNode } from "react";
import { estAliment, mots } from "../lib/aliments";
import type { Monde } from "../lib/donnees";
import { nombre, pourcent, tonnes } from "../lib/format";
import { langue, t, titrer } from "../lib/langue";
import { nomPays } from "../lib/pays";
import { useScene } from "../lib/scene";

const DEPOT = "https://github.com/Khadimrass/yoon";

export function Methode({ monde }: { monde: Monde }) {
  useScene(null);
  const { constat, annees, complete, pays } = monde;
  const code = (m49: string) => nomPays(pays.find((p) => p.m49 === m49)?.iso ?? "ZZ");
  const conflits = Object.entries(constat.parts).reduce((s, [k, v]) => s + (k.startsWith("conflit") ? v : 0), 0);
  const [pic] = constat.ecartes.filter(([al]) => estAliment(al));
  titrer(t("Méthode | Yoon", "Method | Yoon"), t("D’où viennent les chiffres de Yoon, et ce qu’ils ne disent pas.", "Where Yoon’s figures come from, and what they leave out."));
  const Bloc = ({ titre, children }: { titre: string; children: ReactNode }) => (
    <section>
      <h2>{titre}</h2>
      {children}
    </section>
  );
  return (
    <main id="contenu" className="methode" lang={langue()}>
      <h1>{t("D’où viennent ces chiffres", "Where these figures come from")}</h1>
      <Bloc titre={t("La source", "The source")}>
        <p>
          {t(
            `Tout vient de FAOSTAT, la base de données de l’Organisation des Nations unies pour l’alimentation et l’agriculture (FAO) : les échanges déclarés par chaque pays, de ${annees[0]} à ${annees.at(-1)}, et les récoltes.`,
            `Everything comes from FAOSTAT, the database of the Food and Agriculture Organization of the United Nations (FAO): trade reported by each country, from ${annees[0]} to ${annees.at(-1)}, and harvests.`,
          )}
        </p>
        <p>
          {t("Référence", "Reference")}
          {t(" : ", ": ")}
          <cite>FAO. 2025. FAOSTAT: Detailed trade matrix; Crops and livestock products.</cite>{" "}
          <a href="https://www.fao.org/faostat/">fao.org/faostat</a>, {t("licence", "licence")} <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.{" "}
          {t("La FAO n’a ni relu ni approuvé ce site.", "FAO has neither reviewed nor endorsed this site.")}
        </p>
      </Bloc>
      <Bloc titre={t("Deux pays, deux versions", "Two countries, two versions")}>
        <p>
          {t(
            `Un échange est déclaré deux fois : par celui qui vend et par celui qui achète. Quand les deux l’ont fait, ils ne sont d’accord à 10 % près que pour ${pourcent(constat.accord_a_10_pct)} des quantités.`,
            `A trade is reported twice: by the seller and by the buyer. When both did, they agree to within 10% for only ${pourcent(constat.accord_a_10_pct)} of the volume.`,
          )}
        </p>
        <ul>
          <li>{t("S’ils se ressemblent, Yoon prend le milieu.", "If they are close, Yoon takes the middle.")}</li>
          <li>
            {t(
              `S’ils se contredisent du simple au double, ce qui touche ${pourcent(conflits)} des quantités, Yoon croit le pays qui est d’habitude d’accord avec ses partenaires. Sauf si son chiffre dépasse ce que le vendeur a récolté et acheté : Yoon prend alors l’autre.`,
              `If one is more than twice the other, which affects ${pourcent(conflits)} of the volume, Yoon trusts the country that usually agrees with its partners. Unless its figure exceeds what the seller harvested and bought: Yoon then takes the other one.`,
            )}
          </li>
          <li>{t("Si un seul pays a déclaré, Yoon garde son chiffre, sauf s’il est impossible.", "If only one country reported, Yoon keeps its figure unless it is impossible.")}</li>
        </ul>
        {pic && (
          <p>
            {t(
              `Exemple écarté : en ${pic[1]}, ${code(pic[2])} aurait vendu ${tonnes(pic[4])} de ${mots(pic[0] as "sucre").nom} à ${code(pic[3])}, soit presque tout le commerce mondial.`,
              `One example left out: in ${pic[1]}, ${code(pic[2])} supposedly sold ${tonnes(pic[4])} of ${mots(pic[0] as "sucre").nom} to ${code(pic[3])}, almost all of world trade.`,
            )}
          </p>
        )}
        <p>{t(`Au total, ${nombre(constat.echanges)} échanges entre deux pays ont été retenus.`, `In all, ${nombre(constat.echanges)} trades between two countries were kept.`)}</p>
      </Bloc>
      <Bloc titre={t("Ce que ces chiffres ne disent pas", "What these figures leave out")}>
        <ul>
          <li>{t("Le pays qui vend n’est pas toujours celui qui récolte. Les Pays-Bas vendent du cacao et des oranges qui ne font que passer par leurs ports.", "The country that sells is not always the one that grows. The Netherlands sells cocoa and oranges that only pass through its ports.")}</li>
          <li>{t("Les petits échanges sans déclaration, fréquents aux frontières africaines, n’y sont pas.", "Small undeclared trades, common across African borders, are missing.")}</li>
          <li>{t(`Les chiffres d’après ${complete} sont provisoires : beaucoup de pays n’ont pas encore déclaré.`, `Figures after ${complete} are provisional: many countries have not reported yet.`)}</li>
          <li>{t("Les trajets sont des lignes entre les centres des pays, pas de vraies routes de bateaux.", "The paths are lines between country centres, not actual shipping routes.")}</li>
          <li>{t("« Et si » montre le premier choc. Dans la vraie vie, les prix montent, d’autres vendeurs prennent le relais et les habitudes changent.", "“What if” shows the first shock. In real life, prices rise, other sellers step in and habits change.")}</li>
        </ul>
      </Bloc>
      <Bloc titre={t("Le nom", "The name")}>
        <p>{t("Yoon veut dire « chemin » en wolof.", "Yoon means “path” in Wolof.")}</p>
      </Bloc>
      <p>
        <a href={DEPOT}>{t("Le code et les données préparées", "The code and the prepared data")}</a>. {t("Carte", "Map")}
        {t(" : ", ": ")}Natural Earth, world-atlas.
      </p>
    </main>
  );
}
