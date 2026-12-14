# BiomeRenderer

Bibliothèque de rendu isométrique pour navigateur de bureau. Aucune logique de propagation, de dépollution, de gameplay ou de Nextflow.

**V6.0.0-alpha.0 — contrat public TypeScript expérimental**, construit au-dessus du moteur V5.9 inchangé. Le catalogue de référence contient les six biomes, cinq couches et trois objets déjà validés. Un catalogue arbitraire et de nouveaux atlas ne sont pas encore pris en charge (V6.1).

## Développement

```bash
npm install
npm test
npm run build
npm run test:consumer
mkdir -p site
npm run demo:build
```

La démonstration historique est conservée sous [prototype/](prototype/README.md). Le build de la bibliothèque ne contient ni démonstrateur ni tests, uniquement les fichiers d'exécution et les déclarations TypeScript. PixiJS 8.23.0 est une dépendance pair exacte, fournie explicitement par l'application ; aucun CDN ou global n'est utilisé par la nouvelle API. L'aperçu Canvas reste distinct, pas un fallback silencieux dans la bibliothèque.

Voir [le contrat public](docs/public-api.md), [AGENTS.md](AGENTS.md) et [LICENSE_REVIEW.md](LICENSE_REVIEW.md). Dépôt et package privés, aucune publication npm ou Pages avant validation. Le test consommateur installe l'archive npm réellement produite dans un projet Vite indépendant et vérifie son typage et son build. Pour le rendu GPU de cette nouvelle entrée, suivre [l'exemple](examples/consumer/README.md).
