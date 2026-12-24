# Search and link previews

Everything search engines and link previews are told comes from one file: `src/data/seo.ts`.

## Pages

| Address | Title |
|---|---|
| `/` | Mohammed Shuheb: Full Stack Developer in Bengaluru |
| `/work/skilldeck` | SkillDeck: Multi-Tenant SaaS Case Study \| Mohammed Shuheb |
| `/projects` | Projects and Case Studies \| Mohammed Shuheb |
| `/about` | About Mohammed Shuheb, Full Stack Developer |
| `/projects/apipulse` | ApiPulse: API Monitoring for Node.js |
| `/projects/archivemaster` | ArchiveMaster: Sort Photos and Files by Date |
| `/projects/b-hero` | B-Hero: Blood Donation App |
| `/projects/counselling-platform` | Counselling Platform: Chat and Voice Calls |
| `/projects/event-ecosystem` | Event Ecosystem: QR Tickets and Check-In |
| `/projects/private-storage` | Private Storage: Self-Hosted S3 File Explorer |
| `/projects/shortli` | ShortLi: URL Shortener on Cloudflare Workers |
| `/projects/unused-assets-finder` | Unused Assets Finder: VS Code Extension |

The 404 page is marked `noindex` and is left out of the sitemap.

## Rules

- **Titles** have at most 60 characters and start with what the page is about.
- **Descriptions** have 110 to 160 characters: what it is, who it is for or how it is built. Facts only.
- The build stops if a page has no entry or breaks these limits.
- Every page has one `h1`.

## What each page sends

`src/layouts/Base.astro` writes these into the `<head>`:

| Tag | Purpose |
|---|---|
| `title`, `description` | The text in search results |
| `canonical` | The one true address of the page, without a slash at the end |
| `robots` | Allows indexing and large picture previews |
| `og:*` | The preview on LinkedIn, WhatsApp, Slack and Facebook |
| `twitter:*` | The preview on X |
| `icon`, `apple-touch-icon` | The orange S in the tab, in Google results (`favicon.ico`, `favicon-96.png`, `favicon.svg`) and on a phone's home screen |
| `theme-color` | The colour of the browser bar on phones, for each theme |

**Share pictures** are 1200x630 JPEG. Projects use their cover (`/og/<slug>.jpg`, made by `src/pages/og/[slug].jpg.ts`); other pages use `public/og.jpg`.

## Structured data

Each page describes itself in [schema.org](https://schema.org) terms, so search engines know the site is about a person and their work.

| Page | Types |
|---|---|
| All | `Person` (name, job, city, skills, GitHub, LinkedIn) and `WebSite` |
| About | `ProfilePage` |
| Projects | `CollectionPage` with the list of projects |
| A project | `SoftwareSourceCode` if its code is public, otherwise `CreativeWork` |
| All but home | `BreadcrumbList` |

## Sitemap and robots

- `/sitemap.xml` lists every page with its project pictures. `src/pages/sitemap.xml.ts` builds it, so new projects appear by themselves.
- `/robots.txt` allows everything and points to the sitemap.

## The older portfolios

v1, v2 and v3 show the same content as this site. Their `canonical` points to `https://imshuheb.in`, so search engines count this
site as the original and do not split results between four copies.

## After publishing

1. In [Google Search Console](https://search.google.com/search-console), add `imshuheb.in` and send in `https://imshuheb.in/sitemap.xml`. Do the same in [Bing Webmaster Tools](https://www.bing.com/webmasters).
2. Test a page with the [Rich Results Test](https://search.google.com/test/rich-results).
3. If LinkedIn shows an old preview, refresh it in the [Post Inspector](https://www.linkedin.com/post-inspector/).
