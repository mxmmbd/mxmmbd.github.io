# mxmmbd.github.io

Portfolio of Maxime M. Plain static HTML, CSS and JavaScript: no framework, no build step.

Preview locally: `python3 -m http.server 8000`, then open http://localhost:8000

## Add a project
1. Copy a `.card` in `projects.html`, `research.html` or `experience.html` and give it a unique `id` and a `data-place` (`sc`, `ny`, `zh`, `rk` or `ch`) for the background globe. Update the count above the page title.
2. Put its media in `assets/<section>/<slug>/`. Use `data-src` (not `src`) on iframes and `preload="none"` on videos, so they load only when needed.
3. Add an entry to `entries` in `assets/js/data.js`, with its place `group` and `href` (`page.html?open=id#id`). The map counts it automatically.
4. To feature it on the home page, edit `selected` in `assets/js/data.js` (five rows) and the matching lists in `index.html`.

## Switch versions
On `<hybrid-teleoperation>` in `index.html`: `hero="story"` or `hero="still"`, and `globe="beside"` or `globe="end"`.

## Page transition
`assets/js/transition.js` dissolves the page into pixels when a link opens another page of the site. It skips cards, anchors, new tabs, external links and reduced motion. Remove its `<script>` tag from a page to turn it off there.

## Campus view
Pressing a school under Education opens its row and plays its campus in the globe column. `assets/js/campus-globe.js` draws the city and campus, `assets/js/campus-globe-data.js` holds the buildings (generated, do not edit by hand), and `assets/js/globe.js` decides when it plays. The two files load after the page is idle, and not on phones, which have no globe column. On `experience.html`, opening a card with `data-school` plays the same campus faintly in the background globe (`assets/js/globe-bg.js`).

## Credits
Buildings and tracks: © OpenStreetMap contributors (ODbL). Terrain: Mapzen Terrarium tiles.
Coastlines: Natural Earth (public domain). Fonts: Inter Tight and IBM Plex Mono (SIL Open Font License). Animation engine: Hybrid 02.

## After changing a script or stylesheet
Raise the `?v=` number on its links (all `.html` files, plus `globe.js` and `globe-bg.js` for the campus files), so browsers do not keep an old copy.
