# Packs de ressources — V6.1.1 alpha

Un pack v1 complète l'atlas de référence pour une instance. Il ne contient ni règles métier ni géométrie de scène. Les pages sont des images fournies par le consommateur (URL relative, HTTP(S), ou data PNG). Le moteur vérifie les dimensions décodées ; le serveur doit permettre CORS pour une URL distante. Aucun téléchargement lors de defineAssetPack/inspectScene/inspectAssetFrame.

```ts
const pack = defineAssetPack({
  version: 1,
  pages: [{ src: "/sprites/kitchen.png", width: 64, height: 32 }],
  families: { objects: { "carrot-art": "plantes" } },
  frames: {
    "agent/carrot-art": {
      page: 0, x: 0, y: 0, width: 32, height: 32,
      anchor: { x: 16, y: 24 }
    }
  }
});
const catalog = defineCatalog({
  defaultBiome: "counter",
  biomes: { counter: { label: "Plan", sprite: "sol" } },
  layers: {},
  objects: { ingredient: { label: "Carotte", sprite: "carrot-art" } }
}, pack);
const renderer = await BiomeRenderer.create({ container, pixi: PIXI, catalog, assetPack: pack });
```

## Résolution

1. Un frame exact fourni par le pack remplace le frame de référence.
2. Pour une nouvelle famille déclarée, un frame manquant se résout via la famille de référence choisie explicitement. Les overrides sur cette référence s'appliquent également.
3. Pas de fallback arbitraire : une ressource inconnue déclenche une erreur. Deux biomes à référence identique ne produisent pas de raccord sans frame de transition explicite.

Familles : ground/<biome>/<variante 0–3>/<bord 0–3>/<grille 0–1>, decor/<biome>/<variante 0–96>/<compact 0–1>, transition/<biome>/<voisin>/<direction 0–3>/<variante 0–2>, symbol/<couche> (et /1, /2), stack/<couche>/<blocks|volume>/<hauteur 1–8>/<largeur 6|8|9|10>, agent/<objet>, effect/<couche> si le frame correspondant existe. Les autres slots historiques (grille, zone, highlight...) sont surchargeables. Les familles nouvelles nécessitent une référence existante : pas d'héritage chaîné, pas d'extension de la topologie. Les anchors sont exprimés en pixels à partir du coin supérieur gauche ; la projection isométrique du sol reste 64×32.

inspectAssetFrame(name,pack) expose les métadonnées résolues, sans chargement. Son index de page est dans l'espace combiné (référence puis pages externes). Le culling utilise les mêmes dimensions et points d'ancrage que le backend PixiJS. Les algorithmes de placement des marqueurs et des étiquettes conservent leurs hypothèses de taille historique : des sprites très grands peuvent encore se chevaucher ou dépasser le fit. Un pack est immuable après validation ; remplacer le pack exige une nouvelle instance. Les pages sont chargées à la création, 16 pages externes maximum de 4096×4096, 20 000 frames maximum, 64 familles par type ; cinq couches logiques par catalogue. Pas de streaming, de génération automatique d'atlas ni de nouveaux biomes complets à ce stade.

L'exemple Vite inclut une petite page PNG originale (carotte et pot de sauce), avec ses ancrages et variantes. Le second canvas a maintenant de vrais sprites personnalisés, sans modifier le premier. Les autres ressources restent celles du catalogue de référence. Les tests Node couvrent la résolution, les invariants et le nettoyage lors d'un échec de dimensions via mocks ; validation du GPU réel à faire dans Chrome.

## V6.4 — densité par frame

`density?: 1 | 2 | 4` (défaut 1) sépare les pixels physiques du monde logique. Le manifeste v1 reste compatible, y compris les frames de référence. `x,y,width,height,anchor` restent des pixels **source** ; seules largeur, hauteur et les deux coordonnées d'ancrage doivent être divisibles par la densité. Les offsets d'atlas n'ont pas cette contrainte. Les pages peuvent mêler plusieurs densités ; aucun redimensionnement de page ni modification des textures de référence.

Exemple : une ressource de 192×128, ancre (96,76), density 4, occupe 48×32 avec ancre logique (24,19). Le rectangle PixiJS est lu dans la page à sa résolution native ; l'échelle d'un objet est divisée par la densité. Le culling applique exactement le même facteur. Les coordonnées, dimensions de scène, caméra, LOD, données et plans de dessin ne changent pas à géométrie logique identique. Le pack étant immuable, la réconciliation reste valide. La densité n'agrandit pas le budget de placement : les collisions LOD et le fit conservent leurs hypothèses historiques ; une ressource logiquement surdimensionnée n'est pas corrigée par cette option.

`inspectAssetFrame` expose la densité déclarée si présente, les dimensions source et l'ancre source. `renderFrame` conserve le rectangle **physique** et son option scale agrandit ces pixels ; pour une légende à taille logique, l'hôte fixe les dimensions CSS à width/density et height/density. Pas de redimensionnement implicite ni de lissage introduit par cette API.

Le consommateur Vite propose « Compare densities » : même empreinte logique, trois textures de densités 1, 2 et 4, dans une instance PixiJS. Le coût mémoire brut d'une page RGBA équivalente croît quadratiquement (×4 à densité 2, ×16 à densité 4) ; il ne s'agit pas d'une mesure GPU. Tester Chrome matériel et mesurer la mémoire/latence avant adoption, pas de HD par défaut. Les tests Node couvrent les invariants et le chemin backend avec mocks. Voir #21.

