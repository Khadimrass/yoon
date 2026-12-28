"""Télécharge les fichiers complets de la FAO et n'en garde que l'utile, en Parquet.

    python outils/telecharger.py            écrit brut/echanges.parquet et brut/production.parquet

Le fichier des échanges fait plusieurs gigaoctets une fois ouvert : DuckDB le lit au fil de l'eau, sans le charger en mémoire.

Source : FAO, FAOSTAT, licence CC BY 4.0.
"""

import shutil
import sys
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

import duckdb

RACINE = Path(__file__).parent.parent
BRUT = RACINE / "brut"
FAO = "https://bulks-faostat.fao.org/production/"
FICHIERS = {
    "echanges": "Trade_DetailedTradeMatrix_E_All_Data_(Normalized).zip",
    "production": "Production_Crops_Livestock_E_All_Data_(Normalized).zip",
}

# Les échanges sont déclarés deux fois, par le vendeur et par l'acheteur. Les deux servent : voir yoon/preparer.py
REQUETES = {
    "echanges": """
        SELECT "Reporter Country Code (M49)" AS declarant, "Reporter Countries" AS nom_declarant,
               "Partner Country Code (M49)" AS partenaire, "Partner Countries" AS nom_partenaire,
               CAST("Item Code" AS INTEGER) AS produit, "Item" AS nom_produit,
               "Element" AS element, CAST("Year" AS SMALLINT) AS annee, "Unit" AS unite,
               CAST("Value" AS DOUBLE) AS valeur, "Flag" AS drapeau
        FROM lignes
        WHERE lower("Element") IN ('import quantity', 'export quantity') AND CAST("Year" AS INTEGER) >= 1995 AND CAST("Value" AS DOUBLE) > 0
    """,
    "production": """
        SELECT "Area Code (M49)" AS pays, "Area" AS nom_pays, CAST("Item Code" AS INTEGER) AS produit, "Item" AS nom_produit,
               CAST("Year" AS SMALLINT) AS annee, "Unit" AS unite, CAST("Value" AS DOUBLE) AS valeur, "Flag" AS drapeau
        FROM lignes
        WHERE lower("Element") = 'production' AND CAST("Year" AS INTEGER) >= 1995 AND CAST("Value" AS DOUBLE) > 0
    """,
}


def telecharger(url: str, vers: Path, essais: int = 4) -> None:
    for k in range(essais):
        try:
            demande = urllib.request.Request(url.replace("(", "%28").replace(")", "%29"), headers={"User-Agent": "yoon/0.1"})
            with urllib.request.urlopen(demande, timeout=120) as r, vers.open("wb") as f:
                print(url.rsplit("/", 1)[1], r.headers.get("Last-Modified"), r.headers.get("Content-Length"), flush=True)
                shutil.copyfileobj(r, f, 1 << 20)
            return
        except (urllib.error.URLError, TimeoutError, ConnectionError):
            if k == essais - 1:
                raise
            time.sleep(10 * 2**k)


def extraire(nom: str) -> None:
    archive = BRUT / f"{nom}.zip"
    telecharger(FAO + FICHIERS[nom], archive)
    with zipfile.ZipFile(archive) as z:
        interne = max((i for i in z.infolist() if i.filename.endswith(".csv")), key=lambda i: i.file_size)
        csv = Path(z.extract(interne, BRUT))
    archive.unlink()
    base = duckdb.connect()
    base.execute(
        f"CREATE VIEW lignes AS SELECT * FROM read_csv('{csv}', header=true, all_varchar=true, encoding='utf-8', ignore_errors=true)"
    )
    base.execute(f"COPY ({REQUETES[nom]}) TO '{BRUT / nom}.parquet' (FORMAT parquet, COMPRESSION zstd)")
    print(nom, base.execute(f"SELECT count(*), min(annee), max(annee) FROM '{BRUT / nom}.parquet'").fetchone(), flush=True)
    csv.unlink()


if __name__ == "__main__":
    BRUT.mkdir(exist_ok=True)
    for nom in sys.argv[1:] or FICHIERS:
        extraire(nom)
