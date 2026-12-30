// The programs that run on the graphics card. flight.ts says when each one runs.
import { GRID, LAMP } from "./world";

const HEAD = `#version 300 es
precision highp float;
precision highp int;
`;
const glsl = (v: number) => v.toFixed(3);

/** One triangle that covers the screen. */
export const FULL_VS = `${HEAD}
out vec2 v;
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2. - 1., 1., 1.); }`;

/* ---------- procedural texture ---------- */
/** Noise that repeats without a seam, drawn once: soft clouds, fine grain, streaks and cracks. Every material reads it. */
export const NOISE_FS = `${HEAD}
in vec2 v; out vec4 o;
float hash(vec2 p){ p = fract(p * vec2(.1031, .1030) + .137); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.31); }
float noise(vec2 p, vec2 n){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  vec2 a = mod(i, n), b = mod(i + 1., n);
  return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y);
}
float cloud(vec2 p, vec2 n){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * noise(p * n + float(i) * n, n); n *= 2.; a *= .5; } return s; }
float cracks(vec2 p, float n){
  p *= n; vec2 i = floor(p); float a = 9., b = 9.;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    vec2 c = i + vec2(x, y), w = mod(c, n);
    float d = length(c + vec2(hash(w), hash(w + 71.)) - p);
    if (d < a) { b = a; a = d; } else b = min(b, d);
  }
  return b - a;
}
void main(){ o = vec4(cloud(v, vec2(4.)), cloud(v, vec2(48.)), cloud(v, vec2(3., 96.)), cracks(v, 14.)); }`;

/* ---------- shared: sky, time of day ---------- */
const SKY = `
uniform float day;
uniform vec3 sun;
/** Light from the sky in one direction. It is also what metal and glass reflect. */
vec3 sky(vec3 d, float rough){
  float up = max(d.y, 0.);
  vec3 night = mix(vec3(.040, .078, .205), vec3(.007, .014, .050), pow(up, .55));
  night += vec3(.30, .125, .045) * exp(-abs(d.y) * mix(11., 3., rough)) * mix(.34, .12, rough);
  vec3 noon = mix(vec3(.80, .87, .97), vec3(.25, .47, .86), pow(up, .62));
  vec3 c = mix(night, noon, day);
  float s = max(dot(d, sun), 0.);
  c += mix(vec3(.35, .5, 1.) * .5, vec3(1., .72, .42) * .9, day) * pow(s, mix(90., 5., rough)) * mix(1., .18, rough);
  // Snow on the ground throws light back up.
  vec3 floorLight = mix(vec3(.030, .046, .105), vec3(.62, .69, .82), day);
  return mix(c, floorLight, smoothstep(.02, -.25 - rough * .5, d.y));
}`;

