# yoann.co

Site personnel, construit avec [Astro](https://astro.build) et publié sur https://www.yoann.co.

- `src/pages` : une page par fichier
- `src/sections.ts` : les icônes du bureau, une par page
- `src/layouts` : le gabarit HTML commun
- `src/components` : les blocs réutilisables
- `src/desktop` : les fenêtres du bureau (ouvrir, déplacer, redimensionner, empiler). Chaque section s’ouvre dans son cadre, la page ne change jamais dessous
- `src/components/SnowballAd.astro` : la fausse pop-up des années 2000 vers Snowball. Fermée, elle devient une icône ; l’adresse est dans `src/sections.ts`
- `src/game` : le mini jeu d'entrée de la page d'accueil (`engine.ts` les règles, `art.ts` et `render.ts` le dessin, `camera.ts` la console, `sound.ts` les sons)
- `src/fight` : le jeu de combat « Yoann vs Yoann ». `roster.ts` les combattants et ce que valent leurs chiffres (lus dans `src/monitor/data.ts`), `rules.ts` les règles, `brain.ts` l’ordinateur, `body.ts`, `heads.ts` et `wear.ts` le dessin des combattants, `stages.ts` les décors, `render.ts` l’écran, `sound.ts` les sons
- `src/wrapped` : les versions animées des reports. `engine.ts` est commun (scènes au scroll, plein écran), chaque année a son dossier pour son univers
- `src/monitor` : le moniteur d’activité. `data.ts` contient tous les chiffres suivis d’un report à l’autre (un nouveau report ajoute une valeur par ligne), `scope.ts` dessine l’écran
- `src/trash` : la Corbeille. `items.ts` liste ce qu'on y trouve, avec ses sources, `pile.ts` fait tomber et rouler le tas
- `src/reviews` : les avis à une étoile. `reviews.ts` contient tous les textes ; les réponses du propriétaire sont des phrases exactes des reports
- `src/winamp` : le lecteur Winamp de « My music ». `playlists.ts` liste les playlists mensuelles, `skins.ts` les skins, `spotify.ts` pilote le lecteur de Spotify, `window.ts` le place sur le bureau
- `src/styles` : le CSS global
- `src/assets/cursors` : les curseurs de souris fin des années 90, branchés dans `src/styles/global.css` (variables `--cursor-…`)
- `public/snowball-2026` : « Les coulisses de Snowball, édition 2026 », la rétrospective animée de Snowball, servie telle quelle sur `/snowball-2026/`. Page autonome en HTML, CSS et JS, ouverte dans un nouvel onglet depuis le dossier « Snowball Wrapped » (`src/pages/snowball-wrapped.astro`) ; PolySans est chargée depuis media.snowball.xyz
- `public/every-run` : « Every run since 2013 », les courses de 13 ans dessinées à partir de leurs traces GPS, servie telle quelle sur `/every-run/`. `data.js` ne contient que des traces déjà coupées autour des lieux de départ et d’arrivée, avec le mois et l’année : ne jamais ajouter l’export Runkeeper ou des traces brutes dans ce dépôt public
- `public` : les fichiers servis tels quels. `share.png` est l’image d’aperçu des liens partagés, ses textes sont dans `src/layouts/Base.astro`

```sh
npm install
npm run dev
```

Chaque push sur `main` publie le site.
