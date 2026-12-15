# API publique — V6.0 alpha

## Exemple

```ts
import * as PIXI from "pixi.js";
import { BiomeRenderer, type Scene } from "biomerenderer";

const scene: Scene = {
  width: 8, height: 6, biome: "prairie",
  regions: [{ x: 4, y: 0, width: 4, height: 6, biome: "lac" }],
  cells: [{ x: 2, y: 1, layers: { pfas: 8 }, objects: ["plantes"] }]
};

const renderer = await BiomeRenderer.create({ container: document.querySelector<HTMLElement>("#map")!, pixi: PIXI });
renderer.setScene(scene, { lod: "auto", layerStyle: "zones", labels: true });
const off = renderer.on("cellClick", cell => console.log(cell?.layers));
off();
renderer.destroy();
```

Le contrat utilise des couches numériques et des objets. Les noms du catalogue de référence décrivent uniquement des ressources graphiques. Le consommateur fournit les valeurs exactes et choisit les règles métier. Le moteur historique garde ses champs internes pollutants/agents ; la traduction est cantonnée au bridge. Le catalogue peut désormais être configuré par instance (voir [catalogues](catalogues.md)). Les familles et frames externes passent par un pack explicite.

## Contrat et cycle de vie

- inspectScene(scene, options) est utilisable sous Node, sans DOM ni GPU : géométrie, cellules actives, valeurs et objets ; pas de commandes de dessin exposées. Les dimensions renvoyées sont des unités monde. L'inspection est détaillée, même si une option LOD est fournie.
- setScene remplace la scène entière, copie les données et options ; setScene avec keepCamera préserve la caméra selon le comportement V5.9. Pour un lot de cases, utiliser updateCells.
- getCamera/setCamera, fitToView, zoomAt, panBy, centerOn, screenToWorld/worldToScreen : pixels CSS et unités monde, pas de dépendance au DPR dans le contrat.
- getLOD/setLOD et getPerformance/setCulling : les temps sont des mesures côté CPU, pas des mesures GPU.
- on(cellClick/cellHover/cameraChange/lodChange) renvoie un désabonnement ; snapshots indépendants. destroy est idempotent ; les autres opérations après destruction échouent explicitement.
- Agrégation par présence par défaut. sum n'est autorisé que si l'application sait les unités additives ; les totaux restent des chaînes décimales exactes. Les filtres d'affichage ne retirent aucune donnée des snapshots.
- L'entrée du package est CommonJS compilée avec déclarations TypeScript. La CI compile un consommateur Vite séparé à partir du tarball npm. Vérifier ce consommateur avec PixiJS réel dans Chrome avant intégration. Le package ne publie pas les modules internes comme API publique.

## Critères V6.0

Prototype V5.9 inchangé, tests historiques et nouveaux tests du contrat, compilation stricte, smoke test navigateur sur la nouvelle entrée (à exécuter localement), notices de licences et lockfiles avant publication. Depuis #32, utiliser npm ci avec les deux verrous versionnés. Pas de fusion sans accord.

V6.1.1 : assetPack en option de create, deuxième argument de defineCatalog et quatrième argument de inspectScene ; voir [packs graphiques](asset-packs.md).

V6.2 : updateCells, getScene, getRenderOptions et lastPatch sont décrits dans [mises à jour](scene-updates.md). La recompilation CPU reste globale.

## V6.3.1 — retours du consommateur

- #17 : les effets pulse restent fixes avec prefers-reduced-motion, les effets ambiants sont retirés et les fondus arrêtés. Un changement de préférence reconstruit uniquement le plan affiché depuis le cache LOD et rétablit les effets si la préférence est levée ; caméra et données restent intactes. L'écouteur est libéré à destroy. La boucle interne éventuelle de PixiJS n'a pas été mesurée ni modifiée.
- #18 : `symbolScale: {mode:"value", reference:{pfas:10}}` applique au symbole de zones à LOD 0 un facteur linéaire borné à [0,4 ; 1] (valeur/référence), multiplié par l'échelle de son emplacement. Une référence absente utilise le maximum de la couche dans la scène entière, indépendamment du filtre. Les références explicites assurent une comparaison stable entre mises à jour ; les maxima automatiques peuvent changer. Pas d'effet sur les couleurs, données, nappes, stacks, map ou symboles agrégés LOD 1–3. Une longueur proportionnelle n'est pas une aire proportionnelle.
- #19 : `await renderFrame("symbol/pfas", {scale:2, assetPack})` renvoie un HTMLCanvasElement contenant exactement le rectangle atlas (marges transparentes incluses), agrandi sans interpolation. Aucun PixiJS, aucune scène cachée, aucun WebGL. Même validation et chargement que le moteur, CORS nécessaire pour images distantes. Scale entier 1–8, dimensions de sortie limitées à 4096 par axe. Le consommateur possède le canvas et peut lui fournir un texte alternatif via la légende HTML. Pas de cache global ; conserver les résultats si nécessaire. Disponible dans le navigateur, pas en Node sans DOM. `inspectAssetFrame` reste la méthode pure pour les métadonnées.

Le consommateur Vite démontre les trois fonctions. Les tests Node couvrent les invariants et la gestion du changement de préférence via mocks ; validation Chrome/PixiJS et revue des taches dans Zero Emit restent nécessaires.

## V6.7 — contexte graphique

PixiJS reçoit une préférence WebGL. Vérifier le moteur réellement sélectionné dans `getPerformance().renderer`. Sur restauration du contexte WebGL par le navigateur, PixiJS réinitialise ses ressources puis BiomeRenderer redessine le plan courant, y compris si les animations sont arrêtées. La caméra, les événements de navigation, la dernière réconciliation et les données restent inchangés. Aucun redémarrage forcé, aucune garantie de restauration si le navigateur abandonne le contexte. L'hôte doit conserver sa représentation HTML et gérer les échecs de création.

L'instance fixe le catalogue et le pack à la création. Pour les remplacer, recréer l'instance. Les signatures de référence sont dans [l'entrée TypeScript](../src/index.ts) et [les types](../src/types.ts).
