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
