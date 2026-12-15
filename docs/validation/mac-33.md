# Recette Mac du 15 décembre 2026 · #33

La base de la bêta est la tête de #32, `84e1119210403761593de10e2edb4d0eac163cfd`. Elle contient les évolutions #5 à #30. La branche main à `2fea148` reste en V5.9. La présente branche conserve le contrat 6.7.0-alpha.0 et le pair PixiJS 8.23.0. Pour identifier le correctif, utiliser le SHA de la PR, puisque le numéro de version reste celui attendu par le consommateur.

## Défaut reproduit et correction

Avec les animations réduites, une perte simulée par WEBGL_lose_context suivie d'une restauration laissait la carte noire. Fit rétablissait le dessin. Avec autoStart désactivé, aucune nouvelle image n'était soumise après la réinitialisation de PixiJS. Le nouvel écouteur, installé après PixiJS et retiré à la destruction, soumet le plan courant une fois. Le test Chrome exige désormais l'égalité des captures PNG avant et après restauration sans recentrage. Le test Node vérifie aussi l'absence de changement de caméra ou de nouvelle émission de navigation.

[Vue restaurée](restored.png) · [Densités ×1/×2/×4](density.png) · [Matières et trou](material.png) · [Démo historique Canvas 2D](canvas.png)

## Environnement et vérifications

Mac Apple M5, 10 cœurs logiques, 16 Gio, macOS 27.0.1 (26A434), Chrome 159.0.8154.59 visible via Playwright 1.66.0, WebGL 2 ANGLE Metal Apple M5, DPR 1. Safari 27.0.1 identifié mais non essayé. Node 25.5.0 pour la référence et la première recette, 24.24.0 pour le build corrigé et le jeu, npm 11.8.0. Les [commandes Chrome](../../examples/consumer/README.md) sont indépendantes de la CI Linux.

