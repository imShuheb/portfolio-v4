// Personal details, experience and toolbox. Edit here; pages read from this file.
// The three older portfolios show the same content: run `npm run sync` after a change.

export const site = {
  name: "Mohammed Shuheb",
  role: "Full Stack Developer",
  location: "Bengaluru, India",
  url: "https://imshuheb.in",
  email: "mshuheb8@gmail.com",
  github: "https://github.com/imShuheb",
  linkedin: "https://www.linkedin.com/in/imshuheb",
  resume: "/Mohammed_Shuheb.pdf",
  // resume: "/Mohammed_Shuheb_Resume.docx",
  description:
    "Full stack developer in Bengaluru building multi-tenant SaaS: React and Next.js frontends, Node.js microservices, and the Kubernetes pipeline that ships them.",
  previous: [
    { label: "v3", href: "https://v3.imshuheb.in" },
    { label: "v2", href: "https://v2.imshuheb.in" },
    { label: "v1", href: "https://v1.imshuheb.in" },
  ],
};

export const about = [
  "I'm Mohammed Shuheb, a full stack developer based in Bengaluru. I started writing code in school, and since October 2022 I have worked at Kandra Digitals on SkillDeck, a multi-tenant SaaS platform.",
  "My work runs across the stack. On a typical feature I build the interface in React or Next.js, the API and service logic in Node.js, and the deployment that gets it to production on Kubernetes. I also lead a small team, which means code reviews, estimation and helping people get unstuck.",
  "Outside work I build products of my own: an API monitoring service, a self-hosted storage explorer and a URL shortener.",
];

interface Job {
  role: string;
  company: string;
  place: string;
  dates: string;
  summary: string;
  points?: string[];
  tools: string[];
  href?: string;
}

export const experience: Job[] = [
  {
    role: "Full Stack Developer",
    company: "Kandra Digitals",
    place: "Bengaluru, India",
    dates: "October 2022 – Present",
    summary:
      "Building and maintaining SkillDeck, a multi-tenant SaaS platform used by more than 50 organisations, across frontend, backend and infrastructure. I also lead a small team of engineers.",
    points: [
      "Main developer of the API gateway: every request is authenticated, pinned to its customer and rate limited before it reaches a service.",
      "Main developer of the learning service and the learner app: courses, cohorts, quizzes, certificates and live classes.",
      "Built most of the dashboard that customers use to run their website, leads, courses and payments.",
      "Sped up the public content API with layered caching, better indexes and lists that load one page at a time.",
      "Set up much of the delivery pipeline: container builds, Helm charts and rolling deploys to Kubernetes.",
      "Worked on modules across the platform, including CMS, CRM, payments, billing and ticketing.",
    ],
    tools: ["React", "Next.js", "TypeScript", "Node.js", "Express", "MongoDB", "PostgreSQL", "Redis", "RabbitMQ", "Docker", "Kubernetes", "DigitalOcean"],
    href: "/work/skilldeck",
  },
  {
    role: "Digital Publishing Developer (Intern)",
    company: "Dataactor e-Publisher",
    place: "India",
    dates: "December 2021 – January 2022",
    summary:
      "XML formatting and transformation for digital publishing: preparing, validating and laying out content for e-magazines.",
    tools: ["XML", "XSLT"],
  },
];

// Toolbox shown as icon tiles. `icon` is a Simple Icons slug (simpleicons.org);
// leave it out to show a text badge instead.
export const toolbox = [
  {
    area: "Frontend",
    items: [
      { name: "React", icon: "react" },
      { name: "Next.js", icon: "nextdotjs" },
      { name: "TypeScript", icon: "typescript" },
      { name: "JavaScript", icon: "javascript" },
      { name: "Redux Toolkit", icon: "redux" },
      { name: "React Query", icon: "reactquery" },
      { name: "Tailwind CSS", icon: "tailwindcss" },
    ],
  },
  {
    area: "Backend",
    items: [
      { name: "Node.js", icon: "nodedotjs" },
      { name: "NestJS", icon: "nestjs" },
      { name: "Express", icon: "express" },
      { name: "Fastify", icon: "fastify" },
      { name: "Go", icon: "go" },
      { name: "Python", icon: "python" },
      { name: "FastAPI", icon: "fastapi" },
      { name: "JWT", icon: "jsonwebtokens" },
    ],
  },
  {
    area: "Data",
    items: [
      { name: "PostgreSQL", icon: "postgresql" },
      { name: "MongoDB", icon: "mongodb" },
      { name: "Redis", icon: "redis" },
      { name: "RabbitMQ", icon: "rabbitmq" },
      { name: "OpenSearch", icon: "opensearch" },
    ],
  },
  {
    area: "Cloud & DevOps",
    items: [
      { name: "AWS" },
      { name: "DigitalOcean", icon: "digitalocean" },
      { name: "Cloudflare", icon: "cloudflare" },
      { name: "Docker", icon: "docker" },
      { name: "Kubernetes", icon: "kubernetes" },
      { name: "Helm", icon: "helm" },
      { name: "Terraform", icon: "terraform" },
      { name: "OpenTelemetry", icon: "opentelemetry" },
      { name: "GitHub Actions", icon: "githubactions" },
      { name: "Jenkins", icon: "jenkins" },
    ],
  },
  {
    area: "AI & LLMs",
    items: [
      { name: "Gemini", icon: "googlegemini" },
      { name: "OpenAI", icon: "openai" },
      { name: "Mistral", icon: "mistralai" },
      { name: "Groq" },
    ],
  },
];
