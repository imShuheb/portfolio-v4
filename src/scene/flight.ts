// The flight: five pictures joined into one continuous camera move, drawn with WebGL2.
// Stops: 0 editor, 1 pipeline, 2 data, 3 platform, 4 desk, 5 inside the monitor on the desk.
// Soft snow falls in front of them, in focus at one depth and blurred nearer and further.
import { drawEditor, SCREEN_H, SCREEN_W } from "./editor-screen";

type Point = [x: number, y: number];
type Quad = [tl: Point, tr: Point, br: Point, bl: Point];
type Mat3 = number[]; // row-major

interface Shot {
  photo: string;
  aspect: number;
  /** Framing at rest: centre and zoom, on wide and on narrow screens. */
  wide: [x: number, y: number, zoom: number];
  tall: [x: number, y: number, zoom: number];
  /** The point the camera flies into when it leaves. */
  into: Point;
}

const SHOTS: Shot[] = [
  { photo: "hero", aspect: 16 / 9, wide: [0.54, 0.5, 1.06], tall: [0.7, 0.45, 1.05], into: [0.72, 0.42] },
  { photo: "delivery", aspect: 16 / 9, wide: [0.55, 0.47, 1.06], tall: [0.72, 0.42, 1.05], into: [0.72, 0.42] },
  { photo: "data", aspect: 16 / 9, wide: [0.52, 0.5, 1.1], tall: [0.62, 0.5, 1.08], into: [0.66, 0.42] },
  { photo: "platform", aspect: 16 / 9, wide: [0.52, 0.5, 1.06], tall: [0.66, 0.5, 1.05], into: [0.68, 0.5] },
  { photo: "desk", aspect: 2560 / 1753, wide: [0.56, 0.52, 1.1], tall: [0.76, 0.52, 1.02], into: [0.79, 0.54] },
];
// By day the desk is another picture (scripts/pictures/desk.html), with its own framing.
const DAY_DESK: Shot = { photo: "desk", aspect: 2560 / 1752, wide: [0.54, 0.48, 1.08], tall: [0.735, 0.46, 1.02], into: [0.73, 0.39] };
// Corners of the monitor's picture in desk.webp and in desk-light.webp.
const MONITOR: Quad = [[0.6909, 0.403], [0.9047, 0.476], [0.8828, 0.6842], [0.6738, 0.5933]];
const DAY_MONITOR: Quad = [[0.5795, 0.2614], [0.8945, 0.2637], [0.8737, 0.5446], [0.5757, 0.517]];

/** Lets the browser answer the visitor between two pieces of work. */
const pause = () => new Promise<void>((done) => setTimeout(done));
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------- projective mapping ---------- */
/** Maps the unit square (y down) onto a quad. */
function squareToQuad([a, b, c, d]: Quad): Mat3 {
  const dx1 = b[0] - c[0], dy1 = b[1] - c[1], dx2 = d[0] - c[0], dy2 = d[1] - c[1];
  const sx = a[0] - b[0] + c[0] - d[0], sy = a[1] - b[1] + c[1] - d[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, h = (dx1 * sy - sx * dy1) / det;
  return [b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1], g, h, 1];
}
function invert([a, b, c, d, e, f, g, h, i]: Mat3): Mat3 {
  const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, det = a * A + b * B + c * C;
  return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map((v) => v / det);
}
function apply(m: Mat3, [x, y]: Point): Point {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
}
const transpose = (m: Mat3) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
const rect = (cx: number, cy: number, w: number, h: number): Quad => [
  [cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2],
];

/* ---------- shaders ---------- */
const PHOTO_VS = `#version 300 es
out vec2 v;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const PHOTO_FS = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform sampler2D ta, tb, ts;
uniform mat3 ma, mb, screen;
uniform int ka, kb;
uniform float fade, blur, time, day;
uniform vec2 mouse;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec2 map(mat3 m, vec2 p){ vec3 q = m * vec3(p, 1.); return q.xy / q.z; }

vec3 shot(int k, sampler2D t, mat3 m, vec2 p){
  vec2 uv = map(m, p);
  // Nearer ground sits lower in every picture, so it moves more with the pointer.
  uv -= mouse * vec2(.011, .006) * (k == 4 ? .35 : smoothstep(.15, 1., uv.y));
  vec3 c = texture(t, uv).rgb;
  if (k == 4) {
    vec2 s = map(screen, uv);
    vec2 e = smoothstep(vec2(-.004), vec2(.004), s) * smoothstep(vec2(1.004), vec2(.996), s);
    vec3 ide = texture(ts, clamp(s, 0., 1.)).rgb;
    c += vec3(.05, .09, .2) * exp(-length(max(abs(s - .5) - .5, 0.)) * 3.2) * .55 * (1. - day);
    c = mix(c, ide, e.x * e.y);
  }
  return c;
}
vec3 look(vec2 p){
  if (fade <= 0.) return shot(ka, ta, ma, p);
  if (fade >= 1.) return shot(kb, tb, mb, p);
  return mix(shot(ka, ta, ma, p), shot(kb, tb, mb, p), fade);
}
void main(){
  float grain = hash(v * 917. + fract(time));
  vec3 c = vec3(0.);
  if (blur > .002) {
    for (int i = 0; i < 6; i++) c += look(.5 + (v - .5) * (1. - blur * (float(i) + grain) / 6.));
    c /= 6.;
  } else c = look(v);
  o = vec4(c + (grain - .5) * .012, 1.);
}`;

