# Yandis' Ulwazi Foundation — Website (MVP)

Static, single-page site. No build step: plain HTML, CSS and JavaScript.
Animation libraries (GSAP, ScrollTrigger, Lenis) and fonts load from public CDNs.

## Structure
- `index.html` — page markup and content
- `styles.css` — all styling, incl. mobile/tablet/landscape refinements
- `main.js` — animations and interactions
- `assets/` — optimised photos and logo files

## Run locally
Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8000

## Deploy on Render
`render.yaml` defines a static site that publishes the repo root.
In Render: **New → Blueprint** and pick this repo, or **New → Static Site** with
build command `echo "No build step"` and publish directory `.`.

When you change `styles.css` or `main.js`, bump the `?v=` number on their tags in
`index.html` so browsers fetch the new version.
