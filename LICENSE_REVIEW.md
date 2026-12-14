# Publication et licences — à vérifier

Les fichiers de `prototype/` sont la copie des sources expérimentales livrées dans la conversation de développement. Ils ne contiennent pas de déclaration de licence explicite. Le projet Zero Emit utilise Apache-2.0 pour son code ; cela ne suffit pas à attribuer automatiquement cette licence à ces nouveaux dépôts.

Avant une publication publique, confirmer la licence choisie avec le propriétaire, vérifier la provenance des sources et des sprites, ajouter LICENSE et les notices de tiers nécessaires. Aucun secret ni donnée réelle ne doit être commité. Les dépendances tierces devront être identifiées, épinglées et leurs notices conservées.

La démo BiomeRenderer référence PixiJS 8.23.0 par CDN ; le bundle de PixiJS ne figure pas dans cette archive. Vérifier la licence de la version utilisée avant d’en redistribuer le code.

## État au 2026-12-14 (revue locale, PR de proposition)

- [x] Provenance contrôlée : aucun secret, aucune donnée réelle, aucun appel réseau hors du chargement de PixiJS par la démo BiomeRenderer.
- [x] Fichiers générés reproductibles depuis leurs sources (BiomeRenderer : `build-demo.py` régénère `biomes-v5.9.js`, `demo.html` et `demo-offline.html` à l'octet près).
- [x] Proposition : Apache-2.0, même licence que le code de Zero Emit, avec `NOTICE` (attributions et tiers).
- [ ] **Décision du propriétaire** sur la licence (Apache-2.0 proposée) : la PR reste en brouillon jusque-là.
- [ ] Passage en public, puis Pages (Settings > Pages > Source : GitHub Actions) et lancement manuel du workflow.
- [ ] Aucune publication npm pour l'instant.
- [ ] Avant publication : ajouter l'empreinte d'intégrité (SRI) au chargement de PixiJS depuis le CDN, ou empaqueter PixiJS avec sa licence MIT. Empreinte de `pixi.min.js` 8.23.0 relevée le 2026-12-14 : `sha384-IGfYrdVH+mWT/lAfomOiw9gRIY0pOGCN3enQE3TBB6FWluTVVh4hlXDzNotZYUcv`.
