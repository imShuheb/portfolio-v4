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

// A toolbox tool's logo in a colour that reads on the night blue, or undefined.
export function brandMark(name: string) {
  const mark = lookup(toolbox.flatMap((group) => group.items).find((item) => item.name === name)?.icon);
  return mark && { colour: hoverColour(mark.hex) ?? "#eef3ff", path: mark.path };
}
