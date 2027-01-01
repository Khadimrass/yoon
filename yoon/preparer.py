"""Transforme les extraits de la FAO en petits fichiers que le site lit directement.

python -m yoon.preparer        lit brut/*.parquet, écrit frontend/public/donnees/
"""

import csv
import json
from pathlib import Path

import duckdb

from .aliments import ALIMENTS, ANCIENS, DOUBLONS, INGREDIENTS, PLATS, RENDEMENT
from .reconcilier import reconcilier

RACINE = Path(__file__).parent.parent
BRUT = RACINE / "brut"
SORTIE = RACINE / "frontend" / "public" / "donnees"
PAYS = Path(__file__).with_name("pays.csv")
TOUS = ALIMENTS | INGREDIENTS


def arrondi(x: float) -> float | int:
    """Trois chiffres suffisent à l'œil, et le fichier est trois fois plus léger."""
    a = float(f"{x:.3g}")
    return round(a) if a >= 10 else round(a, 1)


def lire_pays() -> dict[str, dict]:
    with PAYS.open() as f:
        return {l["m49"]: {"iso": l["iso"], "lon": float(l["lon"]), "lat": float(l["lat"])} for l in csv.DictReader(f)}


def charger(base: duckdb.DuckDBPyConnection, echanges: Path, production: Path) -> None:
    """Les lignes utiles, avec un seul code par pays et un seul nom par aliment."""
    base.execute("CREATE TABLE codes (aliment VARCHAR, code INTEGER)")
    base.executemany("INSERT INTO codes VALUES (?, ?)", [(a, c) for a, (codes, _) in TOUS.items() for c in codes])
    base.execute("CREATE TABLE codes_production (aliment VARCHAR, code INTEGER, rendement DOUBLE)")
    lignes = [(a, c, RENDEMENT.get(a, 1.0)) for a, (_, c) in TOUS.items() if c is not None]
    base.executemany("INSERT INTO codes_production VALUES (?, ?, ?)", lignes)
    base.execute("CREATE TABLE pays (m49 VARCHAR)")
    base.executemany("INSERT INTO pays VALUES (?)", [(m,) for m in lire_pays()])
    base.execute("CREATE TABLE renommes (ancien VARCHAR, nouveau VARCHAR)")
    base.executemany("INSERT INTO renommes VALUES (?, ?)", list(ANCIENS.items()))
    exclus = ",".join(f"'{d}'" for d in DOUBLONS)
    base.execute(f"""
        CREATE TABLE declarations AS
        WITH lignes AS (
            SELECT c.aliment, e.annee, lower(e.element) LIKE 'export%' AS vend, e.valeur,
                   coalesce(r.nouveau, ltrim(e.declarant, '''')) AS declarant, coalesce(s.nouveau, ltrim(e.partenaire, '''')) AS partenaire
            FROM '{echanges}' e JOIN codes c ON c.code = e.produit
            LEFT JOIN renommes r ON r.ancien = ltrim(e.declarant, '''') LEFT JOIN renommes s ON s.ancien = ltrim(e.partenaire, '''')
            WHERE e.unite = 't'
        ),
        propres AS (
            SELECT * FROM lignes WHERE declarant <> partenaire AND declarant NOT IN ({exclus}) AND partenaire NOT IN ({exclus})
              AND declarant IN (FROM pays) AND partenaire IN (FROM pays)
        )
        SELECT aliment, annee, CASE WHEN vend THEN declarant ELSE partenaire END AS vendeur,
               CASE WHEN vend THEN partenaire ELSE declarant END AS acheteur,
               sum(valeur) FILTER (vend) AS par_vendeur, sum(valeur) FILTER (NOT vend) AS par_acheteur
        FROM propres GROUP BY ALL
    """)
    base.execute(f"""
        CREATE TABLE recoltes AS
        SELECT c.aliment, p.annee, coalesce(r.nouveau, ltrim(p.pays, '''')) AS pays, sum(p.valeur * c.rendement) AS tonnes
        FROM '{production}' p JOIN codes_production c ON c.code = p.produit LEFT JOIN renommes r ON r.ancien = ltrim(p.pays, '''')
        WHERE p.unite = 't' AND coalesce(r.nouveau, ltrim(p.pays, '''')) IN (FROM pays) AND ltrim(p.pays, '''') NOT IN ({exclus})
        GROUP BY ALL
    """)


