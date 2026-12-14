# Performance lab — V6.3

Ce chantier mesure l'API V6.2 sans modifier le moteur ni son numéro de version. Les résultats servent à décider si une optimisation est utile avant intégration dans Zero Emit.

## Node : CPU only

```bash
npm install
npm run bench:smoke
npm run bench:cpu -- --json=benchmark-report.json
```

Le smoke CI utilise des scènes carrées de 16 et 48 cases de côté, densité d'overrides 20 %, LOD 0 et 3, 2 échauffements et 3 mesures par cas. La campagne complète utilise 16, 48, 96, 160 et 200, densités 5 % et 60 %, les quatre LOD, 2 échauffements et 7 mesures. Les densités sont des probabilités déterministes de cases explicitement renseignées, non des taux de couverture des nappes. Caméra 1280×720, échelles fixes par LOD. Le patch augmente une valeur de la case centrale de 1, opération synthétique fournie par le banc, pas une règle métier.

Chaque phase est chronométrée séparément : compilation (inclut traduction des données), préparation LOD, compilation LOD et effets, index spatial + requête froide, requête chaude, sélection des objets visibles, application du patch au modèle, recompilation, LOD du patch, sélection et réconciliation des commandes. La réconciliation est celle du moteur avec objets factices ; elle n'alloue pas de sprites PixiJS. Le JSON contient médiane (nearest rank), p95 (avec 7 mesures, le maximum : indicateur descriptif seulement), min/max, effectifs, SHA, Node, CPU, OS, mémoire de la machine. Pas de seuil temporel sur runner partagé. Le benchmark teste aussi la correspondance avec une recherche exhaustive, les invariants de conservation du modèle et la stabilité des effectifs.

La campagne complète peut consommer beaucoup de mémoire (40 000 cases, plusieurs plans). En cas de limite machine, utiliser le smoke et documenter le blocage. Ne pas comparer des timings entre machines comme une régression. Pas de mesure de mémoire GPU, de FPS ou de latence d'affichage ici.

## Chrome / PixiJS réel (session locale)

Avant une décision de performance, valider #5/#8/#10/#12. Sur la branche V6.2 ou sur cette branche :

```bash
npm run test:consumer
npm --prefix examples/consumer run dev
```

- Chrome : relever version, OS, CPU, GPU (chrome://gpu, WebGL matériel), viewport, DPR, fréquence écran et SHA ; fermer les onglets lourds.
- Dans le consommateur, zoomer et déplacer, forcer LOD 0 puis 3, répéter Toggle cell (3,2) et comparer les données et compteurs lastPatch. Vérifier la deuxième instance et le pack PNG. Les compteurs compileMs/renderMs sont CPU seulement.
- Capturer un profil Performance Chrome sur une séquence de 30 secondes (zoom/pan puis patches répétés). Mesurer durée des tâches principales, images longues et pauses ; distinguer la synchronisation navigateur de la complétion GPU. Faire un relevé avec et sans animations, et reduced motion. Répéter trois fois ; garder les traces ou un rapport agrégé hors du package.
- Vérifier le cycle destroy/recreate et les ressources au moyen des outils mémoire. Une variation du heap seule n'est pas une preuve de fuite GPU. Ne pas annoncer de FPS garanti.
- Publier la méthode et les chiffres réels sur #15, avec limites. Ne pas fusionner automatiquement.

Critère de décision : si compilation CPU domine aux tailles réellement rencontrées dans Zero Emit, étudier une stratégie par chunks avec tests de parité aux frontières. Si les coûts visibles dominent, améliorer la réconciliation. Aucun objectif chiffré arbitraire avant une baseline sur le matériel cible.
