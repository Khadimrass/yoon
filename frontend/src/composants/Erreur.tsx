import { t } from "../lib/langue";

export function Erreur({ recommencer }: { recommencer: () => void }) {
  return (
    <main id="contenu" className="colonne" role="alert">
      <h1>{t("Les chiffres n’ont pas pu être chargés", "The figures could not be loaded")}</h1>
      <p className="phrase">{t("Vérifie ta connexion, puis réessaie.", "Check your connection, then try again.")}</p>
      <div className="liens">
        <button type="button" onClick={recommencer}>
          {t("Réessayer", "Try again")}
        </button>
      </div>
    </main>
  );
}
