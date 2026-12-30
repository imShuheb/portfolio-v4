// npm run pictures [name...]  Draws the site's own pictures again.
//   covers: any project slug     scenes: code stack     stops of the flight: hero delivery data platform desk
//   scenes and stops for the light theme: code-light hero-light ...
//   link previews: share-home share-projects share-skilldeck share-about (draw these after the others)
// All are web pages photographed by Chrome. Without a name, draws all.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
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
function photograph(html, width, height, hash = "", wait = 4000) {
  if (!chrome) throw new Error("Chrome was not found. Put its path in the CHROME variable.");
  const page = join(temp, "page.html"), out = join(temp, "page.png");
  writeFileSync(page, html.replaceAll("sources/", pathToFileURL(join(here, "sources/")).href));
  rmSync(out, { force: true });
  execFileSync(chrome, [
    "--headless=new", "--hide-scrollbars", "--allow-file-access-from-files", `--user-data-dir=${join(temp, "profile")}`,
    "--force-device-scale-factor=2", `--window-size=${width},${height}`, `--virtual-time-budget=${wait}`,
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

/* ---------- the stops of the flight ---------- */
// Drawn by the flight itself, so the page can swap a picture for the moving scene without a jump.
const STOPS = ["hero", "delivery", "data", "platform", "desk"];
function stop(name) {
  const scene = join(here, "../../src/scene");
  for (const file of ["flight", "world", "shaders", "editor-screen"]) {
    const code = stripTypeScriptTypes(readFileSync(join(scene, `${file}.ts`), "utf8"));
    writeFileSync(join(temp, `${file}.js`), code.replace(/from "(\.\/[\w-]+)"/g, 'from "$1.js"'));
  }
  const font = pathToFileURL(join(here, "../../node_modules/@fontsource-variable/geist-mono/files/geist-mono-latin-wght-normal.woff2")).href;
  const [picture, light] = name.split("-");
  // Drawn larger than it is saved, for smooth edges.
  return `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:"Geist Mono Variable";src:url(${font});font-weight:100 900}
body{margin:0;overflow:hidden;background:#f0f}canvas{display:block;width:2560px;height:1440px;transform:scale(.5);transform-origin:0 0}</style><canvas></canvas>
<script type="module">import { createFlight } from "./flight.js";
await document.fonts.load('500 40px "Geist Mono Variable"');
// Chrome's clock runs ahead while it waits, so shaders have to compile in one go here.
const ask = WebGL2RenderingContext.prototype.getExtension;
WebGL2RenderingContext.prototype.getExtension = function (name) { return name.startsWith("KHR_parallel") ? null : ask.call(this, name); };
const flight = await createFlight(document.querySelector("canvas"), false, ${STOPS.indexOf(picture)}, ${light === "light"}, () => {});
flight.setSnow(false);
flight.resize();</script>`;
}

const all = [...Object.keys(covers), "code", "stack", "code-light", "stack-light", ...STOPS, ...STOPS.map((name) => `${name}-light`), ...Object.keys(shares)];
const names = process.argv.length > 2 ? process.argv.slice(2) : all;
try {
  for (const name of names) {
    if (!all.includes(name)) throw new Error(`No picture called "${name}". Choose from: ${all.join(", ")}`);
    if (covers[name]) await save(photograph(cover(covers[name]), 1500, 800), `shots/covers/${name}`, COVER);
    else if (STOPS.includes(name.split("-")[0])) await save(photograph(stop(name), 1280, 720, "", 60000), `photos/${name}`, PHOTO);
    else if (shares[name]) {
      const [file, html] = shares[name];
      mkdirSync(dirname(join(shared, file)), { recursive: true });
      await sharp(photograph(html, 1200, 630)).resize(1200).jpeg({ quality: 86 }).toFile(join(shared, file));
      console.log("drew", file);
    } else await save(photograph(scenes(name.endsWith("-light")), 1280, 720, "#" + name), `photos/${name}`, PHOTO);
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