export const SKY_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform mat4 unview;
uniform vec3 eye;
uniform sampler2D noise;
${SKY}
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec4 far = unview * vec4(v * 2. - 1., 1., 1.);
  vec3 d = normalize(far.xyz / far.w - eye);
  vec3 c = sky(d, 0.);
  if (d.y > 0.) {
    vec2 p = d.xz / (d.y + .28);
    float clouds = smoothstep(.46, .82, texture(noise, p * .16 + .1).r * .75 + texture(noise, p * .5).r * .3) * smoothstep(0., .16, d.y);
    vec2 cell = floor(d.xy / max(abs(d.z), .2) * 190.), at = fract(d.xy / max(abs(d.z), .2) * 190.) - .5;
    float star = step(.987, hash(cell)) * smoothstep(.34, .0, length(at)) * hash(cell + 7.);
    c += star * vec3(.8, .9, 1.) * 1.1 * (1. - clouds) * (1. - day) * smoothstep(.02, .2, d.y);
    c = mix(c, mix(vec3(.030, .050, .125), vec3(.93, .95, .98), day), clouds * mix(.75, .7, day));
  }
  o = vec4(c, 400.);
}`;

/* ---------- the world ---------- */
const PLACE = `
layout(location = 0) in vec3 corner;
layout(location = 1) in vec3 dir;
layout(location = 2) in vec4 iAt;    // place, bevel
layout(location = 3) in vec4 iHalf;  // half size, taper
layout(location = 4) in vec4 iTurn;  // rotation
layout(location = 5) in vec4 iPaint; // colour, roughness
layout(location = 6) in vec4 iKind;  // material, metal, glow, moving part
uniform mat4 view;
uniform vec4 rigs[8];
uniform float time;
invariant gl_Position; // both passes over the world must agree to the last digit
vec3 turn(vec4 q, vec3 p){ return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
/** Rings run out over the plaza from its middle. */
float wave(vec2 p){ float d = length(p - vec2(174., -8.)); return sin(d * .52 - time * 1.05) * .26 + sin(p.x * .31 + time * .5) * sin(p.y * .27 - time * .4) * .3; }
vec3 local(){
  vec3 p = corner * (iHalf.xyz - iAt.w) + dir * iAt.w;
  p.xz *= mix(1., iHalf.w, p.y / iHalf.y * .5 + .5);
  return p;
}
vec3 place(vec3 p){
  vec3 w = turn(iTurn, p) + iAt.xyz + rigs[int(iKind.w)].xyz;
  if (int(iKind.x) == 9) w.y += wave(iAt.xz);
  return w;
}`;
export const SHADOW_VS = `${HEAD}${PLACE}
void main(){ gl_Position = view * vec4(place(local()), 1.); }`;
export const SHADOW_FS = `${HEAD}
void main(){}`;

export const WORLD_VS = `${HEAD}${PLACE}
out vec3 vAt, vLocal, vNormal;
flat out vec4 vTurn, vPaint, vKind;
flat out vec3 vHalf;
flat out float vSeed;
void main(){
  vec3 p = local();
  vLocal = p;
  vNormal = dir;
  // A body that narrows upwards leans its sides back.
  if (iHalf.w != 1.) vNormal.y += length(dir.xz) * (1. - iHalf.w) * max(iHalf.x, iHalf.z) / (2. * iHalf.y);
  vAt = place(p);
  vTurn = iTurn; vPaint = iPaint; vKind = iKind; vHalf = iHalf.xyz;
  vSeed = fract(dot(iAt.xyz, vec3(.137, .731, .379)));
  gl_Position = view * vec4(vAt, 1.);
}`;

export const WORLD_FS = `${HEAD}
precision highp sampler2DShadow;
in vec3 vAt, vLocal, vNormal;
flat in vec4 vTurn, vPaint, vKind;
flat in vec3 vHalf;
flat in float vSeed;
out vec4 o;
uniform vec3 eye, ahead, sunLight;
uniform float time, land, haze, indoors;
uniform sampler2D noise, screen;
uniform sampler2DShadow shade, lampShade;
uniform mat4 shadeView, lampView;
uniform float shadeTexel;
uniform vec3 lampAt, lampTo;
uniform int lights;
uniform vec4 lightAt[8];
uniform vec3 lightColour[8];
${SKY}
const float G = ${glsl(GRID)};
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 turn(vec4 q, vec3 p){ return p + 2. * cross(q.xyz, cross(q.xyz, p) + q.w * p); }
bool inTown(vec2 p){ return p.y < -26. || (p.x < 45. && p.y < 28.); }
/** A line of a given half width, softened to the size of a pixel. */
float line(float d, float w, float f){ return 1. - smoothstep(w - f, w + f, abs(d)); }

/* Light on a surface: Cook-Torrance with the GGX lobe. */
vec3 N, V, F0, albedo;
float rough, metal;
vec3 lit(vec3 L, vec3 light){
  float nl = dot(N, L);
  if (nl <= 0.) return vec3(0.);
  vec3 H = normalize(L + V);
  float nv = max(dot(N, V), .02), nh = max(dot(N, H), 0.), vh = max(dot(V, H), 0.);
  float a = rough * rough, a2 = a * a, d = nh * nh * (a2 - 1.) + 1.;
  float spread = a2 / (3.1416 * d * d);
  float hide = .5 / (nl * sqrt(nv * nv * (1. - a2) + a2) + nv * sqrt(nl * nl * (1. - a2) + a2));
  vec3 F = F0 + (1. - F0) * pow(1. - vh, 5.);
  return ((1. - F) * (1. - metal) * albedo / 3.1416 + F * min(spread * hide, 40.)) * light * nl;
}
vec3 lamp(vec3 at, float reach, vec3 colour){
  vec3 d = at - vAt;
  float l2 = dot(d, d);
  if (l2 > reach * reach) return vec3(0.);
  float edge = 1. - l2 * l2 / (reach * reach * reach * reach), polish = rough;
  rough = max(rough, .55); // lamps are wide, so their reflections are too
  vec3 c = lit(d * inversesqrt(l2), colour * edge * edge / (l2 + .05));
  rough = polish;
  return c;
}
/** Soft shadow edges: nine comparisons around the point, turned differently at each pixel. */
float shadow(sampler2DShadow map, vec3 p, float wide){
  float a = hash(gl_FragCoord.xy) * 6.283, s = 0.;
  vec2 r = vec2(cos(a), sin(a)) * wide / vec2(textureSize(map, 0));
  for (int i = 0; i < 8; i++) {
    s += texture(map, vec3(p.xy + r * sqrt((float(i) + .5) / 8.), p.z));
    r = mat2(-.7374, .6755, -.6755, -.7374) * r;
  }
  return s / 8.;
}

void main(){
  int kind = int(vKind.x);
  vec3 n = normalize(vNormal), side = abs(n);
  vec3 toEye = eye - vAt;
  float dist = length(toEye), depth = dot(-toEye, ahead);
  V = toEye / dist;
  albedo = vPaint.rgb; rough = vPaint.a; metal = vKind.y;
  vec3 glow = vec3(0.);
  float open = 1.; // how much sky a spot sees
  bool room = vAt.x > 210.95 && vAt.x < 219.05 && vAt.z > -9.05 && vAt.z < -2.15 && vAt.y < 3.49;
  float snowy = room ? 0. : 1.;

  // Position on the face, in metres, and the directions it runs in.
  bool flatTop = side.y > .7, faceX = side.x > side.z;
  vec2 q = flatTop ? vLocal.xz : faceX ? vec2(vLocal.z, vLocal.y) : vLocal.xy;
  vec2 size = flatTop ? vHalf.xz : faceX ? vHalf.zy : vHalf.xy;
  vec3 along = flatTop || !faceX ? vec3(1., 0., 0.) : vec3(0., 0., 1.), down = flatTop ? vec3(0., 0., 1.) : vec3(0., 1., 0.);
  vec2 bump = vec2(0.);

  if (kind == 1) { // ground: snow, with roads, a concrete yard and a stone plaza
    vec2 p = vAt.xz;
    float soft = texture(noise, p * .021).r, fine = texture(noise, p * .23).r;
    vec2 e = vec2(.004, 0.);
    float lumps = 1. - smoothstep(30., 140., dist);
    bump = vec2(soft - texture(noise, p * .021 + e).r, soft - texture(noise, p * .021 + e.yx).r) * 5.;
    bump += vec2(fine - texture(noise, p * .23 + e.xy * 2.).r, fine - texture(noise, p * .23 + e.yx * 2.).r) * 3. * lumps;
    albedo *= .86 + .2 * soft;
    float road = 0., track = 0.;
    if (inTown(p) || abs(p.y + 26.) < 3.5) {
      vec2 c = abs(mod(p + G * .5, G) - G * .5);
      if (!inTown(p)) c.x = 9.;
      float w = 2.1 + (fine - .5) * .8;
      road = max(smoothstep(w + .35, w - .35, c.x), smoothstep(w + .35, w - .35, c.y));
      track = max(smoothstep(.34, .16, abs(c.x - .85)), smoothstep(.34, .16, abs(c.y - .85))) * road;
    }
    vec2 yard = abs(p - vec2(80., -7.)) - vec2(23., 18.);
    float pad = smoothstep(.6, -.6, max(yard.x, yard.y) + (soft - .5) * 9.);
    float stone = smoothstep(24.5, 23.5, length(p - vec2(174., -8.)));
    float bare = max(max(road * .55, track), max(pad * smoothstep(.34, .60, fine * .6 + soft * .5), stone));
    vec3 tar = mix(vec3(.045, .055, .085), vec3(.10, .115, .15), texture(noise, p * .7).g);
    // Painted lanes in the yard
    float f = fwidth(p.x) + .02;
    tar = mix(tar, vec3(.75, .42, .10), pad * line(mod(p.x - 62.75, 6.5) - 3.25, .07, f) * step(p.y, 1.) * .8);
    albedo = mix(albedo, tar, bare);
    rough = mix(rough, mix(.62, .34, smoothstep(.4, .7, soft)), bare); // damp in places
    bump *= 1. - bare * .75;
    snowy = 0.;
  } else if (kind == 2) { // shipping container: pressed steel, chalked paint and rust
    vec2 rim = size - abs(q);
    float frame = 1. - smoothstep(.10, .13, min(rim.x, rim.y));
    float wear = texture(noise, q * .19 + vSeed * 7.).r, streak = texture(noise, q.yx * vec2(.05, .33) + vSeed).b;
    bool door = !flatTop && faceX;
    float f = fwidth(q.x);
    if (door) {
      float bars = max(line(abs(q.x) - .35, .028, f), line(abs(q.x) - .85, .028, f));
      albedo = mix(albedo, vec3(.55), bars * (1. - frame));
      albedo *= 1. - .7 * line(q.x, .014, f);
      metal = mix(metal, .8, bars);
    } else {
      float ribs = sin(q.x * 22.4), away = 1. - smoothstep(.08, .22, f);
      bump.x = clamp(cos(q.x * 22.4) * 2.2, -1., 1.) * .62 * (1. - frame) * away;
      open *= mix(1., .68 + .32 * smoothstep(-.7, .5, ribs), away * (1. - frame));
    }
    albedo *= .72 + .5 * wear;
    float rust = smoothstep(.60, .72, wear * .55 + streak * .42 + smoothstep(.5, 0., rim.y) * .1 + frame * .05);
    albedo = mix(albedo, vec3(.20, .068, .025) * (.6 + wear), rust * .85);
    rough = mix(rough + wear * .2, .92, rust);
    metal *= 1. - rust;
    if (flatTop) open = 1.;
  } else if (kind == 3) { // a building that is a server rack: windows and vents
    if (!flatTop) {
      vec2 count = max(floor(2. * size / vec2(1.32, .74) + .5), 1.);
      vec2 g = (q / size * .5 + .5) * count, id = floor(g), c = fract(g);
      // Measured before choosing a side, or the light of windows leaks around the corners.
      vec3 w = fwidth(vLocal);
      vec2 f = (faceX ? w.zy : w.xy) / size * .5 * count;
      // Details fade before they are too fine for a pixel, or they would shimmer as the camera moves.
      float seen = 1. - smoothstep(.09, .30, max(f.x, f.y)), fine = 1. - smoothstep(.025, .055, f.y);
      vec2 rnd = id + floor(vSeed * 91.) + (faceX ? 17. : 0.) + (n.x + n.z > 0. ? 5. : 0.);
      float h = hash(rnd), k = hash(rnd + 31.7), some = mix(.03, .16, fract(vSeed * 53.));
      vec2 m = abs(c - .5);
      float inner = smoothstep(.46 + f.x, .46 - f.x, m.x) * smoothstep(.41 + f.y, .41 - f.y, m.y);
      open *= mix(.55, 1., inner);
      if (h < some) { // a lit window, dimmer towards one side as rooms are
        float pane = smoothstep(.41 + f.x, .41 - f.x, m.x) * smoothstep(.30 + f.y, .30 - f.y, m.y);
        vec3 warm = mix(vec3(1., .47, .15), vec3(1., .68, .36), k);
        if (k > .86) warm = vec3(.33, .60, 1.);
        float shape = .55 + .45 * texture(noise, c * .11 + rnd * .37).r + .3 * (1. - c.y);
        shape *= mix(1., .35, line(c.x - .5, .018, f.x) * fine);
        glow += warm * pane * shape * mix(.6, 2.9, k * k) * mix(1., .10, day);
        albedo = mix(albedo, vec3(.02, .03, .05), pane); rough = mix(rough, .08, pane); metal *= 1. - pane;
      } else {
        float vents = .5 + .5 * sin(c.y * 44.);
        vents *= step(.24, c.x) * step(c.x, .92) * step(.18, c.y) * step(c.y, .82);
        albedo *= 1. - .6 * mix(.3, vents, fine);
        bump.y = cos(c.y * 44.) * .3 * fine * step(.24, c.x);
      }
      // Windows too small for a pixel become one even glow, or they would sparkle as the camera moves.
      float tiny = smoothstep(.22, .60, max(f.x, f.y));
      glow = mix(glow, vec3(1., .58, .27) * some * .75 * mix(1., .10, day), tiny);
      glow *= smoothstep(.96, .995, max(side.x, side.z)); // none on the rounded edge itself
      open *= mix(.35, 1., smoothstep(0., 3.5, vAt.y));
    }
  } else if (kind == 4) { // wood: boards, rings stretched along the grain
    float wide = vHalf.x > 2. ? .19 : .22, board = floor(q.y / wide), c = fract(q.y / wide);
    float shift = hash(vec2(board, 3.));
    vec2 p = vec2(q.x * .32 + shift * 5., q.y * 1.1 + shift);
    float grain = texture(noise, p.yx * vec2(1., .5) + texture(noise, p * .5).r * .10).r, fibre = texture(noise, vec2(q.x * .22, q.y * .75)).b;
    float rings = .5 + .5 * sin((grain * 9. + q.y * 5.) * 6.283);
    albedo *= mix(.62, 1.08, rings * .55 + fibre * .5) * (.86 + shift * .24);
    float f = fwidth(q.y / wide), gap = line(min(c, 1. - c), .012, f);
    albedo *= 1. - .65 * gap;
    rough += (fibre - .5) * .22;
    bump.y = (fibre - .5) * .12;
  } else if (kind == 5) { // a lit screen
    if (n.z > .5) {
      vec2 uv = vec2(vLocal.x, -vLocal.y) / vHalf.xy * .5 + .5;
      vec3 c = pow(texture(screen, uv).rgb, vec3(2.2));
      glow = c * mix(vHalf.x > 2. ? mix(3.6, 2.2, day) : mix(2.1, 2.6, day), 1., land);
      albedo = vec3(.004); rough = .16;
      if (vHalf.x > 2.) { // big enough to see its dots
        vec2 d = abs(fract(vLocal.xy * 14.) - .5);
        glow *= mix(1., 1.5 * smoothstep(.52, .2, max(d.x, d.y)), 1. - smoothstep(.1, .4, fwidth(vLocal.x * 14.)));
      }
    } else albedo = vec3(.02);
    snowy = 0.;
  } else if (kind == 6) { // brushed steel plates
    float a = atan(vLocal.z, vLocal.x) * vHalf.x;
    vec2 p = flatTop ? vLocal.xz : vec2(a, vLocal.y);
    float brushed = texture(noise, p * vec2(.35, .06)).b, stain = texture(noise, p * .06 + vSeed).r;
    float plate = vHalf.x * 6.2832 / 10., c = abs(fract(a / plate) - .5) * plate, f = fwidth(vLocal.x) + fwidth(vLocal.z) + .004;
    float seam = flatTop ? 0. : smoothstep(.035 + f, .015, plate * .5 - c);
    float bolts = flatTop ? 0. : smoothstep(.055 + f, .03, length(vec2(plate * .5 - c - .16, (fract(vLocal.y * 2.5) - .5) * .4)));
    albedo *= (.7 + .5 * stain) * (1. - .55 * seam) * (1. + .5 * bolts);
    rough = clamp(rough + (brushed - .5) * .35 + (stain - .5) * .4, .15, .9);
  } else if (kind == 7) { // gives off light
    float power = vKind.z;
    if (metal > .5) { // light that travels
      float c = fract((vAt.x + vAt.z) * .085 - time * .42);
      power *= .10 + 1.5 * smoothstep(.55, 1., c) * smoothstep(1., .985, c);
    }
    glow = vPaint.rgb * power * mix(1., .42, day);
    albedo *= .25; metal = 0.; rough = .35;
    snowy = 0.;
  } else if (kind == 8) { // brick outside, plaster inside
    if (room) {
      albedo = vec3(.60, .57, .52) * (.93 + .12 * texture(noise, q * .5).r);
      float g = texture(noise, q * 1.7).g;
      bump = vec2(g - texture(noise, q * 1.7 + vec2(.004, 0.)).g, g - texture(noise, q * 1.7 + vec2(0., .004)).g) * .6;
    } else if (!flatTop) {
      vec2 p = (faceX ? vAt.zy : vAt.xy) / vec2(.25, .085);
      p.x += .5 * mod(floor(p.y), 2.);
      vec2 id = floor(p), c = abs(fract(p) - .5), f = fwidth(p);
      float brick = smoothstep(.47 + f.x, .45 - f.x, c.x) * smoothstep(.43 + f.y, .39 - f.y, c.y);
      albedo = mix(vec3(.30, .30, .33), albedo * (.55 + .9 * hash(id)), mix(.86, brick, 1. - smoothstep(.3, .8, f.y)));
      open *= mix(.75, 1., brick);
    }
  } else if (kind == 9) { // plaza tiles: glazed stone with lit seams, and rings of light passing through
    float d = length(vAt.xz - vec2(174., -8.));
    float ring = pow(.5 + .5 * sin(d * .52 - time * 1.05 + 1.2), 7.);
    float stone = texture(noise, vAt.xz * .11).r, vein = texture(noise, vAt.xz * .07).a;
    // By day pale stone, so dark text can stand in front of it.
    albedo = mix(albedo, vec3(.50, .58, .70) * (1. + vPaint.b), day) * (.7 + .6 * stone);
    rough += (stone - .5) * .4;
    vec2 rim = size - abs(q);
    vec3 tint = mix(vec3(.16, .40, 1.), vec3(1., .46, .13), smoothstep(.55, .95, vSeed));
    if (flatTop) {
      float edge = smoothstep(.12, .045, min(rim.x, rim.y));
      glow += tint * edge * (.08 + 1.05 * ring) * mix(1., .30, day);
      glow += tint * vKind.z * (.22 + .8 * ring) * smoothstep(.10, .30, min(rim.x, rim.y)) * mix(1., .35, day);
      bump = vec2(vein * .1);
    } else {
      glow += tint * smoothstep(-.75, .75, vLocal.y) * (.05 + .7 * ring) * mix(1., .4, day);
      open *= smoothstep(-.6, .75, vLocal.y);
    }
    snowy = smoothstep(17., 23., d) * .8;
  } else {
    float wear = texture(noise, (q + vSeed * 9.) * .35).r;
    albedo *= .85 + .3 * wear;
    rough = clamp(rough + (wear - .5) * .25, .05, 1.);
    // A fingerprint of unevenness on small things close by
    if (room) rough = clamp(rough + (texture(noise, q * 3.).r - .5) * .16, .05, 1.);
  }

  // Bumps lean the normal; then it is turned with the object.
  n = normalize(n + along * bump.x + down * bump.y);
  N = turn(vTurn, n);

  // Snow settles on whatever faces up, with an uneven edge.
  if (snowy > 0.) {
    float lie = texture(noise, vAt.xz * .17 + vAt.y * .05).r;
    float cover = smoothstep(.60, .80, N.y + (lie - .5) * .55) * snowy;
    albedo = mix(albedo, vec3(.80, .86, .95) * (.85 + .2 * lie), cover);
    rough = mix(rough, .85, cover);
    metal *= 1. - cover;
    glow *= 1. - cover;
    open = mix(open, 1., cover);
    N = normalize(mix(N, normalize(N + vec3(lie - .5, 0., .5 - lie) * .5), cover));
  }
  if (dot(N, V) < 0.) N = normalize(N - V * dot(N, V) * 1.02);
  rough = clamp(rough, .05, 1.);
  F0 = mix(vec3(.04), albedo, metal);

  // Sun or moon, with the shadow map
  vec3 c = vec3(0.);
  float nl = dot(N, sun);
  if (nl > 0.) {
    vec3 p = (shadeView * vec4(vAt + N * shadeTexel * (1.2 + 2. * (1. - nl)), 1.)).xyz * .5 + .5;
    vec2 e = abs(p.xy - .5);
    float s = max(e.x, e.y) < .5 && p.z < 1. ? shadow(shade, p, 1.9) : 1.;
    s = mix(s, 1., smoothstep(.42, .5, max(e.x, e.y)));
    if (s > 0.) c += lit(sun, sunLight) * s;
  }
  // The street lamp of this block: every pixel works out where its own one stands.
  vec2 post = floor((vAt.xz - ${glsl(LAMP.off)}) / G + .5) * G + ${glsl(LAMP.off)};
  float evening = mix(1., .06, day);
  if (kind != 5 && inTown(post)) c += lamp(vec3(post.x - .5, ${glsl(LAMP.height - 0.1)}, post.y - .5), 6.5, vec3(26., 13.5, 5.2) * evening);
  if (kind != 5) for (int i = 0; i < lights; i++) c += lamp(lightAt[i].xyz, lightAt[i].w, lightColour[i]);
  // The desk lamp, a cone with its own shadows
  if (room && indoors > .5 && kind != 5) {
    vec3 d = lampAt - vAt;
    float l = length(d), cone = dot(-d / l, normalize(lampTo - lampAt));
    if (cone > .3) {
      vec4 p = lampView * vec4(vAt + N * .004, 1.);
      vec3 u = p.xyz / p.w * .5 + .5;
      c += lit(d / l, vec3(3.3, 1.95, .92) * mix(1., .55, day) * smoothstep(.36, .74, cone) / (l * l + .06)) * shadow(lampShade, vec3(u.xy, u.z - .0006), 3.);
    }
  }

  // Light from the whole sky, and what shiny things reflect of it
  float nv = max(dot(N, V), 0.);
  vec3 R = reflect(-V, N);
  vec3 around = sky(N, 1.), mirror = sky(R, rough);
  if (room) { // indoors: the plaster and the lamp instead of the sky
    float window = smoothstep(-9., -2., vAt.z) * .5 + .5;
    vec3 inside = mix(vec3(.052, .040, .038), vec3(.62, .62, .66), day) * window;
    around = inside * (.75 + .35 * N.y);
    mirror = mix(inside, mirror * .8, smoothstep(.5, .95, abs(R.z)) * (1. - rough) * .7);
  }
  vec4 r = rough * vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04);
  float a = min(r.x * r.x, exp2(-9.28 * nv)) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a + r.zw;
  c += (around * albedo * (1. - metal) + mirror * (F0 * ab.x + ab.y)) * open;
  c += glow;

  // Air: thicker near the ground, coloured like the horizon behind it
  if (!room) {
    float fog = 1. - exp(-pow(max(dist - 12., 0.) * haze, 1.35));
    fog *= mix(1., .55, smoothstep(0., 40., vAt.y));
    c = mix(c, sky(normalize(vec3(-V.x, max(-V.y, .02) * .5, -V.z)), .6), fog * (1. - land));
  }
  // The distance goes into alpha, for the focus and the corner shading.
  o = vec4(min(c, vec3(14.)), depth);
}`;

/* ---------- the lens ---------- */
/** Corners and gaps are darker: compares each point with pairs of neighbours on opposite sides. */
export const CORNER_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform sampler2D scene;
uniform vec2 pixel;
uniform float reachOf;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  float d = texture(scene, v).a, dark = 0.;
  if (d > 300.) { o = vec4(1.); return; }
  float reach = clamp(d * .022, .035, .9), wide = min(reach * reachOf / d, .06);
  float a = hash(mod(gl_FragCoord.xy, 4.)) * 3.1416;
  for (int i = 0; i < 6; i++) {
    vec2 s = vec2(cos(a), sin(a) ) * wide * (float(i) + .6) / 6. * vec2(pixel.x / pixel.y, 1.);
    a += 2.4;
    float p = texture(scene, v + s).a, q = texture(scene, v - s).a;
    // On a flat surface the middle is exactly between the two, in 1/distance.
    float gap = d - 2. / (1. / p + 1. / q);
    dark += smoothstep(.03, .5, gap / reach) * smoothstep(3., 1., gap / reach);
  }
  o = vec4(1. - dark / 6. * .95);
}`;

