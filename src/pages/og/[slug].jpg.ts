// The picture shown when a project's link is shared: its cover, as a 1200x630 JPEG.
import type { APIRoute } from "astro";
import sharp from "sharp";
import { projects } from "../../data/projects";

export const getStaticPaths = () => projects.map((p) => ({ params: { slug: p.slug } }));

export const GET: APIRoute = async ({ params }) => {
  const image = await sharp(`public/shots/covers/${params.slug}.webp`).resize(1200, 630).jpeg({ quality: 84 }).toBuffer();
  return new Response(new Uint8Array(image), { headers: { "Content-Type": "image/jpeg" } });
};
