// The world the flight passes through, built from code: no models and no image files.
// Every object is an instance of one of two shapes, a rounded box or a round body, so the
// graphics card draws thousands of them in a few calls. Units are metres, y is up, and the
// camera travels along x: town, container yard, storage tanks, plaza, and the house with the desk.

export type Vec3 = [x: number, y: number, z: number];
type Quat = [x: number, y: number, z: number, w: number];

/** Which procedural material an instance has. The numbers are repeated in shaders.ts. */
const KIND = { plain: 0, ground: 1, container: 2, rack: 3, wood: 4, screen: 5, drum: 6, glow: 7, wall: 8, tile: 9 } as const;

interface Look {
  colour: string;
  kind?: keyof typeof KIND;
  rough?: number;
  metal?: number;
  /** Light it gives off. */
  glow?: number;
  /** Radius of its rounded edges. */
  bevel?: number;
  /** Width of the top compared with the bottom. */
  taper?: number;
  turn?: Quat;
  /** The moving part it belongs to; see rigs(). 0 stands still. */
  rig?: number;
}

/** Instances that are drawn, or skipped, together. */
export interface Batch {
  /** "thin" is a round body with fewer sides, for masts, rails and small lamps. */
  shape: "box" | "round" | "thin";
  data: Float32Array;
  count: number;
  centre: Vec3;
  radius: number;
  /** Never skipped, because its parts move. */
  moves: boolean;
}
export const FLOATS = 20; // per instance: position+bevel, half size+taper, rotation, colour+roughness, kind+metal+glow+rig

/** The town's street grid. The shader repeats these to light the streets. */
export const GRID = 13;
export const LAMP = { off: 1.9, height: 3.9 };
const inTown = (x: number, z: number) => z < -26 || (x < 45 && z < 28);

/** The desk monitor. Its picture has the shape of editor-screen.ts, 16:10. */
export const MONITOR = { at: [215.55, 1.225, -8.33] as Vec3, half: [0.48, 0.3] as const };

/** Lamps with a place of their own, besides the street lamps: place, reach, colour. */
export const LIGHTS: { at: Vec3; reach: number; colour: Vec3 }[] = [
  { at: [70, 11, 10], reach: 30, colour: [190, 122, 62] },
  { at: [92, 12, 6], reach: 28, colour: [150, 92, 44] },
  { at: [118, 6, -1], reach: 22, colour: [6, 13, 28] },
  { at: [130, 7, -5], reach: 22, colour: [5, 20, 13] },
  { at: [141, 6, 1], reach: 22, colour: [26, 8, 6] },
  { at: [174, 7, -7], reach: 22, colour: [14, 24, 50] },
  { at: [217.6, 2.7, -5.2], reach: 7, colour: [3.4, 1.9, 0.9] },
  { at: [215.55, 1.3, -7.75], reach: 2.6, colour: [0.10, 0.17, 0.36] },
];
/** The desk lamp has a shadow map of its own. */
export const DESK_LAMP = { at: [216.16, 1.3, -7.98] as Vec3, to: [215.86, 0.76, -7.88] as Vec3 };

/** Places the tool pins point at. `rides` is the moving part a place belongs to; see rigs(). */
export const MARKS: Record<string, { at: Vec3; rides?: number }> = {
  "GitHub Actions": { at: [73.4, 12.6, 1.5] },
  Docker: { at: [76.8, 7.2, 2.7], rides: 2 },
  Cloudflare: { at: [88, 11, -14] },
  Kubernetes: { at: [72.4, 6.6, -6.6] },
  Helm: { at: [75, 3.2, -5.3] },
  DigitalOcean: { at: [84.4, 2.6, -5.3] },
};

/* ---------- camera ---------- */
export interface View {
  at: Vec3;
  look: Vec3;
  /** Vertical angle in degrees, of a 16:9 picture. */
  angle: number;
  /** Distance in focus, and how quickly things blur away from it. */
  focus: number;
  blur: number;
  /** Radius of the area with shadows. */
  shade: number;
  /** Which part of the picture a narrower screen keeps, 0 (left) to 1 (right). */
  crop: number;
}
const key = (stop: number, at: Vec3, look: Vec3, angle: number, focus: number, blur: number, shade: number, crop: number) => ({ stop, at, look, angle, focus, blur, shade, crop });
const KEYS = [
  key(0, [-13, 19.5, 45], [9.5, 10.2, -5], 34, 66, 0.009, 62, 0.76),
  key(0.5, [26, 13, 41], [56, 6, 0], 38, 40, 0.012, 46, 0.6),
  key(1, [59, 6, 25], [70.8, 6.9, -2], 38, 30, 0.011, 32, 0.72),
  key(1.5, [90, 7, 24], [111, 4.6, -8], 38, 32, 0.013, 36, 0.6),
  key(2, [112, 7.4, 17], [122.5, 4.4, -12], 38, 16, 0.045, 32, 0.66),
  key(2.5, [141, 7, 21], [161, 2.6, -8], 38, 30, 0.014, 34, 0.6),
  key(3, [163, 9.5, 14], [171, 1.4, -7], 38, 11, 0.04, 26, 0.68),
  key(3.45, [201, 4.6, 15], [213, 2, -4], 38, 20, 0.014, 17, 0.6),
  key(3.75, [214.6, 1.85, 1.6], [215, 1.5, -7], 38, 9, 0.014, 8, 0.6),
  key(4, [214.55, 1.52, -5.75], [215.06, 1.14, -8.3], 35, 2.72, 0.017, 4.6, 0.7),
];
const LAST = KEYS.length;
type Key = (typeof KEYS)[number];