/** Half size, with how far out of focus each point is in alpha: below 0 in front, above 0 behind. */
export const FOCUS_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform sampler2D scene;
uniform vec2 pixel;
uniform float focus, blur;
void main(){
  vec3 c = vec3(0.); float w = 0., near = 1e6;
  for (int i = 0; i < 4; i++) {
    vec4 s = texture(scene, v + (vec2(i & 1, i >> 1) - .5) * pixel);
    float k = 1. / (1. + max(s.r, max(s.g, s.b))); // a single bright dot must not flicker
    c += s.rgb * k; w += k; near = min(near, s.a);
  }
  o = vec4(c / w, clamp(blur * (near - focus) / near, -.02, .02));
}`;

/** Depth of field: gathers light from a disc as wide as each point is out of focus. */
export const LENS_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform sampler2D half_;
uniform vec2 pixel;
uniform int taps;
void main(){
  vec4 here = texture(half_, v);
  vec2 shape = vec2(pixel.x / pixel.y, 1.);
  float most = .02, own = abs(here.a), weight = 1., wide = own;
  vec3 c = here.rgb;
  float a = 0.;
  for (int i = 1; i <= taps; i++) {
    a += 2.39996;
    float r = sqrt(float(i) / float(taps)) * most;
    vec4 s = texture(half_, v + vec2(cos(a), sin(a)) * r * shape);
    float size = abs(s.a);
    // Things behind may not spill over something sharper in front.
    if (s.a > here.a) size = min(size, own * 1.6);
    float k = smoothstep(r - pixel.y * 1.5, r + pixel.y * 1.5, size);
    c += mix(c / weight, s.rgb, k);
    wide += size * k + own * (1. - k);
    weight += 1.;
  }
  o = vec4(c / weight, wide / weight);
}`;

