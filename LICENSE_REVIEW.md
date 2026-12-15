# Publication et licences — à vérifier

Les fichiers de `prototype/` sont la copie des sources expérimentales livrées dans la conversation de développement. Ils ne contiennent pas de déclaration de licence explicite. Le projet Zero Emit utilise Apache-2.0 pour son code ; cela ne suffit pas à attribuer automatiquement cette licence à ces nouveaux dépôts.

Avant une publication publique, confirmer la licence choisie avec le propriétaire, vérifier la provenance des sources et des sprites, ajouter LICENSE et les notices de tiers nécessaires. Aucun secret ni donnée réelle ne doit être commité. Les dépendances tierces devront être identifiées, épinglées et leurs notices conservées.

La démo BiomeRenderer référence PixiJS 8.23.0 par CDN ; le bundle de PixiJS ne figure pas dans cette archive. Vérifier la licence de la version utilisée avant d’en redistribuer le code.

## État au 2026-12-14 (revue locale, PR de proposition)

- [x] Provenance contrôlée : aucun secret, aucune donnée réelle, aucun appel réseau hors du chargement de PixiJS par la démo BiomeRenderer.
- [x] Fichiers générés reproductibles depuis leurs sources (BiomeRenderer : `build-demo.py` régénère `biomes-v5.9.js`, `demo.html` et `demo-offline.html` à l'octet près).
- [x] Licence : Apache-2.0, même licence que le code de Zero Emit, avec `NOTICE` (attributions et tiers).
- [x] **Décision du propriétaire** (2026-12-14) : Apache-2.0.
- [ ] Passage en public, puis Pages (Settings > Pages > Source : GitHub Actions) et lancement manuel du workflow.
- [ ] Aucune publication npm pour l'instant.
- [x] Empreinte d'intégrité (SRI) ajoutée au chargement de PixiJS 8.23.0 depuis le CDN (`demo-template.html`, `build-demo.py`) : `sha384-IGfYrdVH+mWT/lAfomOiw9gRIY0pOGCN3enQE3TBB6FWluTVVh4hlXDzNotZYUcv`, avec `crossorigin="anonymous"`. Vérifié dans Chrome 158 : la bonne empreinte charge PixiJS, une empreinte faussée le bloque (repli Canvas).

## Verrouillage RC — #31/#32

Résolutions réelles extraites du run 49406622021 : 13 entrées externes pour la racine, 55 pour le consommateur, toutes issues du registre npm avec intégrité SHA512. Le tarball local est construit à chaque test, et seule son empreinte est actualisée temporairement avant npm ci ; le lock versionné est ensuite restauré. Aucune modification concurrente du lock pendant ce script. Les déclarations des deux manifestes et les fichiers installés sont contrôlés. L'inventaire Linux recense 13 dépendances racine et 29 dépendances consommateur installées (27 optionnelles absentes). Tous les paquets installés déclarent une licence ; le document de licence de @rolldown/binding-linux-x64-gnu@1.4.0 n'a pas été retrouvé au premier niveau. Les notices transitives, variantes de plateforme et provenance des assets restent à examiner avant distribution. Ce contrôle ne constitue pas un quitus juridique.

## Vérification #33 du consommateur Vite 8.4.2

L'archive privée contient le runtime et l'atlas de référence, les déclarations, le manifeste, README, CHANGELOG, LICENSE et NOTICE. Aucun module PixiJS ni pack externe embarqué. Lors d'une redistribution, joindre la licence Apache-2.0, conserver les attributions et NOTICE applicables et signaler les fichiers modifiés selon [la section 4](https://www.apache.org/licenses/LICENSE-2.0#redistribution).

Dans le build de l'exemple indépendant, Vite extrait les textes des modules groupés dans `dist/THIRD-PARTY.md`. Le build copie aussi le NOTICE du package. L'inventaire CI compare les textes aux fichiers installés et archive ces deux pièces. Résultat local du 15 décembre 2026 pour les deux verrous de #32 :

| Licence | Modules du build |
| --- | --- |
| Apache-2.0 | biomerenderer 6.7.0-alpha.0 |
| MIT | pixi.js 8.23.0, @xmldom/xmldom 0.8.15, colord 2.14.1, eventemitter3 5.0.4, ismobilejs 1.1.1, parse-svg-path 0.2.0 |
| ISC | earcut 3.2.4 |
| BSD-3-Clause | tiny-lru 11.4.7 |

Conserver les mentions et permissions [MIT](https://opensource.org/license/mit) et [ISC](https://opensource.org/license/isc-license-txt), les conditions et exclusions de garantie [BSD](https://opensource.org/license/bsd-3-clause), sans utiliser les noms des auteurs pour promouvoir le produit. Les textes installés font foi. Les types WebGPU et earcut, gifuct-js et js-binary-schema-parser sont résolus mais absents de l'inventaire du bundle. TypeScript, Vite, Rolldown et Lightning CSS sont des outils de développement. Sur macOS arm64, 13 installations racine et 30 consommateur, 26 variantes absentes. Le document autonome de @rolldown/binding-darwin-arm64 1.4.0 manque aussi au premier niveau. Cette variante de build n'est pas livrée dans l'exemple.

Ce contrôle ne détecte pas tout code incorporé à la main. Le pack HD, les autres bibliothèques et les notices du jeu complet relèvent du build hôte. Régénérer et revoir son inventaire avant toute distribution. L'accord de publication reste distinct.