/** Half the height and half the width of the view, one metre away. */
export function spread(angle: number, aspect: number) {
  const y = Math.tan((angle * Math.PI) / 360), x = (y * 16) / 9;
  return aspect < 16 / 9 ? { x: y * aspect, y, spare: x - y * aspect } : { x, y: x / aspect, spare: 0 };
}

/** The camera at a stop from 0 to 5, on one smooth curve through all the keys. */
export function cameraAt(stop: number, aspect: number): View {
  // The last key depends on the screen: the monitor's picture has to fill it.
  const { at, half } = MONITOR, angle = 35, fit = spread(angle, aspect);
  const away = 0.985 * Math.min(half[0] / fit.x, half[1] / fit.y);
  const end: Key = { stop: 5, at: [at[0], at[1], at[2] + away], look: at, angle, focus: away, blur: 0, shade: 4.6, crop: 0.5 };
  const keyAt = (i: number) => (i >= LAST ? end : KEYS[Math.max(0, i)]);
  let i = 0;
  while (i < LAST - 1 && stop > KEYS[i + 1].stop) i++;
  const p0 = keyAt(i - 1), p1 = keyAt(i), p2 = keyAt(i + 1), p3 = keyAt(i + 2);
  const step = p2.stop - p1.stop, t = Math.min(1, Math.max(0, (stop - p1.stop) / step));
  // Into the monitor the camera goes straight, without the curve swinging it past the desk.
  const straight = i === LAST - 1;
  const curve = (a: number, b: number, c: number, d: number) => {
    const into = i === 0 || straight ? 0 : ((c - a) / (p2.stop - p0.stop)) * step;
    const out = straight || i === LAST - 2 ? 0 : ((d - b) / (p3.stop - p1.stop)) * step;
    const t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * into + (3 * t2 - 2 * t3) * c + (t3 - t2) * out;
  };
  const place = (name: "at" | "look") => [0, 1, 2].map((n) => curve(p0[name][n], p1[name][n], p2[name][n], p3[name][n])) as Vec3;
  const s = t * t * (3 - 2 * t);
  const blend = (name: "angle" | "focus" | "blur" | "shade" | "crop") => p1[name] + (p2[name] - p1[name]) * s;
  return { at: place("at"), look: place("look"), angle: blend("angle"), focus: blend("focus"), blur: blend("blur"), shade: blend("shade"), crop: blend("crop") };
}

/* ---------- moving parts ---------- */
export const RIGS = 8;
/** Where each moving part is: 1 crane trolley, 2 the container it carries, 3 to 7 trucks. */
export function rigs(time: number, out: Float32Array) {
  // The crane lifts, travels, lowers, and comes back empty-handed never: the box just swings along.
  const along = Math.sin(time * 0.22) * 4.2, lift = Math.sin(time * 0.31 + 0.6) * 1.1;
  out.set([along, 0, 0, 0], 4);
  out.set([along, lift, Math.sin(time * 0.9) * 0.05, 0], 8);
  const loop = (from: number, length: number, speed: number, late: number) => from + ((((time * speed + late) % length) + length) % length);
  out.set([loop(-90, 330, 5.2, 118), 0, -24.4, 0], 12);
  out.set([loop(-90, 330, 5.2, 200), 0, -24.4, 0], 16);
  out.set([240 - loop(0, 330, 4.4, 95), 0, -27.6, 0], 20);
  out.set([240 - loop(0, 330, 4.4, 230), 0, -27.6, 0], 24);
  out.set([loop(-60, 100, 3.6, 52), 0, 14.5, 0], 28);
}

/* ---------- building blocks ---------- */
const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as Vec3;
const around = (axis: Vec3, angle: number): Quat => {
  const s = Math.sin(angle / 2);
  return [axis[0] * s, axis[1] * s, axis[2] * s, Math.cos(angle / 2)];
};
const yaw = (angle: number) => around([0, 1, 0], angle);
/** The rotation that lays an upright body from a to b. */
function toward(a: Vec3, b: Vec3): { middle: Vec3; half: number; turn: Quat } {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), [x, y, z] = d.map((v) => v / l);
  const w = Math.sqrt(Math.max(1e-6, (1 + y) / 2));
  return { middle: a.map((v, i) => (v + b[i]) / 2) as Vec3, half: l / 2, turn: w < 0.01 ? [1, 0, 0, 0] : [z / (2 * w), 0, -x / (2 * w), w] };
}

