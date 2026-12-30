// The flight: one camera move through a world made of code, drawn with WebGL2 and no library.
// Stops: 0 town, 1 container yard, 2 storage tanks, 3 plaza, 4 desk, 5 inside the monitor on the desk.
// world.ts builds the place, shaders.ts lights it. This file is the renderer and its loop:
// shadow map, world, corner shading, depth of field, bloom, film colours, snow.
import { drawEditor, SCREEN_H, SCREEN_W } from "./editor-screen";
import * as glsl from "./shaders";
import { buildWorld, cameraAt, DESK_LAMP, FLOATS, LIGHTS, MARKS, RIGS, rigs, roundBody, roundedBox, spread, type Batch, type Shape, type Vec3 } from "./world";

type Point = [x: number, y: number];
type Mat4 = Float32Array; // column-major
type Value = number | ArrayLike<number>;

/** Lets the browser answer the visitor between two pieces of work. */
const pause = () => new Promise<void>((done) => setTimeout(done));
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* ---------- vectors and matrices ---------- */
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Vec3): Vec3 => a.map((v) => v / Math.hypot(...a)) as Vec3;
function times(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
/** Looking from `eye` along `ahead`. */
function lookAlong(eye: Vec3, ahead: Vec3, up: Vec3 = [0, 1, 0]) {
  const right = unit(cross(ahead, up)), top = cross(right, ahead);
  const m = new Float32Array([right[0], top[0], -ahead[0], 0, right[1], top[1], -ahead[1], 0, right[2], top[2], -ahead[2], 0, -dot(right, eye), -dot(top, eye), dot(ahead, eye), 1]);
  return { m, right, top };
}
/** Perspective for a window from left to right and bottom to top, one metre away. */
const perspective = (l: number, r: number, b: number, t: number, near: number, far: number): Mat4 =>
  new Float32Array([2 / (r - l), 0, 0, 0, 0, 2 / (t - b), 0, 0, (r + l) / (r - l), (t + b) / (t - b), (near + far) / (near - far), -1, 0, 0, (2 * near * far) / (near - far), 0]);
const parallel = (size: number, near: number, far: number): Mat4 =>
  new Float32Array([1 / size, 0, 0, 0, 0, 1 / size, 0, 0, 0, 0, 2 / (near - far), 0, 0, 0, (near + far) / (near - far), 1]);

/* ---------- light by night and by day ---------- */
const SUN = {
  night: { from: unit([-0.72, 0.6, 0.42]), light: [0.62, 0.86, 1.55], haze: 0.0046 },
  day: { from: unit([-0.7, 0.44, 0.5]), light: [5.4, 4.3, 3.0], haze: 0.0037 },
} as const;

export interface Flight {
  stop: number;
  /** Where a marked place in the world is on screen now, in CSS pixels. */
  project(mark: string): Point;
  start(): void;
  halt(): void;
  resize(): void;
  setSnow(on: boolean): void;
  /** Changes between night and day. */
  setDay(on: boolean): void;
  point(x: number, y: number): void;
  gust(): void;
}

export async function createFlight(canvas: HTMLCanvasElement, small: boolean, stop: number, day: boolean, onFrame: (flight: Flight) => void): Promise<Flight> {
  // Refused where the processor would have to draw it all: the page then shows its ordinary sections.
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance", failIfMajorPerformanceCaveat: true })!;
  if (!gl) throw new Error("No graphics hardware for the flight");
  // Light is stored in half floats, so a lamp can be brighter than white.
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("No float pictures on this graphics hardware");
  const LEAST = 0.7, full = Math.min(devicePixelRatio, small ? 1.5 : 1.25);
  let ratio = full, most = full;

  /* ---------- programs ---------- */
  interface Program {
    p: WebGLProgram;
    at: Map<string, { place: WebGLUniformLocation; type: number }>;
  }
  function program(vs: string, fs: string) {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    return p;
  }
  /** Waits for the graphics driver without blocking the page. */
  const background = gl.getExtension("KHR_parallel_shader_compile");
  async function ready(p: WebGLProgram): Promise<Program> {
    while (background && !gl.getProgramParameter(p, background.COMPLETION_STATUS_KHR)) await new Promise((done) => setTimeout(done, 8));
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s)).join("");
      throw new Error(logs || gl.getProgramInfoLog(p)!);
    }
    const at: Program["at"] = new Map();
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name, type } = gl.getActiveUniform(p, i)!;
      at.set(name.replace("[0]", ""), { place: gl.getUniformLocation(p, name)!, type });
    }
    return { p, at };
  }
  /** Starts a program and hands it every value it has a use for. */
  function use({ p, at }: Program, ...values: Record<string, Value>[]) {
    gl.useProgram(p);
    for (const set of values) for (const name in set) {
      const uniform = at.get(name);
      if (!uniform) continue;
      const v = set[name], { place, type } = uniform;
      if (type === gl.FLOAT) gl.uniform1f(place, v as number);
      else if (type === gl.FLOAT_VEC2) gl.uniform2fv(place, v as number[]);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(place, v as number[]);
      else if (type === gl.FLOAT_VEC4) gl.uniform4fv(place, v as number[]);
      else if (type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(place, false, v as number[]);
      else gl.uniform1i(place, v as number); // whole numbers and textures
    }
  }
  const sources = {
    noise: [glsl.FULL_VS, glsl.NOISE_FS],
    world: [glsl.WORLD_VS, glsl.WORLD_FS],
    shadow: [glsl.SHADOW_VS, glsl.SHADOW_FS],
    sky: [glsl.FULL_VS, glsl.SKY_FS],
    corners: [glsl.FULL_VS, glsl.CORNER_FS],
    focus: [glsl.FULL_VS, glsl.FOCUS_FS],
    lens: [glsl.FULL_VS, glsl.LENS_FS],
    fill: [glsl.FULL_VS, glsl.FILL_FS],
    down: [glsl.FULL_VS, glsl.DOWN_FS],
    up: [glsl.FULL_VS, glsl.UP_FS],
    final: [glsl.FULL_VS, glsl.FINAL_FS],
    snow: [glsl.SNOW_VS, glsl.SNOW_FS],
  } as const;
  const names = Object.keys(sources) as (keyof typeof sources)[];
  // All start compiling together, then each is awaited.
  const started = names.map((name) => program(...(sources[name] as readonly [string, string])));
  const run = {} as Record<keyof typeof sources, Program>;
  for (const [i, name] of names.entries()) run[name] = await ready(started[i]);

  /* ---------- the world, on the graphics card ---------- */
  await pause();
  const batches = buildWorld(small);
  await pause();
  const empty = gl.createVertexArray();
  function upload(shape: Shape) {
    const points = gl.createBuffer(), faces = gl.createBuffer();
    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bufferData(gl.ARRAY_BUFFER, shape.points, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.faces, gl.STATIC_DRAW);
    return { points, faces, length: shape.faces.length };
  }
  const shapes = { box: upload(roundedBox()), round: upload(roundBody(small ? 16 : 24, 3)), thin: upload(roundBody(8, 1)) };
  const drawn = batches.map((batch) => {
    const shape = shapes[batch.shape], vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.faces);
    gl.bindBuffer(gl.ARRAY_BUFFER, shape.points);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, batch.data, gl.STATIC_DRAW);
    for (let i = 0; i < FLOATS / 4; i++) {
      gl.enableVertexAttribArray(2 + i);
      gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, FLOATS * 4, i * 16);
      gl.vertexAttribDivisor(2 + i, 1);
    }
    return { ...batch, vao, length: shape.length };
  });
  /** Draws every group that `sees` lets through, each in one call. */
  function drawWorld(sees: (batch: Batch) => boolean) {
    for (const batch of drawn) {
      if (!batch.moves && !sees(batch)) continue;
      gl.bindVertexArray(batch.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, batch.length, gl.UNSIGNED_SHORT, 0, batch.count);
    }
  }
  const flakes = small ? 500 : 1500;
  const snowfall = gl.createVertexArray();
  gl.bindVertexArray(snowfall);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(flakes * 4).map(Math.random), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  /* ---------- pictures to draw into ---------- */
  function texture(format: number, w: number, h: number, filter: number = gl.LINEAR, levels = 1, wrap: number = gl.CLAMP_TO_EDGE) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, levels, format, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  }
  interface Target {
    t: WebGLTexture;
    f: WebGLFramebuffer;
    w: number;
    h: number;
  }
  function target(format: number, w: number, h: number): Target {
    const t = texture(format, w, h), f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    return { t, f, w, h };
  }
  function shadowMap(size: number): Target {
    const t = texture(gl.DEPTH_COMPONENT24, size, size), f = gl.createFramebuffer();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
    gl.drawBuffers([gl.NONE]);
    return { t, f, w: size, h: size };
  }
  const bind = (slot: number, t: WebGLTexture) => {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, t);
  };
  const into = ({ f, w, h }: Target) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.viewport(0, 0, w, h);
  };
  const cover = () => {
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  // The noise every material reads, drawn once.
  const noise = texture(gl.RGBA8, 512, 512, gl.LINEAR, 10, gl.REPEAT);
  {
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, noise, 0);
    gl.viewport(0, 0, 512, 512);
    use(run.noise);
    cover();
    gl.deleteFramebuffer(f);
    gl.bindTexture(gl.TEXTURE_2D, noise);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  /* the editor on the desk monitor, and on the big screen over the town */
  const screenCanvas = document.createElement("canvas");
  screenCanvas.width = SCREEN_W;
  screenCanvas.height = SCREEN_H;
  const pen = screenCanvas.getContext("2d")!;
  const screenTexture = texture(gl.RGBA8, SCREEN_W, SCREEN_H, gl.LINEAR, 11);
  const sharper = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharper) gl.texParameteri(gl.TEXTURE_2D, sharper.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  function type(progress: number) {
    drawEditor(pen, progress);
    bind(0, screenTexture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, screenCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  type(1);

  const sunMap = shadowMap(small ? 1024 : 2048), lampMap = shadowMap(1024);
  const lampAhead = unit(minus(DESK_LAMP.to, DESK_LAMP.at)), wideOpen = Math.tan(1.2);
  const lampView = times(perspective(-wideOpen, wideOpen, -wideOpen, wideOpen, 0.06, 6), lookAlong(DESK_LAMP.at, lampAhead, [0, 0, -1]).m);
  let lampDone = false;

  /* ---------- size ---------- */
  let w = 1, h = 1, smooths = small ? 2 : 4;
  interface Film {
    many: WebGLFramebuffer; // several samples per pixel, for clean edges
    parts: WebGLRenderbuffer[];
    scene: Target;
    corners: Target;
    half: Target;
    lens: Target;
    bloom: Target[];
  }
  let film: Film | undefined;
  function resize() {
    w = canvas.clientWidth || 1;
    h = canvas.clientHeight || 1;
    const W = (canvas.width = Math.max(2, Math.round(w * ratio))), H = (canvas.height = Math.max(2, Math.round(h * ratio)));
    if (film) {
      for (const t of [film.scene, film.corners, film.half, film.lens, ...film.bloom]) {
        gl.deleteTexture(t.t);
        gl.deleteFramebuffer(t.f);
      }
      film.parts.forEach((part) => gl.deleteRenderbuffer(part));
      gl.deleteFramebuffer(film.many);
    }
    const many = gl.createFramebuffer(), W2 = Math.ceil(W / 2), H2 = Math.ceil(H / 2);
    gl.bindFramebuffer(gl.FRAMEBUFFER, many);
    const parts = ([[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]] as const).map(([format, place]) => {
      const part = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, part);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, Math.min(smooths, gl.getParameter(gl.MAX_SAMPLES)), format, W, H);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, place, gl.RENDERBUFFER, part);
      return part;
    });
    film = {
      many, parts,
      scene: target(gl.RGBA16F, W, H),
      corners: target(gl.R8, W2, H2),
      half: target(gl.RGBA16F, W2, H2),
      lens: target(gl.RGBA16F, W2, H2),
      bloom: Array.from({ length: 5 }, (_, i) => target(gl.RGBA16F, Math.max(1, W2 >> (i + 1)), Math.max(1, H2 >> (i + 1)))),
    };
  }

  /* ---------- loop ---------- */
  let raf = 0, last = 0, still = 0, before = -1, clock = 0, snowOn = true, amount = 1, gust = 0, typed = -1, slow = 0, frames = 0;
  let view: Mat4 = new Float32Array(16);
  const pointer: Point = [0, 0], drift: Point = [0, 0], cursor: Point = [9, 9], rig = new Float32Array(RIGS * 4);
  const api: Flight = {
    stop,
    project(mark) {
      const { at: place, rides = 0 } = MARKS[mark], [x, y, z] = place.map((v, n) => v + rig[rides * 4 + n]), at = [0, 1, 3].map((r) => view[r] * x + view[4 + r] * y + view[8 + r] * z + view[12 + r]);
      return at[2] <= 0 ? [-999, -999] : [(at[0] / at[2] * 0.5 + 0.5) * w, (0.5 - at[1] / at[2] * 0.5) * h];
    },
    start() {
      if (raf) return;
      last = performance.now();
      slow = 0;
      frames = -15; // the first ones are slow on any machine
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
      if (!raf) amount = on ? 1 : 0; // nothing on screen to fade
    },
    setDay(on) {
      day = on;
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
    if (!film) return;
    if (snowOn) clock += dt;
    const toward = (rate: number) => 1 - Math.exp(-dt * rate);
    for (const n of [0, 1] as const) {
      drift[n] = mix(drift[n], pointer[n], toward(3));
      cursor[n] = mix(cursor[n], pointer[n] * (n ? -1 : 1), toward(12));
    }
    gust = mix(gust, 0, toward(2.5));

    /* the camera */
    const s = clamp(api.stop, 0, 5), aspect = w / h, shot = cameraAt(s, aspect), open = spread(shot.angle, aspect);
    const land = smooth(4.72, 4.99, s);
    let ahead = unit(minus(shot.look, shot.at));
    const frameOf = lookAlong(shot.at, ahead);
    // The pointer moves the viewer's head a little; what is in focus stays in place.
    const sway = 0.02 * shot.focus * (1 - smooth(4, 4.7, s)) * (s > 3.6 ? 0.8 : 1);
    const breath = Math.sin(clock * 0.16) * 0.1;
    const eye = shot.at.map((v, n) => v + frameOf.right[n] * (drift[0] + breath) * sway - frameOf.top[n] * drift[1] * sway * 0.6) as Vec3;
    ahead = unit(minus(shot.at.map((v, n) => v + ahead[n] * shot.focus) as Vec3, eye));
    const camera = lookAlong(eye, ahead);
    const near = s > 3.5 ? 0.05 : 0.4, middle = (shot.crop - 0.5) * 2 * open.spare;
    view = times(perspective(middle - open.x, middle + open.x, -open.y, open.y, near, 700), camera.m);

    /* the sun or moon looks at the part of the world the camera looks at */
    const sun = day ? SUN.day : SUN.night, size = shot.shade;
    const texel = (2 * size) / sunMap.w;
    const base = lookAlong([0, 0, 0], unit(sun.from.map((v) => -v) as Vec3));
    // Moves in whole texels, so shadow edges do not crawl.
    const snap = (axis: Vec3) => Math.round(dot(axis, shot.look) / texel) * texel;
    const centre = [0, 1, 2].map((n) => base.right[n] * snap(base.right) + base.top[n] * snap(base.top) + sun.from[n] * dot(sun.from, shot.look)) as Vec3;
    const deep = size + 45;
    const shadeView = times(parallel(size, -deep, deep), lookAlong(centre, unit(sun.from.map((v) => -v) as Vec3)).m);

    rigs(clock, rig);
    // Lamps near enough to matter, at most eight.
    const lit = LIGHTS.filter((l) => Math.hypot(...minus(l.at, shot.look)) < l.reach + 34 && (l.reach > 8 || s > 3));
    const dim = day ? 0.22 : 1;
    const common = {
      eye, ahead, view, time: clock, day: day ? 1 : 0, rigs: rig, land, noise: 0, screen: 1, shade: 2, lampShade: 3,
      sun: sun.from, sunLight: sun.light, haze: sun.haze, shadeView, shadeTexel: texel, indoors: s > 3.3 ? 1 : 0,
      lampAt: DESK_LAMP.at, lampTo: DESK_LAMP.to, lampView,
      lights: lit.length, lightAt: lit.flatMap((l) => [...l.at, l.reach]), lightColour: lit.flatMap((l) => l.colour.map((v) => v * dim)),
    };
    if (!lit.length) { common.lightAt = [0, 0, 0, 0]; common.lightColour = [0, 0, 0]; }

    /* the code is typed while the desk is near */
    if (s > 3.4) {
      const step = Math.floor(clock * 12) % 400;
      if (step !== typed) type(Math.min(1, 0.35 + (typed = step) / 260));
    } else if (typed >= 0) {
      typed = -1;
      type(1);
    }

    /* 1. shadows */
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    into(sunMap);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    use(run.shadow, { ...common, view: shadeView });
    drawWorld((b) => {
      if (b.radius > 400) return false; // the ground throws no shadow
      const d = minus(b.centre, centre);
      return Math.abs(dot(base.right, d)) < size + b.radius && Math.abs(dot(base.top, d)) < size + b.radius && Math.abs(dot(sun.from, d)) < deep + b.radius;
    });
    if (!lampDone && s > 3) {
      lampDone = true; // nothing on the desk moves
      into(lampMap);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.CULL_FACE);
      use(run.shadow, { ...common, view: lampView });
      drawWorld((b) => Math.hypot(...minus(b.centre, DESK_LAMP.at)) < b.radius + 2 && b.radius < 30);
      gl.enable(gl.CULL_FACE);
    }
    gl.disable(gl.POLYGON_OFFSET_FILL);

    /* 2. the world, then the sky where nothing is */
    [noise, screenTexture, sunMap.t, lampMap.t].forEach((t, i) => bind(i, t));
    into({ ...film.scene, f: film.many });
    gl.clear(gl.DEPTH_BUFFER_BIT);
    // The four sides of the view, as directions pointing inwards.
    const sides = ([[1, 0, open.x - middle], [-1, 0, open.x + middle], [0, 1, open.y], [0, -1, open.y]] as const).map(([x, y, d]) =>
      unit([0, 1, 2].map((n) => camera.right[n] * x + camera.top[n] * y + ahead[n] * d) as Vec3));
    const inView = (b: Batch) => {
      const d = minus(b.centre, eye);
      return sides.every((side) => dot(side, d) > -b.radius) && dot(ahead, d) > -b.radius;
    };
    // Distances first, so that only what is seen in the end gets lit.
    gl.colorMask(false, false, false, false);
    use(run.shadow, common);
    drawWorld(inView);
    gl.colorMask(true, true, true, true);
    gl.depthFunc(gl.LEQUAL);
    gl.depthMask(false);
    use(run.world, common);
    drawWorld(inView);
    use(run.sky, common, { unview: unproject(camera, eye, open, middle) });
    cover();
    gl.depthMask(true);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, film.many);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, film.scene.f);
    gl.blitFramebuffer(0, 0, film.scene.w, film.scene.h, 0, 0, film.scene.w, film.scene.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);

    /* 3. the lens */
    const { scene, corners, half, lens, bloom } = film, pixel = [1 / scene.w, 1 / scene.h], pixel2 = [1 / half.w, 1 / half.h];
    bind(0, scene.t);
    into(corners);
    use(run.corners, { scene: 0, pixel, reachOf: 0.5 / open.y });
    cover();
    into(half);
    use(run.focus, { scene: 0, pixel, focus: shot.focus, blur: shot.blur });
    cover();
    bind(0, half.t);
    into(lens);
    use(run.lens, { half_: 0, pixel: pixel2, taps: small ? 14 : 22 });
    cover();
    bind(0, lens.t);
    into(half);
    use(run.fill, { source: 0, pixel: pixel2 });
    cover();
    let from = half;
    bloom.forEach((to, i) => {
      bind(0, from.t);
      into(to);
      use(run.down, { source: 0, pixel: [1 / from.w, 1 / from.h], first: i ? 0 : 1 });
      cover();
      from = to;
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = bloom.length - 1; i > 0; i--) {
      bind(0, bloom[i].t);
      into(bloom[i - 1]);
      use(run.up, { source: 0, pixel: [1 / bloom[i].w, 1 / bloom[i].h] });
      cover();
    }
    gl.disable(gl.BLEND);

    /* 4. onto the page */
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    [scene.t, half.t, bloom[0].t, corners.t].forEach((t, i) => bind(i, t));
    use(run.final, { scene: 0, lens: 1, bloom: 2, corners: 3, pixel, focus: shot.focus, blur: shot.blur, hush: 1 - smooth(0.08, 0.4, Math.min(Math.abs(s - 2), Math.abs(s - 3))), land, day: common.day, time: clock });
    cover();

    // Hardly anything falls in front of the two diagrams.
    amount = mix(amount, snowOn ? 1 : 0, toward(4));
    const falling = amount * (1 - 0.7 * smooth(1.5, 1.8, s) * (1 - smooth(3.1, 3.4, s))) * (1 - land);
    if (falling > 0.01) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      use(run.snow, common, { scene: 0, pixel, aspect, height: canvas.height, push: 0.1 + gust * 0.5, mouse: cursor, zoom: 0.5 / open.y, focus: shot.focus, amount: falling });
      gl.bindVertexArray(snowfall);
      gl.drawArrays(gl.POINTS, 0, flakes);
    }
    onFrame(api);
  }
  /** From the screen back to directions in the world. */
  function unproject({ right, top }: ReturnType<typeof lookAlong>, eye: Vec3, open: { x: number; y: number }, middle: number): Mat4 {
    const ahead = cross(top, right), at = (n: number) => eye[n] + ahead[n] + right[n] * middle;
    return new Float32Array([right[0] * open.x, right[1] * open.x, right[2] * open.x, 0, top[0] * open.y, top[1] * open.y, top[2] * open.y, 0, 0, 0, 0, 0, at(0), at(1), at(2), 1]);
  }
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    // On phones, half the frames are enough while the camera rests. It saves battery.
    still = api.stop === before ? still + 1 : 0;
    before = api.stop;
    const resting = small && still > 20;
    if (resting && now - last < 28) return;
    const raw = (now - last) / 1000;
    last = now;
    draw(Math.min(raw, 0.05));
    if (resting) return;
    if (++frames > 0) slow += Math.min(raw, 0.07); // one long pause says nothing about the rest
    if (frames < 30) return;
    // Lower the resolution when the machine cannot keep up, and sharpen again once the camera rests.
    const pace = slow / 30, calm = still > 30;
    frames = slow = 0;
    if (pace > 0.022 && ratio > LEAST) {
      if (calm) most = ratio * 0.99; // too much even at rest: do not try this again
      ratio = Math.max(LEAST, ratio * (pace > 0.045 ? 0.68 : 0.82));
    } else if (calm && pace < 0.0185 && ratio < most) {
      const sharper = Math.min(full, ratio * 1.2);
      if (sharper > most) return;
      ratio = sharper;
    } else return;
    smooths = small || ratio < 0.8 ? 2 : 4;
    resize();
    draw(0);
  }

  resize();
  draw(0.016);
  return api;
}
