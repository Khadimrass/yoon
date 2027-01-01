# Yoon

**Français** | [English](README.en.md)

**En ligne, en français et en anglais : https://yoon-mz67.onrender.com**

**D'où vient ce qu'on mange ?** Yoon (« chemin » en wolof) suit 18 aliments sur un globe en 3D, de pays en pays, de 1995 à 2024. Des fèves de cacao et des grains de riz y sautillent, avec un visage : chacun vaut le même nombre de tonnes.

![Le cacao de Côte d'Ivoire part d'abord aux Pays-Bas](docs/captures/suivre.webp)

| Et si un pays gardait tout | Mon assiette | Téléphone |
| --- | --- | --- |
| ![Et si la Côte d'Ivoire gardait tout son cacao](docs/captures/et-si.webp) | ![Un thiéboudienne au Sénégal](docs/captures/assiette.webp) | <img src="docs/captures/telephone.webp" width="200" alt="Les oignons des Pays-Bas, sur téléphone"> |

## Ce que fait le site

- **Suivre** : un aliment, un pays, une année. La phrase du titre se change d'un clic, et la page prend la couleur de l'aliment. Une petite barre par année montre trente ans d'évolution.
- **Et si** : un pays garde toute sa production. Les pays qui en manqueraient deviennent tristes. Qui perdrait le plus de ses achats, et combien les autres vendeurs devraient-ils exporter en plus ?
- **Mon assiette** : 10 plats, du thiéboudienne à la pizza, et l'origine de chaque ingrédient selon le pays où on les mange.
- En français et en anglais (`?lang=en`). Chaque vue a son adresse, à partager d'un clic. Et un bouton pour tirer une page au hasard.

## Les données

Tout vient de [FAOSTAT](https://www.fao.org/faostat/) (FAO, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) : la matrice détaillée des échanges et les récoltes. Le premier extrait fait 20,6 millions de lignes.

Chaque échange y est déclaré deux fois, par le vendeur et par l'acheteur, et les deux versions ne sont d'accord à 10 % près que pour 60 % des quantités. Yoon les réconcilie (`yoon/reconcilier.py`) :

1. **Elles se ressemblent** (moins du double) : moyenne géométrique. 75 % des quantités.
2. **Elles se contredisent** : on croit le pays qui est d'habitude d'accord avec ses partenaires, sauf si son chiffre dépasse ce que le vendeur a récolté et acheté. 8 % des quantités.
3. **Une seule existe** : on la garde, sauf si c'est un pic isolé et impossible, quand le vendeur n'a ni récolté ni acheté autant. 17 % des quantités.

Trois exemples de ce que cela corrige. En 2017, les États-Unis déclarent acheter à Madagascar 18 900 tonnes de vanille, six fois sa récolte ; Madagascar en déclare 1 110. En 2016, le Mozambique déclare 49 millions de tonnes de sucre vendues à la France, presque tout le commerce mondial. Et l'Iran déclare acheter aux Émirats du maïs que le Brésil dit lui avoir vendu.

L'idée de juger chaque pays sur ses désaccords vient de la base [BACI](https://www.cepii.fr/CEPII/fr/bdd_modele/bdd_modele_item.asp?id=37) du CEPII, en bien plus simple ici.

## Limites

- Le pays qui vend n'est pas toujours celui qui récolte : les Pays-Bas revendent du cacao et des oranges. Le site le signale quand la récolte est connue.
- « Et si » montre le premier choc. Il ne prévoit ni les prix, ni la réaction des autres vendeurs.
- 2024 est provisoire : une partie des pays n'a pas encore déclaré. Le site s'ouvre sur 2023.
- Les trajets relient les centres des pays, pas les vraies routes maritimes. Le poisson et le commerce informel manquent.

## Comment c'est fait

- **Données** : Python et DuckDB. Une tâche GitHub Actions télécharge les fichiers de la FAO chaque mois, les réconcilie, lance les tests, puis enregistre 20 petits fichiers JSON.
- **Site** : React, TypeScript, Vite et three.js, sans serveur. Les 33 aliments en 3D et leurs visages sont sculptés en code à partir d'une boule ou d'un cube ; tous les grains d'une même forme sont dessinés en un seul appel (`InstancedMesh`).
- **Accessibilité** : tout ce que montre le globe existe en texte, le clavier suffit, les animations s'arrêtent si le système le demande, et le contraste de chaque couleur est testé.
- **Tests** : pytest pour la réconciliation, Vitest et Testing Library pour le site, sur les vraies données.

## Lancer le projet

```bash
cd frontend && npm install && npm run dev      # le site, avec les données déjà préparées
```

```bash
pip install -e ".[dev]"
python outils/telecharger.py                   # les fichiers de la FAO (plusieurs Go une fois ouverts)
python -m yoon.preparer                        # réconcilie et écrit frontend/public/donnees
pytest && (cd frontend && npm test)
```

En ligne : `render.yaml` décrit un site statique pour Render (New, puis Blueprint).

## Organisation

- `outils/telecharger.py` : ne garde que l'utile des fichiers de la FAO
- `yoon/aliments.py`, `yoon/pays.csv` : ce qui est suivi
- `yoon/reconcilier.py`, `yoon/preparer.py` : les deux déclarations, puis les fichiers du site
- `frontend/src/globe/` : le globe, les formes et les trajets
- `frontend/src/lib/` : calculs, textes, grammaire des noms de pays
- `frontend/src/pages/` : Suivre, Et si, Mon assiette, Méthode

Données : FAO. 2025. FAOSTAT: Detailed trade matrix; Crops and livestock products. Licence CC BY 4.0. La FAO n'a ni relu ni approuvé ce projet. Carte : Natural Earth, par [world-atlas](https://github.com/topojson/world-atlas).
