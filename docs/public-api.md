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

Le contrat utilise des couches numériques et des objets. Les noms du catalogue de référence décrivent uniquement des ressources graphiques. Le consommateur fournit les valeurs exactes et choisit les règles métier. Le moteur historique garde ses champs internes pollutants/agents ; la traduction est cantonnée au bridge. Le catalogue peut désormais être configuré par instance (voir [catalogues](catalogues.md)). Marais, urbain et l'import d'un atlas utilisateur ne sont pas encore disponibles.

## Contrat et cycle de vie

- inspectScene(scene, options) est utilisable sous Node, sans DOM ni GPU : géométrie, cellules actives, valeurs et objets ; pas de commandes de dessin exposées. Les dimensions renvoyées sont des unités monde. L'inspection est détaillée, même si une option LOD est fournie.
- setScene remplace la scène entière, copie les données et options ; setScene avec keepCamera préserve la caméra selon le comportement V5.9. Pas de mise à jour partielle pour l'instant.
- getCamera/setCamera, fitToView, zoomAt, panBy, centerOn, screenToWorld/worldToScreen : pixels CSS et unités monde, pas de dépendance au DPR dans le contrat.
- getLOD/setLOD et getPerformance/setCulling : les temps sont des mesures côté CPU, pas des mesures GPU.
- on(cellClick/cellHover/cameraChange/lodChange) renvoie un désabonnement ; snapshots indépendants. destroy est idempotent ; les autres opérations après destruction échouent explicitement.
- Agrégation par présence par défaut. sum n'est autorisé que si l'application sait les unités additives ; les totaux restent des chaînes décimales exactes. Les filtres d'affichage ne retirent aucune donnée des snapshots.
- L'entrée du package est CommonJS compilée avec déclarations TypeScript. La CI compile un consommateur Vite séparé à partir du tarball npm. Vérifier ce consommateur avec PixiJS réel dans Chrome avant intégration. Le package ne publie pas les modules internes comme API publique.

## Critères V6.0

Prototype V5.9 inchangé, tests historiques et nouveaux tests du contrat, compilation stricte, smoke test navigateur sur la nouvelle entrée (à exécuter localement), notices de licences et lockfiles avant publication. Les fichiers lock ne sont pas encore générés dans cette PR : utiliser npm install pendant l'alpha puis committer le lock après résolution locale. Pas de fusion sans accord.

V6.1.1 : assetPack en option de create, deuxième argument de defineCatalog et quatrième argument de inspectScene ; voir [packs graphiques](asset-packs.md).

V6.2 : updateCells, getScene, getRenderOptions et lastPatch sont décrits dans [mises à jour](scene-updates.md). La recompilation CPU reste globale.