def flux(base: duckdb.DuckDBPyConnection, aliment: str, annees: list[int], numero: dict[str, int]) -> dict:
    """Un aliment : ses couples de pays, avec les tonnes de chaque année ; et les récoltes de chaque pays."""
    lignes = base.execute(
        """
        WITH gardes AS (
            SELECT *, sum(tonnes) OVER (PARTITION BY annee) AS monde,
                   row_number() OVER (PARTITION BY annee, acheteur ORDER BY tonnes DESC, vendeur) AS rang_acheteur,
                   row_number() OVER (PARTITION BY annee, vendeur ORDER BY tonnes DESC, acheteur) AS rang_vendeur
            FROM echanges WHERE aliment = ? AND NOT ecarte
        ),
        -- Un couple reste s'il a compté une fois : les poussières rendraient le fichier dix fois plus lourd
        couples AS (
            SELECT vendeur, acheteur FROM gardes
            GROUP BY ALL HAVING bool_or(tonnes > 0.0002 * monde OR (least(rang_acheteur, rang_vendeur) <= 5 AND tonnes > 0.000002 * monde))
        )
        SELECT vendeur, acheteur, annee, tonnes FROM gardes SEMI JOIN couples USING (vendeur, acheteur)
        ORDER BY vendeur, acheteur, annee
        """,
        [aliment],
    ).fetchall()
    rang = {a: i for i, a in enumerate(annees)}
    couples: dict[tuple[int, int], list] = {}
    for v, a, an, t in lignes:
        couples.setdefault((numero[v], numero[a]), [0] * len(annees))[rang[an]] = arrondi(t)
    recoltes: dict[int, list] = {}
    for p, an, t in base.execute("SELECT pays, annee, tonnes FROM recoltes WHERE aliment = ? ORDER BY pays", [aliment]).fetchall():
        recoltes.setdefault(numero[p], [0] * len(annees))[rang[an]] = arrondi(t)
    monde = dict(
        base.execute("SELECT annee, sum(tonnes) FROM echanges WHERE aliment = ? AND NOT ecarte GROUP BY annee", [aliment]).fetchall()
    )
    return {
        "monde": [arrondi(monde.get(a, 0)) for a in annees],
        "couples": [[v, a, *q] for (v, a), q in couples.items() if any(q)],
        "recoltes": {str(p): q for p, q in recoltes.items()} if TOUS[aliment][1] is not None else None,
    }


def assiette(base: duckdb.DuckDBPyConnection, annee: int, numero: dict[str, int]) -> dict:
    """Pour chaque ingrédient et chaque pays : d'où il vient, et ce que le pays récolte et garde."""
    ingredients = sorted({i for plat in PLATS.values() for i in plat})
    sortie = {}
    for ing in ingredients:
        achats: dict[str, dict] = {}
        for p, v, t, total in base.execute(
            """
            SELECT acheteur, vendeur, tonnes, sum(tonnes) OVER (PARTITION BY acheteur) FROM echanges
            WHERE aliment = ? AND annee = ? AND NOT ecarte
            QUALIFY row_number() OVER (PARTITION BY acheteur ORDER BY tonnes DESC, vendeur) <= 5
            ORDER BY acheteur, tonnes DESC, vendeur
            """,
            [ing, annee],
        ).fetchall():
            achats.setdefault(str(numero[p]), {"achete": arrondi(total), "de": []})["de"].append([numero[v], arrondi(t)])
        for p, t in base.execute(
            "SELECT vendeur, sum(tonnes) FROM echanges WHERE aliment = ? AND annee = ? AND NOT ecarte GROUP BY vendeur ORDER BY vendeur",
            [ing, annee],
        ).fetchall():
            achats.setdefault(str(numero[p]), {"achete": 0, "de": []})["vend"] = arrondi(t)
        for p, t in base.execute(
            "SELECT pays, tonnes FROM recoltes WHERE aliment = ? AND annee = ? ORDER BY pays", [ing, annee]
        ).fetchall():
            achats.setdefault(str(numero[p]), {"achete": 0, "de": []})["recolte"] = arrondi(t)
        sortie[ing] = {"recolte_connue": TOUS[ing][1] is not None, "pays": achats}
    return sortie


