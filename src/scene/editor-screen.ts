// Paints the editor on the big screen in the snow. Its colours match Ide.astro,
// so the camera can fly into the screen and land in the real thing.
export const SCREEN_W = 1536;
export const SCREEN_H = 960;

const C = { bg: "#101b38", side: "#0c152d", line: "#24345c", text: "#dbe6fb", dim: "#8496bd", key: "#ff9d6c", str: "#a9dba0", name: "#8fbcff", note: "#7385ae" };
type Token = [text: string, colour: string];
const CODE: Token[][] = [
  [["// Everything you just flew over started here.", C.note]],
  [],
  [["const ", C.key], ["developer", C.name], [" = {", C.text]],
  [["  name: ", C.text], ['"Mohammed Shuheb"', C.str], [",", C.text]],
  [["  based: ", C.text], ['"Bengaluru, India"', C.str], [",", C.text]],
  [["  building: ", C.text], ['"SkillDeck, at Kandra Digitals"', C.str], [",", C.text]],
  [["  openTo: [", C.text], ['"full stack"', C.str], [", ", C.text], ['"backend"', C.str], ["],", C.text]],
  [["};", C.text]],
  [],
  [["await ", C.key], ["write", C.name], ["(feature)", C.text]],
  [["  .", C.text], ["then", C.name], ["(review)", C.text]],
  [["  .", C.text], ["then", C.name], ["(deploy);", C.text]],
];
const FILES = ["apipulse.ts", "private-storage.go", "shortli.tsx", "event-ecosystem.ts", "counselling.ts", "archivemaster.py", "unused-assets.ts", "b-hero.tsx"];
const TOTAL = CODE.flat().reduce((n, [t]) => n + t.length, 0);

export function drawEditor(c: CanvasRenderingContext2D, progress: number) {
  const mono = '"Geist Mono Variable", monospace';
  c.fillStyle = C.bg;
  c.fillRect(0, 0, SCREEN_W, SCREEN_H);
  c.fillStyle = C.side;
  c.fillRect(0, 0, 330, SCREEN_H);
  c.fillRect(330, 0, SCREEN_W, 62);
  c.fillStyle = C.bg;
  c.fillRect(330, 0, 250, 62);
  c.fillStyle = C.line;
  c.fillRect(329, 0, 2, SCREEN_H);
  c.fillRect(330, 760, SCREEN_W, 2);
  c.textBaseline = "middle";
  c.font = `500 22px ${mono}`;
  FILES.forEach((f, i) => {
    c.fillStyle = C.dim;
    c.fillText(f, 34, 100 + i * 44);
  });
  c.fillStyle = C.text;
  c.fillText("developer.ts", 366, 32);

  let left = Math.floor(TOTAL * progress);
  c.font = `500 31px ${mono}`;
  for (let row = 0; row < CODE.length; row++) {
    const y = 122 + row * 51;
    c.fillStyle = "#4a5c88";
    c.fillText(String(row + 1).padStart(2), 362, y);
    let x = 430;
    for (const [text, colour] of CODE[row]) {
      const part = text.slice(0, Math.max(0, left));
      left -= text.length;
      c.fillStyle = colour;
      c.fillText(part, x, y);
      x += c.measureText(part).width;
    }
    if (left <= 0) {
      c.fillStyle = "#ffb066";
      c.fillRect(x + 3, y - 20, 4, 40);
      break;
    }
  }
  c.font = `500 25px ${mono}`;
  c.fillStyle = "#ffb066";
  c.fillText("$", 366, 812);
  c.fillStyle = C.text;
  c.fillText("open projects", 394, 812);
}
