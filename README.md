# BiomeRenderer

Bibliothèque de rendu isométrique pour navigateur de bureau. Aucune logique de propagation, de dépollution, de gameplay ou de Nextflow.

**V6.7.0-alpha.0 — jonctions des matières**, construit sur une dérivation interne du moteur V5.9 (prototype intact). Le catalogue de référence contient les six biomes, cinq couches et trois objets déjà validés. Les identifiants, libellés, teintes et associations aux ressources existantes sont configurables par instance ; les pages et frames externes sont pris en charge via [packs graphiques](docs/asset-packs.md). Voir [catalogues](docs/catalogues.md).

## Développement

```bash
npm ci
npm test
npm run build
npm run test:consumer
mkdir -p site
npm run demo:build
```

La démonstration historique est conservée sous [prototype/](prototype/README.md). Le build de la bibliothèque ne contient ni démonstrateur ni tests, uniquement les fichiers d'exécution et les déclarations TypeScript. PixiJS 8.23.0 est une dépendance pair exacte, fournie explicitement par l'application ; aucun CDN ou global n'est utilisé par la nouvelle API. L'aperçu Canvas reste distinct, pas un fallback silencieux dans la bibliothèque.

Voir [le contrat public](docs/public-api.md), [AGENTS.md](AGENTS.md) et [LICENSE_REVIEW.md](LICENSE_REVIEW.md). Dépôt et package privés, aucune publication npm ou Pages avant validation. Le test consommateur installe l'archive npm réellement produite dans un projet Vite indépendant et vérifie son typage et son build. Pour le rendu GPU de cette nouvelle entrée, suivre [l'exemple](examples/consumer/README.md).

Mises à jour de cases, snapshots et réutilisation des objets visibles : [contrat V6.2](docs/scene-updates.md).

Laboratoire V6.3 (mesures CPU reproductibles, sans changement de l'API V6.2) : [performance-lab](docs/performance-lab.md).

Voir les retours #17–19 dans [le contrat public](docs/public-api.md).

Densité native par frame ×1/×2/×4 à empreinte logique inchangée : [packs graphiques](docs/asset-packs.md).

Matières de surface opt-in, raccords à quatre voisins et 16 frames par matière : [contrat des packs](docs/asset-packs.md).

Overlays optionnels des faces visibles des tuiles : [contrat des packs](docs/asset-packs.md).

Le consommateur Vite utilise un lock npm versionné ; `npm run test:consumer` construit l'archive et vérifie son installation, sans résolution nouvelle des dépendances externes.

[Recette Mac et mesures de la V6.7](docs/validation/mac-33.md) · [rejouer les tests Chrome du consommateur](examples/consumer/README.md#recette-locale-de-larchive). Le build Vite produit aussi `THIRD-PARTY.md` et `NOTICE` pour ce consommateur.
