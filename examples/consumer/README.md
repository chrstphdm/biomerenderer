# Consommateur Vite indépendant

Ce projet installe le tarball npm, pas les sources du prototype. Il importe l'API publiée et PixiJS 8.23.0 par npm, sans global/CDN.

Depuis la racine :

```bash
npm install
npm run test:consumer
npm --prefix examples/consumer run dev
```

Ouvrir l'URL locale donnée par Vite dans Chrome. Vérifier que le statut indique PixiJS, que la carte est visible, que les clics exposent les champs layers/objects avec les valeurs exactes, que les LOD forcés 0–3, le zoom et fit fonctionnent, que les données restent inchangées. Destroy doit enlever le canvas, puis Create renderer doit recréer une seule instance. Examiner la console, les événements clavier et le mode reduced motion. Le test de compilation CI ne réalise pas ces vérifications GPU. Aucun exemple n'est publié publiquement.

## Catalogue V6.1

Le second canvas utilise des identifiants counter/table, sauce/dough et ingredient, avec l'atlas de référence. Les deux couches partagent un sprite mais conservent leurs teintes et quantités distinctes. Filtrer sauce/dough, cliquer la case (1,1) et vérifier que les deux valeurs restent visibles dans les données. Détruire le second canvas sans affecter le premier, puis le recréer. Ce n'est pas un nouveau catalogue d'illustrations culinaires.

V6.1.1 : le deuxième canvas charge une page PNG originale (carotte et pot de sauce) via kitchen-pack.ts. Vérifier les vrais sprites, les ancrages, l'isolation, le zoom et la destruction d'une instance sans affecter l'autre.

V6.2 : zoomer/déplacer la première carte, changer LOD, cliquer Toggle cell (3,2) plusieurs fois. Les valeurs 8/2 changent sur cette case sans mouvement de caméra, vérifier le clic et les compteurs reused/created/discarded. Le deuxième canvas reste indépendant. Observer la console et le cycle destroy/recreate.
