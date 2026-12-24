# Portfolio v4

Personal site of Mohammed Shuheb, full stack developer in Bengaluru.
Live at [imshuheb.in](https://imshuheb.in).

Built with [Astro](https://astro.build). Static output, no client framework, no CSS framework. The opening flight on the home page is drawn with plain WebGL2 and driven by scroll with [GSAP](https://gsap.com).

## Run it

Requires Node.js 22.23 or later.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve the build locally
```

## Edit content

All content lives in two files. Pages read from them, so most changes never touch a page.

| File | What it holds |
|---|---|
| `src/data/site.ts` | Name, contact links, résumé path, experience, toolbox |
| `src/data/projects.ts` | Every project and its case study |

The older portfolios (v1, v2, v3) show the same content. After a change, run `npm run sync`: it writes `content.json`, the project pictures and the résumé into `../portfolio`, `../portfolio-v2` and `../portfolio-v3/portfolio-v3`. Then commit and push each one.

To add a project, add an object to `projects` in `src/data/projects.ts`. Its page at `/projects/<slug>` is generated automatically. Its cover goes in `public/shots/covers/` as `<slug>.webp` (1800x960) and `<slug>-900.webp` (900x480), and its screens in `public/shots/<slug>/`. Fill screens with made-up data.

## Structure

```
src/
  data/
    site.ts, projects.ts           the content
    uses.ts                        works out which projects use which tool
    icons.ts                       brand icons
  scene/
    flight.ts                      the opening flight: five pictures, soft snow, transitions (WebGL2)
    editor-screen.ts               the code on the desk monitor
  layouts/Base.astro               page shell, header, footer, theme and snow buttons
  components/
    Journey.astro                  the opening flight: scroll timeline, captions, tool pins
    DataFlow.astro                 live diagram: cache, database, queue, worker
    Platform.astro                 SkillDeck as five 3D layers
    Footer.astro                   contact, links and the name that collects snow
    Ide.astro                      working editor: projects, stack, terminal
    Flow.astro                     animated data flow diagram
    PhotoHead.astro                picture header on the SkillDeck and About pages
    Thumb.astro, Toolbox.astro
  pages/                           home, SkillDeck, projects, about, 404
  styles/global.css                design tokens and shared styles
public/
  shots/                           project covers and screens
  photos/                          large pictures, 2560px and 1280px wide
  og.jpg                           preview image for shared links
  Mohammed_Shuheb.pdf              résumé
```

The home page works without JavaScript or WebGL, and with reduced motion turned on: the captions and the project list become ordinary sections.

## Design

Colours, type, spacing and components are documented in [DESIGN.md](DESIGN.md) and defined as CSS variables in `src/styles/global.css`. Light and dark themes follow the system setting and can be toggled.

## Picture credits

The desk photo is from [Unsplash](https://unsplash.com/photos/OVbeSXRk_9E) and
[free to use](https://unsplash.com/license) (screen replaced).
The B-Hero map is © OpenStreetMap contributors, © OpenMapTiles, OpenFreeMap. The photos inside the Private Storage screens are from Unsplash, through picsum.photos.

The editor pictures are VS Code showing [Private Storage](https://github.com/imShuheb/private-cloud).
Logos are from [Simple Icons](https://simpleicons.org) and belong to their owners.

## Deploy

Any static host works. Build command `npm run build`, output directory `dist`.
