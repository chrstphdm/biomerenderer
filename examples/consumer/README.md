# Consommateur Vite indépendant

Ce projet installe le tarball npm, pas les sources du prototype. Il importe l'API publiée et PixiJS 8.23.0 par npm, sans global/CDN.

Depuis la racine :

```bash
npm install
npm run test:consumer
npm --prefix examples/consumer run dev
```

Ouvrir l'URL locale donnée par Vite dans Chrome. Vérifier que le statut indique PixiJS, que la carte est visible, que les clics exposent les champs layers/objects avec les valeurs exactes, que les LOD forcés 0–3, le zoom et fit fonctionnent, que les données restent inchangées. Destroy doit enlever le canvas, puis Create renderer doit recréer une seule instance. Examiner la console, les événements clavier et le mode reduced motion. Le test de compilation CI ne réalise pas ces vérifications GPU. Aucun exemple n'est publié publiquement.