const SNOW_VS = `#version 300 es
in vec4 seed;
out float a; out float soft; out vec2 lean;
uniform float time, travel, aspect, height, push;
uniform vec2 mouse;
void main(){
  float z = fract(seed.z - travel);
  // Most flakes are far away; a few pass close to the lens.
  float depth = mix(.55, 4.2, sqrt(z));
  // One wind moves them all, and each flake also sways on its own.
  float wind = sin(time * .21) * .05 + sin(time * .087 + 1.7) * .09;
  float sway = time * (.5 + seed.w * .7) + seed.w * 60.;
  vec2 p = vec2(
    seed.x + time * .012 + wind + sin(sway) * .010 + sin(sway * .37) * .014,
    seed.y - time * (.036 + seed.w * .020) + cos(sway * .8) * .004);
  p = (fract(p) - .5) * vec2(aspect, 1.) * 9.4 / depth;
  vec2 d = p - mouse * vec2(aspect, 1.);
  p += normalize(d + 1e-4) * exp(-dot(d, d) * 9.) * push;
  gl_Position = vec4(p / vec2(aspect, 1.), 0., 1.);
  // How far out of focus: nothing at a depth of about 1.9.
  soft = clamp(depth < 1.9 ? (1.9 - depth) / 1.2 : (depth - 1.9) / 4., 0., 1.);
  float size = height * mix(.018, .038, seed.w * seed.w) / depth;
  gl_PointSize = clamp(size * (1. + soft * 1.1), 3., height * .06);
  // A falling flake leans into its own path.
  lean = vec2(cos(sway) * .22 + cos(time * .21) * .1, 1.);
  a = smoothstep(0., .1, z) * smoothstep(1., .8, z) * mix(.9, .16, sqrt(soft)) * mix(.65, 1., fract(seed.w * 37.));
}`;
const SNOW_FS = `#version 300 es
precision highp float;
in float a; in float soft; in vec2 lean; out vec4 o;
uniform float amount, day;
void main(){
  vec2 q = (gl_PointCoord - .5) * 2., along = normalize(lean);
  // Slightly longer in the direction it falls.
  q = vec2(dot(q, vec2(along.y, -along.x)) * 1.18, dot(q, along));
  float r = dot(q, q);
  // Bright middle and a feathered edge: no hard dots.
  float m = exp(-r * mix(3.6, 2.2, soft)) * smoothstep(1., .55, r);
  // White snow would not show on the light pictures.
  vec3 colour = mix(mix(vec3(.86, .92, 1.), vec3(1.), m), vec3(.50, .61, .77), day);
  o = vec4(colour, 1.) * m * a * amount * (1. - .2 * day);
}`;

export interface Flight {
  stop: number;
  /** Where a point of a photo is on screen now, in CSS pixels. */
  project(shot: number, at: Point): Point;
  start(): void;
  halt(): void;
  resize(): void;
  setSnow(on: boolean): void;
  /** Changes to the light or dark pictures. Resolves once they are on screen. */
  setDay(on: boolean): Promise<void>;
  point(x: number, y: number): void;
  gust(): void;
}

