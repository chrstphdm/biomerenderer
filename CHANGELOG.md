## 6.7.0-alpha.0 — stabilisation Mac (#33)

Rétablissement du rendu statique après restauration WebGL, libération des écouteurs, test Chrome de l’archive, mesures navigateur et notices du consommateur. API et atlas inchangés. Les 47 masques canoniques de #30, les décors compacts de #28 et les verrous de #32 sont conservés. [Résultats et limites](docs/validation/mac-33.md).

## 6.6.0-alpha.0 — faces exposées des matières

Deux ressources de face optionnelles par matière, dessinées uniquement sur les bords réels d'une cellule positive. Densité native, culling, LOD et opacité locale conservés ; pas de nouvelle géométrie ni de changement des données.

## 6.5.0-alpha.0 — matières de surface connectées

Mode material, identifiants de matière indépendants, 16 masques de voisinage orthogonal. Empreinte strictement positive, aucune teinte héritée, alpha local, LOD et patch explicites. Le pack fournit les raccords préfabriqués ; pas de shader ni d'animation.

## 6.4.0-alpha.0 — densité des textures

Option de densité par frame, pixels source et géométrie logique dissociés dans PixiJS et le culling. Compatibilité des anciens packs, extraction physique de frame inchangée et comparaison dans le consommateur. Pas de changement métier, de topologie ou de collision pour les sprites logiquement identiques.

## 6.3.1-alpha.0 — retours du consommateur

Mouvement réduit dynamique, taille des symboles optionnelle, extraction de frame Canvas 2D sans GPU. Aucun changement de données ou de règles métier.

## 6.2.0-alpha.0 — mises à jour de scènes

Lots replace/reset, snapshots, no-op, conservation de la caméra et du LOD, réutilisation des objets PixiJS identiques visibles et nettoyage renforcé. Recompilation CPU globale ; GPU à valider.

## 6.1.1-alpha.0 — packs de ressources

Pages externes, frames et anchors, familles avec fallback explicite. Résolution commune au backend et culling. Démonstrateur avec deux sprites originaux. GPU réel à valider.

## 6.1.0-alpha.0 — catalogue par instance

Identifiants logiques distincts des sprites, teintes et effets configurables. Parité du plan de rendu de référence testée. Atlas existant uniquement.

# Changelog

## 6.0.0-alpha.0 — API publique proposée

Contrat TypeScript strict, adaptation des champs de scène, inspection sans GPU et injection explicite de PixiJS. Prototype V5.9 intact. Catalogue personnalisable, smoke test GPU et publication restent à valider.

## 5.9.0 — import expérimental

Sources conservées dans `prototype/`. Aucun statut de version stable ni validation supplémentaire de Nextflow/PixiJS revendiqué.
