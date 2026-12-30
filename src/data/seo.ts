// What search engines and link previews are told about each page.
// Titles stay within 60 characters and descriptions between 110 and 160: the build stops if not.
// Write what the page is about; the name is added to titles that don't have it.
import { projects, type Project } from "./projects";
import { site, toolbox } from "./site";

interface Entry {
  title: string;
  description: string;
}
export interface Page extends Entry {
  /** The title with the name in it, for the browser tab and search results. */
  fullTitle: string;
  /** Picture for shared links, 1200x630. */
  image: { src: string; alt: string };
}
export const withName = (title: string) => (title.includes(site.name) ? title : `${title} | ${site.name}`);

const mainPages: Record<string, Entry & Pick<Page, "image">> = {
  "/": {
    title: `${site.name}: Full Stack Developer in Bengaluru`,
    description:
      "Mohammed Shuheb is a full stack developer in Bengaluru who builds multi-tenant SaaS with React, Next.js, Node.js and Kubernetes. Projects and résumé.",
    image: { src: "/og.jpg", alt: "I build SaaS products end to end. Mohammed Shuheb, full stack developer in Bengaluru" },
  },
  "/work/skilldeck": {
    title: "SkillDeck: Multi-Tenant SaaS Case Study",
    description:
      "My work on SkillDeck, a multi-tenant SaaS platform used by more than 50 organisations: API gateway, learning service, dashboard and Kubernetes delivery.",
    image: { src: "/share/skilldeck.jpg", alt: "SkillDeck, a multi-tenant SaaS case study, over a wall of tool logos" },
  },
  "/projects": {
    title: "Projects and Case Studies",
    description:
      "Case studies by Mohammed Shuheb: API monitoring, self-hosted S3 storage, a URL shortener, event check-in, a counselling platform and a VS Code extension.",
    image: { src: "/share/projects.jpg", alt: "Things I've built: projects by Mohammed Shuheb as boxes on a shelf" },
  },
  "/about": {
    title: `About ${site.name}, Full Stack Developer`,
    description:
      "Full stack developer at Kandra Digitals in Bengaluru since 2022, now also leading a small team. Experience, résumé and the tools behind my projects.",
    image: { src: "/share/about.jpg", alt: "About Mohammed Shuheb, full stack developer in Bengaluru, India" },
  },
};

const projectPages: Record<string, Entry> = {
  apipulse: {
    title: "ApiPulse: API Monitoring for Node.js",
    description:
      "ApiPulse tracks requests, errors and latency for Express and Fastify apps. How I built its SDK, RabbitMQ pipeline, OpenSearch storage and dashboard.",
  },
  docket: {
    title: "Docket: Markdown Plans to Daily Tasks",
    description:
      "Docket turns a Markdown or JSON plan into tasks, a calendar and reminders. How I built it with Next.js, Firebase and a sandboxed Python code runner.",
  },
  "private-storage": {
    title: "Private Storage: Self-Hosted S3 Explorer",
    description:
      "An open source, self-hosted file explorer for AWS S3, MinIO, Cloudflare R2 and Wasabi. Built with Go and React, and shipped as a single Docker image.",
  },
  shortli: {
    title: "ShortLi: URL Shortener with Analytics",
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
    title: "ArchiveMaster: Sort Photos by Date",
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

export const pages: Record<string, Page> = {};
for (const [path, entry] of Object.entries(mainPages)) pages[path] = { ...entry, fullTitle: withName(entry.title) };
for (const p of projects) {
  if (!projectPages[p.slug]) throw new Error(`Add a title and description for "${p.slug}" in src/data/seo.ts`);
  const entry = projectPages[p.slug];
  pages[`/projects/${p.slug}`] = { ...entry, fullTitle: withName(entry.title), image: { src: `/og/${p.slug}.jpg`, alt: p.cover } };
}
for (const [path, { fullTitle: title, description }] of Object.entries(pages)) {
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
    image: url(pages[`/projects/${p.slug}`].image.src),
    keywords: p.stack.join(", "),
    ...(source && { codeRepository: source }),
    author: me,
  };
}

/** The structured data for one page. */
export function schema(path: string) {
  const page = pages[path];
  const about = {
    "@type": "WebPage",
    "@id": url(path),
    url: url(path),
    name: page.title,
    description: page.description,
    inLanguage: "en",
    primaryImageOfPage: { "@type": "ImageObject", url: url(page.image.src), width: 1200, height: 630, caption: page.image.alt },
    isPartOf: { "@id": website["@id"] },
  };
  const project = projects.find((p) => path === `/projects/${p.slug}`);
  const graph: object[] = [person, website];
  if (path === "/about") graph.push({ ...about, "@type": "ProfilePage", mainEntity: me }, crumbs([["Home", "/"], ["About", path]]));
  else if (path === "/projects") {
    const list = projects.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: url(`/projects/${p.slug}`) }));
    graph.push({ ...about, "@type": "CollectionPage", mainEntity: { "@type": "ItemList", itemListElement: list } }, crumbs([["Home", "/"], ["Projects", path]]));
  } else if (project) graph.push({ ...about, mainEntity: work(project) }, crumbs([["Home", "/"], ["Projects", "/projects"], [project.title, path]]));
  else if (path === "/") graph.push({ ...about, about: me });
  else graph.push(about, crumbs([["Home", "/"], ["SkillDeck", path]]));
  return { "@context": "https://schema.org", "@graph": graph };
}
