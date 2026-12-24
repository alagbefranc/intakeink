# Signing prototype

A design sketch to click through, not product code. Nothing is saved, sent or charged.

- `src/app.tsx`, `style.css`, `index.html`: the screens.
- `toys.js`, `toys.build.js`: draw the 3D objects in `img/` with three.js. They are ours, made from basic shapes.
- To rebuild: copy `button`, `segmented-control`, `text-field`, `decision-inbox` and `text-reveal` from https://github.com/flohoeller/affectui (MIT, commit 7d3bca6) into `src/`, install `react@19 react-dom@19 esbuild three`, put `index.html`, `style.css`, `img/` and the fonts in `site/`, then run `node build.js`.
- Fonts (SIL Open Font License, from the `@fontsource` packages): Poppins 500 and 700, Inter variable, Sacramento.
