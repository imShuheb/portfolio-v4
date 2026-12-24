// Every page and project picture, for search engines. New projects are added by themselves.
import type { APIRoute } from "astro";
import { projects } from "../data/projects";
import { pages } from "../data/seo";
import { site } from "../data/site";

const url = (path: string) => new URL(path, site.url).href;

export const GET: APIRoute = () => {
  const entries = Object.keys(pages).map((path) => {
    const p = projects.find((p) => path === `/projects/${p.slug}`);
    const pictures = p ? [`/shots/covers/${p.slug}.webp`, ...(p.images ?? []).map((i) => i.src)] : [];
    const images = pictures.map((src) => `\n    <image:image><image:loc>${url(src)}</image:loc></image:image>`).join("");
    return `  <url>\n    <loc>${url(path)}</loc>${images}\n  </url>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join("\n")}
</urlset>
`,
    { headers: { "Content-Type": "application/xml" } },
  );
};
