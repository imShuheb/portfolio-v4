// Brand marks from the simple-icons package, inlined as SVG at build time.
import * as icons from "simple-icons";
import { toolbox } from "./site";

type SimpleIcon = { path: string; hex: string; title: string };

export function lookup(slug?: string): SimpleIcon | undefined {
  if (!slug) return undefined;
  const key = "si" + slug.charAt(0).toUpperCase() + slug.slice(1);
  return (icons as unknown as Record<string, SimpleIcon>)[key];
}

// The brand colour, unless it is too dark or too light to read on our backgrounds.
export function hoverColour(hex: string): string | undefined {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.12 && lum < 0.8 ? `#${hex}` : undefined;
}

/** Darkens a pale brand colour until it reads on white. */
function byDay(hex: string) {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  const k = Math.min(1, 0.42 / (lum || 1));
  return `rgb(${[r, g, b].map((v) => Math.round(v * k)).join(" ")})`;
}

// A toolbox tool's logo, or undefined. `style` goes on an element with the class "brand-mark",
// which picks the colour that reads in the current theme.
export function brandMark(name: string) {
  const mark = lookup(toolbox.flatMap((group) => group.items).find((item) => item.name === name)?.icon);
  return mark && { style: `--night:${hoverColour(mark.hex) ?? "#eef3ff"};--day:${byDay(mark.hex)}`, path: mark.path };
}
