import duckdb
import pytest

from yoon.reconcilier import reconcilier


def lancer(declarations, recoltes=()):
    base = duckdb.connect()
    base.execute(
        "CREATE TABLE declarations (aliment VARCHAR, annee INT, vendeur VARCHAR, acheteur VARCHAR, par_vendeur DOUBLE, par_acheteur DOUBLE)"
    )
    base.execute("CREATE TABLE recoltes (aliment VARCHAR, annee INT, pays VARCHAR, tonnes DOUBLE)")
    base.executemany("INSERT INTO declarations VALUES (?, ?, ?, ?, ?, ?)", declarations)
    if recoltes:
        base.executemany("INSERT INTO recoltes VALUES (?, ?, ?, ?)", recoltes)
    reconcilier(base)
    lignes = base.execute("SELECT annee, vendeur, acheteur, tonnes, source, ecarte FROM echanges").fetchall()
    return {(an, v, a): (t, s, e) for an, v, a, t, s, e in lignes}


SERIEUX = [("cacao", 2000 + i, "serieux", f"client{j}", 1000, 1000 + 5 * j) for i in range(5) for j in range(6)]
BROUILLON = [("cacao", 2000 + i, f"vendeur{j}", "brouillon", 1000, 1000 * (3 + j)) for i in range(5) for j in range(6)]


def test_deux_declarations_proches_donnent_leur_moyenne():
    r = lancer([("cacao", 2020, "A", "B", 100, 121)])
    assert r[2020, "A", "B"][0] == pytest.approx(110)
    assert r[2020, "A", "B"][1] == "accord"


def test_en_conflit_on_croit_le_pays_le_plus_fiable():
    r = lancer([*SERIEUX, *BROUILLON, ("cacao", 2020, "serieux", "brouillon", 5000, 200)])
    assert r[2020, "serieux", "brouillon"][:2] == (5000, "conflit, vendeur cru")


def test_une_seule_declaration_est_gardee():
    assert lancer([("cacao", 2020, "A", "B", None, 40)])[2020, "A", "B"] == (40, "acheteur seul", False)


HABITUDE = [("cacao", 2000 + i, "A", "B", 10, None) for i in range(6)]
MONDE = [("cacao", 2010, "C", "D", 10_000, 10_000)]


def test_un_pic_impossible_est_ecarte():
    r = lancer([*HABITUDE, *MONDE, ("cacao", 2010, "A", "B", 9000, None)], [("cacao", 2010, "A", 50)])
    assert r[2010, "A", "B"][2] and not r[2003, "A", "B"][2]


def test_un_pic_que_la_recolte_explique_reste():
    r = lancer([*HABITUDE, *MONDE, ("cacao", 2010, "A", "B", 9000, None)], [("cacao", 2010, "A", 12_000)])
    assert not r[2010, "A", "B"][2]


def test_un_pic_confirme_par_les_deux_pays_reste():
    r = lancer([*HABITUDE, *MONDE, ("cacao", 2010, "A", "B", 9000, 9100)], [("cacao", 2010, "A", 50)])
    assert not r[2010, "A", "B"][2]


PIRE = ("cacao", 2020, "brouillon2", "serieux2", 1100, 18_900)
CROIT_ACHETEUR = [("cacao", 2000 + i, f"v{j}", "serieux2", 1000, 1005) for i in range(5) for j in range(6)] + [
    ("cacao", 2000 + i, "brouillon2", f"a{j}", 1000, 1000 * (3 + j)) for i in range(5) for j in range(6)
]


def test_en_conflit_un_chiffre_impossible_perd_contre_un_chiffre_possible():
    """Vanille de 2017 : les États-Unis disent avoir acheté six fois la récolte de Madagascar."""
    sans = lancer([*CROIT_ACHETEUR, PIRE])[2020, "brouillon2", "serieux2"]
    assert sans[:2] == (18_900, "conflit, acheteur cru")  # sans récolte connue, rien ne dit que c'est impossible
    avec = lancer([*CROIT_ACHETEUR, PIRE], [("cacao", 2020, "brouillon2", 3000)])[2020, "brouillon2", "serieux2"]
    assert avec[:2] == (1100, "conflit, chiffre possible")


def test_en_conflit_une_grosse_vente_possible_reste():
    r = lancer([*CROIT_ACHETEUR, PIRE], [("cacao", 2020, "brouillon2", 16_000)])
    assert r[2020, "brouillon2", "serieux2"][:2] == (18_900, "conflit, acheteur cru")
