"""Ce que Yoon suit : les aliments du globe, et les ingrédients des plats. Les nombres sont les codes de la FAO."""

# Aliment : codes additionnés dans les échanges, puis code de la production (None si la FAO ne la publie pas).
# Le riz est pris en « équivalent riz blanchi », qui réunit paddy, cargo, blanchi et brisures.
ALIMENTS: dict[str, tuple[list[int], int | None]] = {
    "cacao": ([661], 661),
    "cafe": ([656], 656),
    "the": ([667], 667),
    "riz": ([30], 27),
    "ble": ([15], 15),
    "mais": ([56], 56),
    "banane": ([486], 486),
    "mangue": ([571], 571),
    "orange": ([490], 490),
    "oignon": ([403], 403),
    "tomate": ([388], 388),
    "patate": ([116], 116),
    "arachide": ([243], 242),
    "soja": ([236], 236),
    "huile": ([257], 257),
    "sucre": ([162, 164], None),
    "poivre": ([687], 687),
    "vanille": ([692], 692),
}

INGREDIENTS: dict[str, tuple[list[int], int | None]] = {
    "concentre": ([391], None),
    "carotte": ([426], 426),
    "chou": ([358], 358),
    "aubergine": ([399], 399),
    "piment": ([401], 401),
    "citron": ([497], 497),
    "poischiche": ([191], 191),
    "lentille": ([201], 201),
    "olive": ([261], 261),
    "huilesoja": ([237], 237),
    "poulet": ([1058], 1058),
    "boeuf": ([867, 870], 867),
    "agneau": ([977], 977),
    "oeuf": ([1062], 1062),
    "fromage": ([901], None),
    "beurre": ([886], None),
}

PLATS: dict[str, list[str]] = {
    "thieboudienne": ["riz", "oignon", "concentre", "carotte", "chou", "huilesoja"],
    "yassa": ["poulet", "oignon", "citron", "riz", "huilesoja"],
    "mafe": ["arachide", "boeuf", "concentre", "oignon", "riz"],
    "jollof": ["riz", "tomate", "concentre", "oignon", "piment", "huile"],
    "couscous": ["ble", "agneau", "poischiche", "carotte", "oignon", "olive"],
    "lentilles": ["lentille", "oignon", "concentre", "beurre", "ble"],
    "menemen": ["oeuf", "tomate", "piment", "oignon", "olive"],
    "pizza": ["ble", "fromage", "concentre", "olive"],
    "dejeuner": ["cafe", "sucre", "ble", "beurre", "orange", "banane"],
    "chocolat": ["cacao", "sucre", "vanille"],
}

# Récolté sous une forme, vendu sous une autre : une tonne de paddy donne environ 0,667 tonne de riz blanchi,
# une tonne d'arachides en coque environ 0,7 tonne de graines (coefficients de la FAO).
RENDEMENT = {"riz": 0.667, "arachide": 0.7}

# Pays disparus ou découpés autrement avant 2012 : rattachés à leur successeur principal
ANCIENS = {"058": "056", "736": "729", "891": "688"}
# « Chine » (159) additionne le continent, Hong Kong, Macao et Taïwan, déjà comptés un par un
DOUBLONS = {"159"}
