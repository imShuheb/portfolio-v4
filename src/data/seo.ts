// What search engines and link previews are told about each page.
// Titles stay under 60 characters and descriptions between 110 and 160: the build stops if not.
import { projects, type Project } from "./projects";
import { site, toolbox } from "./site";

export interface Page {
  title: string;
  description: string;
}

export const pages: Record<string, Page> = {
  "/": {
    title: `${site.name}: Full Stack Developer in Bengaluru`,
    description: site.description,
  },
  "/work/skilldeck": {
    title: `SkillDeck: Multi-Tenant SaaS Case Study | ${site.name}`,
    description:
      "How I build SkillDeck at Kandra Digitals: a multi-tenant SaaS platform with React, Next.js and Node.js services, running on Kubernetes since 2022.",
  },
  "/projects": {
    title: `Projects and Case Studies | ${site.name}`,
    description:
      "Eight projects by Mohammed Shuheb: API monitoring, self-hosted S3 storage, a URL shortener, event software, mobile apps and a VS Code extension.",
  },
  "/about": {
    title: `About ${site.name}, Full Stack Developer`,
    description:
      "Mohammed Shuheb is a full stack developer in Bengaluru, India, working with React, Next.js, Node.js and Kubernetes. Experience, skills and résumé.",
  },
};

const projectPages: Record<string, Page> = {
  apipulse: {
    title: "ApiPulse: API Monitoring for Node.js",
    description:
      "ApiPulse tracks requests, errors and latency for Express and Fastify apps. How I built its SDK, RabbitMQ pipeline, OpenSearch storage and dashboard.",
  },
  "private-storage": {
    title: "Private Storage: Self-Hosted S3 File Explorer",
    description:
      "An open source, self-hosted file explorer for AWS S3, MinIO, Cloudflare R2 and Wasabi. Built with Go and React, and shipped as a single Docker image.",
  },
  shortli: {
    title: "ShortLi: URL Shortener on Cloudflare Workers",
    description:
      "ShortLi is a URL shortener with click analytics. Redirects run at the edge on Cloudflare Workers and KV, with a Next.js app for managing links.",
  },
  "event-ecosystem": {
    title: "Event Ecosystem: QR Tickets and Check-In",
    description:
      "Event software from sign-up to the door: registration forms, QR tickets, phone scanning and on-site label printing with React Native and Electron.",
  },
  "counselling-platform": {
    title: "Counselling Platform: Chat and Voice Calls",
    description:
      "A platform that connects students with mentors over chat and voice calls. I built the NestJS backend and React dashboard, with Socket.IO and Redis.",
  },
  archivemaster: {
    title: "ArchiveMaster: Sort Photos and Files by Date",
    description:
      "A free, open source desktop app that sorts photos, videos and documents into year and month folders and sets duplicates aside. Windows and Linux.",
  },
  "unused-assets-finder": {
    title: "Unused Assets Finder: VS Code Extension",
    description:
      "A free VS Code extension that finds image files your code no longer uses, lists them in the sidebar and lets you delete one file or all of them.",
  },
  "b-hero": {
    title: "B-Hero: Blood Donation App",
    description:
      "A React Native app that connects people who need blood with nearby donors. Donors register and see open requests on a map. Built with Expo and Firebase.",
  },
};
for (const p of projects) {
  if (!projectPages[p.slug]) throw new Error(`Add a title and description for "${p.slug}" in src/data/seo.ts`);
  pages[`/projects/${p.slug}`] = projectPages[p.slug];
}
for (const [path, { title, description }] of Object.entries(pages)) {
  if (title.length > 60) throw new Error(`The title of ${path} has ${title.length} characters; the limit is 60`);
  if (description.length < 110 || description.length > 160) throw new Error(`The description of ${path} has ${description.length} characters; use 110 to 160`);
}

/* ---------- structured data (schema.org) ---------- */
const url = (path: string) => new URL(path, site.url).href;
const me = { "@id": url("/#person") };
const person = {
  "@type": "Person",
  ...me,
  name: site.name,
  jobTitle: site.role,
  description: site.description,
  url: url("/"),
  address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" },
  worksFor: { "@type": "Organization", name: "Kandra Digitals" },
  knowsAbout: toolbox.flatMap((g) => g.items.map((i) => i.name)),
  sameAs: [site.github, site.linkedin],
};
const website = { "@type": "WebSite", "@id": url("/#website"), name: site.name, url: url("/"), inLanguage: "en", publisher: me };

const crumbs = (trail: [name: string, path: string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(path) })),
});
function work(p: Project) {
  const source = p.links?.find((l) => l.label === "GitHub")?.href;
  return {
    "@type": source ? "SoftwareSourceCode" : "CreativeWork",
    name: p.title,
    description: projectPages[p.slug].description,
    url: url(`/projects/${p.slug}`),
    image: url(`/og/${p.slug}.jpg`),
    keywords: p.stack.join(", "),
    ...(source && { codeRepository: source }),
    author: me,
  };
}

/** The structured data for one page. */
export function schema(path: string) {
  const about = { "@type": "WebPage", "@id": url(path), url: url(path), name: pages[path].title, isPartOf: { "@id": website["@id"] } };
  const project = projects.find((p) => path === `/projects/${p.slug}`);
  const graph: object[] = [person, website];
  if (path === "/about") graph.push({ ...about, "@type": "ProfilePage", mainEntity: me }, crumbs([["Home", "/"], ["About", path]]));
  else if (path === "/projects") {
    const list = projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: url(`/projects/${p.slug}`) }));
    graph.push({ ...about, "@type": "CollectionPage", mainEntity: { "@type": "ItemList", itemListElement: list } }, crumbs([["Home", "/"], ["Projects", path]]));
  } else if (project) graph.push({ ...about, mainEntity: work(project) }, crumbs([["Home", "/"], ["Projects", "/projects"], [project.title, path]]));
  else if (path !== "/") graph.push(about, crumbs([["Home", "/"], ["SkillDeck", path]]));
  return { "@context": "https://schema.org", "@graph": graph };
}
