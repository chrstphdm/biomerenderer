# BiomeRenderer 5.8

Bibliothèque d’affichage Web pour ordinateur, sans logique métier. PixiJS 8.23.0, backend Canvas 2D réservé à la démonstration de secours. Le contrat JSON reste compatible V5.7. Le nouvel atlas contient 1 965 textures distinctes, 2 451 identifiants, cinq pages PNG intégrées.

## Nouveautés 5.8

```js
renderer.setScene(scene, {
  pollutionStyle: 'zones', // zones | map | stacks
  zoneFusion: true,
  pollutantFilter: ['microplastiques', 'hydrocarbures', 'metaux', 'solvants', 'pfas'],
  tintOpacity: .82,
  lod: 'auto',
  lodAggregate: 'presence',
  labels: false
});
```

- `zoneFusion` (booléen, défaut `true`) : masques de quadrants disjoints, échantillonnage d’un champ radial à huit voisins et quatre niveaux de détail. Les masques ne traversent pas les cases absentes du terrain. Les halos restent purement visuels ; aucun déplacement, calcul de propagation ou changement de valeurs. `false` restaure les masques de la V5.7 et la densité initiale des pictogrammes liquides au LOD 0, mais conserve les nouvelles variantes et la gestion des collisions à distance.
- `pollutantFilter` : liste des catégories à dessiner ; défaut toutes, tableau vide pour aucune. Le filtre s’applique aux nappes et symboles/colonnes, pas aux données source, aux groupes, ni aux quantités accessibles par survol et clic. Le tri des couleurs conserve l’ordre du catalogue.
- `pollutionStyle: 'map'` : fond et raccords de terrain, nappes, grille éventuelle et effets explicites ; aucun décor secondaire, objet de pollution ou agent. Les styles `zones` et `stacks` restent disponibles.
- Trois variantes de chaque pictogramme, choisies de façon déterministe selon les coordonnées et la graine. Les flaques d’hydrocarbures et de métaux sont moins répétées dans une composante connexe au LOD 0 lorsque les étiquettes sont désactivées. Les LOD 2 et 3 évitent les recouvrements entre pictogrammes de pollution par un index de rectangles ; si aucun ancrage valide n’est libre dans un groupe, le pictogramme est omis, la nappe et les données restent visibles/accessibles. La densité peut donc varier selon la distribution spatiale, sans signification métier.
- La fusion utilise davantage de commandes graphiques dans certains scénarios ; le culling reste actif, et les quadrants d’une case entourée de sources de même catégorie sont combinés en une texture. Aucune mesure de performance GPU V5.8 n’a été réalisée. Les animations de reflets ne sont pas incluses dans cette version. Les nappes restent des masques raster stylisés et non des contours vectoriels Marching Squares ou des simulations.

## Validation 5.8

`node test.cjs`, `node test-camera.cjs`, `node test-lod.cjs`, `node test-spatial.cjs`, `node test-zones.cjs`, `node test-fusion.cjs` ; `python test-browser-v58.py` (Playwright et Chromium requis). Tests de filtres, masques diagonaux, trous, variantes, déterminisme, conservation des groupes, collisions des pictogrammes, quatre LOD et mode cartographique. Démonstration Canvas 2D vérifiée dans Chromium ; le backend PixiJS doit être revalidé dans un navigateur connecté. Les PNG sont des captures Canvas 2D. Pour régénérer les sources : `python build-atlas.py` puis `python build-demo.py`.


## Essayer
Ouvrir `demo.html` dans un navigateur de bureau. Un aperçu Canvas 2D (démo uniquement) prend le relais si PixiJS ne peut pas être initialisé. Le badge précise le backend actif. Le CDN PixiJS est fixé à 8.23.0. Pour un déploiement sans accès Internet, héberger `pixi.min.js` (version 8.23.0) à côté du composant et remplacer l'URL CDN. Un site avec une CSP restrictive peut nécessiter d'autoriser les images `data:` et d'externaliser les scripts de la démo.