export function buildWorld(small: boolean): Batch[] {
  // The same numbers at every visit, so the world matches the still pictures of it.
  let seed = 20261230;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const between = (a: number, b: number) => a + random() * (b - a);
  const pick = <T,>(list: readonly T[]) => list[Math.floor(random() * list.length)];

  const parts = new Map<string, number[]>();
  let zone = "";
  function add(form: "box" | "round", at: Vec3, half: Vec3, look: Look) {
    const shape = form === "round" && zone !== "house" && Math.max(half[0], half[2]) < 0.35 ? "thin" : form;
    const { kind = "plain", rough = 0.6, metal = 0, glow = 0, taper = 1, turn = [0, 0, 0, 1], rig = 0 } = look;
    const bevel = Math.min(look.bevel ?? 0.04, ...half);
    // Objects are grouped by place, so that whole groups out of view can be skipped.
    const id = `${rig ? "moving" : zone || `${Math.floor(at[0] / 45)},${Math.floor(at[2] / 60)}`}|${shape}`;
    if (!parts.has(id)) parts.set(id, []);
    parts.get(id)!.push(...at, bevel, ...half, taper, ...turn, ...linear(look.colour), rough, KIND[kind], metal, glow, rig);
  }
  const box = (at: Vec3, half: Vec3, look: Look) => add("box", at, half, look);
  const round = (at: Vec3, radius: number, half: number, look: Look) => add("round", at, [radius, half, radius], look);
  const ball = (at: Vec3, radius: number, look: Look) => add("round", at, [radius, radius, radius], { bevel: radius, ...look });
  const rod = (a: Vec3, b: Vec3, radius: number, look: Look) => {
    const { middle, half, turn } = toward(a, b);
    round(middle, radius, half, { bevel: radius * 0.3, ...look, turn });
  };

  const STEEL = "#8b97ad", DARK = "#1a2238", AMBER = "#ffab5c", BLUE = "#5f9dff";

  /* ---------- ground and hills ---------- */
  zone = "ground";
  box([80, -0.5, -60], [520, 0.5, 330], { colour: "#dfe9f7", kind: "ground", rough: 0.82, bevel: 0 });
  zone = "hills";
  for (let i = 0; i < 26; i++) {
    const h = between(20, 52), r = between(55, 100);
    add("round", [-190 + i * 22 + between(-8, 8), h * 0.5, between(-270, -205)], [r, h, r * 0.7], { colour: "#9fb2d2", rough: 0.9, taper: between(0.03, 0.12), bevel: 4 });
  }

  /* ---------- the town: server racks as buildings ---------- */
  zone = "";
  const WALLS = ["#24304f", "#1c2743", "#2c3857", "#1f2b4c", "#33405f", "#28324a"];
  const LAMP_POST: Look = { colour: "#27314a", metal: 0.8, rough: 0.45 };
  function tower(x: number, z: number, h: number, w: number, d: number) {
    const wall = pick(WALLS), base = Math.min(w, d);
    box([x, 0.25, z], [w + 0.35, 0.25, d + 0.35], { colour: "#59647d", rough: 0.85, bevel: 0.05 });
    box([x, 0.5 + h / 2, z], [w, h / 2, d], { colour: wall, kind: "rack", rough: 0.68, metal: 0.3, bevel: 0.12, glow: 1 });
    // The rounded lip holds the snow.
    box([x, h + 0.62, z], [w + 0.16, 0.2, d + 0.16], { colour: "#46526e", metal: 0.6, rough: 0.5, bevel: 0.1 });
    let top = h + 0.8;
    if (random() < 0.45 && h > 7) {
      const up = between(1.6, h * 0.35);
      box([x, top + up / 2, z], [w * 0.62, up / 2, d * 0.62], { colour: wall, kind: "rack", rough: 0.68, metal: 0.3, bevel: 0.1, glow: 1 });
      top += up;
      box([x, top + 0.08, z], [w * 0.62 + 0.1, 0.1, d * 0.62 + 0.1], { colour: "#46526e", metal: 0.6, rough: 0.5, bevel: 0.06 });
    } else {
      for (let k = 0; k < 2; k++) round([x + (k ? 1 : -1) * w * 0.42, top + 0.25, z + between(-0.3, 0.3) * d], base * 0.24, 0.3, { colour: "#5b6780", metal: 0.8, rough: 0.4, bevel: 0.06 });
      box([x, top + 0.3, z - d * 0.45], [w * 0.25, 0.35, d * 0.2], { colour: "#3c4762", metal: 0.5, rough: 0.6, bevel: 0.05 });
    }
    if (random() < 0.5) {
      const mast = between(1.6, 3.6);
      round([x + w * 0.2, top + mast / 2, z], 0.05, mast / 2, { colour: STEEL, metal: 0.9, rough: 0.4 });
      ball([x + w * 0.2, top + mast, z], 0.16, { colour: random() < 0.6 ? "#ff6a3c" : BLUE, kind: "glow", glow: 9 });
    }
    // A light strip up one corner.
    if (random() < 0.55) box([x + w + 0.03, 0.8 + h * 0.46, z + d + 0.03], [0.06, h * 0.42, 0.06], { colour: random() < 0.6 ? AMBER : BLUE, kind: "glow", glow: 3.2, bevel: 0.02 });
  }
  const HOLDER: [number, number] = [2, -1]; // the cell under the big screen
  for (let ix = -8; ix < 21; ix++) {
    for (let iz = small ? -8 : -10; iz < 2; iz++) {
      const x = (ix + 0.5) * GRID, z = (iz + 0.5) * GRID;
      if (!inTown(x, z) || (ix === HOLDER[0] && iz === HOLDER[1])) continue;
      if (random() < 0.06) continue;
      const near = z > -26, far = Math.max(0, -z - 30) / 100;
      let h = near ? between(3.5, 9) : between(6, 15) + far * between(4, 16);
      if (!near && random() < 0.1) h += between(8, 14);
      if (z > 12) h = between(3, 5.5);
      tower(x + between(-0.4, 0.4), z + between(-0.4, 0.4), h, between(2.7, 3.8), between(2.7, 3.8));
    }
  }
  for (let ix = -8; ix <= 20; ix++) {
    for (let iz = -9; iz <= 2; iz++) {
      const x = ix * GRID + LAMP.off, z = iz * GRID + LAMP.off;
      if (!inTown(x, z)) continue;
      round([x, LAMP.height / 2, z], 0.07, LAMP.height / 2, LAMP_POST);
      box([x - 0.3, LAMP.height + 0.06, z - 0.3], [0.42, 0.05, 0.1], { ...LAMP_POST, turn: yaw(-Math.PI / 4) });
      ball([x - 0.5, LAMP.height - 0.06, z - 0.5], 0.17, { colour: "#ffc27e", kind: "glow", glow: 13 });
    }
  }
  // The big screen over the town shows the code this all begins with.
  {
    const x = (HOLDER[0] + 0.5) * GRID, z = (HOLDER[1] + 0.5) * GRID, h = 9, turn = yaw(-0.52);
    tower(x, z, h, 4, 4);
    const put = (dx: number, y: number, dz: number): Vec3 => [x + dx * Math.cos(0.52) - dz * Math.sin(0.52), y, z + dx * Math.sin(0.52) + dz * Math.cos(0.52)];
    for (const side of [-3.4, 3.4]) rod(put(side, h + 0.6, -0.6), put(side, h + 3.4, -0.6), 0.18, { colour: STEEL, metal: 0.9, rough: 0.4 });
    box(put(0, h + 6.9, 0), [7.25, 4.6, 0.32], { colour: "#141c33", metal: 0.8, rough: 0.35, bevel: 0.12, turn });
    box(put(0, h + 6.9, 0.34), [7.04, 4.4, 0.03], { colour: "#ffffff", kind: "screen", glow: 1, bevel: 0, turn });
  }

  /* ---------- the container yard ---------- */
  const PAINT = ["#c4501c", "#1d4a8c", "#e2e4e6", "#13707a", "#e08a24", "#a8301f", "#c4501c", "#4d6a94"];
  const crate = (at: Vec3, colour: string, rig = 0, turn?: Quat) =>
    box(at, [3, 1.3, 1.22], { colour, kind: "container", rough: 0.5, metal: 0.25, bevel: 0.05, rig, turn });
  for (let c = 0; c < 5; c++) {
    for (let r = 0; r < 7; r++) {
      const full = Math.min(r < 2 ? 2 : 5, Math.floor(between(1, 5.6)));
      for (let k = 0; k < full; k++) crate([66 + c * 6.5 + between(-0.08, 0.08), 1.32 + k * 2.62, -6.6 - r * 2.62 + between(-0.05, 0.05)], pick(PAINT));
    }
  }
  crate([65.5, 1.32, 3.8], "#24497f", 0, yaw(0.5));
  // The crane
  const CRANE: Look = { colour: "#e07a28", rough: 0.42, metal: 0.35, bevel: 0.06 };
  for (const x of [66.5, 91]) {
    for (const z of [-3, 6]) {
      rod([x + (x < 80 ? -0.9 : 0.9), 0.4, z], [x, 13.4, z], 0.3, CRANE);
      box([x + (x < 80 ? -0.9 : 0.9), 0.4, z], [0.7, 0.4, 0.5], { colour: "#2a3347", metal: 0.7 });
    }
    box([x, 13.6, 1.5], [0.34, 0.34, 5.2], CRANE);
    rod([x, 7, -3], [x, 7, 6], 0.16, CRANE);
    rod([x, 7, -3], [x, 13.2, 6], 0.12, CRANE);
  }
  for (const z of [0.3, 2.7]) {
    box([78.75, 14.3, z], [15.4, 0.42, 0.18], CRANE);
    for (let i = 0; i < 15; i++) {
      const x = 64.2 + i * 2;
      rod([x, 14.7, z], [x + 1, 15.9, z], 0.06, CRANE);
      rod([x + 1, 15.9, z], [x + 2, 14.7, z], 0.06, CRANE);
    }
    rod([64.2, 15.9, z], [94.2, 15.9, z], 0.09, CRANE);
  }
  box([78.4, 13.6, 1.5], [1.3, 0.35, 1.5], { colour: "#2a3347", metal: 0.7, rough: 0.4, rig: 1 });
  box([80.3, 12.7, 1.5], [0.7, 0.8, 0.8], { ...CRANE, rig: 1 });
  box([80.3, 12.75, 2.32], [0.55, 0.45, 0.03], { colour: "#ffd9a0", kind: "glow", glow: 3, rig: 1 });
  box([78.4, 8.35, 1.5], [2.9, 0.12, 1.1], { colour: "#e8b13a", metal: 0.4, rough: 0.5, rig: 2 });
  for (const x of [-1.1, 1.1]) for (const z of [-0.8, 0.8]) round([78.4 + x, 11, 1.5 + z], 0.035, 2.7, { colour: "#11182a", metal: 0.9, rig: 2 });
  crate([78.4, 6.9, 1.5], "#2468b8", 2);
  // Floodlights, and the mast with the beacon
  for (const [x, z] of [[61.5, -4], [96, 2]] as const) {
    rod([x, 0, z], [x, 11.5, z], 0.14, { colour: STEEL, metal: 0.9, rough: 0.4 });
    box([x, 11.7, z], [1.2, 0.35, 0.18], { colour: "#ffd7a3", kind: "glow", glow: 7, turn: yaw(0.5) });
  }
  rod([99, 0, -14], [99, 17, -14], 0.2, { colour: STEEL, metal: 0.9, rough: 0.4 });
  ball([99, 17.2, -14], 0.4, { colour: "#ff7a2e", kind: "glow", glow: 9 });

  /* ---------- trucks ---------- */
  for (let i = 3; i < RIGS; i++) {
    const way = i === 5 || i === 6 ? -1 : 1, body: Look = { colour: pick(["#d9dee6", "#e07a28", "#31507f"]), rough: 0.35, metal: 0.3, rig: i, bevel: 0.14 };
    box([0, 0.75, 0], [4.6, 0.16, 0.95], { colour: DARK, metal: 0.6, rig: i });
    box([-1.1 * way, 2.2, 0], [3, 1.3, 1.22], { colour: pick(PAINT), kind: "container", rough: 0.5, metal: 0.25, bevel: 0.05, rig: i });
    box([3.4 * way, 1.75, 0], [0.95, 1.05, 1.1], body);
    box([4.36 * way, 2.1, 0], [0.02, 0.4, 0.95], { colour: "#0c1426", rough: 0.08, metal: 0.2, rig: i });
    for (const z of [-0.75, 0.75]) {
      ball([4.4 * way, 1.05, z], 0.17, { colour: "#fff0d0", kind: "glow", glow: 14, rig: i });
      box([-4.15 * way, 1.1, z], [0.04, 0.09, 0.16], { colour: "#ff3b24", kind: "glow", glow: 5, rig: i });
      for (const x of [-3, -1.9, 3.2]) round([x * way, 0.48, z * 1.2], 0.48, 0.16, { colour: "#10141f", rough: 0.9, bevel: 0.07, turn: around([1, 0, 0], Math.PI / 2), rig: i });
    }
  }

  /* ---------- the data stores: tanks shaped like the database symbol ---------- */
  const TANKS: [x: number, z: number, radius: number, floors: number, light: string][] = [
    [118.5, -13, 4.4, 3, "#4f8dff"], [130, -18, 5.2, 4, "#3fd08a"], [139, -10, 4, 3, "#ff5a48"], [148.5, -18, 4.8, 3, "#ffa04a"], [111, -23, 3.6, 4, "#4f8dff"],
  ];
  for (const [x, z, r, floors, light] of TANKS) {
    round([x, 0.3, z], r + 0.8, 0.3, { colour: "#6a7690", rough: 0.85, bevel: 0.08 });
    for (let k = 0; k < floors; k++) {
      const y = 0.75 + k * 3;
      round([x, y + 1.3, z], r, 1.22, { colour: "#9fb0cc", kind: "drum", metal: 0.85, rough: 0.34, bevel: 0.2 });
      round([x, y + 2.68, z], r - 0.22, 0.3, { colour: light, kind: "glow", glow: 1.7, bevel: 0.02 });
    }
    const top = 0.75 + floors * 3;
    round([x, top, z], r, 0.16, { colour: "#8090ae", metal: 0.8, rough: 0.4, bevel: 0.08 });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2, b = ((i + 1) / 26) * Math.PI * 2, e = r - 0.2;
      const p: Vec3 = [x + Math.cos(a) * e, top + 0.95, z + Math.sin(a) * e], q: Vec3 = [x + Math.cos(b) * e, top + 0.95, z + Math.sin(b) * e];
      round([p[0], top + 0.5, p[2]], 0.035, 0.48, { colour: STEEL, metal: 0.9 });
      rod(p, q, 0.035, { colour: STEEL, metal: 0.9 });
    }
    // Ladder
    for (let i = 0; i < floors * 6; i++) box([x - r * 0.5, 0.9 + i * 0.5, z + r * 0.9], [0.28, 0.03, 0.03], { colour: STEEL, metal: 0.9 });
  }
  const pipe = (points: Vec3[], radius: number, look: Look) => {
    for (let i = 1; i < points.length; i++) {
      rod(points[i - 1], points[i], radius, look);
      ball(points[i], radius * 1.25, { ...look, kind: "plain", glow: 0 });
    }
  };
  const PIPE: Look = { colour: "#aab8d0", metal: 0.9, rough: 0.28 };
  pipe([[118.5, 1.5, -9], [118.5, 1.5, -4.5], [139, 1.5, -4.5], [139, 1.5, -7]], 0.28, PIPE);
  pipe([[130, 1.5, -13], [130, 1.5, -4.5]], 0.28, PIPE);
  pipe([[139, 2.4, -6.5], [139, 2.4, -3.6], [152, 2.4, -3.6], [152, 2.4, -14]], 0.22, PIPE);
  // Light running along the ground from store to store. Metal 1 makes a glow travel.
  pipe([[106, 0.14, -2.2], [160, 0.14, -2.2]], 0.09, { colour: AMBER, kind: "glow", glow: 5, metal: 1 });
  pipe([[106, 0.14, -1.2], [160, 0.14, -1.2]], 0.09, { colour: BLUE, kind: "glow", glow: 5, metal: 1 });

  /* ---------- the plaza: a floor of tiles that moves like water ---------- */
  zone = "plaza";
  const size = small ? 26 : 36, step = 1.24;
  for (let i = 0; i < size; i++) {
    for (let k = 0; k < size; k++) {
      const x = 174 + (i - size / 2 + 0.5) * step, z = -8 + (k - size / 2 + 0.5) * step;
      if (Math.hypot(x - 174, z + 8) > (size / 2) * step) continue;
      box([x, 0.1, z], [0.585, 0.75, 0.585], { colour: random() < 0.12 ? "#3a4d7c" : "#22305a", kind: "tile", rough: 0.26, metal: 0.35, bevel: 0.06, glow: random() < 0.1 ? 1 : 0 });
    }
  }
  zone = "";
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2, x = 174 + Math.cos(a) * 25, z = -8 + Math.sin(a) * 25;
    if (z > 6 || z < -25) continue;
    box([x, 2, z], [0.32, 2, 0.32], { colour: "#2a3552", metal: 0.7, rough: 0.4, turn: yaw(-a) });
    box([x - Math.cos(a) * 0.34, 2, z - Math.sin(a) * 0.34], [0.03, 1.6, 0.08], { colour: i % 3 ? BLUE : AMBER, kind: "glow", glow: 5, turn: yaw(-a), bevel: 0.01 });
  }

  /* ---------- firs ---------- */
  const fir = (x: number, z: number, h: number) => {
    round([x, h * 0.1, z], h * 0.035, h * 0.12, { colour: "#4a382c", rough: 0.95 });
    for (let k = 0; k < 5; k++) {
      const r = h * (0.27 - k * 0.043);
      add("round", [x, h * (0.25 + k * 0.165), z], [r, h * 0.13, r], { colour: "#20443c", rough: 0.95, taper: 0.22, bevel: h * 0.02, turn: around([1, 0, 0], between(-0.05, 0.05)) });
    }
  };
  for (const [x, z] of [[198, -14], [202, -8], [205, -18], [207.5, -5.5], [223.5, -4], [226, -11], [230, -3], [222, -17], [195, -21], [234, -15], [104, -7], [101, 4], [156, -9], [154, 3], [193, -3], [239, -6]]) fir(x + between(-0.8, 0.8), z + between(-0.8, 0.8), between(4.2, 8));
  for (let i = 0; i < 46; i++) fir(-110 + i * 8 + between(-3, 3), between(-166, -152), between(8, 15));

  /* ---------- the house ---------- */
  zone = "house";
  const WALL: Look = { colour: "#7b4a3c", kind: "wall", rough: 0.88, bevel: 0.015 };
  const wall = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, look = WALL) =>
    box([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], look);
  const FRAME: Look = { colour: "#e9e4da", rough: 0.55, bevel: 0.012 };
  // Front, with the opening the camera comes in through
  wall(210.8, 213.1, 0, 3.5, -2.2, -2);
  wall(216.9, 219.2, 0, 3.5, -2.2, -2);
  wall(213.1, 216.9, 0, 0.45, -2.2, -2);
  wall(213.1, 216.9, 2.95, 3.5, -2.2, -2);
  // Back, with a wide window behind the desk
  wall(210.8, 213.5, 0, 3.5, -9.2, -9);
  wall(217.1, 219.2, 0, 3.5, -9.2, -9);
  wall(213.5, 217.1, 0, 0.98, -9.2, -9);
  wall(213.5, 217.1, 2.6, 3.5, -9.2, -9);
  wall(210.8, 211, 0, 3.5, -9, -2.2);
  wall(219, 219.2, 0, 3.5, -9, -2.2);
  for (const [x0, x1, y0, y1, z] of [[213.1, 216.9, 0.45, 2.95, -2.1], [213.5, 217.1, 0.98, 2.6, -9.1]]) {
    for (const x of [x0, x1]) wall(x - 0.05, x + 0.05, y0, y1, z - 0.13, z + 0.13, FRAME);
    for (const y of [y0, y1]) wall(x0 - 0.05, x1 + 0.05, y - 0.05, y + 0.05, z - 0.15, z + 0.17, FRAME);
  }
  for (const x of [214.7, 215.9]) wall(x - 0.025, x + 0.025, 1, 2.6, -9.13, -9.07, FRAME);
  // Roof, chimney, floor
  box([215, 3.62, -5.6], [4.7, 0.14, 4.2], { colour: "#3a4357", rough: 0.8, bevel: 0.06 });
  add("box", [215, 4.5, -5.6], [4.5, 0.8, 4], { colour: "#3a4357", rough: 0.85, taper: 0.45, bevel: 0.1 });
  box([217.6, 5, -6.6], [0.4, 1.1, 0.4], WALL);
  box([215, 0.0, -5.6], [4.1, 0.06, 3.5], { colour: "#8a5f3f", kind: "wood", rough: 0.42, bevel: 0.01 });
  // Outside lantern and drifts of snow against the wall
  box([217.6, 2.3, -1.9], [0.09, 0.16, 0.09], { colour: "#ffbe73", kind: "glow", glow: 10 });
  for (const [x, z, r] of [[211.6, -1.6, 1.2], [218.2, -1.5, 1.4], [220, -4, 1.5], [209.9, -5, 1.4]]) add("round", [x, 0, z], [r, 0.35, r * 0.7], { colour: "#e6eefa", rough: 0.9, bevel: 0.35, taper: 0.5 });

  /* ---------- the desk ---------- */
  const [mx, my, mz] = MONITOR.at, [mw, mh] = MONITOR.half, TOP = 0.76;
  const BLACK: Look = { colour: "#171b26", rough: 0.42, metal: 0.4, bevel: 0.006 };
  box([215.4, TOP - 0.022, -8.15], [1.15, 0.022, 0.44], { colour: "#a8703f", kind: "wood", rough: 0.36, bevel: 0.008 });
  for (const x of [214.34, 216.46]) for (const z of [-8.5, -7.8]) box([x, 0.38, z], [0.025, 0.36, 0.025], BLACK);
  // Monitor
  box([mx, my, mz - 0.022], [mw + 0.012, mh + 0.012, 0.014], BLACK);
  box([mx, my, mz - 0.004], [mw, mh, 0.004], { colour: "#ffffff", kind: "screen", glow: 1, bevel: 0 });
  box([mx, my - 0.05, mz - 0.06], [0.16, 0.12, 0.03], BLACK);
  rod([mx, TOP, mz - 0.1], [mx, my, mz - 0.08], 0.022, { colour: "#9aa3b5", metal: 0.95, rough: 0.28 });
  box([mx, TOP + 0.007, mz - 0.06], [0.15, 0.007, 0.1], { colour: "#9aa3b5", metal: 0.95, rough: 0.28, bevel: 0.005 });
  // Keyboard, one instance for each key
  const kx = 215.5, kz = -7.93;
  box([kx, TOP + 0.009, kz], [0.158, 0.009, 0.058], { colour: "#2b3244", metal: 0.6, rough: 0.4, bevel: 0.005 });
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 15; c++) {
      if (r === 4 && c > 4 && c < 10) continue;
      const accent = (r === 0 && c === 0) || (r === 2 && c === 14);
      box([kx - 0.143 + c * 0.0204, TOP + 0.0215, kz - 0.042 + r * 0.021], [0.0088, 0.0045, 0.0088], { colour: accent ? "#ff8a3c" : c < 2 || c > 12 ? "#6f7c98" : "#e8ebf1", rough: 0.55, bevel: 0.0025 });
    }
  }
  box([kx, TOP + 0.0215, kz + 0.042], [0.05, 0.0045, 0.0088], { colour: "#e8ebf1", rough: 0.55, bevel: 0.0025 });
  add("round", [215.78, TOP + 0.013, -7.9], [0.03, 0.014, 0.047], { colour: "#e8ebf1", rough: 0.4, bevel: 0.012 });
  // Lamp
  const BRASS: Look = { colour: "#d98a3d", metal: 0.85, rough: 0.28 };
  round([216.4, TOP + 0.012, -8.28], 0.085, 0.012, { ...BRASS, bevel: 0.006 });
  rod([216.4, TOP, -8.28], [216.44, 1.14, -8.3], 0.0085, BRASS);
  rod([216.44, 1.14, -8.3], [216.19, 1.36, -8.0], 0.0085, BRASS);
  ball([216.44, 1.14, -8.3], 0.016, BRASS);
  {
    const [x, y, z] = DESK_LAMP.at, turn = toward(DESK_LAMP.to, DESK_LAMP.at).turn;
    add("round", [x + 0.02, y + 0.055, z - 0.005], [0.085, 0.05, 0.085], { ...BRASS, taper: 0.4, bevel: 0.006, turn });
    ball([x, y - 0.004, z], 0.032, { colour: "#ffd9a6", kind: "glow", glow: 7 });
  }
  // Mug, books, a plant, a small server and a shelf
  round([215.02, TOP + 0.05, -7.88], 0.04, 0.05, { colour: "#e6e9ef", rough: 0.25, bevel: 0.01 });
  round([215.02, TOP + 0.0965, -7.88], 0.034, 0.005, { colour: "#2a1710", rough: 0.12, bevel: 0.002 });
  const COVERS = ["#c65a2c", "#27518f", "#e4dfd3", "#2f6f6a", "#8c3730", "#e0a04a"];
  let y = TOP;
  for (let i = 0; i < 4; i++) {
    const thick = between(0.013, 0.022);
    box([214.66 + between(-0.01, 0.01), y + thick, -8.22], [0.12 - i * 0.006, thick, 0.085], { colour: COVERS[i], rough: 0.6, bevel: 0.004, turn: yaw(between(-0.2, 0.2)) });
    y += thick * 2;
  }
  round([214.66, y + 0.055, -8.22], 0.055, 0.055, { colour: "#e6ddcf", rough: 0.7, taper: 1.25, bevel: 0.008 });
  for (let i = 0; i < 22; i++) {
    const a = i * 2.4, lean = between(0.25, 1.05), l = between(0.07, 0.13);
    const from: Vec3 = [214.66, y + 0.1, -8.22], to: Vec3 = [from[0] + Math.cos(a) * Math.sin(lean) * l * 2, from[1] + Math.cos(lean) * l * 2, from[2] + Math.sin(a) * Math.sin(lean) * l * 2];
    const { middle, half, turn } = toward(from, to);
    add("round", middle, [0.017, half, 0.005], { colour: i % 3 ? "#3d7a4d" : "#5c9a5a", rough: 0.5, bevel: 0.005, taper: 0.3, turn });
  }
  box([214.98, TOP + 0.075, -8.32], [0.07, 0.075, 0.1], { colour: "#222a3e", metal: 0.7, rough: 0.35, bevel: 0.01 });
  for (let i = 0; i < 5; i++) box([214.944 + i * 0.018, TOP + 0.12, -8.219], [0.004, 0.004, 0.002], { colour: i === 3 ? AMBER : "#54e08c", kind: "glow", glow: 6, bevel: 0.001 });
  for (const h of [1.55, 2.05]) {
    box([217.95, h, -8.85], [0.7, 0.018, 0.14], { colour: "#a8703f", kind: "wood", rough: 0.4, bevel: 0.006 });
    for (let x = 217.33; x < 218.3; ) {
      const thick = between(0.012, 0.028), tall = between(0.1, 0.145);
      box([x + thick, h + 0.018 + tall, -8.86], [thick, tall, 0.09], { colour: pick(COVERS), rough: 0.65, bevel: 0.004 });
      x += thick * 2 + 0.003;
    }
  }

  return [...parts].map(([id, list]) => {
    const data = new Float32Array(list), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
    for (let i = 0; i < data.length; i += FLOATS) {
      const reach = Math.hypot(data[i + 4], data[i + 5], data[i + 6]);
      for (let n = 0; n < 3; n++) {
        low[n] = Math.min(low[n], data[i + n] - reach);
        high[n] = Math.max(high[n], data[i + n] + reach);
      }
    }
    return {
      shape: id.split("|")[1] as Batch["shape"],
      data,
      count: data.length / FLOATS,
      centre: low.map((v, n) => (v + high[n]) / 2) as Vec3,
      radius: Math.hypot(...low.map((v, n) => high[n] - v)) / 2,
      moves: id.startsWith("moving"),
    } satisfies Batch;
  });
}

