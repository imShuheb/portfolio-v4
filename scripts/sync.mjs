// npm run sync [folder...]  Copies this site's content, pictures and résumé into the older portfolios.
// Each one reads content.json, so all versions say the same thing. Commit and push them afterwards.
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { about, experience, site, toolbox } from "../src/data/site.ts";
import { projects } from "../src/data/projects.ts";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const older = ["../portfolio", "../portfolio-v2", "../portfolio-v3/portfolio-v3"];
const targets = process.argv.length > 2 ? process.argv.slice(2) : older.map((p) => join(root, p));

const content = {
  site,
  about,
  // Links inside this site become full addresses.
  experience: experience.map((job) => ({ ...job, href: job.href && site.url + job.href })),
  toolbox,
  projects: projects.map(({ tier, cover, ...p }) => ({
    ...p,
    cover: { src: `/shots/covers/${p.slug}.webp`, small: `/shots/covers/${p.slug}-900.webp`, alt: cover },
    href: `${site.url}/projects/${p.slug}`,
  })),
};

for (const target of targets) {
  if (!existsSync(join(target, "package.json"))) throw new Error(`No project in ${target}`);
  writeFileSync(join(target, "content.json"), JSON.stringify(content, null, 2) + "\n");
  rmSync(join(target, "public/shots"), { recursive: true, force: true });
  mkdirSync(join(target, "public/shots"), { recursive: true });
  for (const folder of ["covers", ...projects.map((p) => p.slug)]) {
    const from = join(root, "public/shots", folder);
    if (existsSync(from)) cpSync(from, join(target, "public/shots", folder), { recursive: true });
  }
  cpSync(join(root, "public", site.resume), join(target, "public", site.resume));
  console.log("synced", target);
}