## Intégration navigateur
```html
<div id="map" style="width:100%;height:600px"></div>
<script src="https://cdn.jsdelivr.net/npm/pixi.js@8.23.0/dist/pixi.min.js" integrity="sha384-IGfYrdVH+mWT/lAfomOiw9gRIY0pOGCN3enQE3TBB6FWluTVVh4hlXDzNotZYUcv" crossorigin="anonymous"></script>
<script src="biomes-v5.8.js"></script>
<script>
(async () => {
  const renderer = await BiomeRenderer.create({container:document.querySelector('#map')});
  renderer.setScene({biome:'prairie',width:5,height:4,cells:[{x:2,y:1,pollutants:{pfas:8,metaux:2},agents:['plantes']}]},{labels:true});
  const unsubscribe = renderer.on('cellClick', cell => console.log(cell));
  // À la fermeture : unsubscribe(); renderer.destroy();
})();
</script>
```

API : `create`, `setScene`, `fitToView`, `on('cellClick'|'cellHover', callback)` (renvoie une fonction de désabonnement), `destroy`, `BiomeRenderer.catalog`. Le bundle est destiné au navigateur. Les sections historiques ci-dessous décrivent les versions antérieures et peuvent contenir des chiffres ou limitations obsolètes. Pour utiliser un bundler CommonJS, importer `renderer.js` et fournir l'objet PIXI à `create`. `scene.js` expose `compileScene` et `pickCell` pour les tests Node. Pas de boucle de rendu permanente hors animation explicite. Le hit-test cible les losanges au sol (pas les silhouettes en hauteur). `setScene` remplace la scène entière, conserve les quantités d'origine et ne modifie pas l'entrée. L'option `maxStacks` (1–8) est un plafond visuel ; au-delà la valeur reste affichée. Les propriétés `shape`, `cells[].biome`, `decoration`, `highlight`, `effect`, `agents` et `pollutants` restent compatibles V4.

## Structure
- `scene.js` : validation, projection et liste de commandes de dessin, déterministes.
- `camera.js` : transformations 2D et contrôles desktop communs aux backends.
- `renderer.js` : gestion PixiJS, textures, sprites, étiquettes, événements et cycle de vie.
- `atlas.js` : textures intégrées et coordonnées des frames.
- `artwork.cjs`, `build-atlas.py` : sources graphiques V4 et compilation hors runtime (`pip install pillow cairosvg`, `python build-atlas.py`). Après modification, reconstruire le bundle par concaténation de `scene.js`, `atlas.js`, `camera.js`, `lod.js`, `renderer.js` et régénérer la démo à partir du template (voir `build-demo.py`).
- `test.cjs` : `node test.cjs`, sans dépendance.

## Périmètre et validation
V5.4 : navigation souris/clavier et caméra ; composition continue des six biomes, raccords modulaires et régions rectangulaires ; conservation des empilements de V5.2. Pas encore de LOD ni de culling par chunks. Limite héritée de V4 : 100×100 cases. Aucune propagation, dépollution, agrégation métier, placement automatique de contaminants ou modification de l'état. Les tests Node couvrent le plan de rendu et les références d'atlas, pas le GPU. L'environnement de développement n'a pas accès au CDN ni au registre npm, donc le chargement PixiJS et les interactions WebGL restent à valider dans un navigateur connecté. L'aperçu PNG provient de la démo Canvas 2D dans Chromium, pas de WebGL. `python test-browser.py` (Playwright et Chromium requis) vérifie la démo hors ligne par injection HTML, notamment les styles, les presets, la sélection et les erreurs JSON. Aucun benchmark GPU n'a été réalisé.

## Nouveautés 5.2

