"""Un échange, deux déclarations : celle du vendeur et celle de l'acheteur. Elles se contredisent souvent.

1. Les deux existent et se ressemblent (moins du double) : on garde leur moyenne géométrique.
2. Les deux existent et se contredisent : on croit le pays qui, d'habitude, est d'accord avec ses partenaires.
3. Une seule existe : on la garde, sauf si c'est un pic isolé et impossible, quand le vendeur n'a ni récolté ni acheté autant.

L'idée de juger chaque pays sur ses désaccords habituels vient de la base BACI du CEPII, en bien plus simple ici.
"""

import duckdb

ECART_TOLERE = 2.0
PIC = 30  # fois la valeur habituelle du même couple de pays
PART_DU_MONDE = 0.05  # et plus de 5 % du commerce mondial de l'aliment
PART_SANS_RECOLTE = 0.3  # récolte inconnue : seul un tiers du commerce mondial suffit à juger le chiffre impossible


def reconcilier(base: duckdb.DuckDBPyConnection) -> None:
    """Lit `declarations(aliment, annee, vendeur, acheteur, par_vendeur, par_acheteur)` et `recoltes(aliment, annee, pays, tonnes)`.

    Écrit `echanges(aliment, annee, vendeur, acheteur, tonnes, source, ecarte)`.
    """
    accord = f"greatest(par_vendeur, par_acheteur) <= {ECART_TOLERE} * least(par_vendeur, par_acheteur)"
    base.execute("""
        CREATE OR REPLACE TABLE fiabilite AS
        WITH doubles AS (
            SELECT vendeur, acheteur, abs(ln(par_vendeur / par_acheteur)) AS ecart, sqrt(least(par_vendeur, par_acheteur)) AS poids
            FROM declarations WHERE par_vendeur > 0 AND par_acheteur > 0
        ),
        roles AS (
            SELECT vendeur AS pays, 'vendeur' AS role, ecart FROM doubles WHERE poids > 5
            UNION ALL SELECT acheteur, 'acheteur', ecart FROM doubles WHERE poids > 5
        )
        -- Dix désaccords moyens ajoutés à chacun : un pays peu vu n'est jugé ni excellent ni mauvais
        SELECT pays, role, (count(*) * median(ecart) + 10 * (SELECT median(ecart) FROM doubles)) / (count(*) + 10) AS desaccord
        FROM roles GROUP BY pays, role
    """)
    base.execute(f"""
        CREATE OR REPLACE TABLE echanges AS
        WITH juges AS (
            SELECT d.*, coalesce(v.desaccord, 1) AS dv, coalesce(a.desaccord, 1) AS da
            FROM declarations d
            LEFT JOIN fiabilite v ON v.pays = d.vendeur AND v.role = 'vendeur'
            LEFT JOIN fiabilite a ON a.pays = d.acheteur AND a.role = 'acheteur'
        ),
        choisis AS (
            SELECT aliment, annee, vendeur, acheteur,
                CASE
                    WHEN par_vendeur IS NULL THEN par_acheteur
                    WHEN par_acheteur IS NULL THEN par_vendeur
                    WHEN {accord} THEN sqrt(par_vendeur * par_acheteur)
                    WHEN dv <= da THEN par_vendeur ELSE par_acheteur
                END AS tonnes,
                CASE
                    WHEN par_vendeur IS NULL THEN 'acheteur seul'
                    WHEN par_acheteur IS NULL THEN 'vendeur seul'
                    WHEN {accord} THEN 'accord'
                    WHEN dv <= da THEN 'conflit, vendeur cru' ELSE 'conflit, acheteur cru'
                END AS source
            FROM juges
        ),
        reperes AS (
            SELECT *, median(tonnes) OVER couple AS habituel, count(*) OVER couple AS annees,
                   sum(tonnes) OVER (PARTITION BY aliment, annee) AS monde
            FROM choisis WINDOW couple AS (PARTITION BY aliment, vendeur, acheteur)
        ),
        achats AS (SELECT aliment, annee, acheteur AS pays, sum(tonnes) AS tonnes FROM choisis GROUP BY ALL)
        SELECT e.aliment, e.annee, vendeur, acheteur, e.tonnes, source,
               source LIKE '%seul' AND annees >= 3 AND e.tonnes > {PIC} * habituel AND e.tonnes > {PART_DU_MONDE} * monde
               AND CASE WHEN r.tonnes IS NULL THEN e.tonnes > {PART_SANS_RECOLTE} * monde
                        ELSE e.tonnes > 1.2 * (r.tonnes + coalesce(h.tonnes, 0)) END AS ecarte
        FROM reperes e
        LEFT JOIN recoltes r ON r.aliment = e.aliment AND r.annee = e.annee AND r.pays = e.vendeur
        LEFT JOIN achats h ON h.aliment = e.aliment AND h.annee = e.annee AND h.pays = e.vendeur
    """)