/* ---------- the two shapes ---------- */
/** Each corner point has a direction. The shader puts it at corner * (half size - bevel) + direction * bevel,
 *  so the edges stay equally round however far a body is stretched. */
export interface Shape {
  points: Float32Array; // corner, direction
  faces: Uint16Array;
}
export function roundedBox(): Shape {
  const points: number[] = [], faces: number[] = [];
  const id = (x: number, y: number, z: number, axis: number) => ((x > 0 ? 4 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 1 : 0)) * 3 + axis;
  const S = [-1, 1];
  for (const x of S) for (const y of S) for (const z of S) for (let axis = 0; axis < 3; axis++) points.push(x, y, z, axis === 0 ? x : 0, axis === 1 ? y : 0, axis === 2 ? z : 0);
  // Turns each triangle to face outwards.
  const tri = (a: number, b: number, c: number) => {
    const p = [a, b, c].map((i) => [0, 1, 2].map((n) => points[i * 6 + n] + points[i * 6 + 3 + n] * 0.5));
    const u = p[1].map((v, n) => v - p[0][n]), v = p[2].map((w, n) => w - p[0][n]);
    const out = (u[1] * v[2] - u[2] * v[1]) * p[0][0] + (u[2] * v[0] - u[0] * v[2]) * p[0][1] + (u[0] * v[1] - u[1] * v[0]) * p[0][2];
    faces.push(...(out > 0 ? [a, b, c] : [a, c, b]));
  };
  const quad = (a: number, b: number, c: number, d: number) => (tri(a, b, c), tri(a, c, d));
  const at = (axis: number, s: number, u: number, v: number, normal: number) => {
    const p = [0, 0, 0];
    p[axis] = s;
    p[(axis + 1) % 3] = u;
    p[(axis + 2) % 3] = v;
    return id(p[0], p[1], p[2], normal);
  };
  for (let axis = 0; axis < 3; axis++) {
    const next = (axis + 1) % 3;
    for (const s of S) {
      quad(at(axis, s, -1, -1, axis), at(axis, s, 1, -1, axis), at(axis, s, 1, 1, axis), at(axis, s, -1, 1, axis));
      for (const u of S) quad(at(axis, s, u, -1, axis), at(axis, s, u, 1, axis), at(axis, s, u, 1, next), at(axis, s, u, -1, next));
    }
  }
  for (const x of S) for (const y of S) for (const z of S) tri(id(x, y, z, 0), id(x, y, z, 1), id(x, y, z, 2));
  return { points: new Float32Array(points), faces: new Uint16Array(faces) };
}
export function roundBody(sides: number, rings: number): Shape {
  const points: number[] = [], faces: number[] = [], rows: [corner: number, y: number, out: number, up: number][] = [[0, -1, 0, -1]];
  for (const y of [-1, 1]) for (let i = 0; i <= rings; i++) {
    const a = ((y < 0 ? i / rings - 1 : i / rings) * Math.PI) / 2;
    rows.push([1, y, Math.cos(a), Math.sin(a)]);
  }
  rows.push([0, 1, 0, 1]);
  for (const [corner, y, out, up] of rows) for (let i = 0; i <= sides; i++) {
    const a = (i / sides) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    points.push(c * corner, y, s * corner, c * out, up, s * out);
  }
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < sides; i++) {
    const a = r * (sides + 1) + i, b = a + sides + 1;
    faces.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { points: new Float32Array(points), faces: new Uint16Array(faces) };
}