`renderer.setScene(scene, {stackMode:'blocks', maxStacks:6, shadows:true, labels:true})` :
- `stackMode`: `blocks` (par défaut) ou `volume` (prisme continu).
- `maxStacks`: entier 1–8, défaut 4. Chaque étage représente 8 pixels dans les coordonnées de scène. Au-delà, la colonne est plafonnée, et la valeur exacte est affichée même si `labels` est désactivé. Le plafond est graphique, jamais une modification des données.
- `shadows`: ombres de contact (activées par défaut).
- Jusqu'à cinq colonnes par case, ancrées à des positions distinctes ; la largeur varie avec la densité, mais la hauteur par unité reste constante. L'icône de catégorie est sur la face supérieure. Chaque colonne est une texture précalculée, non un sprite par étage.
- Les objets sont triés selon leur contact au sol, et non leur sommet. Les étiquettes sont solidaires de leur colonne : elles peuvent être occultées ou se chevaucher dans une scène dense. Les valeurs exactes restent accessibles via le hit-test des tuiles. Il ne s'agit pas d'une vraie géométrie 3D avec z-buffer ; les décors composites sont triés comme un objet et certaines occultations restent approximatives. Le relief du sol n'est pas modifié dans cette version.
- `demo-fallback.js` n'est pas inclus dans la bibliothèque de production ; il sert uniquement à l'aperçu et à la validation hors ligne.

## Nouveautés 5.3

