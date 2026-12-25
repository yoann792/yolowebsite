# yoann.co

Site personnel, construit avec [Astro](https://astro.build) et publié sur https://www.yoann.co.

- `src/pages` : une page par fichier
- `src/sections.ts` : les icônes du bureau, une par page
- `src/layouts` : le gabarit HTML commun
- `src/components` : les blocs réutilisables
- `src/desktop` : les fenêtres du bureau (ouvrir, déplacer, redimensionner, empiler). Chaque section s’ouvre dans son cadre, la page ne change jamais dessous
- `src/game` : le mini jeu d'arcade de la page d'accueil (règles, dessin, sons)
- `src/wrapped` : les versions animées des reports. `engine.ts` est commun (scènes au scroll, plein écran), chaque année a son dossier pour son univers
- `src/winamp` : le lecteur Winamp de « My music ». `playlists.ts` liste les playlists mensuelles, `skins.ts` les skins, `spotify.ts` pilote le lecteur de Spotify, `window.ts` le place sur le bureau
- `src/styles` : le CSS global
- `public` : les fichiers servis tels quels

```sh
npm install
npm run dev
```

Chaque push sur `main` publie le site.
