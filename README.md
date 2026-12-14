# BiomeRenderer

Version de référence expérimentale : **5.9.0**. Les sources historiques intactes sont dans [`prototype/`](prototype/README.md).

Rendu de terrains isométriques, sprites, couches et niveaux de détail. Aucun calcul de propagation ou de traitement. Catalogue visuel initial environnemental, configuration à extraire progressivement. PixiJS 8.23.0 dans la démo ; fallback Canvas distinct.

## Commandes

```bash
npm test
mkdir -p site
npm run demo:build
```

Ouvrir `site/index.html` sur ordinateur. CI de tests Node ajoutée ; le workflow Pages est manuel et nécessite une configuration Pages (source GitHub Actions) et la validation de la publication.

Lire [AGENTS.md](AGENTS.md) et [LICENSE_REVIEW.md](LICENSE_REVIEW.md). Le package reste privé et non publié sur npm.
