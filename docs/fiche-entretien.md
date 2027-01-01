# Fiche entretien : Yoon

## L'idée en trois phrases

On ne sait pas d'où vient ce qu'on mange. Yoon prend les échanges déclarés à la FAO par tous les pays depuis 1995, corrige leurs contradictions, et les montre sur un globe où sautillent des grains. On peut aussi demander qui manquerait de cacao si la Côte d'Ivoire gardait le sien, ou d'où viennent les ingrédients d'un thiéboudienne à Dakar.

## Les choix techniques

- **Réconcilier plutôt que choisir un camp.** Chaque échange est déclaré par le vendeur et par l'acheteur. Prendre toujours l'un des deux garderait toutes ses erreurs.
- **DuckDB.** Le fichier fait plusieurs gigaoctets une fois ouvert. DuckDB le lit au fil de l'eau, en SQL, sans serveur ni cluster.
- **Pas de serveur du tout.** Les données changent une fois par an : elles sont calculées dans GitHub Actions et servies comme des fichiers. Le site ne s'endort jamais et ne coûte rien.
- **Un grain = un nombre fixe de tonnes**, le même pour toutes les années. En faisant défiler les années, on voit vraiment les volumes grandir.
- **InstancedMesh.** Des centaines de grains, mais un seul appel de dessin par forme.
- **Un visage posé par lancer de rayon.** Pour chaque aliment, un rayon trouve la surface à l'endroit de l'œil, de la joue ou de la bouche. Le même code marche pour une banane courbée et pour un cube. Le visage est ensuite fondu dans la forme : aucun appel de dessin en plus.
- **L'humeur dit quelque chose.** Dans « Et si », les pays et les grains tristes sont ceux qui manqueraient.
- **three.js chargé à part.** Le titre et les chiffres s'affichent avant le globe.

## Huit questions probables

**Comment décides-tu qui dit vrai ?**
Je mesure, pour chaque pays, l'écart habituel entre ses déclarations et celles de ses partenaires. En cas de conflit, je crois celui dont l'écart habituel est le plus petit. Dix désaccords moyens sont ajoutés à chacun, pour ne pas juger un pays sur deux échanges. Une exception : si son chiffre dépasse ce que le vendeur a récolté et acheté, je prends l'autre. En 2017, les États-Unis disaient avoir acheté six fois la récolte de vanille de Madagascar.

**Un exemple d'erreur corrigée ?**
En 2016, le Mozambique déclare 49 millions de tonnes de sucre vendues à la France, presque tout le commerce mondial. La France n'a rien déclaré. Le chiffre est trente fois au-dessus de l'habitude de ce couple, et dépasse un tiers du commerce mondial : il est écarté.

**Et une erreur que tu as faite ?**
Ma première règle écartait tous les pics isolés. Elle supprimait 3 millions de tonnes de riz du Cambodge vers le Viêt Nam, qui sont réelles. J'ai ajouté une condition : le vendeur ne doit avoir ni récolté ni acheté autant.

**Comment sais-tu que le résultat est juste ?**
Je ne peux pas le prouver échange par échange. Je vérifie que les totaux mondiaux sont plausibles, que les petits échanges laissés de côté pèsent moins de 3 %, et j'affiche sur la page Méthode la part des quantités en conflit.

**« Et si », c'est un modèle économique ?**
Non. C'est le premier choc : les achats qui disparaissent, avant que les prix bougent. Un vrai modèle aurait besoin d'élasticités. Je préfère un calcul simple et honnête.

**Pourquoi les Pays-Bas vendent-ils du cacao ?**
Rotterdam et Amsterdam sont des ports de passage. Je compare les ventes à la récolte : si elle est presque nulle, le site dit que ce sont des reventes.

**Un bug qui t'a surpris ?**
Le site plantait au premier clic, dans les Chrome récents seulement. `scrollTo` y renvoie une promesse, et React prend ce que renvoie un effet pour une fonction de nettoyage. Des accolades ont suffi.

**Que ferais-tu ensuite ?**
Le poisson, absent de cette base. Le prix payé, pas seulement les tonnes. Et comparer « Et si » à un vrai arrêt, comme celui du riz indien en 2023.

## Les mots à connaître

- **Statistiques miroirs** : la même vente vue par les deux pays.
- **Moyenne géométrique** : la racine du produit. Elle convient quand les écarts se comptent en « fois plus », pas en tonnes.
- **Instanciation** : dessiner mille copies d'un objet en un seul ordre à la carte graphique.
- **Grand cercle** : le plus court chemin entre deux points d'une sphère.