export async function createFlight(canvas: HTMLCanvasElement, small: boolean, stop: number, day: boolean, onFrame: (flight: Flight) => void): Promise<Flight> {
  // Refused where the processor would have to draw it all: the page then shows its ordinary sections.
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true })!;
  if (!gl) throw new Error("No graphics hardware for the flight");
  let ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.25);

  function program(vs: string, fs: string) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "seed");
    gl.linkProgram(p);
    return p;
  }
  /** Waits for the graphics driver without blocking the page. */
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  async function ready(p: WebGLProgram) {
    while (parallel && !gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) await pause();
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join("");
      throw new Error(logs || gl.getProgramInfoLog(p)!);
    }
    const at: Record<string, WebGLUniformLocation> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i)!;
      at[name] = gl.getUniformLocation(p, name)!;
    }
    return { p, at };
  }
  const programs = [program(PHOTO_VS, PHOTO_FS), program(SNOW_VS, SNOW_FS)];
  const photo = await ready(programs[0]);
  const snow = await ready(programs[1]);

  function texture(source: TexImageSource) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  // Two sets of pictures, by night and by day. Only the ones in use are fetched.
  interface Album {
    end: string;
    shots: Shot[];
    textures: (WebGLTexture | undefined)[];
    asked: (Promise<void> | undefined)[];
  }
  const night: Album = { end: "", shots: SHOTS, textures: [], asked: [] };
  const light: Album = { end: "-light", shots: [...SHOTS.slice(0, 4), DAY_DESK], textures: [], asked: [] };
  let album = day ? light : night, wanted = album;
  const load = (set: Album, i: number) => (set.asked[i] ??= fetchInto(set, i));
  async function fetchInto(set: Album, i: number) {
    // Decoded away from the main thread, so scrolling stays smooth.
    const file = await fetch(`/photos/${set.shots[i].photo}${set.end}.webp`);
    if (!file.ok) throw new Error(`Picture ${set.shots[i].photo} did not load`);
    const image = await createImageBitmap(await file.blob());
    await pause();
    set.textures[i] = texture(image);
    image.close();
  }
  /** Fetches the picture on screen and its neighbours; the others wait until the visitor gets closer. */
  const near = (stop: number) => [Math.round(stop), Math.ceil(stop + 0.01), Math.floor(stop - 0.01)].filter((i) => i >= 0 && i < SHOTS.length);
  function fetchNear(stop: number) {
    for (const i of near(stop)) load(album, i).catch(() => {});
  }

  /* the editor on the desk monitor */
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = SCREEN_W;
  screenCanvas.height = SCREEN_H;
  const pen = screenCanvas.getContext("2d")!;
  drawEditor(pen, 1);
  const screenTexture = texture(screenCanvas);
  const monitor = (corners: Quad) => {
    const from = squareToQuad(corners);
    return { from, to: new Float32Array(transpose(invert(from))) };
  };
  const monitors = { night: monitor(MONITOR), day: monitor(DAY_MONITOR) };
  const onDesk = () => (album === light ? monitors.day : monitors.night);

  /* snow */
  const flakes = small ? 120 : 260;
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(flakes * 4).map(Math.random), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  /* ---------- camera ---------- */
  let w = 1, h = 1;
  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  /** What the camera sees of shot i, as a quad in photo coordinates. `d` runs -1 (arriving) to 1 (gone). */
  function view(i: number, d: number, time: number): Quad {
    const shot = album.shots[i], va = w / h;
    const [cx, cy, rest] = va < 1 ? shot.tall : shot.wide;
    const tallest = Math.min(1, shot.aspect / va);
    const breath = 1 + Math.sin(time * 0.16 + i) * 0.006;
    const leaving = i < 4 ? smooth(0, 1, d / 0.72) : 0;
    const zoom = (d < 0 ? mix(rest, 1.01, smooth(0, 1, -d / 0.6)) : rest * Math.pow(3.4, leaving)) * breath;
    const vh = tallest / zoom, vw = (vh * va) / shot.aspect;
    // Zooming towards a point keeps that point still on screen.
    const still = d < 0 ? 0 : 1 - rest / zoom;
    const x = clamp(mix(cx, shot.into[0], still), vw / 2, 1 - vw / 2);
    const y = clamp(mix(cy, shot.into[1], still), vh / 2, 1 - vh / 2);
    const quad = rect(x, y, vw, vh);
    if (i < 4 || d <= 0) return quad;

    // Into the monitor: the view's corners travel to the corners of the picture on it.
    const sa = SCREEN_W / SCREEN_H;
    const end = rect(0.5, 0.5, Math.min(1, va / sa) * 0.985, Math.min(1, sa / va) * 0.985).map((p) => apply(onDesk().from, p));
    const size = Math.hypot(end[3][0] - end[0][0], end[3][1] - end[0][1]);
    const k = (vh - vh * Math.pow(size / vh, d)) / (vh - size);
    return quad.map((p, n) => [mix(p[0], end[n][0], k), mix(p[1], end[n][1], k)]) as Quad;
  }

  /* ---------- loop ---------- */
  let raf = 0, last = 0, still = 0, drawn = -1, clock = 0, snowOn = true, amount = 1, gust = 0, typed = -1, slow = 0, frames = 0, travel = 0;
  const pointer: Point = [0, 0], drift: Point = [0, 0], cursor: Point = [9, 9];
  const views: Mat3[] = [];
  const api: Flight = {
    stop,
    project(i, at) {
      if (!views[i]) return [-999, -999];
      const [x, y] = apply(invert(views[i]), at);
      return [x * w, y * h];
    },
    start() {
      if (raf) return;
      last = performance.now();
      slow = frames = 0;
      raf = requestAnimationFrame(frame);
    },
    halt() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    resize() {
      resize();
      draw(0);
    },
    setSnow(on) {
      snowOn = on;
    },
    async setDay(on) {
      const set = (wanted = on ? light : night);
      if (set === album) return;
      try {
        // The first picture is the one to fall back on while others load.
        await Promise.all([0, ...near(api.stop)].map((i) => load(set, i)));
      } catch {
        return; // keep the pictures there are
      }
      if (wanted !== set) return;
      album = set;
      draw(0);
    },
    point(x, y) {
      pointer[0] = (x / w) * 2 - 1;
      pointer[1] = (y / h) * 2 - 1;
    },
    gust() {
      gust = 1;
    },
  };

  function draw(dt: number) {
    if (snowOn) clock += dt;
    const toward = (rate: number) => 1 - Math.exp(-dt * rate);
    for (const n of [0, 1] as const) {
      drift[n] = mix(drift[n], pointer[n], toward(3));
      cursor[n] = mix(cursor[n], pointer[n] * (n ? -1 : 1), toward(12));
    }
    gust = mix(gust, 0, toward(2.5));

    const s = clamp(api.stop, 0, 5), { textures } = album;
    fetchNear(s);
    let a = Math.min(4, Math.floor(s));
    while (a > 0 && !textures[a]) a--;
    const f = s - a, b = a < 4 && textures[a + 1] ? a + 1 : a;
    const fade = b === a ? 0 : smooth(0.4, 0.66, f);
    views[a] = squareToQuad(view(a, f, clock));
    if (b !== a) views[b] = squareToQuad(view(b, f - 1, clock));
    const rush = b === a ? 0 : smooth(0.12, 0.5, f) * (1 - smooth(0.52, 0.92, f));

    if (s > 3.4) {
      const step = Math.floor(clock * 12) % 400;
      if (step !== typed) {
        typed = step;
        drawEditor(pen, Math.min(1, 0.35 + step / 260));
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, screenTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, screenCanvas);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
    }

    const u = photo.at;
    gl.disable(gl.BLEND);
    gl.useProgram(photo.p);
    [textures[a]!, textures[b]!, screenTexture].forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.uniform1i(u.ta, 0);
    gl.uniform1i(u.tb, 1);
    gl.uniform1i(u.ts, 2);
    gl.uniform1i(u.ka, a);
    gl.uniform1i(u.kb, b);
    gl.uniformMatrix3fv(u.ma, false, transpose(views[a]));
    gl.uniformMatrix3fv(u.mb, false, transpose(views[b]));
    gl.uniformMatrix3fv(u.screen, false, onDesk().to);
    gl.uniform1f(u.day, album === light ? 1 : 0);
    gl.uniform1f(u.fade, fade);
    gl.uniform1f(u.blur, rush * 0.2);
    gl.uniform1f(u.time, clock);
    const steady = 1 - smooth(4, 4.7, s);
    gl.uniform2f(u.mouse, drift[0] * steady, drift[1] * steady);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Hardly anything falls in front of the two diagrams, and nothing at the desk.
    const diagrams = smooth(1.5, 1.8, s);
    const outside = (1 - 0.75 * diagrams) * (1 - smooth(3.3, 3.6, s));
    amount = mix(amount, snowOn ? 1 : 0, toward(4));
    travel = s * 0.55;
    if (amount * outside > 0.01) {
      const n = snow.at;
      gl.enable(gl.BLEND);
      gl.useProgram(snow.p);
      gl.uniform1f(n.time, clock);
      gl.uniform1f(n.travel, travel);
      gl.uniform1f(n.aspect, w / h);
      gl.uniform1f(n.height, canvas.height);
      gl.uniform1f(n.push, 0.14 + gust * 0.5);
      gl.uniform2f(n.mouse, cursor[0], cursor[1]);
      gl.uniform1f(n.day, album === light ? 1 : 0);
      gl.uniform1f(n.amount, amount * outside);
      gl.drawArrays(gl.POINTS, 0, flakes);
    }
    onFrame(api);
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    // On phones, half the frames are enough for snow while the camera rests. It saves battery.
    still = api.stop === drawn ? still + 1 : 0;
    drawn = api.stop;
    const resting = small && still > 20;
    if (resting && now - last < 28) return;
    const raw = (now - last) / 1000;
    last = now;
    draw(Math.min(raw, 0.05));
    // Lower the resolution when the machine cannot keep up.
    if (resting) return;
    slow += Math.min(raw, 0.25);
    if (++frames === 40) {
      if (slow / 40 > 0.022 && ratio > 0.75) {
        ratio = Math.max(0.75, ratio * 0.82);
        resize();
      }
      frames = slow = 0;
    }
  }

  await load(album, 0);
  resize();
  draw(0.016);
  return api;
}