- Les sept scripts historiques et les tests API passent, 46 avant, 47 après correction. Installation verrouillée, compilation stricte, archive installée et typée dans Vite, builds, inventaire et smoke CPU. La taille du chunk Vite principal déclenche un avertissement. Aucun changement de lock, de fixture ou du prototype.
- Chrome matériel et consommateur installé. Deux instances, catalogue et PNG distincts, légende, clic de groupe, navigation clavier, zoom ancré, molette, glisser horizontal et vertical, Home, centrage et conversions, redimensionnement 960×540 → 740×450 → 960×540. Sur 60×40, le culling a retenu 1 416 commandes sur 7 200. LOD forcés et désactivés, trajet automatique autour de 40/20/10 px sans oscillation observée dans la bande d'hystérésis. Contrôle séparé de la démo hors ligne V5.9 avec contexte 2D confirmé.
- Contrôles ponctuels via Playwright sur le package installé. 24 comparaisons PNG identiques entre updateCells et reconstruction depuis le snapshot, sur carte trouée en deux parties, LOD 0 et 2, zones proportionnelles, carte, piles en blocs et volumes. Remplacement groupé, ajout, retrait et retour des couches et objets, rejet atomique d'un lot visant un trou. Entrées et caméra conservées. Images mobiles puis fixes au changement de préférence de mouvement. Douze cycles création/destruction, aucun canvas restant. Image invalide rejetée.
- Pack externe aux révisions `dde83f0` et `9d065f2` épinglées par [la candidate](https://github.com/chrstphdm/zeroemit/pull/133). 276 slots artistiques, 18 niveaux pour le contrôle HD, 456 plans et 228 comparaisons de densité. Deux îlots de 3×3, suppression et retour du centre, LOD 0 à 3, ×2 et ×4. Les 16 comparaisons PNG patch/reconstruction sont identiques. Les jonctions centrales sont couvertes, les faces suivent les bords. Pas de pixels voisins manifestes sur les captures inspectées. Les 256 voisinages sont couverts en tests de plan, pas tous en captures. Trame des fragments et bidon à revoir côté pack.
- Copie temporaire de la candidate `2e10958694d3ace2b77827abb0bba68a709388a2` avec FlowRenderer `3a928ae`, pnpm 12.26.0. Typage du contrat, test conjoint sur 27 niveaux et 2 604 positions de rejeu, build combiné HD. Smoke local Chrome des niveaux 1.1 et 4.1, carte HTML présente, éditeur, lancement, bascule FlowRenderer puis SVG. WebGL désactivé, un contexte WebGPU a affiché le premier niveau. En bloquant la page PNG du terrain, l'hôte annonce l'indisponibilité et conserve la carte HTML. Point à corriger chez l'hôte, canvas focusable dans un parent aria-hidden. Pas de parcours intégral des actes, de test lecteur d'écran, ni de validation d'une autre base de jeu.

## Mesures

Sur la base #32, `npm run bench:cpu -- --json=benchmark-report.json` a terminé ses 40 cas et les assertions de correction. À LOD 0, les médianes de compilation Node pour 5 % et 60 % d'overrides sont 1,6/2,4 ms à 256 cases, 12,0/24,2 à 2 304, 49,7/98,9 à 9 216, 171,4/326,1 à 25 600 et 260,1/523,8 à 40 000. D'autres validations locales ont tourné pendant une partie de cette campagne. [Méthode CPU](../performance-lab.md).

Sur le correctif, `node examples/consumer/measure.mjs`, passage isolé, fenêtre 1280×840, canvas 960×540, mouvement réduit, une instance par taille dans l'ordre indiqué, même page, 10 % de cases explicites en colonnes, LOD automatique. Une initialisation puis un setScene par taille, 60 déplacements, 60 zooms, médiane de trois mises à jour centrales. Les durées de compilation et de dessin CPU sont incluses dans setScene. La cadence est celle de requestAnimationFrame, pas un temps GPU. Tas JS relevé après destruction avant prochaine collecte forcée, sans mesurer la mémoire vidéo ni le pic.

| Cases | LOD initial | Init ms | setScene ms | Compil. ms | Dessin CPU ms | Déplacement / zoom im/s | Patch ms | Objets visibles / textures | Tas JS Mo |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 0 | 53,7 | 58,6 | 4,0 | 52,9 | 58 / 60 | 1,8 | 370 / 99 | 12 |
| 400 | 0 | 8,4 | 39,0 | 4,3 | 34,3 | 59 / 60 | 6,7 | 1 520 / 163 | 19 |
| 2 400 | 2 | 9,0 | 83,4 | 21,6 | 60,4 | 56 / 60 | 35,1 | 4 600 / 125 | 61 |
| 10 000 | 3 | 7,0 | 217,0 | 74,6 | 138,1 | 50 / 57 | 135,2 | 18 411 / 155 | 135 |
| 40 000 | 3 | 8,7 | 731,4 | 271,6 | 438,4 | 25 / 30 | 569,9 | 73 975 / 196 | 490 |

La réconciliation réutilise les objets visibles mais recompile le plan entier. À 40 000 cases le dernier patch a réutilisé 73 975 objets. Éviter les mises à jour à chaque image sur ces tailles. Aucun seuil CI ni changement d'architecture déduit de ces chiffres.

Sur 100 cases dont 20 avec effet, trois répétitions de 30 secondes par mode (fixe, animé, mouvement réduit), 15 s de navigation puis 15 s de mises à jour par séquence, 8 107 lots au total. Cadence moyenne par séquence 59,95 à 60,07 im/s, p95 des intervalles 17,6 à 17,7 ms, aucune tâche longue rapportée par PerformanceObserver. Après collecte CDP entre séquences, 19 nœuds, 34 écouteurs, tas JS de 6,20 à 6,51 Mo. Activité concurrente possible. Ces observations ne suffisent pas à exclure une fuite GPU.

Avant diffusion, revoir [les notices et les limites](../../LICENSE_REVIEW.md) sur le bundle effectivement livré.