/** Closes the gaps between the samples of the pass before. */
export const FILL_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform sampler2D source;
uniform vec2 pixel;
void main(){
  vec4 here = texture(source, v), c = here;
  vec2 r = vec2(pixel.x / pixel.y, 1.) * here.a;
  for (int i = 0; i < 8; i++) { float a = float(i) * .7854 + .39; c += texture(source, v + vec2(cos(a), sin(a)) * r * ((i & 1) == 0 ? .19 : .38)); }
  o = c / 9.;
}`;

export const DOWN_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform sampler2D source;
uniform vec2 pixel;
uniform float first;
void main(){
  vec3 c = texture(source, v).rgb * 4.;
  for (int i = 0; i < 4; i++) c += texture(source, v + (vec2(i & 1, i >> 1) * 2. - 1.) * pixel).rgb;
  c /= 8.;
  if (first > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.55, 1.9, l); }
  o = vec4(c, 1.);
}`;
export const UP_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform sampler2D source;
uniform vec2 pixel;
void main(){
  vec3 c = texture(source, v).rgb * 4.;
  for (int i = 0; i < 4; i++) {
    c += texture(source, v + (vec2(i & 1, i >> 1) * 2. - 1.) * pixel).rgb;
    float s = float(i & 1) * 2. - 1.;
    c += texture(source, v + (i < 2 ? vec2(s, 0.) : vec2(0., s)) * pixel).rgb * 2.;
  }
  o = vec4(c / 16., 1.);
}`;

export const FINAL_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform sampler2D scene, lens, bloom, corners;
uniform vec2 pixel;
uniform float land, day, time, focus, blur, hush;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
void main(){
  vec4 here = texture(scene, v);
  vec3 sharp = here.rgb;
  vec4 soft = texture(lens, v);
  float dark = 0.;
  for (int i = 0; i < 4; i++) dark += texture(corners, v + (vec2(i & 1, i >> 1) * 2. - 1.) * pixel * 2.).r * .25;
  // Its own distance counts too, or a sharp edge would keep a sharp rim of what is behind it.
  float own = abs(blur * (here.a - focus) / here.a);
  float blurred = smoothstep(pixel.y * .7, pixel.y * 2.2, max(own, soft.a)) * (1. - land);
  vec3 c = mix(sharp, soft.rgb, blurred);
  dark = mix(dark, 1., blurred * .8); // a sharp shade would show on a soft picture
  float bright = max(c.r, max(c.g, c.b));
  c *= mix(dark, 1., max(smoothstep(.7, 2., bright), land));
  c += texture(bloom, v).rgb * mix(.55, .11, day) * (1. - land);
  vec2 e = v - .5;
  c *= mix(1. - dot(e, e) * mix(.55, .12, day), 1., land);
  vec3 seen = pow(film(c * mix(1.18, .78, day)), vec3(1. / 2.2));
  // Behind a diagram the place steps back into the haze.
  seen = mix(seen, mix(vec3(.022, .042, .105), vec3(.91, .94, .975), day), hush * mix(.66, .60, day));
  // On arrival in the monitor the colours are the editor's own.
  seen = mix(seen, pow(max(c, 0.), vec3(1. / 2.2)), land);
  o = vec4(seen + (hash(v * 917. + fract(time)) - .5) * .014 * (1. - land), 1.);
}`;

