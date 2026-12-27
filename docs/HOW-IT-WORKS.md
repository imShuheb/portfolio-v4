# How this site is made

A tour of the technology, the animations and the pictures, with the file to open for each.
For colours, type and spacing see [DESIGN.md](../DESIGN.md). For titles, sitemap and search see [SEO.md](SEO.md).

## Technology

| What | Used for | Why |
|---|---|---|
| [Astro 7](https://astro.build) | Building the pages | Everything is plain HTML before it reaches the visitor. Scripts load only where a page needs them |
| TypeScript | Content, scripts, the flight | Mistakes in the content stop the build |
| Plain CSS | All styling | Variables in `src/styles/global.css`, and each component keeps its own styles. No CSS framework |
| [GSAP](https://gsap.com) with ScrollTrigger | Scroll timeline and the two diagrams | Ties one long timeline to the scroll position |
| WebGL2, no library | The opening flight and its snow | A 3D library would be many times larger than the 5 KB this takes |
| Canvas 2D | Snow on other pages, footer snow, the code on the desk monitor | Enough for a few dozen flakes |
| [Simple Icons](https://simpleicons.org) | Tool logos | Copied into the HTML at build time, so there is nothing to download |
| [Fontsource](https://fontsource.org) | Funnel Display, Geist, Geist Mono | Fonts come from this site, not from Google |
| [sharp](https://sharp.pixelplumbing.com) | Share pictures and image files | Runs at build time only |
| Vercel | Hosting | A push to `main` goes live |

The scripts of the home page are about 57 KB compressed. Only about 8 KB run when the page opens. GSAP (44 KB) and the flight (5 KB) are fetched afterwards.

## The home page, step by step

`src/components/Journey.astro` holds the text and the scroll timeline. `src/scene/flight.ts` draws the pictures.

The section is seven and a half screens tall (`height: 760vh`, 680vh on small screens), and inside it one screen stays in place (`position: sticky`). As you scroll,
GSAP moves a single number, `state.stop`, from 0 to 5. Everything else follows that number.

### How it starts

1. The page opens as an ordinary picture (`.poster`) with the heading over it and a light CSS snow (`.drift`). No WebGL and no GSAP run yet.
2. About 1.5 seconds after loading, the browser fetches GSAP, ScrollTrigger and the flight, so they are at hand.
3. The first touch, scroll, mouse move or key press calls `begin()`. It sets up the scroll timeline, then the flight, which takes over from the poster and the CSS snow. A page opened part-way down, or with a `#` link, begins at once.
4. If there is no graphics chip to draw with, the flight is refused and the page changes to its normal sections.

| Stop | Picture | On top of it |
|---|---|---|
| 0 | `hero`, an editor | The heading |
| 1 | `delivery`, a Dockerfile and a pipeline | Tool pins |
| 2 | `data`, a dotted board | The live request diagram |
| 3 | `platform`, a lit floor | SkillDeck in five layers |
| 4 | `desk`, a developer's desk | Text only |
| 5 | Inside the desk monitor | The working editor |

The timeline holds at each stop, then travels to the next. `scrub: 0.9` lets the picture catch up with the scroll over
0.9 seconds, which is what makes it feel smooth. If scrolling ends between two stops, `settle()` finishes the trip in the
direction the visitor was going. Browsers without the `scrollend` event leave the camera where it is.

### The camera

- **Moving between pictures.** The camera zooms up to 3.4 times into a point of one picture (`into` in `SHOTS`) while the next fades in between 40% and 66% of the way.
- **Speed blur.** During the move the shader reads each picture six times along the line to the centre and averages them. A little random noise hides the steps.
- **Depth.** The lower part of a picture moves more with the pointer than the upper part, because it is nearer.
- **Entering the monitor.** The four corners of the view travel to the four corners of the screen in the photo (`MONITOR`). A 3x3 matrix (`squareToQuad`) turns any four corners into the right perspective.
- **The code on the monitor** is typed live on a hidden canvas (`src/scene/editor-screen.ts`) and placed on the screen in the photo. Its colours match the real editor, so arriving there looks seamless.

### The pins

Each pin has a place in the photo, from 0 to 1 across and down. `flight.project()` turns that into a place on the screen for every
frame, so the pins stay on the picture as the camera moves. Pins that would cover the text or touch an edge are hidden.
A click opens that tool in the editor.

## The snow

There are four kinds. All stop with the snowflake button, and none falls when the visitor's system asks for less motion.

| Where | File | Flakes (phone) | How |
|---|---|---|---|
| Home page, before the flight | `src/components/Journey.astro` | 22 | CSS only (`@keyframes fall`). Fades out when the flight is ready |
| Home page, in the flight | `src/scene/flight.ts` | 260 (120) | Points drawn by the graphics card. Each has a depth: sharp at one distance, larger, softer and fainter nearer and further away |
| Other pages | `src/layouts/Base.astro` | 30 (14) | One soft flake drawn once, then stamped at different sizes behind the content |
| Footer | `src/components/Footer.astro` | up to 55 | Falls and settles on the letters of the name |

One slow wind moves all flakes on a page together, each also sways by itself, and the pointer pushes them aside.

**To change the amount**, edit `flakes` in the file above, or `length: 22` in `Journey.astro`. For size, edit `mix(.018, .038, …)` in `flight.ts`, `size` in `Base.astro` or `r` in `Footer.astro`.

### How snow settles on the name

1. The name is drawn on a hidden canvas exactly where the page shows it.
2. Reading its pixels column by column gives the upper edge of every letter.
3. Each column gets a limit: deep on flat tops, almost nothing on steep sides, softened at the corners.
4. A flake that crosses the edge adds a small rounded heap there, up to the limit.
5. The pointer sweeps nearby snow away as small puffs that fall under gravity.

## The other animations

| Animation | File | How |
|---|---|---|
| Live request diagram | `src/components/DataFlow.astro` | GSAP moves a dot along SVG lines (`getPointAtLength`) and writes each command. The first read misses the cache, the second is answered from it. GSAP is loaded with the first request |
| SkillDeck in five layers | `src/components/Platform.astro` | Real HTML tilted with CSS 3D (`rotateX(56deg) rotateZ(-24deg)`). Changing `--z` opens the stack at one layer. GSAP is loaded with the first request |
| The project shelf | `src/components/Shelf.astro` | CSS 3D boxes and a small script, no library. Scroll position picks the open box, and boxes swap by how much cover shows, so the row keeps its width. The pointer moves `perspective-origin`. It draws only while something moves |
| The editor | `src/components/Ide.astro` | Plain script: files, tabs, a Stack view and a terminal. Type `help` in it. Without JavaScript the files are ordinary links |
| Project data flow | `src/components/Flow.astro` | CSS: a dot hops between steps, each delayed a little more than the last. The text for each step is found in the project's `built` list, and the build stops if a step matches nothing |
| Project screens | `src/components/Lightbox.astro` | A `<dialog>`. The picture grows out of its place with a view transition |
| Toolbox | `src/components/Toolbox.astro` | Which tool belongs to which project comes from `src/data/uses.ts` |
| Request through SkillDeck | `src/pages/work/skilldeck.astro` | The `requests` list names the parts each one uses. A name that is not in a layer stops the build |
| Leaning pictures | `PhotoHead.astro`, `projects/[slug].astro` | The pointer sets a transform and a CSS transition smooths it |
| Line beside the jobs | `src/pages/index.astro` | CSS scroll timeline (`animation-timeline: view()`), no script |
| Theme change | `src/layouts/Base.astro`, `global.css` | A view transition: the new theme spreads from the button in a circle. It first waits (0.9 seconds at most) for the pictures of the new theme: `showPhoto()` for images, `setDay()` for the flight |
| Header on inner pages | `src/layouts/Base.astro` | Slides away on the way down, returns on the way up |
| Page changes | `src/styles/global.css` | CSS view transitions. A project's picture grows from the list into its page, because both share the name `project-<slug>` |

Browsers without scroll timelines or view transitions show the same content without that effect.

## Speed and safety nets

- The heading is ordinary HTML over an ordinary image, so it shows before any script runs. The flight waits for the visitor's first move.
- Styles travel inside each page (`inlineStylesheets` in `astro.config.mjs`), so the first paint needs no second request.
- The flight fetches only the picture on screen and its neighbours (`fetchNear`), and decodes them away from the main thread.
- Shaders compile in the background where the browser allows it, so the page still answers while they do.
- If drawing takes longer than 22 ms a frame, the flight lowers its own resolution, step by step.
- On phones it draws about half the frames while the camera rests, which saves battery.
- The footer reads its letters only when it is within 700px of the screen.
- Drawing stops when it is off screen, behind the editor or in a hidden tab.
- Without WebGL2, without JavaScript, or with less motion, `live` is not set on the page and the stops become normal sections, each over its own picture.
- If the flight fails to start, or there is no graphics chip (`failIfMajorPerformanceCaveat`), the page falls back to the same normal sections.
- Theme and snow choices are stored in the visitor's browser (`localStorage`). The site has no cookies and no tracking.

## The home page on phones

At 960px and below, each stop is a column: the diagram gets the space between the header and the text, and shrinks to fit it, so
the two can't overlap on any screen height. The rules are at the end of `Journey.astro`, `DataFlow.astro` and `Platform.astro`.

- **Short screens** (760px tall or less): smaller text, and the SkillDeck text drops its last sentence (`extra`). At 620px or less the request diagram also hides its command list.
- **Phone on its side** (520px tall or less): text on the left, diagram on the right.
- **Very narrow** (350px or less): the diagram's logos and the "Sent by" label are left out.

## The pictures

`npm run pictures` draws them again, or `npm run pictures apipulse hero` for only some. It needs Chrome.

| Picture | How it is made | Source |
|---|---|---|
| Project covers | A small web page with the app's screens in window or phone frames, photographed by Chrome | `scripts/pictures/covers.mjs` |
| ApiPulse and Counselling Platform covers | The same, with a tilted diagram of the real parts, because their screens are private | `scripts/pictures/covers.mjs` |
| `hero`, `delivery`, `code` | Real VS Code windows showing Private Storage, tilted with CSS 3D | `scripts/pictures/scenes.html` |
| `stack` | A wall of tool logos in CSS 3D | `scripts/pictures/make.mjs` |
| `data`, `platform` | Backgrounds drawn in SVG | `scripts/pictures/make.mjs` |
| `desk` | A photo from Unsplash. The code on its monitor is added live | Credit in the README |
| `desk-light` | A daylight desk rendered by a small path tracer. Takes about five minutes | `scripts/pictures/desk.html` |
| The other `-light` pictures | The same scenes on a light background, for the light theme | the same files |
| Project screens | Real screens of each app, filled with made-up data | `public/shots/<slug>/` |

Every picture is saved as WebP in two widths, and the browser picks one.

## Content

`src/data/site.ts` and `src/data/projects.ts` hold all text. Other parts are worked out from them:

- `uses.ts` finds which projects use which tool, for the Stack view and the pins.
- `seo.ts` holds page titles and descriptions.
- `/projects/<slug>`, its share picture and its sitemap entry are created for every project.
- `npm run sync` copies the content to portfolio v1, v2 and v3.

### Add a project

1. Add an object to `projects` in `src/data/projects.ts`.
2. Add its title and description to `src/data/seo.ts`. The build stops if you forget.
3. Put its screens in `public/shots/<slug>/`, with made-up data only.
4. Describe its cover in `scripts/pictures/covers.mjs`, then run `npm run pictures <slug>`.
5. Run `npm run build` to check, then `npm run sync`.

## Publish

```sh
npm run build        # must finish without errors
git push             # main goes live on Vercel
npm run sync         # after a content change, then commit and push v1, v2 and v3
```
