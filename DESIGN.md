# DESIGN.md — Portfolio v4

Direction: **one camera move down through the stack**. The home page opens on
pictures of the real work joined into a single flight: code in VS Code, the pipeline
that ships it (delivery), a live diagram of a request (data), SkillDeck in five layers
and a developer's desk (code). The camera then enters the monitor, which becomes a
working editor for browsing the projects. The rest of the site is calm and
typographic. The flight is the one bold thing; everything around it stays quiet.
No fake telemetry, no skill bars.

Tokens live in `src/styles/global.css` as CSS variables. Pages use the names,
never raw values.

## Colour

The theme follows the
system and can be toggled.

| Token | Light | Dark | Role |
|---|---|---|---|
| `--bg` | `#EEF3F9` | `#0D1730` | Page background |
| `--surface` | `#FFFFFF` | `#152243` | Cards, image frames, diagram cells |
| `--ink` | `#12203A` | `#E9F0FB` | Headings and body text |
| `--muted` | `#4A5A76` | `#A3B3D0` | Secondary text, metadata |
| `--line` | `#CFDAEA` | `#2A3A60` | Hairline rules and borders |
| `--accent` | `#B2410C` | `#FFB066` | Links, primary button |
| `--accent-ink` | `#FFFFFF` | `#1D1206` | Text on the accent colour |
| `--tint` | `#E0E9F4` | `#1B2A4E` | Chips, hover rows, quiet fills |

One accent only. Ink, muted and accent pass 4.5:1 on `--bg`, `--surface` and
`--tint` in both themes.

The flight and the photo headers are always night, in both themes. They set their own
light text and amber accent (`.journey` in `Journey.astro`, `.photo-head` in
`PhotoHead.astro`). `--flake` colours the snow on inner pages.

The editor is dark in both themes, so the camera can fly into it: `--ide-bg`,
`--ide-deep`, `--ide-line`, `--ide-text`, `--ide-soft`, `--ide-dim`. The painted
screen in `src/scene/editor-screen.ts` repeats these values; change both together.

## Typography

| Family | Use |
|---|---|
| Funnel Display (variable, 650) | `--display`: h1, h2, project titles |
| Geist (variable) | `--sans`: body, UI, h3, labels, table heads |
| Geist Mono (variable) | `--mono`: file names, the terminal, stack lists |

Display type is set tight (-0.03em). Scale: 14 (small) · 15 (label) · 17 (body, 1.65) ·
20 (lead, 1.55) · 24 (h3) · 40 (h2, 1.1) · clamp(42–80) (h1, 1.0). Labels are sentence
case; no tracked-out capitals. Body lines are capped at about 68 characters
(`--measure: 40rem`).

## Spacing and layout

4px base scale: 4, 8, 12, 16, 24, 32, 48, 72, 112. Sections are separated by
112px (72px on mobile) and a hairline. Content width 1120px, 24px gutters.
Inner pages use a two-column grid (`.dossier`): a narrow label column and a wide
content column. It collapses to one column at 960px. The header is `--header`
(64px) tall.

## Breakpoints

Three layouts. Every page and component follows them; don't add others.

| Layout | Width | What changes |
|---|---|---|
| Desktop | > 960px | Two-column sections (label left, content right); project rows with the thumbnail on the right; captions beside the photo, with pins; the editor docks inside the pinned stage |
| Tablet | 641–960px | Sections stack with the label above; project rows keep a 220px thumbnail; captions at the bottom of the photo with the diagram above them, no pins; the editor follows the flight as a normal section |
| Phone | ≤ 640px | Single column; nav moves behind a Menu button; thumbnails sit above the text; buttons fill the row; flow diagrams run top to bottom; 20px side padding |

On the home page, diagrams scale to the room the text leaves and never cover it. Two height
rules help: at 760px tall or less the text gets smaller, and a phone on its side (520px or
less) puts text and diagram next to each other.

## Shape and depth

Radius: 4px (chips, buttons) and 10px (image frames, cards). Depth comes from
hairlines and the surface colour. Only project screenshots have a shadow, in the light
theme.

## The flight

`src/scene/flight.ts` draws it with WebGL2 and no library. `Journey.astro` holds the
scroll timeline, the captions and the pins.

- Pictures are not frozen: code is
  typed on the desk monitor.
- Between stops the camera pushes into one picture and arrives in the next. Snow
  falls in front and parts around the pointer.
- The two diagrams run on real choices, not decoration. `DataFlow.astro` sends a read or a
  write through the stores and logs each command; `Platform.astro` passes one tenant's
  request down the layers. Each plays once on arrival, then waits for the visitor.
- Pins mark places in a photo (`pins`, from 0 to 1 across and down). A tool pin opens
  that tool in the editor. Pins that would meet the text, header or edges are left out.
- The page opens on a still picture with light CSS snow. The flight starts on the
  visitor's first touch, scroll, mouse move or key press.
- It lowers its own resolution on slow machines, draws less on phones while the camera
  rests, and stops when it is off screen or covered. Without a graphics chip the
  captions become normal sections.
- To swap a picture, replace both sizes in `public/photos/` and check its framing in
  `SHOTS`, its pins, and for the desk the corners in `MONITOR`.

## The editor

`src/components/Ide.astro`. It has to be useful, not a costume: files open projects,
the Stack view shows where each tool was used (worked out from the project data in
`src/data/uses.ts`), and the terminal takes real commands. Project text is set as
text, not dressed up as code. Its heading, "Projects and stack", is there for screen
readers only (`.unseen`).

## Components

- **Buttons**: primary (accent fill), secondary (hairline border), quiet (text only).
  Focus shows a 2px accent outline, offset 2px.
- **Links**: accent colour, underline on hover; in prose, always underlined.
- **Project row**: title, one-line summary, stack, thumbnail. The whole row is the
  link; hover tints the row.
- **Chips**: 12px on `--tint`, used for stack and module names only.
- **Flow**: a project's steps in order, with a packet travelling between them.
- **Header**: name on the left, four links, snow and theme buttons on the right. On
  the home page it floats over the photos and turns solid once they are behind it.
- **Footer**: always night, on every page: contact, three groups of links, and the name
  across the full width. Snow settles on the letters and the pointer brushes it off. It
  replaces separate contact sections, so pages don't end with one of their own.

## Imagery and icons

Every large picture shows technology: a real screenshot of an editor with real code, tool
logos, or a dark photo of hardware. Never show private code, passwords or personal
details in a screenshot. No scenery, illustrations or low-poly 3D. Projects show real
product screens with made-up data, set in one frame style: night blue, a glow in the
project's colour, plain window or phone frames. A project whose screens can't be shown
gets a 3D diagram of its parts in the same style, never an invented dashboard. No emoji. Interface icons are 1.6px line drawings, inlined as
SVG. Tools use brand marks from Simple Icons, in a muted colour that turns to the brand
colour on hover where that is readable. Photo sources are listed in the README.

## Motion

- **The flight** is scroll-driven (GSAP ScrollTrigger): hold at a stop, travel, hold.
- **Page changes** cross-fade with view transitions. A project's image travels from
  the list to its page when both share a `view-transition-name`.
- **Snow** is only snow: round flakes with feathered edges, no icons or symbols in it. Far
  flakes are small and clear, near ones are large, blurred and faint, and one slow wind
  moves them all. Inner pages have a lighter version behind the content.
- Hover and focus changes take 150–200ms. No fade-up on every section.

The snowflake button stops falling snow and the flow diagrams, and the choice is
remembered. With `prefers-reduced-motion` there is no pinned flight, no snowfall and
no page transitions: each caption is a normal section over its own photo.
