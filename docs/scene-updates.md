# Mise à jour des scènes — V6.2 alpha

Après setScene, le consommateur peut fournir un lot de modifications d'overrides de cases, sans transférer toute la scène. Les opérations sont purement graphiques ; aucune évolution de données n'est calculée par le moteur.

```ts
renderer.updateCells([
  { op: "replace", cell: { x: 3, y: 2, layers: { pfas: 4 }, objects: ["plantes"] } },
  { op: "reset", x: 4, y: 3 },
]);
const snapshot = renderer.getScene();
const metrics = renderer.getPerformance().lastPatch;
```

- replace remplace entièrement l'override explicite, pas la case géométrique : les champs omis retrouvent les valeurs héritées du biome, des régions et des valeurs par défaut. Pour conserver des champs, les fournir dans le nouvel override. reset retire l'override, ne crée pas de trou.
- Lot unique, coordonnées entières actives, pas de doublons. Les entrées invalides sont rejetées avant application lorsque la validation/compilation échoue. La topologie (dimensions, shape, régions) ne change pas via updateCells ; utiliser setScene pour la changer.
- Les snapshots et options sont copiés ; l'appelant reste propriétaire de son modèle. getScene/getRenderOptions retournent null avant la première scène. Une mise à jour sans changement ne déclenche pas de recompilation.
- La caméra, le mode LOD (y compris les modifications via setLOD), le culling et les textures chargées restent en place. Le moteur recompile encore le plan CPU complet et invalide les caches LOD : les composantes de nappes et les marqueurs peuvent avoir des dépendances non locales. Aucun gain de temps CPU promis.
- À la réconciliation, les commandes de dessin identiques visibles sont réassociées aux objets PixiJS existants, dans l'ordre exact du nouveau plan. Les objets non utilisés sont détruits, les nouveaux créés. Pas de fondu de patch dans cet incrément. lastPatch indique les objets visibles réutilisés, créés et abandonnés pour le dernier patch effectif ; null après setScene. Ne mesure ni le FPS ni le GPU.
- Les callbacks de scène sont synchrones : ne pas muter le moteur depuis un callback durant une application de scène. Si le backend ou un callback échoue après la validation, le moteur se détruit et doit être recréé ; aucune promesse de rollback GPU. destroy est idempotent et tente de libérer toutes les ressources même si un nettoyage échoue.
- Tests Node : équivalence fonctionnelle du lot avec une scène complète, non-mutation, opérations invalides, duplication de commandes, cycle de vie et réutilisation via le vrai contrôle de flux du backend avec mocks Pixi/DOM. Les tests GPU et les mesures de performance réelles restent à réaliser.

L'optimisation CPU par chunks et les transitions entre états devront être évaluées séparément. Voir #11. Ne pas fusionner avant les PR parentes et la validation locale.
