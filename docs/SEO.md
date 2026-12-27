# Search and link previews

Everything search engines and link previews are told comes from one file: `src/data/seo.ts`.

## Pages

| Address | Title |
|---|---|
| `/` | Mohammed Shuheb: Full Stack Developer in Bengaluru |
| `/work/skilldeck` | SkillDeck: Multi-Tenant SaaS Case Study \| Mohammed Shuheb |
| `/projects` | Projects and Case Studies \| Mohammed Shuheb |
| `/about` | About Mohammed Shuheb, Full Stack Developer |
| `/projects/apipulse` | ApiPulse: API Monitoring for Node.js \| Mohammed Shuheb |
| `/projects/archivemaster` | ArchiveMaster: Sort Photos by Date \| Mohammed Shuheb |
| `/projects/b-hero` | B-Hero: Blood Donation App \| Mohammed Shuheb |
| `/projects/counselling-platform` | Counselling Platform: Chat and Voice Calls \| Mohammed Shuheb |
| `/projects/event-ecosystem` | Event Ecosystem: QR Tickets and Check-In \| Mohammed Shuheb |
| `/projects/private-storage` | Private Storage: Self-Hosted S3 Explorer \| Mohammed Shuheb |
| `/projects/shortli` | ShortLi: URL Shortener with Analytics \| Mohammed Shuheb |
| `/projects/unused-assets-finder` | Unused Assets Finder: VS Code Extension \| Mohammed Shuheb |

The 404 page is marked `noindex` and is left out of the sitemap.

## Rules

- **Titles** start with what the page is about. The name is added by itself, and both together have at most 60 characters.
  Link previews show the title without the name, because they print the site's name above it.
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

**Share pictures** are 1200x630 JPEG. Projects use their cover (`/og/<slug>.jpg`, made by `src/pages/og/[slug].jpg.ts`); the main pages have their own, `public/og.jpg` and
`public/share/`, drawn by `scripts/pictures/share.mjs`. After adding a project, run `npm run pictures share-projects`.

## Structured data

Each page describes itself in [schema.org](https://schema.org) terms, so search engines know the site is about a person and their work.

| Page | Types |
|---|---|
| All | `Person` (name, job, city, skills, GitHub, LinkedIn) and `WebSite` |
| Home, SkillDeck | `WebPage` |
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
