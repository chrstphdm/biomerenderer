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
- [ ] Avant publication : ajouter l'empreinte d'intégrité (SRI) au chargement de PixiJS depuis le CDN, ou empaqueter PixiJS avec sa licence MIT. Empreinte de `pixi.min.js` 8.23.0 relevée le 2026-12-14 : `sha384-IGfYrdVH+mWT/lAfomOiw9gRIY0pOGCN3enQE3TBB6FWluTVVh4hlXDzNotZYUcv`.

## Verrouillage RC — #31/#32

Résolutions réelles extraites du run 49406622021 : 13 entrées externes pour la racine, 55 pour le consommateur, toutes issues du registre npm avec intégrité SHA512. Le tarball local est construit à chaque test, et seule son empreinte est actualisée temporairement avant npm ci ; le lock versionné est ensuite restauré. Aucune modification concurrente du lock pendant ce script. Les déclarations des deux manifestes et les fichiers installés sont contrôlés. L'inventaire Linux recense 13 dépendances racine et 29 dépendances consommateur installées (27 optionnelles absentes). Tous les paquets installés déclarent une licence ; le document de licence de @rolldown/binding-linux-x64-gnu@1.4.0 n'a pas été retrouvé au premier niveau. Les notices transitives, variantes de plateforme et provenance des assets restent à examiner avant distribution. Ce contrôle ne constitue pas un quitus juridique.
