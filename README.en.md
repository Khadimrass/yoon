# Yoon

[Français](README.md) | **English**

**Live, in English and French: https://yoon-mz67.onrender.com/?lang=en**

**Where does our food come from?** Yoon ("path" in Wolof) follows 18 foods across a 3D globe, from country to country, from 1995 to 2024. Cocoa beans and grains of rice hop along the routes, each with a little face, and each one stands for the same number of tonnes.

The screenshots show the French version of the site.

![Cocoa from Côte d'Ivoire goes first to the Netherlands](docs/captures/suivre.webp)

| What if a country kept everything | My plate | Phone |
| --- | --- | --- |
| ![What if Côte d'Ivoire kept all its cocoa](docs/captures/et-si.webp) | ![A thieboudienne in Senegal](docs/captures/assiette.webp) | <img src="docs/captures/telephone.webp" width="200" alt="Onions from the Netherlands, on a phone"> |

## What the site does

- **Follow**: a food, a country, a year. Words in the headline can be changed with a click, and the page takes on the color of the food. One small bar per year shows how thirty years changed it.
- **What if**: a country keeps everything it sells. The countries that would run short turn sad. Who would lose the largest share of their purchases, and how much more would the other sellers have to export?
- **My plate**: 10 dishes, from thieboudienne to pizza, and where each ingredient comes from depending on the country where they are eaten.
- In English and French (`?lang=en`). Every view has its own address, shared in one click. And a button picks a page at random.

## The data

Everything comes from [FAOSTAT](https://www.fao.org/faostat/) (FAO, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) licence): the detailed trade matrix and harvests. The first extract holds 20.6 million rows.

Every trade is reported twice, by the seller and by the buyer, and the two versions agree to within 10% for only 60% of the volume. Yoon reconciles them (`yoon/reconcilier.py`):

1. **They are close** (less than double): geometric mean. 75% of the volume.
2. **They contradict each other**: trust the country that usually agrees with its partners, unless its figure exceeds what the seller harvested and bought. 8% of the volume.
3. **Only one exists**: keep it, unless it is an isolated and impossible spike, when the seller neither harvested nor bought that much. 17% of the volume.

Three examples of what this fixes. In 2017, the United States reports buying 18,900 tonnes of vanilla from Madagascar, six times its harvest; Madagascar reports 1,110. In 2016, Mozambique reports selling 49 million tonnes of sugar to France, almost all of world trade. And Iran reports buying from the Emirates corn that Brazil says it sold to Iran.

The idea of judging each country by its disagreements comes from CEPII's [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) database; this version is much simpler.

## Limits

- The country that sells is not always the one that grows: the Netherlands resells cocoa and oranges. The site says so when the harvest is known.
- "What if" shows the first shock. It predicts neither prices nor how other sellers would react.
- 2024 is provisional: some countries have not reported yet. The site opens on 2023.
- Paths connect country centers, not actual shipping routes. Fish and informal trade are missing.

## How it is built

- **Data**: Python and DuckDB. A GitHub Actions job downloads the FAO files every month, reconciles them, runs the tests, then saves 20 small JSON files.
- **Site**: React, TypeScript, Vite and three.js, with no server. The 33 foods in 3D and their faces are sculpted in code from a sphere or a cube; all grains of the same shape are drawn in a single call (`InstancedMesh`).
- **Accessibility**: everything the globe shows also exists as text, the keyboard is enough, animations stop when the system asks for it, and the contrast of every color is tested.
- **Tests**: pytest for the reconciliation, Vitest and Testing Library for the site, on the real data.

The code and its comments are in French.

## Run it locally

```bash
cd frontend && npm install && npm run dev      # the site, with the prepared data
```

```bash
pip install -e ".[dev]"
python outils/telecharger.py                   # the FAO files (several GB once unpacked)
python -m yoon.preparer                        # reconciles and writes frontend/public/donnees
pytest && (cd frontend && npm test)
```

Hosting: `render.yaml` describes a static site for Render (New, then Blueprint).

## Structure

- `outils/telecharger.py`: keeps only the useful part of the FAO files
- `yoon/aliments.py`, `yoon/pays.csv`: what is tracked
- `yoon/reconcilier.py`, `yoon/preparer.py`: the two reports, then the files for the site
- `frontend/src/globe/`: the globe, the shapes and the paths
- `frontend/src/lib/`: calculations, texts, grammar of country names
- `frontend/src/pages/`: Follow, What if, My plate, Method

Data: FAO. 2025. FAOSTAT: Detailed trade matrix; Crops and livestock products. CC BY 4.0 licence. FAO has neither reviewed nor endorsed this project. Map: Natural Earth, from [world-atlas](https://github.com/topojson/world-atlas).
