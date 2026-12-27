// npm run pictures [name...]  Draws the site's own pictures again.
//   covers: any project slug     scenes: hero delivery code stack     backgrounds: data platform
//   the same for the light theme: hero-light delivery-light ... and desk-light (takes a few minutes)
//   link previews: share-home share-projects share-skilldeck share-about (draw these after the others)
// Covers and scenes are web pages photographed by Chrome; backgrounds are SVG. Without a name, draws all.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";
import * as icons from "simple-icons";
import { covers } from "./covers.mjs";
import { shares } from "./share.mjs";

const here = fileURLToPath(new URL(".", import.meta.url));
const shared = join(here, "../../public");
const temp = mkdtempSync(join(tmpdir(), "pictures-"));
const chrome = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((path) => path && existsSync(path));

/** Opens a page in Chrome without a window and returns a picture of it, at twice its size. */
function photograph(html, width, height, hash = "") {
  if (!chrome) throw new Error("Chrome was not found. Put its path in the CHROME variable.");
  const page = join(temp, "page.html"), out = join(temp, "page.png");
  writeFileSync(page, html.replaceAll("sources/", pathToFileURL(join(here, "sources/")).href));
  rmSync(out, { force: true });
  execFileSync(chrome, [
    "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", `--user-data-dir=${join(temp, "profile")}`,
    "--force-device-scale-factor=2", `--window-size=${width},${height}`, "--virtual-time-budget=4000",
    `--screenshot=${out}`, pathToFileURL(page).href + hash,
  ], { stdio: "ignore" });
  return readFileSync(out);
}
async function save(image, file, sizes) {
  for (const [width, end] of sizes) await sharp(image).resize(width).webp({ quality: 84, effort: 6, smartSubsample: true }).toFile(join(shared, `${file}${end}.webp`));
  console.log("drew", file);
}
const COVER = [[1800, ""], [900, "-900"]], PHOTO = [[2560, ""], [1280, "-1280"]];

/* ---------- project covers ---------- */
const src = (file) => (file.startsWith("shots/") ? pathToFileURL(join(shared, file)).href : file);
const LINE = {
  phone: "M7.5 2h9A1.5 1.5 0 0 1 18 3.5v17a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20.5v-17A1.5 1.5 0 0 1 7.5 2ZM10.5 18.8h3",
  gear: "M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
};
const tile = ([name, role, icon, colour, x, y, hot]) =>
  `<div class="tile ${hot ? "hot" : ""}" style="left:${x}px;top:${y}px;--c:${colour}"><svg viewBox="0 0 24 24" ${icon ? "" : 'class="line"'}><path d="${icon ? icons["si" + icon].path : role === "Mobile app" ? LINE.phone : LINE.gear}"/></svg><b>${name}</b><span>${role}</span></div>`;
const layer = (l) =>
  l.phone
    ? `<div class="phone" style="${l.at}"><img src="${src(l.phone)}"></div>`
    : `<div class="win ${l.dark ? "dark" : ""} ${l.bare ? "bare" : ""}" style="${l.at}">${l.bare ? "" : "<i><u></u><u></u><u></u></i>"}<img src="${src(l.win)}"></div>`;
function cover(c) {
  const body = c.tiles
    ? `<div class="plane"><svg class="wires" viewBox="0 0 1200 760"><path d="${c.wire}" class="glow"/><path d="${c.wire}"/></svg>${c.tiles.map(tile).join("")}</div>`
    : c.layers.map(layer).join("");
  return `<!doctype html><meta charset="utf-8"><style>${readFileSync(join(here, "cover.css"), "utf8")}</style><body style="--glow:${c.glow};--deep:${c.deep}">${body}`;
}

