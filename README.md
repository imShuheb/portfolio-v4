# Portfolio v4

Personal site of Mohammed Shuheb, full stack developer in Bengaluru.
Live at [imshuheb.in](https://imshuheb.in).

Built with [Astro](https://astro.build). Static output, no client framework, no CSS framework. The opening flight on the home page is drawn with plain WebGL2 and driven by scroll with [GSAP](https://gsap.com).

## Documentation

- [How it works](docs/HOW-IT-WORKS.md): the technology, every animation and how the pictures are made
- [Search and link previews](docs/SEO.md): titles, descriptions, structured data and the sitemap
- [Design](DESIGN.md): colours, type, spacing and components

## Run it

Requires Node.js 22.23 or later.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve the build locally
npm run sync      # copy the content to portfolio v1, v2 and v3
npm run pictures  # draw the covers and scenes again (needs Chrome)
```

## Edit content

Content lives in these files. Pages read from them, so most changes never touch a page.

| File | What it holds |
|---|---|
| `src/data/site.ts` | Name, contact links, résumé path, experience, toolbox |
| `src/data/projects.ts` | Every project and its case study |
| `src/data/seo.ts` | Title and description of every page |

The older portfolios (v1, v2, v3) show the same content. After a change, run `npm run sync`: it writes `content.json`, the project pictures and the résumé into `../portfolio`, `../portfolio-v2` and `../portfolio-v3/portfolio-v3`. Then commit and push each one.

To add a project, follow [these steps](docs/HOW-IT-WORKS.md#add-a-project).

## Structure

```
src/
  data/
    site.ts, projects.ts           the content
    uses.ts                        works out which projects use which tool
    icons.ts                       brand icons
    seo.ts                         page titles, descriptions and structured data
  scene/
    flight.ts                      the opening flight: renderer, camera, loop (WebGL2)
    world.ts                       the 3D world: objects, camera path, lamps, places for pins
    shaders.ts                     light, materials, shadows, depth of field, snow
    editor-screen.ts               the code on the monitor and the big screen
  layouts/Base.astro               page shell, header, footer, theme and snow buttons
  components/
    Journey.astro                  the opening flight: scroll timeline, captions, tool pins
    DataFlow.astro                 live diagram: cache, database, queue, worker
    Platform.astro                 SkillDeck as five 3D layers
    Footer.astro                   contact, links and the name that collects snow
    Shelf.astro                    the projects as boxes on a 3D shelf
    Ide.astro                      working editor: projects, stack, terminal
    Flow.astro                     data flow of a project; each step explains itself
    Lightbox.astro                 project screens, large
    PhotoHead.astro                picture header on the SkillDeck and About pages
    Toolbox.astro                  tools and the projects that use them
    Thumb.astro
  pages/                           home, SkillDeck, projects, about, 404, sitemap, share pictures
  styles/global.css                design tokens and shared styles
public/
  shots/                           project covers and screens
  photos/                          large pictures for both themes, 2560px and 1280px wide
  og.jpg, share/                   preview images for shared links
  robots.txt, favicon.svg, favicon.ico, favicon-96.png, apple-touch-icon.png
  Mohammed_Shuheb.pdf              résumé
scripts/
  sync.mjs                         copies the content to the older portfolios
  pictures/                        draws the covers and scenes
```

The home page works without JavaScript or WebGL, and with reduced motion turned on: the captions and the project list become ordinary sections.

## Design

Colours, type, spacing and components are documented in [DESIGN.md](DESIGN.md) and defined as CSS variables in `src/styles/global.css`. Light and dark themes follow the system setting and can be toggled.

## Picture credits

The opening flight is drawn by this site's own code and uses no pictures.
The B-Hero map is © OpenStreetMap contributors, © OpenMapTiles, OpenFreeMap. The photos inside the Private Storage screens are from Unsplash, through picsum.photos.

The editor pictures are VS Code showing [Private Storage](https://github.com/imShuheb/private-cloud).
Logos are from [Simple Icons](https://simpleicons.org) and belong to their owners.

## Deploy

Any static host works. Build command `npm run build`, output directory `dist`.