def ecrire(chemin: Path, contenu: object) -> None:
    chemin.parent.mkdir(parents=True, exist_ok=True)
    chemin.write_text(json.dumps(contenu, ensure_ascii=False, separators=(",", ":")))


def constat(base: duckdb.DuckDBPyConnection) -> dict:
    """De quoi dire honnêtement, sur la page Méthode, combien les déclarations se contredisent."""
    noms = ",".join(f"'{a}'" for a in ALIMENTS)
    deux, dix = base.execute(f"""
        SELECT sum(m), sum(m) FILTER (g <= 1.1 * m) FROM (
            SELECT least(par_vendeur, par_acheteur) AS m, greatest(par_vendeur, par_acheteur) AS g FROM declarations
            WHERE par_vendeur > 0 AND par_acheteur > 0 AND aliment IN ({noms}))
    """).fetchone()
    total, echanges = base.execute(f"SELECT sum(tonnes), count(*) FROM echanges WHERE NOT ecarte AND aliment IN ({noms})").fetchone()
    parts = dict(
        base.execute(f"SELECT source, sum(tonnes) FROM echanges WHERE NOT ecarte AND aliment IN ({noms}) GROUP BY source").fetchall()
    )
    ecartes = base.execute("SELECT aliment, annee, vendeur, acheteur, tonnes FROM echanges WHERE ecarte ORDER BY tonnes DESC").fetchall()
    return {
        "echanges": echanges,
        "accord_a_10_pct": round(dix / deux, 3),
        "parts": {k: round(v / total, 3) for k, v in sorted(parts.items())},
        "ecartes": [[a, an, v, ac, arrondi(t)] for a, an, v, ac, t in ecartes],
    }


def preparer(echanges: Path, production: Path, sortie: Path) -> dict:
    base = duckdb.connect()
    charger(base, echanges, production)
    reconcilier(base)
    annees = [a for (a,) in base.execute("SELECT DISTINCT annee FROM echanges ORDER BY annee").fetchall()]
    # Une année est complète quand presque autant de pays ont déclaré que l'année d'avant
    declarants = dict(base.execute(f"SELECT annee, count(DISTINCT declarant) FROM '{echanges}' GROUP BY annee").fetchall())
    complete = max((a for a in annees[1:] if declarants[a] >= 0.9 * declarants[a - 1]), default=annees[-1])
    pays = lire_pays()
    vus = {
        p
        for (p,) in base.execute(
            "SELECT vendeur FROM echanges UNION SELECT acheteur FROM echanges UNION SELECT pays FROM recoltes"
        ).fetchall()
    }
    ordre = sorted(vus)
    numero = {p: i for i, p in enumerate(ordre)}
    meta = {
        "annees": annees,
        "complete": complete,
        "declarants": [declarants[a] for a in annees],
        "pays": [[p, pays[p]["iso"], pays[p]["lon"], pays[p]["lat"]] for p in ordre],
        "constat": constat(base),
    }
    ecrire(sortie / "monde.json", meta)
    for a in ALIMENTS:
        ecrire(sortie / f"{a}.json", flux(base, a, annees, numero))
    ecrire(sortie / "assiette.json", {"annee": complete, "plats": PLATS, "ingredients": assiette(base, complete, numero)})
    return meta


if __name__ == "__main__":
    meta = preparer(BRUT / "echanges.parquet", BRUT / "production.parquet", SORTIE)
    print(meta["annees"][0], meta["annees"][-1], "complète :", meta["complete"], len(meta["pays"]), "pays")
    print(json.dumps(meta["constat"], ensure_ascii=False)[:1500])
