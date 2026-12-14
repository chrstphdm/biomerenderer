# Catalogue visuel par instance — V6.1 alpha

Le catalogue décrit des identifiants logiques et des ressources graphiques. Une couche n'est ni une substance ni une règle de propagation. Les valeurs d'entrée restent exactes, même lorsque deux couches partagent la même ressource. Le catalogue de référence conserve les mêmes plans graphiques que V5.9.

```ts
import { defineCatalog, BiomeRenderer, inspectScene } from "biomerenderer";
const catalog = defineCatalog({
  defaultBiome: "counter",
  biomes: { counter: { label: "Plan de travail", sprite: "sol" } },
  layers: {
    sauce: { label: "Sauce", sprite: "solvants", color: "#b83224" },
    dough: { label: "Pâte", sprite: "solvants", color: "#e5bf86" },
  },
  objects: { ingredient: { label: "Ingrédient", sprite: "plantes" } },
});
const scene = { width: 3, height: 2, cells: [
  { x: 1, y: 1, layers: { sauce: 2, dough: 5 }, objects: ["ingredient"] }
]};
inspectScene(scene, {}, catalog);
// Dans le navigateur, fournir aussi le module PixiJS :
const renderer = await BiomeRenderer.create({ container, pixi: PIXI, catalog });
renderer.setScene(scene);
```

Le catalogue est validé, copié et figé par instance. Sans catalogue, builtInCatalog est utilisé. referenceCatalog reste disponible comme catalogue historique de libellés. Les identifiants logiques sont des chaînes en minuscules, de 1 à 64 caractères (lettres, chiffres, tiret, underscore ; premier caractère lettre), sans noms hérités d'Object.prototype. L'ordre des définitions fixe l'ordre des couches. Les filtres, références de teinte, hits et groupes utilisent les identifiants logiques. markerDensity (all/sparse) est une convention visuelle ; ambient active un effet disponible pour le sprite associé.

Limites de cet incrément : **cinq couches au maximum**, jusqu'à 64 biomes/objets, géométrie et atlas de référence inchangés. Le champ color teinte les nappes, pas les pictogrammes ou piles précalculées. Deux biomes qui partagent le même sprite n'ont pas de raccord graphique entre eux. Des identifiants arbitraires ne signifient pas que de nouveaux sprites sont disponibles : pas encore d'import de pages PNG ni de nouvelles familles d'art. Le moteur ne doit pas interpréter les noms culinaires. Le catalogue de référence est inchangé ; les nouveaux modules internes dérivent de V5.9 et les tests de parité surveillent cette dérivation. Une nouvelle ressource graphique et les limites de densité nécessiteront un incrément séparé.

Ne pas publier ou intégrer avant validation navigateur de cette nouvelle entrée, et validation de la PR #5. Voir #7.

V6.1.1 : les nouveaux identifiants de familles graphiques et frames externes sont décrits dans [packs graphiques](asset-packs.md) ; les limites ci-dessus sur l'atlas concernent V6.1.0.
