# Releases — biomerenderer

La base qualifiée est `d37490ba76a6f57b90bb488f33974fbb714fe5b5` (#34). Version actuelle : `6.7.0-alpha.0`. La prochaine cible alpha.1 est une proposition, à confirmer après `git fetch --tags` et `git tag --list` / `gh release list`. Les versions des moteurs sont indépendantes.

## Procédure

1. Consolider la pile qualifiée et cette PR sur main après accord du propriétaire. Ne pas réécrire l'historique.
2. Vérifier les tags existants et la stratégie prerelease dans la Release PR. Si nécessaire, utiliser un commit avec pied `Release-As: X.Y.Z-alpha.N` pour fixer la première version.
3. Déclencher manuellement **Release Please**, opération `prepare`, sur main. Cette opération ne crée pas de release.
4. Sur la branche de Release PR, exécuter `node scripts/sync-release-version.cjs --write`, examiner le diff, commiter uniquement les métadonnées nécessaires. Les verrous des dépendances de registre ne doivent pas changer. Le script de consommation existant recalcule l'intégrité locale à partir du tarball réel.
5. Exécuter `node scripts/sync-release-version.cjs`, `npm ci`, les tests et le consommateur verrouillé. Vérifier les autres tests qui contiennent éventuellement des références de version avant fusion. Les CI existantes doivent être vertes au SHA exact de la PR. Si le GITHUB_TOKEN ne déclenche pas la CI, utiliser un token GitHub App ou un PAT à droits minimaux dans RELEASE_PLEASE_TOKEN, ou déclencher la CI par un push humain/agent autorisé sur la PR. Ne pas contourner les protections.
6. Après accord explicite, fusionner la Release PR. Vérifier la CI du commit intégré. Déclencher séparément `draft-release` seulement après accord du propriétaire. Inspecter le SHA cible et le contenu du brouillon. Aucun npm publish ni déploiement.
7. Construire depuis le SHA approuvé avec `npm ci`, `npm test`, `npm run build`, `npm pack --ignore-scripts`. Vérifier le consommateur et les licences; conserver le tarball et SHA-256, version, SHA Git, versions Node/npm et preuves CI. La mise à disposition du brouillon, le tag et la distribution restent soumis à l'autorisation du propriétaire.

Le package reste `private: true`. Une prerelease GitHub n'est pas une restriction d'accès. Aucune migration de registre avant validation des droits et des licences. Les conventions de commits feat/fix/refactor/perf/docs/test/build/ci/chore s'appliquent. Un retour arrière consiste à sélectionner une version et un SHA déjà qualifiés; ne pas déplacer les tags.

## Limites initiales

La première exécution réelle de Release Please et la validation du bump doivent être réalisées après consolidation, sans publication. Le fichier d'inventaire des licences et la qualification locale restent les références. Ne pas confondre archive de CI et release distribuable.
