// Works out where each tool in the toolbox was used, from the project data.
// Shown in the editor's Stack view and on the pins in the opening flight.
import { projects } from "./projects";
import { toolbox } from "./site";

// Tools used on SkillDeck, as listed in its case study.
const skilldeck = [
  "React", "Next.js", "TypeScript", "JavaScript", "Redux Toolkit", "Tailwind CSS", "Node.js", "Express", "JWT",
  "PostgreSQL", "MongoDB", "Redis", "RabbitMQ", "OpenSearch", "Docker", "Kubernetes", "Helm", "Terraform",
  "DigitalOcean", "Cloudflare", "GitHub Actions", "OpenTelemetry",
];

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function usedIn(tool: string) {
  const escaped = tool.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const word = new RegExp(`(^|[^a-z])${escaped}(?![a-z])`, "i");
  return {
    skilldeck: skilldeck.some((t) => t.toLowerCase() === tool.toLowerCase()),
    projects: projects.filter((p) => {
      const text = [...p.stack, ...p.built.map((b) => b.detail)].join(" | ");
      // React Native is its own thing, not a use of React on the web.
      return word.test(tool === "React" ? text.replaceAll("React Native", "") : text);
    }),
  };
}

const names = toolbox.flatMap((g) => g.items.map((i) => i.name));
export const toolUses: Record<string, string> = {
  ...Object.fromEntries(
    names.map((name) => {
      const u = usedIn(name);
      const places = [...(u.skilldeck ? ["SkillDeck"] : []), ...u.projects.map((p) => p.title)];
      return [name, places.length ? `Used in ${places.join(", ")}` : ""];
    }),
  ),
};
