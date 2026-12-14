# Instructions communes aux agents

- Lire README.md, prototype/README.md, LICENSE_REVIEW.md et les issues/PR liées avant toute modification.
- GitHub est la source de vérité : vérifier HEAD, annoncer le périmètre sur l’issue, travailler sur une branche dédiée, éviter les écritures concurrentes. Pas de fusion ni force-push sans accord.
- Exécuter `npm test` au minimum, documenter les tests locaux et navigateur réellement exécutés, versions, SHA et limites ; commenter la PR en fin de session.
- Commits et code en anglais ; échanges et documentation en français. Aucune donnée privée, règle métier d’un jeu ni dépendance inverse vers Zero Emit.
- Les sources expérimentales sont une référence de départ, pas une API stable. Ne pas faire de refonte globale, ni modifier les fixtures pour masquer un défaut. Préférer des PR petites et des contrats explicites.
- L’interface cible les ordinateurs ; accessibilité, clavier, reduced motion, distinction par forme et texte (pas seulement couleur).
- Aucun déploiement public avant contrôle de licence et accord du propriétaire.

## Protocole de coordination GitHub

Plusieurs sessions indépendantes (Claude Code, ChatGPT) travaillent sur ce dépôt. GitHub est la source de vérité pour la coordination : utiliser directement GitHub CLI (`gh`) pour consulter, créer et mettre à jour les issues, les PR, les commentaires et les résultats de CI. Ce protocole complète les règles de ce fichier sans les remplacer.

Avant chaque chantier :

- consulter les issues et PR ouvertes, avec leurs commentaires ;
- vérifier les branches et les derniers commits ;
- identifier ou créer l'issue du chantier, et y annoncer le périmètre pris en charge ;
- créer une branche dédiée, sans intervenir sur les branches actives d'une autre session.

Pendant le développement :

- relier chaque PR à son issue ;
- documenter les décisions architecturales importantes (dans la PR et la documentation du dépôt) ;
- consulter les résultats de CI et corriger les erreurs ;
- signaler les dépendances entre PR et les blocages éventuels ;
- ne pas modifier le périmètre d'une autre session sans coordination explicite, écrite sur l'issue ou la PR concernée.

En fin de chantier :

- publier un commentaire structuré dans l'issue et dans la PR : modifications, SHA, tests exécutés, résultats, limites, prochaine action ;
- mettre à jour la documentation de suivi (`CHANGELOG.md` et README si concerné) ;
- ne fermer une issue que lorsque ses critères d'acceptation sont satisfaits ;
- ne fusionner aucune PR sans l'accord explicite du propriétaire du dépôt.

Les comptes rendus sont publiés sur GitHub : ne jamais demander à l'utilisateur de transmettre un compte rendu à une autre session.

## Périmètre BiomeRenderer

Moteur de rendu isométrique, sans Nextflow, sans logique de propagation ou de dépollution. Le moteur ne modifie jamais les données d’entrée. LOD, opacité, nappes et effets sont des conventions visuelles, pas des calculs environnementaux. Le catalogue de biomes et contaminations actuel est un catalogue de référence à rendre configurable, pas une règle métier codée en dur. Une agrégation numérique n’est possible que sur demande explicite et avec unités additives. Préserver la palette et les signatures graphiques approuvées ; tester PixiJS réel séparément du fallback Canvas.

Coordination : [PR #50](https://github.com/chrstphdm/zeroemit/pull/50), [issue #53](https://github.com/chrstphdm/zeroemit/issues/53) et [PR #54](https://github.com/chrstphdm/zeroemit/pull/54). Ne pas modifier le gameplay Zero Emit dans ce dépôt. Première étape : intégrer les sources, tester dans le navigateur cible, puis rendre le catalogue configurable et préparer un package TypeScript avec dépendance PixiJS épinglée.
