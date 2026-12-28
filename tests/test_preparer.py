import json

import duckdb
import pytest

from yoon.aliments import ALIMENTS, INGREDIENTS, PLATS
from yoon.preparer import SORTIE, arrondi, lire_pays, preparer


@pytest.fixture(scope="module")
def sortie(tmp_path_factory):
    """Trois pays, trois années, au format de la FAO : codes précédés d'une apostrophe, une ligne par déclaration."""
    d = tmp_path_factory.mktemp("fao")
    lignes = []
    for an, facteur in ((2021, 1), (2022, 2), (2023, 3)):
        lignes += [
            ("'384", "'528", 661, "Export quantity", an, "t", 1000.0 * facteur),
            ("'528", "'384", 661, "Import quantity", an, "t", 1000.0 * facteur),
        ]
        lignes += [("'686", "'356", 30, "Import quantity", an, "t", 700.0), ("'686", "'058", 30, "Import quantity", an, "t", 300.0)]
        lignes += [("'686", "'159", 30, "Import quantity", an, "t", 99.0), ("'686", "'686", 30, "Import quantity", an, "t", 99.0)]
        lignes += [("'686", "'356", 977, "Import quantity", an, "An", 5.0)]
    base = duckdb.connect()
    base.execute(
        "CREATE TABLE e (declarant VARCHAR, partenaire VARCHAR, produit INT, element VARCHAR, annee INT, unite VARCHAR, valeur DOUBLE)"
    )
    base.executemany("INSERT INTO e VALUES (?, ?, ?, ?, ?, ?, ?)", lignes)
    base.execute("CREATE TABLE p AS SELECT '''686' AS pays, 27 AS produit, 2023 AS annee, 't' AS unite, 1000.0 AS valeur")
    base.execute(f"COPY e TO '{d}/e.parquet'")
    base.execute(f"COPY p TO '{d}/p.parquet'")
    preparer(d / "e.parquet", d / "p.parquet", d / "sortie")
    return lambda nom: json.loads((d / "sortie" / f"{nom}.json").read_text())


def test_un_flux_declare_deux_fois_ne_compte_qu_une_fois(sortie):
    iso = [p[1] for p in sortie("monde")["pays"]]
    (couple,) = sortie("cacao")["couples"]
    assert couple == [iso.index("CI"), iso.index("NL"), 1000, 2000, 3000]
    assert sortie("cacao")["monde"] == [1000, 2000, 3000]


def test_anciens_pays_doublons_et_animaux(sortie):
    iso = [p[1] for p in sortie("monde")["pays"]]
    vendeurs = {iso[c[0]] for c in sortie("riz")["couples"]}
    assert vendeurs == {"IN", "BE"}  # Belgique-Luxembourg rattachée, « Chine » globale et échange avec soi-même ignorés
    assert sortie("assiette")["ingredients"]["agneau"]["pays"] == {}  # compté en têtes, pas en tonnes


def test_l_assiette_separe_achats_et_recolte(sortie):
    iso = [p[1] for p in sortie("monde")["pays"]]
    riz = sortie("assiette")["ingredients"]["riz"]["pays"][str(iso.index("SN"))]
    assert riz == {"achete": 1000, "de": [[iso.index("IN"), 700], [iso.index("BE"), 300]], "recolte": 667}


def test_arrondi():
    assert [arrondi(x) for x in (1234567, 98.76, 4.567, 0.24)] == [1230000, 99, 4.6, 0.2]


def test_les_plats_ne_citent_que_des_ingredients_connus():
    assert {i for plat in PLATS.values() for i in plat} <= set(ALIMENTS) | set(INGREDIENTS)
    assert all(-180 <= p["lon"] <= 180 and -90 <= p["lat"] <= 90 for p in lire_pays().values())


@pytest.mark.skipif(not (SORTIE / "monde.json").exists(), reason="données pas encore préparées")
@pytest.mark.parametrize("aliment", ALIMENTS)
def test_les_fichiers_publies_sont_coherents(aliment):
    monde = json.loads((SORTIE / "monde.json").read_text())
    d = json.loads((SORTIE / f"{aliment}.json").read_text())
    n = len(monde["annees"])
    assert all(len(c) == n + 2 and c[0] != c[1] and max(c[2:]) > 0 for c in d["couples"])
    for i in range(n):  # les petits échanges laissés de côté ne pèsent presque rien
        assert sum(c[i + 2] for c in d["couples"]) == pytest.approx(d["monde"][i], rel=0.03)