## V6.5 — matières de surface connectées (expérimental)

Le catalogue peut déclarer `material: "sample"` sur une couche. Il faut exactement les 16 slots `material/sample/0` à `material/sample/15` disponibles dans le pack. Pas de fallback implicite : un identifiant de matière est indépendant de l'identifiant du sprite et du nom de la couche. Chaque frame a une empreinte logique 64×32 et une ancre (32,16), multipliées par sa densité. La transparence hors du losange et les raccords sont à garantir par la fabrication de l'atlas (pas de masque GPU ni inspection des pixels dans defineAssetPack).

`surfaceTint: "material"` remplace les anciennes teintes, sans changer le style zones/map/stacks. Pour chaque cellule portant une valeur strictement positive, le moteur choisit le masque à quatre bits des voisins portant la même couche : -x=1, +x=2, -y=4, +y=8. Une cellule absente, à zéro ou portant seulement une autre couche ne reçoit pas de matière ni de raccord. Les diagonales ne suffisent pas. Aucun transfert, interpolation de concentration ou donnée nouvelle. Le mode ignore zoneFusion/organicEdges ; le raccord et le contour sont dessinés par le pack. Le choix de masque dépend de la présence, pas du seed. Les textures peuvent être à plusieurs densités ; le consommateur doit produire des bords concordants. Pas de fusion des draw calls ni de mélange physique entre matières : ordre du catalogue par cellule, alpha source et tintOpacity. tintReferences et tintFloor modulent l'opacité en utilisant la valeur locale, ce qui peut rendre visibles des différences aux frontières. La couleur du catalogue ne recolore pas la texture.

Sans matière déclarée, pas de surface pour cette couche ; les marqueurs/piles de zones/stacks restent disponibles. En map, fournir les matières de toutes les couches à montrer ou limiter explicitement le filtre. Les anciens modes ne changent pas. Les surfaces sont conservées exactement à tous les LOD ; les objets et marqueurs continuent à être agrégés. Au plus un draw de matière par cellule positive et couche visible (jusqu'à 5), sans shader nouveau. Les coûts à grande échelle restent à mesurer.

Le consommateur Vite « Create material sample » utilise deux matières originales de test, une forme trouée, un patch explicite et quatre LOD. Le prototype historique reste inchangé. Pas de coulures latérales ni animation de texture dans ce contrat.

## V6.6 — faces exposées des matières (expérimental)

Le catalogue peut ajouter `materialSides: true` à une couche qui déclare déjà `material`. Les deux ressources `material-side/<id>/x` et `material-side/<id>/y` sont obligatoires. Dimensions logiques 64×47, ancre (32,16) ; dimensions physiques multipliées par la densité. Les faces correspondent respectivement à +x (droite de l'écran) et +y (gauche). La profondeur de la tuile est 15 unités. Le pack doit limiter ses pixels au losange supérieur (lip de raccord) et à la face correspondante ; le moteur valide les métadonnées, pas l'alpha. Il ne dessine pas de face à travers une cellule voisine existante, même si sa valeur est nulle. Un trou est un bord exposé. Pas de projection dans le vide au-delà de la profondeur de tuile.

Ce supplément ne s'applique qu'au mode material, aux couches visibles de valeur strictement positive et aux faces exposées. Il suit exactement l'opacité locale de la surface. Les overlays sont ordonnés après leur matière et avant les objets, conservés aux quatre LOD et soumis au même culling. Le catalogue et les anciens packs sont compatibles ; aucune modification des règles ou des états. Pas de déplacement, de chute animée, ni de shader. Le coût maximal est de deux commandes de face supplémentaires par cellule positive/couche ; mesurer les performances réelles. Des raccords crédibles et la qualité des pixels restent la responsabilité artistique du pack.

## V6.6.1 — ordre des décors compacts

Un décor compact est un décalque : en mode material au LOD 0, il précède les nappes et faces. Aux LOD 1–3, les décors explicitement compacts (et les auto-compacts en mode material) restent à l'échelle logique 1, sous les couches et marqueurs ; les décors full et auto du mode historique conservent leur tri en profondeur historique. Le comportement auto historique reste identique au prototype. Le mode map ne dessine aucun décor. Les anciens plans non-material au LOD 0 sont inchangés. Aucun changement de données, de sélection de cellule ou d'agrégation. Voir #27 et la revue matérielle Zero Emit #88.

## V6.7 — jonctions intérieures des matières

Option de catalogue `materialCorners: true` : les quatre bits orthogonaux restent inchangés. Quatre bits supplémentaires (16 : -x/-y, 32 : +x/-y, 64 : +x/+y, 128 : -x/+y) sont autorisés uniquement si les deux voisins orthogonaux et le voisin diagonal portent une valeur positive pour la même couche. Cela donne 47 masques canoniques, dont les 16 historiques. Le pack doit fournir les 47 frames sous `material/<id>/<masque>` pour activer cette option. Les anciens packs restent compatibles sans cette option. Une seule commande de surface par cellule et couche ; mêmes dimensions, ancre, opacité, LOD et culling. Le pack doit dessiner les jonctions et garantir la continuité graphique. Aucun débordement sur les cellules propres, aucune propagation. Voir #29.