Le moteur assemble les tuiles à partir de `scene.biome` (fond), de `scene.regions` (facultatif, rectangles dessinés dans l'ordre fourni), puis des surcharges `scene.cells[].biome`. Les rectangles doivent être inclus dans les dimensions de la carte. Les cases absentes du masque `shape` restent absentes. Une case explicite qui ne précise pas son biome conserve celui de la dernière région qui la couvre. Les autres propriétés ne sont pas modifiées.

```js
renderer.setScene({width:8,height:6,biome:'prairie',seed:42,
  regions:[
    {x:0,y:0,width:3,height:3,biome:'foret'},
    {x:5,y:0,width:3,height:6,biome:'mer'}
  ],
  cells:[{x:2,y:3,biome:'lac',pollutants:{pfas:4}}]
}, {transitions:true,grid:false,stackMode:'blocks',labels:true});
```

- `transitions` (booléen, par défaut `true`) : sélection automatique de calques de raccord à chaque frontière entre deux cases actives de types différents. Les frontières opposées utilisent la même variante déterministe. Aucun raccord n'est dessiné à travers les trous du masque, ni entre deux cases de même type.
- Raccords terre/eau : liseré de sable, nuance d'eau peu profonde et écume stylisée. Terre/terre et eau/eau : bandes de couleurs intermédiaires. Il s'agit uniquement de conventions graphiques, sans simulation de littoral ni modification de la topologie. Les quatre côtés de chaque tuile sont composés indépendamment, ce qui évite de préconstruire toutes les configurations de voisinage. Les transitions restent approximativement en escalier, volontairement adaptées au pixel art ; pas de lissage géométrique complet des coins ni de différences d'altitude.
- `grid:false` retire les traits de grille et les reflets linéaires des tuiles ; les variations de couleur du sol peuvent rester visibles. La sélection conserve les losanges d'origine. Pour retrouver les bordures franches, `transitions:false`.
- Rendu : fonds, raccords, grille éventuelle, décors plats, ombres, objets triés en profondeur. Le backend PixiJS utilise le même plan de dessin que le démonstrateur Canvas 2D ; aucun nouveau code GPU nécessaire.

Validation V5.3 : tests Node des 30 couples ordonnés de types, profils appariés, priorités de régions, masques, références atlas et déterminisme ; démo Chromium avec comparaison raccords activés/désactivés, grille, anciens presets et interactions. PixiJS/WebGL n'a pas été exécuté dans ces tests. `preview-natural.png`, `preview-raw.png` et `preview-grid.png` proviennent de Chromium/Canvas 2D.


## Nouveautés 5.4

- Molette : zoom centré sur le pointeur, sauf lorsque la contrainte de visibilité s'applique.
- Clic droit ou central maintenu, ou Espace + clic gauche : déplacement. Clic gauche : sélection. Double-clic : centre la vue sur le point choisi sans changer d'échelle. Les flèches, +/− et Home sont disponibles lorsque le canvas a le focus.
- La caméra utilise les pixels CSS du canvas (indépendamment du DPR). Le zoom va de 2 % à 600 % par défaut, avec un minimum réduit si nécessaire pour afficher toute la scène. La vue globale est plafonnée à 300 % afin de ne pas suragrandir les petites cartes. La contrainte de déplacement maintient une portion du rectangle englobant de la scène visible, pas nécessairement une tuile active si le masque est irrégulier.
- `setScene(scene, {keepCamera:true})` conserve les transformations courantes si la caméra n'est pas en mode vue globale ; par défaut une nouvelle scène est recentrée. Un redimensionnement préserve le point central (dans les limites de visibilité), ou ajuste automatiquement la vue globale. Si les dimensions ou l'origine de la scène changent, `keepCamera` conserve les coordonnées de rendu, et non une case particulière.
- `getCamera()` renvoie `{x,y,scale,width,height,minZoom,maxZoom,fitted}`. `setCamera({x,y,scale})`, `zoomAt(factor,x?,y?)`, `panBy(dx,dy)`, `centerOn(worldX,worldY)`, `fitToView()`, `screenToWorld(x,y)`, `worldToScreen(x,y)`. Les positions écran sont relatives au canvas, non à la fenêtre. `on('cameraChange', callback)` permet de synchroniser les commandes HTML.
- `BiomeRenderer.create({container, camera:{maxZoom:6,minZoom:.02,padding:16,visibleMargin:48}})` : réglages facultatifs. Pas de dépendance à pixi-viewport ; le module caméra est partagé avec l'aperçu Canvas 2D, sans modifier la compilation de scène.
- `demo-offline.html` : même démonstration sans tentative de chargement CDN, backend Canvas 2D uniquement. `demo.html` tente PixiJS puis bascule sur Canvas 2D en cas d'échec.
- `node test-camera.cjs` : projection inverse, ancrage du zoom, déplacement, redimensionnement, conservation de la caméra, limites. `python test-browser.py` : contrôles réels de souris et clavier, sélection, conservation des réglages, redimensionnement et destruction dans Chromium Canvas 2D ; scène 60 × 40. Aucun test GPU réel ni benchmark de fluidité. Les captures global/zoom/large sont issues de ce backend.
- La V5.4 ne fait que changer la transformation de la vue ; les textures, le plan de dessin et les quantités restent inchangés. Le changement de représentation selon l'échelle est réservé à la V5.5.

## Nouveautés 5.5 — LOD / zoom sémantique

Le module `lod.js` transforme le plan graphique, sans modifier la scène ni dépendre du backend. Les tuiles de sol, les trous du masque, les raccords et le repère monde restent exacts. LOD 0 reprend le plan V5.4 ; les niveaux 1, 2 et 3 regroupent respectivement les décors et indicateurs dans des fenêtres alignées de 2×2, 4×4 et 8×8. Les fenêtres de bord sont partielles. Les décors représentatifs sont choisis parmi les sprites présents sur des cases actives (pas de décor ajouté aux cases marquées `none`). Les groupes peuvent contenir plusieurs biomes et des fragments disjoints ; il ne s'agit pas de régions environnementales calculées. Le quadrillage détaillé disparaît en LOD > 0. Les colonnes agrégées sont des symboles de zone, non une nouvelle position du contaminant.

```js
renderer.setScene(scene, {lod:'auto', lodAggregate:'presence', labels:true});
renderer.on('lodChange', lod => console.log(lod));
renderer.on('cellClick', cell => console.log(cell?.group));
renderer.setLOD(2); // niveau forcé, sans déplacer la caméra
renderer.setLOD(false); // plan détaillé identique à V5.4
renderer.setLOD('auto');
```

- `lod`: `'auto'` (défaut), `false` ou entier 0–3. Seuils nominaux de largeur projetée d'une tuile: 40, 20, 10 pixels CSS. Hystérésis ±15 % après le premier choix; les niveaux restent stables autour des seuils. Les changements de plan sont instantanés, sans fondu. Le plan de chaque niveau est mis en cache jusqu'au prochain `setScene`.
- `lodAggregate`: `'presence'` (défaut) affiche un symbole de hauteur fixe par catégorie présente dans le groupe et, si `labels:true`, le nombre de cases porteuses, suffixé `c`. **Aucune somme des valeurs n'est calculée dans ce mode.** `'sum'` demande explicitement la somme des valeurs de chaque catégorie à l'intérieur du groupe; à utiliser seulement si les unités fournies sont additives. Les totaux sont des chaînes décimales exactes, même au-delà de `Number.MAX_SAFE_INTEGER`; la hauteur est volontairement plafonnée à quatre étages graphiques et ne doit pas servir à lire les grandes quantités.
- Les étiquettes agrégées restent à 11 pixels CSS, et un filtre déterministe évite les collisions (priorité aux catégories présentes sur le plus de cases). Les étiquettes masquées restent consultables via le hit-test. Les silhouettes peuvent encore s'occulter ; aucun placement d'étiquettes global optimal n'est revendiqué.
- `getLOD()` renvoie `{level,blockSize,groups,draws,aggregation}`; `setLOD(mode)` change le mode sans toucher aux données ; `lodChange` est émis à chaque nouvelle compilation de niveau. Le hit-test reste attaché à la case au sol, même en LOD agrégé. En LOD > 0, `cellClick` et `cellHover` renvoient en plus `group:{x,y,size,activeCells,biomes,categories,agentCounts,aggregation}`. `categories[type]` contient `cells`, et `total` seulement en mode somme. Les valeurs de la case restent intactes. Pas de hit-test des silhouettes surélevées.
- La démo propose sept scènes, dont une carte dense 60×40, le mode automatique/manuel, et le choix explicite présence/somme. Les deux backends utilisent `lod.js`. PixiJS 8.23.0 est chargé par CDN dans la démo standard; la version offline reste Canvas 2D. La V5.4 a été validée par l'utilisateur sur Chromebook avec PixiJS et disponibilité WebGL accélérée. La V5.5 n'a été exécutée ici qu'en Canvas 2D; elle doit faire l'objet d'une nouvelle validation PixiJS.
- Tests : `node test.cjs`, `node test-camera.cjs`, `node test-lod.cjs`, `python test-browser-lod.py`. Les assertions de régression de `test-browser.py` ont atteint leur message de succès, mais la fermeture du processus Chromium a nécessité une interruption. Sur la scène dense 2400 cases, les commandes de rendu sont 5883 / 3949 / 3390 / 3051 aux niveaux 0/1/2/3 (labels demandés; certains sont ensuite masqués). Il ne s'agit pas de mesures FPS ou GPU. Les fonds et les raccords restent rendus par case; le culling, les chunks de rendu et les benchmarks sont réservés à V5.6. Limite héritée : 100×100.

## V5.6 — teintes et index spatial

`surfaceTint: 'blend' | 'segments' | 'off'` (défaut blend), `tintOpacity: 0..1` (défaut 0.58). Le mélange est une moyenne RGB non pondérée des couleurs des catégories présentes, appliquée en transparence au sol. Le mode segments présente chaque catégorie dans une bande de largeur égale. La quantité n'influence pas la teinte : aucune hypothèse de comparabilité, d'additivité ou de dangerosité. Les teintes sont conservées à tous les LOD, y compris sans colonnes individuelles. Aucun changement de données. Le catalogue compte 1695 textures distinctes.

`culling: true` par défaut. `spatial.js` indexe les commandes par cellules spatiales de 256 pixels monde, en tenant compte de leur encombrement complet. Les commandes visibles conservent leur ordre global. PixiJS construit les objets visibles à la demande et réutilise les objets restant à l'écran ; les textures de l'atlas sont mutualisées. La démo Canvas met en cache au plus 256 variantes de teinte. Les plans LOD sont toujours mémorisés comme dans V5.5. Le picking inverse isométrique utilise un index des cases. `renderer.setCulling(false)` désactive le filtrage ; `renderer.getPerformance()` expose temps de compilation, mise à jour CPU, nombre de commandes et objets visibles, backend. Les mesures ne sont pas des temps GPU.

Le benchmark intégré compare 36 mises à jour successives à LOD 0 sur un trajet identique, avec/sans culling. Les FPS correspondent à la cadence requestAnimationFrame observée durant ce trajet ; ils dépendent du navigateur, du rafraîchissement et de sa charge. Les tests de 2 400, 10 000 et 40 000 cases sont disponibles, commencer par le plus petit. Export JSON. Le plafond de 40 000 cases évite les allocations excessives : le plan reste compilé intégralement, il n'y a pas de streaming des données ni de recalcul local lors de setScene. Aucun objectif de FPS garanti. Les cartes de 250 000 et 1 million de cases restent hors périmètre à ce stade. Validation locale PixiJS nécessaire.

Tests : `node test.cjs`, `node test-camera.cjs`, `node test-lod.cjs`, `node test-spatial.cjs`. `python test-browser-v56.py` (Playwright et Chromium) pour la démo hors ligne.

## V5.7 — Nappes et pictogrammes

`pollutionStyle: 'zones'` (défaut) remplace les colonnes par cinq signatures graphiques : emballages, huile irisée, flaque métallique, bidon renversé et écume. Ces symboles sont des conventions visuelles, pas une identification chimique ou une morphologie réelle.

```js
renderer.setScene(scene, {pollutionStyle:'zones', tintOpacity:0.82, lod:'auto', labels:false});
```

Les masques raster du champ local sont précalculés dans l'atlas (quatre niveaux de zoom × 31 configurations de voisinage cardinal). Le rayon visuel augmente légèrement en dézoomant, sans modifier les coordonnées, les quantités, ni les catégories des cellules. Aucun halo dans les trous ou hors de la carte. Superposition alpha par catégorie. La coloration est basée sur la présence, pas sur la quantité; la valeur exacte est disponible au survol, ou via `labels:true`. Les pictogrammes sont regroupés par catégorie sur un membre effectivement contaminé de chaque groupe LOD. Le regroupement `presence` reste par défaut; `sum` est opt-in. Les anciennes colonnes sont disponibles avec `pollutionStyle:'stacks'`. `surfaceTint:'off'` coupe les nappes mais conserve les objets; blend/segments s'appliquent uniquement aux colonnes. Limite 40 000 cases inchangée. Aucun modèle de diffusion ou traitement métier. Pas de shader personnalisé ni Marching Squares à ce stade.

Tests : `node test-zones.cjs`, `node test.cjs`, `node test-lod.cjs`, `node test-camera.cjs`, `node test-spatial.cjs`, `python test-browser-v57.py`. Tests Chromium Canvas 2D réussis; PixiJS réel reste à vérifier dans le navigateur cible.

## V5.9 — direction artistique

Options de présentation supplémentaires (aucune règle métier) :

```js
renderer.setScene(scene, {
  pollutionStyle: 'zones',
  ambientEffects: true,
  organicEdges: true,
  hoverHighlight: true,
  lodTransitionMs: 180,
  tintOpacity: .82,
  tintReferences: { metaux: 8, pfas: 12 },
  tintFloor: .25
});
```

Les références sont des paramètres visuels explicites : à la référence et au-delà, l'opacité maximale est atteinte. Pour les valeurs positives inférieures, interpolation linéaire entre `tintFloor * tintOpacity` et `tintOpacity`. Le masque de chaque quadrant utilise la plus forte valeur parmi ses sources voisines, sans somme ni changement des données. Les catégories sans référence conservent une opacité uniforme. Ces références ne sont pas des seuils environnementaux. Les variantes de contour restent confinées aux tuiles existantes. `organicEdges` est facultatif. `ambientEffects` active trois superpositions graphiques animées (hydrocarbures, métaux, PFAS), limitées à environ 15 actualisations/s en l'absence de fondu. Le fondu superpose temporairement l'ancien plan au nouveau ; il ne modifie ni caméra ni sélection. `lodTransitionMs: 0` le désactive. Les effets ambiants et le fondu respectent `prefers-reduced-motion` au moment de la compilation. `hoverHighlight: false` désactive le contour de survol. Les options d'animation et de contour sont désactivées par défaut dans la bibliothèque pour préserver les rendus antérieurs, mais activées dans le laboratoire. Le laboratoire utilise une référence commune de 8 à titre d'exemple.

Tests : `node test-effects.cjs` et tests antérieurs. Le test Chromium Canvas 2D a réussi avant l'ajout final des variantes de contours ; la relance finale a expiré. Les références atlas des variantes ont été contrôlées dans les quatre LOD avec Node. PixiJS reste à revalider sur le navigateur utilisateur. Aucun benchmark GPU nouveau. Les aperçus inclus ont été capturés avant les dernières variantes de contours.
