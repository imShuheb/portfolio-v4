// The pictures shown when a page is shared (1200x630). Projects use their cover instead.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { projects } from "../../src/data/projects.ts";
import { covers } from "./covers.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const file = (path) => {
  if (!existsSync(join(root, path))) throw new Error(`Missing ${path}`);
  return pathToFileURL(join(root, path)).href;
};
const font = (name) => file(`node_modules/@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`);

// One soft snow for all of them, the same every time.
const snow = Array.from({ length: 34 }, (_, i) => {
  const [x, y, near] = [12.9898, 78.233, 37.719].map((n) => Math.abs((Math.sin((i + 1) * n) * 43758.5453) % 1));
  const size = 3 + near ** 3 * 12;
  return `<i style="left:${x * 1200}px;top:${y * 630}px;width:${size}px;height:${size}px;opacity:${0.8 - near * 0.45}"></i>`;
}).join("");

const page = (body, css) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:F;src:url(${font("funnel-display")});font-weight:300 800}
@font-face{font-family:G;src:url(${font("geist")});font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{position:relative;width:1200px;height:630px;overflow:hidden;background:#0a1328;color:#fff;font-family:G}
h1{font:650 92px/1.02 F;letter-spacing:-.03em;text-wrap:balance}
p{margin-top:24px;font-size:28px;line-height:1.35;color:#dbe6fb}
i{position:absolute;border-radius:50%;background:radial-gradient(#fff,rgb(255 255 255/.55) 40%,transparent 70%)}
${css}</style>${body}`;

/** Words over one of the large photos. */
const photo = (name, focus, title, line) =>
  page(
    `<img src="${file(`public/photos/${name}.webp`)}"><div class="dusk"></div>${snow}<div class="words"><h1>${title}</h1><p>${line}</p></div>`,
    `img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:${focus}}
.dusk{position:absolute;inset:0;background:linear-gradient(90deg,rgb(6 12 30/.92),rgb(6 12 30/.6) 48%,transparent 82%),linear-gradient(0deg,rgb(6 12 30/.7),transparent 60%)}
.words{position:absolute;left:64px;bottom:58px;width:720px}`,
  );

const [open, ...closed] = [projects.find((p) => p.slug === "private-storage"), ...projects.filter((p) => p.slug !== "private-storage")];
const spine = (p) => `<div class="spine" style="--glow:${covers[p.slug].glow}">${p.title}</div>`;
const shelf = page(
  `${snow}<div class="words"><h1>Things I've built</h1><p>Projects and case studies by Mohammed Shuheb</p></div>
<div class="row">${closed.slice(0, 3).map(spine).join("")}<img src="${file(`public/shots/covers/${open.slug}.webp`)}">${closed.slice(3).map(spine).join("")}</div><div class="plank"></div>`,
  `.words{position:absolute;left:64px;top:46px}h1{font-size:76px}p{margin-top:12px}
.row{position:absolute;left:64px;right:64px;bottom:42px;height:330px;display:flex;gap:4px;justify-content:space-between}
.row img{height:100%;width:619px;border-radius:0 3px 3px 0}
.spine{flex:1;writing-mode:vertical-rl;display:flex;align-items:center;padding-top:24px;font:600 23px/1 F;white-space:nowrap;background:linear-gradient(90deg,rgb(255 255 255/.13),transparent 14% 82%,rgb(0 0 0/.22)),linear-gradient(color-mix(in srgb,var(--glow) 82%,#0a1430),color-mix(in srgb,var(--glow) 34%,#0a1430))}
.plank{position:absolute;left:0;right:0;bottom:28px;height:14px;background:#34487a;box-shadow:0 14px 26px #050c22}`,
);

/** Where each picture is saved in public/, and what it shows. */
export const shares = {
  "share-home": ["og.jpg", photo("hero", "70% 50%", "I build SaaS products end to end", "Mohammed Shuheb, full stack developer in Bengaluru")],
  "share-skilldeck": ["share/skilldeck.jpg", photo("stack", "60% 50%", "SkillDeck", "A multi-tenant SaaS case study by Mohammed Shuheb")],
  "share-about": ["share/about.jpg", photo("code", "80% 30%", "About Mohammed Shuheb", "Full stack developer in Bengaluru, India")],
  "share-projects": ["share/projects.jpg", shelf],
};