/* ---------- large scenes: editor windows and the wall of logos ---------- */
const WALL = "react nextdotjs typescript redux tailwindcss nodedotjs express jsonwebtokens postgresql mongodb redis rabbitmq opensearch docker kubernetes helm terraform digitalocean cloudflare githubactions go livekit";
const light = (hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const logos = WALL.split(" ").map((slug) => {
  const { hex, path } = icons["si" + slug[0].toUpperCase() + slug.slice(1)];
  return { path, hex, colour: light(hex) < 0.06 ? "#eef3ff" : light(hex) < 0.3 ? `color-mix(in srgb, #${hex} 68%, #cfe0ff)` : "#" + hex };
});
// On a light tile, pale logos are darkened instead.
const byDay = (hex) => (light(hex) > 0.45 ? `color-mix(in srgb, #${hex} 72%, #0a1c40)` : "#" + hex);
const wall = (day) => Array.from({ length: 81 }, (_, i) => {
  const { path, colour, hex } = logos[i % logos.length];
  const lit = (i * 5 + Math.floor(i / 9) * 3) % 7 < 3;
  return `<div class="t${lit ? " on" : ""}" style="--c:${day ? byDay(hex) : colour}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></div>`;
}).join("");
const scenes = (day) => readFileSync(join(here, "scenes.html"), "utf8").replace("/* TILES */", () => `document.querySelector(".plane").innerHTML = ${JSON.stringify(wall(day))};`);

/* ---------- plain backgrounds behind the two diagrams ---------- */
let l = ""; // a floor of graph paper, running to a lit horizon
const vx = 1720, vy = 420;
for (let i = -40; i <= 40; i++) l += `<path d="M${vx + i * 26} ${vy}L${vx + i * 330} 1440"/>`;
for (let i = 0; i < 26; i++) l += `<path d="M0 ${vy + 1020 / (1 + i * 0.42)}H2560"/>`;
const plain = ([near, middle, far, line, dots, lines]) => ({
  data: `<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440"><defs><radialGradient id="g" cx=".72" cy=".4" r=".62"><stop offset="0" stop-color="${near[0]}"/><stop offset=".5" stop-color="${middle[0]}"/><stop offset="1" stop-color="${far}"/></radialGradient><radialGradient id="m" cx=".72" cy=".45" r=".5"><stop offset=".1" stop-color="#fff"/><stop offset="1" stop-color="#000"/></radialGradient><pattern id="p" width="40" height="40" patternUnits="userSpaceOnUse"><circle cx="20" cy="20" r="2.6" fill="${line}" fill-opacity="${dots}"/></pattern><mask id="k"><rect width="2560" height="1440" fill="url(#m)"/></mask></defs><rect width="2560" height="1440" fill="url(#g)"/><rect width="2560" height="1440" fill="url(#p)" mask="url(#k)"/></svg>`,
  platform: `<svg xmlns="http://www.w3.org/2000/svg" width="2560" height="1440"><defs><radialGradient id="g" cx=".68" cy=".42" r=".6"><stop offset="0" stop-color="${near[1]}"/><stop offset=".45" stop-color="${middle[1]}"/><stop offset="1" stop-color="${far}"/></radialGradient><linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#000"/><stop offset=".62" stop-color="#fff"/><stop offset="1" stop-color="#777"/></linearGradient><mask id="k"><rect width="2560" height="1440" fill="url(#m)"/></mask></defs><rect width="2560" height="1440" fill="url(#g)"/><g mask="url(#k)" stroke="${line}" stroke-opacity="${lines}" stroke-width="2" fill="none">${l}</g></svg>`,
});
const night = plain([["#17346f", "#1d3c86"], ["#0d1c44", "#0f2150"], "#060c1e", "#86a9f3", 0.42, 0.2]);
const day = plain([["#c4d9f8", "#bcd3f7"], ["#dce8f8", "#d9e6f8"], "#eef3f9", "#4f78c4", 0.4, 0.22]);
const backgrounds = { data: night.data, platform: night.platform, "data-light": day.data, "platform-light": day.platform };

const all = [...Object.keys(covers), "hero", "delivery", "code", "stack", "hero-light", "delivery-light", "code-light", "stack-light", "desk-light", ...Object.keys(backgrounds), ...Object.keys(shares)];
const names = process.argv.length > 2 ? process.argv.slice(2) : all;
try {
  for (const name of names) {
    if (!all.includes(name)) throw new Error(`No picture called "${name}". Choose from: ${all.join(", ")}`);
    if (covers[name]) await save(photograph(cover(covers[name]), 1500, 800), `shots/covers/${name}`, COVER);
    else if (backgrounds[name]) await save(Buffer.from(backgrounds[name]), `photos/${name}`, PHOTO);
    else if (shares[name]) {
      const [file, html] = shares[name];
      mkdirSync(dirname(join(shared, file)), { recursive: true });
      await sharp(photograph(html, 1200, 630)).resize(1200).jpeg({ quality: 86 }).toFile(join(shared, file));
      console.log("drew", file);
    } else if (name === "desk-light") await save(photograph(readFileSync(join(here, "desk.html"), "utf8"), 1280, 876), `photos/${name}`, PHOTO);
    else await save(photograph(scenes(name.endsWith("-light")), 1280, 720, "#" + name), `photos/${name}`, PHOTO);
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