/* ---------- snow ---------- */
export const SNOW_VS = `${HEAD}
layout(location = 0) in vec4 seed;
uniform mat4 view;
uniform vec3 eye, ahead;
uniform float time, aspect, height, push, zoom, focus;
uniform vec2 mouse;
out float a, soft, far; out vec2 lean;
const vec3 SPACE = vec3(30., 20., 30.);
void main(){
  // One wind moves them all, and each flake also sways on its own.
  float sway = time * (.5 + seed.w * .7) + seed.w * 60.;
  vec3 wind = vec3(time * .25 + sin(time * .21) * .9 + sin(time * .087 + 1.7) * 1.6, -time * (.62 + seed.w * .4), time * .1);
  wind += vec3(sin(sway) * .20 + sin(sway * .37) * .3, cos(sway * .8) * .07, cos(sway * .6) * .2);
  // The flakes fill a room that travels with the camera, but each stays where it is in the world.
  vec3 middle = eye + ahead * 13.;
  vec3 p = middle + (fract(seed.xyz + (wind - middle) / SPACE) - .5) * SPACE;
  vec3 edge = abs(p - middle) / SPACE;
  far = dot(p - eye, ahead);
  bool room = p.x > 210.8 && p.x < 219.2 && p.z > -9.2 && p.z < -2. && p.y < 4.;
  a = far < .5 || room ? 0. : smoothstep(.5, .42, max(edge.x, max(edge.y, edge.z))) * smoothstep(.5, 1.6, far);
  gl_Position = view * vec4(p, 1.);
  vec2 s = gl_Position.xy / gl_Position.w * vec2(aspect, 1.), d = s - mouse * vec2(aspect, 1.);
  s += normalize(d + 1e-4) * exp(-dot(d, d) * 9.) * push;
  gl_Position = vec4(s / vec2(aspect, 1.), 0., 1.);
  if (a <= 0.) gl_Position = vec4(9., 9., 0., 1.);
  soft = clamp(abs(far - min(focus, 9.)) / far * .75, 0., 1.);
  float size = height * zoom * mix(.028, .062, seed.w * seed.w) / max(far, .5);
  gl_PointSize = clamp(size * (1. + soft * 1.5), 2., height * .06);
  a *= min(1., size / 1.6) * mix(.95, .20, sqrt(soft)) * mix(.65, 1., fract(seed.w * 37.));
  lean = vec2(cos(sway) * .22 + cos(time * .21) * .1, 1.);
}`;
export const SNOW_FS = `${HEAD}
in float a, soft, far; in vec2 lean; out vec4 o;
uniform float amount, day;
uniform vec2 pixel;
uniform sampler2D scene;
void main(){
  float hidden = smoothstep(0., .5, texture(scene, gl_FragCoord.xy * pixel).a - far);
  vec2 q = (gl_PointCoord - .5) * 2., along = normalize(lean);
  // Slightly longer in the direction it falls.
  q = vec2(dot(q, vec2(along.y, -along.x)) * 1.18, dot(q, along));
  float r = dot(q, q);
  // Bright middle and a feathered edge: no hard dots.
  float m = exp(-r * mix(3.6, 2.2, soft)) * smoothstep(1., .55, r);
  o = vec4(mix(mix(vec3(.86, .92, 1.), vec3(1.), m), vec3(1.), day), 1.) * m * a * amount * hidden;
}`;
