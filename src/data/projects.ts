// The projects shown on the site. Keep this list short: recent, complete work only.
// Each project is a small case study: the problem, what it does, how it's built.
// Every project is listed on the home page and the projects page.

export type Kind = "Open source" | "Product" | "Client" | "Freelance" | "Community";

export interface Project {
  slug: string;
  title: string;
  tagline: string;
  year: string;
  kind: Kind;
  tier: "featured";
  stack: string[];
  problem: string;
  solution: string;
  highlights: string[];
  built: { part: string; detail: string }[];
  // What the cover picture shows. Its files are public/shots/covers/<slug>.webp and <slug>-900.webp.
  cover: string;
  // Steps of the data flow, drawn as an animated diagram on the project's page.
  flow?: string[];
  // Screens of the real app, filled with made-up data. Two wide ones share a row, in this order.
  images?: { src: string; alt: string; tall?: boolean }[];
  links?: { label: string; href: string }[];
  note?: string;
}

export const projects: Project[] = [
  {
    slug: "apipulse",
    title: "ApiPulse",
    tagline: "API monitoring and analytics for Node.js services.",
    year: "2026",
    kind: "Product",
    tier: "featured",
    stack: ["TypeScript", "Node.js", "Fastify", "RabbitMQ", "OpenSearch", "MongoDB", "React", "Docker"],
    cover: "Diagram of ApiPulse: the SDK sends events through an ingest API and RabbitMQ to a worker, OpenSearch and the dashboard",
    problem:
      "When an API slows down or starts failing, the first questions are which route, since when, and what the failing requests looked like. Answering them usually means a heavy monitoring suite or digging through logs.",
    solution:
      "ApiPulse is a small SDK plus a processing pipeline. The SDK sits inside an Express or Fastify app, measures every request and sends batches to an ingest service. A queue and a worker do the storage work, so the monitored app never waits on a database.",
    highlights: [
      "Tracks total requests, error rate and average latency per route.",
      "Filters by time range (last 15 minutes to 7 days) and by HTTP method.",
      "Shows traffic and latency on one chart so a spike can be read against load.",
      "Keeps the stack trace with the request that caused the error.",
      "Bring your own storage: connect your own OpenSearch cluster, with credentials encrypted using AES-256-GCM.",
      "Rate limits and payload size limits protect the ingest endpoint.",
    ],
    built: [
      { part: "SDK", detail: "TypeScript middleware for Express and Fastify. Batches events and flushes every 2 seconds, with sampling and data masking." },
      { part: "Ingest", detail: "Validates the project key and payload, then pushes the batch straight to RabbitMQ." },
      { part: "Worker", detail: "Consumes from RabbitMQ and bulk-indexes into OpenSearch. Caches storage clients in memory for 10 minutes." },
      { part: "API", detail: "Authentication, projects and API keys in MongoDB; queries OpenSearch to serve dashboard metrics." },
      { part: "Dashboard", detail: "React and Vite app with Recharts and Tailwind CSS, light and dark." },
    ],
    flow: ["SDK", "Ingest API", "RabbitMQ", "Worker", "OpenSearch", "Dashboard"],
    note: "The repository is private. I'm happy to walk through it on a call.",
  },
  {
    slug: "docket",
    title: "Docket",
    tagline: "A personal tracker that turns a Markdown plan into a calendar, a board and daily reminders.",
    year: "2026",
    kind: "Product",
    tier: "featured",
    stack: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Firebase", "Pyodide", "Zod", "Playwright"],
    cover: "Docket on a computer, listing what is due today and this week, beside the week on a phone",
    problem:
      "Study plans and to-do lists often start as a text file or an answer from an AI chat. From there the plan sits in one app, the reminders in another, and the notes and code somewhere else. Copying it all into a task manager by hand takes longer than starting the work.",
    solution:
      "Docket reads the document itself. Paste or upload a Markdown or JSON file and every task arrives with its date, time, length, links and code. Several plans live side by side and come together in one Today list, calendar and search. It has separate layouts for the phone and the computer, and installs on a phone like an app.",
    highlights: [
      "Shows everything it found in a document before saving. A newer version of the same file updates the plan and keeps what was already ticked.",
      "Week, month and board views across all plans, with repeating tasks and a focus timer.",
      "Coding practice inside a task: the question loads from its LeetCode link, next to an editor that runs Python and JavaScript in the browser.",
      "Plans the next try of a problem after 1, 3, 7 or 30 days, depending on how the last one went.",
      "Names in double brackets collect every task about one person, company or topic.",
      "Phone notifications and an optional morning email with what is due.",
    ],
    built: [
      { part: "App", detail: "Next.js App Router with React, TypeScript and Tailwind CSS. The phone and computer screens are separate and share the same data and rules." },
      { part: "Document reader", detail: "Pure TypeScript functions that read Markdown and JSON, and merge a newer version of a file with the progress made in the app." },
      { part: "Data", detail: "Google sign-in with Firebase, and Firestore with security rules that let each account reach only its own records." },
      { part: "Code runner", detail: "Python (Pyodide) and JavaScript run in a sandboxed iframe with no network access and a 10-second limit." },
      { part: "Reminders", detail: "One scheduled job a day sends push notifications and email. The whole app is designed to stay within free hosting plans." },
      { part: "Tests", detail: "Vitest for the logic and the database rules, Playwright for the screens on phone and computer sizes." },
    ],
    images: [
      { src: "/shots/docket/practice.webp", alt: "A practice task with the question on the left, a Python solution on the right and its printed result below" },
      { src: "/shots/docket/phone-today.webp", alt: "Docket on a phone, listing four things for today and what is due in the next seven days", tall: true },
      { src: "/shots/docket/upload.webp", alt: "The preview of an uploaded plan with its tasks, dates and linked names, beside instructions for writing one" },
      { src: "/shots/docket/week-dark.webp", alt: "The week in the dark theme, with tasks from four plans in different colours under each day" },
    ],
    links: [{ label: "Try the demo", href: "https://demo.docket.imshuheb.in" }],
    note: "The demo needs no account and starts over when you reload. The real app is by invitation, and its code is private.",
  },
  {
    slug: "private-storage",
    title: "Private Storage",
    tagline: "A self-hosted, drive-style explorer for any S3-compatible storage.",
    year: "2026",
    kind: "Open source",
    tier: "featured",
    stack: ["Go", "React", "TypeScript", "SQLite", "S3 API", "Docker"],
    cover: "Private Storage showing a drive with folders and a grid of photo, video and document files",
    problem:
      "S3 storage is cheap and dependable, but the provider consoles are built for engineers. Browsing, searching and sharing files across several buckets and providers is slow and awkward.",
    solution:
      "Private Storage puts a familiar drive interface on top of S3. One install connects to AWS, MinIO, Cloudflare R2 or Wasabi and manages several storage profiles side by side. It runs as a single Docker image.",
    highlights: [
      "List and grid views, breadcrumbs, multi-select and drag-and-drop uploads, including whole folders.",
      "Upload panel with per-file progress and cancel.",
      "Storage insights: usage by file type, largest folders, size and age breakdowns, possible duplicates.",
      "Search by file name across the whole bucket, not just the current folder.",
      "S3 access and secret keys are encrypted with AES-GCM before they are saved.",
      "Owner and user accounts with separate permissions.",
    ],
    built: [
      { part: "Backend", detail: "Go service that talks to the S3 API and streams uploads and downloads." },
      { part: "Storage", detail: "SQLite holds the admin identity and connection profiles; credentials are encrypted at rest." },
      { part: "Interface", detail: "React and TypeScript single-page app." },
      { part: "Delivery", detail: "Published as a Docker image on Docker Hub." },
    ],
    images: [
      { src: "/shots/private-storage/storage-insights.webp", alt: "Storage insights showing 487 GB across 5,729 files, a bar of usage by file type and the largest folders" },
      { src: "/shots/private-storage/uploads.webp", alt: "A project folder in list view while files upload, with a panel showing the progress of each file" },
      { src: "/shots/private-storage/user-permissions.webp", alt: "Permissions for one user, with separate switches for viewing, editing, SFTP login, connections and settings" },
      { src: "/shots/private-storage/connections.webp", alt: "Storage profiles on Cloudflare R2, AWS S3, Wasabi, a NAS and MinIO, with the active one highlighted" },
    ],
    links: [
      { label: "GitHub", href: "https://github.com/imShuheb/private-cloud" },
      { label: "Docker Hub", href: "https://hub.docker.com/r/shuheb04/private-cloud" },
    ],
  },
  {
    slug: "shortli",
    title: "ShortLi",
    tagline: "A URL shortener with analytics, redirected from the edge.",
    year: "2025",
    kind: "Product",
    tier: "featured",
    stack: ["Next.js", "TypeScript", "Cloudflare Workers", "Workers KV", "MongoDB", "Redis", "NextAuth"],
    cover: "ShortLi analytics in light and dark, with total clicks, clicks over time and a breakdown by device",
    problem:
      "A short link is only useful if the redirect is fast everywhere and you can see who clicked. Sending every click through the main application makes redirects slow and ties them to that server's uptime.",
    solution:
      "ShortLi answers redirects from a Cloudflare Worker that reads the link from Workers KV, close to the visitor. The Next.js application handles sign-in, link management and analytics, and stays out of the redirect path.",
    highlights: [
      "Edge redirects through a Cloudflare Worker backed by Workers KV.",
      "Click analytics with charts for each link.",
      "Custom aliases and QR code generation.",
      "Email and Google sign-in.",
      "Redis cache in front of MongoDB for hot lookups.",
      "Input validation with Zod and a Jest test suite.",
    ],
    built: [
      { part: "App", detail: "Next.js dashboard and API routes, with MongoDB for links and users and NextAuth for sign-in." },
      { part: "Edge", detail: "Cloudflare Worker that resolves short codes from KV and redirects." },
      { part: "Cache", detail: "Redis in front of the database." },
    ],
    images: [
      { src: "/shots/shortli/link-stats.webp", alt: "Analytics for one short link: browsers, operating systems, clicks over time and top referrers" },
      { src: "/shots/shortli/analytics-dark.webp", alt: "The ShortLi analytics overview in dark mode, with the clicks chart, device ring and location lists" },
      { src: "/shots/shortli/qr-code.webp", alt: "QR code for a short link, open over the list of links, with a button to download it" },
      { src: "/shots/shortli/projects.webp", alt: "ShortLi projects as cards, each showing its number of links and clicks" },
    ],
    links: [{ label: "Live site", href: "https://shortli.in/" }],
  },
  {
    slug: "event-ecosystem",
    title: "Event Ecosystem",
    tagline: "Registration, QR tickets, door scanning and on-site printing for events.",
    year: "2024 – 2026",
    kind: "Freelance",
    tier: "featured",
    stack: ["TypeScript", "React", "Express", "MongoDB", "RabbitMQ", "React Native", "Electron", "Docker"],
    cover: "Event analytics with registrations and check-ins, beside the phone app scanning a QR ticket",
    problem:
      "Running an event by hand means registration in spreadsheets, tickets sent one by one, and check-in from a printed list. That leads to queues at the door and mistakes on the list.",
    solution:
      "Four applications that cover an event from sign-up to the door. Organisers build a form or import attendees from Excel, each attendee gets a QR ticket, staff scan it on a phone, and a desktop app prints QR labels on the spot.",
    highlights: [
      "Registration form builder with custom fields.",
      "Bulk attendee import from Excel.",
      "QR ticket generated per attendee and sent by email and WhatsApp.",
      "Phone app that scans tickets at the entrance.",
      "Windows desktop app that prints QR labels on site, with a history and reprints.",
      "The whole web stack starts with one Docker Compose command.",
    ],
    built: [
      { part: "Dashboard", detail: "React and Redux Toolkit app for organisers, served by Nginx." },
      { part: "Server", detail: "Express API with MongoDB, S3 file storage, QR generation, and email and WhatsApp delivery." },
      { part: "Queue", detail: "RabbitMQ queues the email and WhatsApp messages, so a large import does not slow the server down." },
      { part: "Scanner", detail: "React Native (Expo) app that reads QR tickets with the camera." },
      { part: "Print app", detail: "Electron app for Windows, built and released through GitHub Actions." },
    ],
    images: [
      { src: "/shots/event-ecosystem/participants.webp", alt: "Participants table with contact details, check-in state, and email and WhatsApp delivery status for each attendee" },
      { src: "/shots/event-ecosystem/phone-scanner.webp", alt: "Phone scanner app lining up an attendee's QR ticket inside the camera frame", tall: true },
      { src: "/shots/event-ecosystem/form-builder.webp", alt: "Registration form builder with a text field, a multiple-choice question and the form's event settings" },
      { src: "/shots/event-ecosystem/print-history.webp", alt: "Print history in the Windows app, with filters and a reprint button for each attendee" },
    ],
    note: "Private client work, so there is no public repository.",
  },
  {
    slug: "counselling-platform",
    title: "Counselling Platform",
    tagline: "A counselling platform that connects students with mentors over chat and voice calls.",
    year: "2024",
    kind: "Client",
    tier: "featured",
    stack: ["NestJS", "TypeScript", "MongoDB", "Redis", "Socket.IO", "Bull", "React", "Next.js", "Razorpay", "Docker"],
    cover: "Diagram of the counselling platform: the student app, NestJS API, Socket.IO chat, MongoDB, Redis queue and mentor dashboard",
    problem:
      "Schools wanted to give students private access to a counsellor, but support depended on appointments and on students being willing to ask in person. There was no simple way to reach a mentor at the moment it mattered, or for a school to see that support was being delivered.",
    solution:
      "The platform gives students a mobile app to message a mentor or request a call, and gives mentors and administrators a web dashboard to respond, keep session reports and manage schools. Access is sold through subscription plans on the public website. I built the backend and the dashboard, and worked on the website.",
    highlights: [
      "Real-time chat between a student and a mentor, with request, accept, reject and end-of-chat flows.",
      "Call requests that a mentor accepts, with a list of calls that were not attended.",
      "A session report and summary written by the mentor after each conversation.",
      "Schools, students, mentors and student clubs managed from one dashboard.",
      "Subscription plans with online payment through Razorpay, and payment history for each student.",
      "Account and payment emails sent from a background queue.",
    ],
    built: [
      { part: "API", detail: "NestJS and MongoDB, split into modules for users, schools, students, clubs, chat, calls, reports and subscriptions. It also serves the student mobile app." },
      { part: "Real time", detail: "Socket.IO gateway for chat rooms, live chat lists and message history." },
      { part: "Background jobs", detail: "Bull queue on Redis for account and payment emails; Redis also caches frequent reads." },
      { part: "Dashboard", detail: "React and Redux Toolkit app for mentors and administrators, with live updates over Socket.IO." },
      { part: "Website", detail: "Next.js site with plans, checkout and a blog." },
      { part: "Delivery", detail: "Docker images built and deployed by GitHub Actions, with separate staging and production pipelines." },
    ],
    flow: ["Student app", "NestJS API", "Socket.IO chat", "MongoDB", "Redis queue", "Mentor dashboard"],
    note: "Client project built at Kandra Digitals. The code is private.",
  },
  {
    slug: "archivemaster",
    title: "ArchiveMaster",
    tagline: "A desktop app that sorts scattered photos, videos and documents by date.",
    year: "2026",
    kind: "Open source",
    tier: "featured",
    stack: ["Python", "pywebview", "Pillow", "HTML/CSS/JS", "PyInstaller", "GitHub Actions"],
    cover: "ArchiveMaster after a finished run, with counts of files scanned, copied and set aside as duplicates",
    problem:
      "Years of phone backups and camera dumps end up as thousands of files in random folders, many of them copies of each other.",
    solution:
      "ArchiveMaster scans a folder, works out when each file was really created, and copies or moves everything into year and month folders. Exact duplicates are set aside, not copied twice.",
    highlights: [
      "Reads the capture date from EXIF metadata, not just the file date.",
      "Finds exact duplicates with SHA-256 hashing and moves them to a separate folder.",
      "Choose what to organise: photos, videos or other files.",
      "Live progress with speed and time remaining.",
      "History of past runs with how much data was processed and saved.",
      "Windows installer, Windows portable build and Linux build.",
    ],
    built: [
      { part: "Core", detail: "Python module that scans, hashes and files media, with Pillow for EXIF data." },
      { part: "Interface", detail: "HTML, CSS and JavaScript shown in a native window through pywebview." },
      { part: "Packaging", detail: "PyInstaller builds and an Inno Setup installer, produced by GitHub Actions." },
    ],
    images: [
      { src: "/shots/archivemaster/organise-complete.webp", alt: "ArchiveMaster after a finished run: 8462 files scanned, 7618 copied and 791 duplicates set aside" },
      { src: "/shots/archivemaster/organise-running.webp", alt: "ArchiveMaster part-way through a phone backup, with progress, speed, time remaining, and pause and cancel buttons" },
      { src: "/shots/archivemaster/history.webp", alt: "ArchiveMaster history listing past sessions with files scanned, duplicates, data size and time taken" },
      { src: "/shots/archivemaster/settings.webp", alt: "ArchiveMaster settings for the default operation, date folder structure, duplicates folder and file types" },
    ],
    links: [
      { label: "Download for Windows (.exe)", href: "https://github.com/imShuheb/ArchiveMaster/releases/latest/download/ArchiveMaster_Setup.exe" },
      { label: "GitHub", href: "https://github.com/imShuheb/ArchiveMaster" },
      { label: "Windows portable (.zip)", href: "https://github.com/imShuheb/ArchiveMaster/releases/latest/download/ArchiveMaster-Windows-Portable.zip" },
      { label: "Linux (.tar.gz)", href: "https://github.com/imShuheb/ArchiveMaster/releases/latest/download/ArchiveMaster-Linux-Portable.tar.gz" },
    ],
  },
  {
    slug: "unused-assets-finder",
    title: "Unused Assets Finder",
    tagline: "A VS Code extension that finds image files your code no longer uses.",
    year: "2025",
    kind: "Open source",
    tier: "featured",
    stack: ["TypeScript", "VS Code Extension API", "esbuild"],
    cover: "VS Code with the Unused Assets Finder panel listing nine unused images and a preview of one of them",
    problem:
      "Front-end projects collect images that nothing references any more. They make the repository and the build heavier, and finding them by hand means searching for every file name one at a time.",
    solution:
      "The extension scans the workspace, checks whether each image is referenced anywhere in the code, and lists the ones that are not in a panel in the VS Code sidebar. From there you can delete one file or all of them.",
    highlights: [
      "Published on the VS Code Marketplace.",
      "Its own panel in the activity bar listing every unused image.",
      "Delete a single file from the list, or all unused files at once.",
      "Checks references in .js, .ts, .jsx, .tsx, .html and .css files.",
      "Supports .jpg, .jpeg, .png, .svg, .gif, .bmp and .webp.",
      "Skips folders such as node_modules and .next.",
      "Remembers what it has already checked, so repeat scans are fast.",
    ],
    built: [
      { part: "Extension", detail: "TypeScript on the VS Code Extension API, with a tree view provider for the sidebar panel and commands for refresh and delete." },
      { part: "Scanner", detail: "Walks the workspace, collects image files and searches code files for references to each one." },
      { part: "Build", detail: "Bundled with esbuild. MIT licensed." },
    ],
    images: [
      { src: "/shots/unused-assets-finder/unused-image-preview.webp", alt: "An unused picture opened from the Unused Assets Finder panel, with a delete button beside its name" },
      { src: "/shots/unused-assets-finder/panel-with-code.webp", alt: "The Unused Assets Finder panel listing unused images next to a React component" },
      { src: "/shots/unused-assets-finder/panel-code-and-preview.webp", alt: "VS Code with the panel of unused images, the code in the middle and one unused image previewed on the right" },
      { src: "/shots/unused-assets-finder/delete-all-confirm.webp", alt: "Unused Assets Finder asking for confirmation before deleting all nine unused images" },
    ],
    links: [
      { label: "VS Code Marketplace", href: "https://marketplace.visualstudio.com/items?itemName=shuheb.unused-assets-finder" },
      { label: "GitHub", href: "https://github.com/imShuheb/unusedFiles-extension-vs-code" },
    ],
  },
  {
    slug: "b-hero",
    title: "B-Hero",
    tagline: "A blood donation app that connects people in need with nearby donors.",
    year: "2024 – 2025",
    kind: "Community",
    tier: "featured",
    stack: ["React Native", "Expo", "TypeScript", "Firebase", "Google Maps"],
    cover: "Three B-Hero screens: a list of blood requests, requests pinned on a map, and the dashboard",
    problem:
      "When someone needs blood urgently, the request usually travels through forwarded messages and reaches donors who are too far away to help.",
    solution:
      "B-Hero lets a person post a blood request and shows it to donors close to them. Donors register and see open requests on a map.",
    highlights: [
      "Post and manage blood requests.",
      "Donors see nearby requests on Google Maps, matched by distance.",
      "Sign in with email or Google.",
      "Donor profile and request dashboard.",
    ],
    built: [
      { part: "Mobile app", detail: "React Native with Expo and TypeScript, using device location and Google Maps." },
      { part: "Backend", detail: "Firebase for authentication and data." },
    ],
    images: [
      { src: "/shots/b-hero/map.webp", alt: "City map with a coloured pin for each nearby blood request, and buttons to call, get directions or accept the open one", tall: true },
      { src: "/shots/b-hero/requests.webp", alt: "Blood requests within a 25 km search radius, with blood group, when it is needed and how far away it is", tall: true },
      { src: "/shots/b-hero/profile-request.webp", alt: "Profile with donation totals and one of the user's own requests, showing the donor who accepted it", tall: true },
      { src: "/shots/b-hero/create-request.webp", alt: "Form for a new blood request with patient, phone, gender, blood group, reason, date and time", tall: true },
    ],
  },
];

export const featured = projects.filter((p) => p.tier === "featured");
