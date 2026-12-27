/**
 * IGNITE – Drum and Bass zum Durchstarten, gezeichnet mit WebGPU.
 * Musik: „Ignite“, eine harte, motivierende Drum-and-Bass-Hymne, erzeugt mit Lyria 3.5 (IgniteMusik).
 *
 * Technik (alles auf der Grafikkarte):
 *   • Compute-Shader: berechnet in jedem Bild 65 536 Partikel – Kugel, Tunnelstrom, Torusknoten,
 *     Galaxie, Schriftzüge – als reine Funktion der Zeit und blendet zwischen zwei Formen über.
 *   • Hintergrund-Shader: Neon-Tunnel mit Hexmuster, Kaleidoskop-Fraktal, Gyroid-Raymarching,
 *     Synthwave-Gitter, Schockwellen.
 *   • HDR-Bild (rgba16float) mit Bloom (halbe Auflösung, zwei Weichzeichner-Durchgänge),
 *     Tonemapping, Farbsäumen, Vignette und Filmkorn.
 *   • Text (Wörter, Liedzeilen) liegt als 2D-Ebene darüber; Schriftzüge aus Partikeln werden
 *     aus Text abgetastet und als Zielpunkte in einen Speicherpuffer geladen.
 * Jedes Bild ist eine reine Funktion der Zeit: renderAt(t).
 */
(function () {
  "use strict";

  var M = window.IgniteMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var g = out.getContext("2d"), W = out.width, H = out.height;
  var TEST = /[?&]test=1/.test(location.search);
  var RW = TEST ? 320 : W, RH = TEST ? 180 : H;            // Auflösung des GPU-Bilds
  var N = TEST ? 8192 : 65536;                              // Partikel
  var BIG = '"Anton", Impact, sans-serif', SMALL = '"Space Grotesk", Arial, sans-serif';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function S(n) { return M.sectionStart(n); }

  var SCENES = { intro: 0, strophe1: 1, zuendung: 2, drop1: 3, hook1: 4, strophe2: 5, stille: 6, countdown: 7, drop2: 8, hook2: 9, outro: 10 };
  // Partikelformen: 0 Kugel, 1 Tunnelstrom, 2 Punkt, 3 Torusknoten, 4 Schrift, 5 Gitterwelle, 6 Ring, 7 Explosion, 8 Galaxie
  // Hintergründe:   0 Hexgitter, 1 Neon-Tunnel, 2 Blitz, 3 Kaleidoskop, 4 Synthwave, 5 Gyroid, 6 Tiefe, 7 Schockwellen, 8 Hyperraum, 9 Sonne
  var SC = {
    intro:     { bg: 0, form: 0, hue: 0.62 },
    strophe1:  { bg: 1, form: 1, hue: 0.55 },
    zuendung:  { bg: 2, form: 2, hue: 0.95 },
    drop1:     { bg: 3, form: 3, hue: 0.90 },
    hook1:     { bg: 4, form: 4, hue: 0.92 },
    strophe2:  { bg: 5, form: 5, hue: 0.50 },
    stille:    { bg: 6, form: 6, hue: 0.60 },
    countdown: { bg: 7, form: 2, hue: 0.08 },
    drop2:     { bg: 8, form: 8, hue: 0.80 },
    hook2:     { bg: 9, form: 4, hue: 0.06 },
    outro:     { bg: 6, form: 4, hue: 0.10 }
  };

  // ---------- Wörter: Strophen-Stichwörter, Hooks, Countdown ----------
  function lineT(re, from) { for (var i = 0; i < M.LYRICS.length; i++) if (M.LYRICS[i][0] >= (from || 0) && re.test(M.LYRICS[i][2])) return M.LYRICS[i]; return null; }
  // Keine eingeblendeten Wörter: die Bilder erzählen allein (nur die Liedzeile läuft dezent unten mit).
  var WORDS = [];
  function wordAt() { return null; }
  var CD = [S("countdown"), S("countdown") + (S("drop2") - S("countdown")) / 4, S("countdown") + (S("drop2") - S("countdown")) / 2, S("countdown") + 3 * (S("drop2") - S("countdown")) / 4];
  function countdownAt(t) { if (t < CD[0] || t >= S("drop2")) return ""; for (var i = 3; i >= 0; i--) if (t >= CD[i]) return ["3", "2", "1", "IGNITE"][i]; return ""; }

  // ---------- WGSL ----------
  var COMMON = [
    "struct U { time: f32, T: f32, kick: f32, beat: f32, bg: f32, formA: f32, formB: f32, mixK: f32,",
    "  energy: f32, flash: f32, hue: f32, aspect: f32, nTarget: f32, n: f32, res: vec2f, cam: vec4f, extra: vec4f };",
    "@group(0) @binding(0) var<uniform> u: U;",
    "const PI = 3.14159265;",
    "fn pcg(v: u32) -> u32 { let st = v * 747796405u + 2891336453u; let w = ((st >> ((st >> 28u) + 4u)) ^ st) * 277803737u; return (w >> 22u) ^ w; }",
    // ganzzahliger Hash: auch bei 65 536 Partikeln jeder Wert eigen (sin-Hash wäre in f32 zu grob)
    "fn h1(n: f32) -> f32 { return f32(pcg(pcg(bitcast<u32>(n)))) / 4294967295.0; }",
    "fn hsv(h: f32, s: f32, v: f32) -> vec3f { let k = vec3f(1.0, 2.0 / 3.0, 1.0 / 3.0); let p = abs(fract(vec3f(h) + k) * 6.0 - 3.0); return v * mix(vec3f(1.0), clamp(p - 1.0, vec3f(0.0), vec3f(1.0)), s); }",
    "fn rot(a: f32) -> mat2x2f { let c = cos(a); let s = sin(a); return mat2x2f(c, s, -s, c); }"
  ].join("\n");

  var COMPUTE = COMMON + "\n" + [
    "struct P { pos: vec4f, col: vec4f };",
    "@group(0) @binding(1) var<storage, read_write> ps: array<P>;",
    "@group(0) @binding(2) var<storage, read> tg: array<vec2f>;",
    // Form in 3D (Schrift: z ~ 0, x/y in Bildschirmeinheiten)
    "fn form(f: i32, i: f32, t: f32) -> vec3f {",
    "  let a = h1(i * 0.731); let b = h1(i * 1.913 + 4.0); let c = h1(i * 3.17 + 9.0);",
    "  if (f == 0) {",                                            // atmende Kugel (Fibonacci)
    "    let k = i / u.n; let ph = acos(1.0 - 2.0 * k); let th = i * 2.39996;",
    "    let r = 1.0 + 0.12 * u.kick + 0.05 * sin(t * 2.0 + ph * 6.0) + 0.04 * (c - 0.5);",
    "    return r * vec3f(sin(ph) * cos(th + t * 0.2), cos(ph), sin(ph) * sin(th + t * 0.2)); }",
    "  if (f == 1) {",                                            // Strom durch den Tunnel
    "    let z = fract(a + t * (0.35 + 0.25 * b)); let an = b * 2.0 * PI + z * 3.0 + t * 0.3;",
    "    let r = 0.6 + 1.6 * c; return vec3f(cos(an) * r, sin(an) * r, 6.0 - z * 9.0); }",
    "  if (f == 2) {",                                            // alles zieht sich zum Punkt
    "    let r = 0.02 + 0.25 * pow(c, 3.0); let an = b * 2.0 * PI + t * 6.0;",
    "    return vec3f(cos(an) * r, sin(an) * r, (a - 0.5) * 0.2); }",
    "  if (f == 3) {",                                            // Torusknoten (3,7) als Band
    "    let s = a * 2.0 * PI + t * 0.25; let p = 3.0; let q = 7.0; let rr = 0.9 + 0.32 * cos(q * s);",
    "    var v = vec3f(rr * cos(p * s), rr * sin(p * s), 0.32 * sin(q * s));",
    "    let off = (vec3f(b, c, h1(i * 5.3)) - 0.5) * (0.09 + 0.12 * u.kick); return v * 1.15 + off; }",
    "  if (f == 4) {",                                            // Schriftzug aus Zielpunkten
    "    let j = u32(i) % max(1u, u32(u.nTarget)); let q = tg[j];",
    "    let jit = (vec2f(b, c) - 0.5) * 0.008;",
    "    return vec3f(q.x + jit.x + sin(t * 3.0 + i) * 0.002 * u.kick, q.y + jit.y, (a - 0.5) * 0.05); }",
    "  if (f == 5) {",                                            // Gitterwelle (Interferenzmuster)
    "    let gx = (a - 0.5) * 5.0; let gz = (b - 0.5) * 5.0; let d1 = length(vec2f(gx - 1.0, gz)); let d2 = length(vec2f(gx + 1.0, gz));",
    "    let y = 0.18 * sin(d1 * 6.0 - t * 5.0) + 0.18 * sin(d2 * 6.0 - t * 5.0) + 0.15 * u.kick * sin(gx * 9.0);",
    "    return vec3f(gx, y - 0.6, gz); }",
    "  if (f == 6) {",                                            // ruhiger Ring
    "    let an = a * 2.0 * PI + t * 0.15; let r = 1.0 + 0.03 * sin(an * 12.0 + t) + (b - 0.5) * 0.04;",
    "    return vec3f(cos(an) * r, sin(an) * r * 0.35, sin(an) * r * 0.6); }",
    "  if (f == 7) {",                                            // Explosion
    "    let ph = acos(1.0 - 2.0 * a); let th = b * 2.0 * PI; let dir = vec3f(sin(ph) * cos(th), cos(ph), sin(ph) * sin(th));",
    "    return dir * (0.2 + 3.0 * c * (1.0 - exp(-t * 2.0))); }",
    // 8: Galaxie mit Spiralarmen
    "  let arm = floor(c * 4.0); let r = pow(a, 0.7) * 2.6; let an = arm * PI * 0.5 + r * 2.2 - t * (0.6 + 0.4 / (r + 0.3));",
    "  let sp = (vec2f(b, h1(i * 7.7)) - 0.5) * (0.15 + 0.25 * r);",
    "  return vec3f(cos(an) * r + sp.x, (h1(i * 2.2) - 0.5) * 0.12 * (3.0 - r), sin(an) * r + sp.y);",
    "}",
    "fn colr(f: i32, i: f32, t: f32, p: vec3f) -> vec3f {",
    "  let a = h1(i * 0.731); let c = h1(i * 3.17 + 9.0);",
    "  var hh = u.hue + 0.12 * (c - 0.5);",
    "  if (f == 3) { hh = u.hue + 0.25 * sin(a * 6.283 * 3.0 + t); }",
    "  if (f == 8) { hh = u.hue + 0.35 * length(p.xz) / 2.6; }",
    "  if (f == 1) { hh = u.hue + 0.3 * c; }",
    "  let hot = select(0.0, 1.0, h1(i * 9.1) > 0.985);",
    "  return mix(hsv(hh, 0.8, 1.0), vec3f(1.0), 0.2 + hot * 0.35);",
    "}",
    "@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {",
    "  let ii = id.x; if (ii >= u32(u.n)) { return; }",
    "  let i = f32(ii); let t = u.time;",
    "  let fa = i32(u.formA); let fb = i32(u.formB);",
    "  let pa = form(fa, i, t); let pb = form(fb, i, t);",
    "  let stag = clamp(u.mixK * 1.6 - h1(i * 4.4) * 0.6, 0.0, 1.0); let k = stag * stag * (3.0 - 2.0 * stag);",
    "  var p = mix(pa, pb, k);",
    // Weg zwischen den Formen: leichter Bogen
    "  p += vec3f(0.0, sin(k * PI) * 0.4 * (h1(i * 6.1) - 0.5), 0.0);",
    "  let flat = mix(select(0.0, 1.0, fa == 4), select(0.0, 1.0, fb == 4), k);",
    // Kamera: Drehung um y und x, Abstand
    "  var q = p; let ry = u.cam.x; let rx = u.cam.y;",
    "  let q1 = rot(ry * (1.0 - flat)) * q.xz; q = vec3f(q1.x, q.y, q1.y);",
    "  let q2 = rot(rx * (1.0 - flat)) * q.yz; q = vec3f(q.x, q2.x, q2.y);",
    "  let dist = u.cam.z; let z = q.z + dist;",
    "  let persp = 1.6 / max(z, 0.05);",
    "  var sx = q.x * persp / u.aspect; var sy = q.y * persp;",
    // Schrift ohne Perspektive
    "  let tx = p.x; let ty = p.y;",
    "  sx = mix(sx, tx, flat); sy = mix(sy, ty, flat);",
    "  let size = mix(clamp(persp * 0.0055, 0.0012, 0.0075), 0.0042, flat) * (0.6 + 0.8 * h1(i * 2.9));",
    "  let fade = mix(smoothstep(0.25, 1.2, z), 1.0, flat);",
    "  let ca = colr(fa, i, t, pa); let cb = colr(fb, i, t, pb);",
    "  let br = (0.35 + 0.55 * u.energy + 0.45 * u.kick) * fade;",
    "  ps[ii].pos = vec4f(sx, sy, size, z);",
    "  ps[ii].col = vec4f(mix(ca, cb, k) * br, 1.0);",
    "}"
  ].join("\n");

  var PARTICLES = COMMON + "\n" + [
    "struct P { pos: vec4f, col: vec4f };",
    "@group(0) @binding(1) var<storage, read> ps: array<P>;",
    "struct VO { @builtin(position) p: vec4f, @location(0) uv: vec2f, @location(1) col: vec3f };",
    "@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> VO {",
    "  var quad = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0)); let c = quad[vi];",
    "  let q = ps[ii]; var o: VO;",
    "  o.p = vec4f(q.pos.x + c.x * q.pos.z / u.aspect, q.pos.y + c.y * q.pos.z, 0.0, 1.0);",
    "  o.uv = c; o.col = q.col.rgb; return o; }",
    "@fragment fn fs(i: VO) -> @location(0) vec4f {",
    "  let d = dot(i.uv, i.uv); if (d > 1.0) { discard; }",
    "  let a = exp(-d * 4.0); return vec4f(i.col * a, a); }"
  ].join("\n");

  var FULL = "struct VF { @builtin(position) p: vec4f, @location(0) uv: vec2f };\n" +
    "@vertex fn vs(@builtin(vertex_index) i: u32) -> VF { var o: VF; let x = f32((i << 1u) & 2u); let y = f32(i & 2u);" +
    " o.p = vec4f(x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0); o.uv = vec2f(x, 1.0 - y); return o; }\n";

  var BACK = COMMON + "\n" + FULL + [
    "fn hexd(p0: vec2f) -> f32 {",                                // Abstand zur Kante eines Sechseckgitters
    "  let s = vec2f(1.0, 1.7320508); let a = (p0 % s + s) % s - s * 0.5; let b = ((p0 - s * 0.5) % s + s) % s - s * 0.5;",
    "  let q = select(b, a, dot(a, a) < dot(b, b)); let qa = abs(q);",
    "  return 0.5 - max(dot(qa, normalize(vec2f(1.0, 1.7320508))), qa.x); }",
    "fn gyroid(p: vec3f) -> f32 { return abs(dot(sin(p), cos(p.yzx))) - 0.25; }",
    "fn kali(p0: vec2f, t: f32) -> vec3f {",
    "  var p = p0; var acc = vec3f(0.0);",
    "  for (var i = 0; i < 11; i++) { p = abs(p) / dot(p, p) - vec2f(0.72 + 0.06 * sin(t * 0.3), 0.55);",
    "    p = rot(t * 0.05 + f32(i) * 0.1) * p;",
    "    let cc = mix(hsv(u.hue, 0.9, 1.0), hsv(u.hue + 0.45, 0.8, 1.0), f32(i % 2));",
    "    acc += cc * pow(exp(-4.0 * length(p)), 2.0); }",
    "  return acc * 0.9; }",
    "fn back(uv0: vec2f) -> vec3f {",
    "  let m = i32(u.bg); let t = u.time; let k = u.kick;",
    "  var p = (uv0 - 0.5) * vec2f(u.aspect, -1.0) * 2.0;",
    "  let r = length(p); let an = atan2(p.y, p.x);",
    "  var col = vec3f(0.0);",
    "  if (m == 0) {",                                            // Hexgitter, Herzschlag
    "    let e = hexd(p * 6.0 + vec2f(0.0, t * 0.1)); let beat = exp(-fract(t * 1.0) * 5.0);",
    "    col = hsv(u.hue, 0.7, 1.0) * smoothstep(0.06, 0.0, e) * (0.05 + 0.25 * beat * exp(-r * 1.5)) + vec3f(0.01, 0.01, 0.03);",
    "  } else if (m == 1 || m == 8) {",                           // Neon-Tunnel mit Hexmuster
    "    let speed = select(2.5, 5.0, m == 8);",
    "    let tu = vec2f(an / PI * 3.0 + t * 0.1, 0.6 / max(r, 0.01) + t * speed);",
    "    let e = hexd(tu * vec2f(2.0, 1.0)); let depth = clamp(r * 1.2, 0.0, 1.0);",
    "    let line = smoothstep(0.08, 0.0, e) * depth; let pulse = 0.5 + 0.5 * sin(tu.y * 2.0 - t * 8.0);",
    "    col = hsv(u.hue + tu.y * 0.02, 0.85, 1.0) * line * (0.4 + 1.2 * pulse * k) + hsv(u.hue + 0.5, 0.6, 1.0) * 0.06 * depth;",
    "    if (m == 8) { col += kali(p * (0.9 + 0.1 * sin(t)), t) * (1.0 - depth * 0.7); col *= 1.0 + 0.6 * k; }",
    "  } else if (m == 2) {",                                     // Zündung: Strahlen zum Zentrum
    "    let rays = pow(abs(sin(an * 24.0 + t * 2.0)), 20.0); col = hsv(u.hue, 0.6, 1.0) * rays * 0.4 * smoothstep(1.5, 0.0, r) + vec3f(1.0, 0.85, 0.9) * exp(-r * 8.0) * 2.0;",
    "  } else if (m == 3) {",                                     // Kaleidoskop-Fraktal
    "    let seg = PI / 4.0; var a2 = abs(((an + t * 0.15) % (2.0 * seg) + 2.0 * seg) % (2.0 * seg) - seg);",
    "    let q = vec2f(cos(a2), sin(a2)) * r * (0.75 - 0.1 * k);",
    "    col = kali(q, t) * (0.6 + 1.6 * k) * smoothstep(0.0, 0.3, r) * (1.0 - 0.35 * r);",
    "  } else if (m == 4 || m == 9) {",                           // Synthwave-Gitter, Sonne
    "    let hor = -0.15;",
    "    if (p.y < hor) { let d = 0.45 / (hor - p.y + 0.002); let gx = p.x * d; let gz = d + t * 4.0;",
    "      let wx = 0.03 + 0.012 * d; let wz = 0.03 + 0.03 * d;",
    "      let gl = max(1.0 - smoothstep(0.0, wx, 0.5 - abs(fract(gx) - 0.5)), 1.0 - smoothstep(0.0, wz, 0.5 - abs(fract(gz) - 0.5)));",
    "      col = hsv(u.hue, 0.85, 1.0) * gl * clamp(3.0 / d, 0.0, 1.0) * (0.9 + 1.2 * k) + hsv(u.hue + 0.75, 0.8, 0.12) * clamp(2.0 / d, 0.0, 1.0);",
    "    } else { let sky = smoothstep(0.9, hor, p.y); col = hsv(u.hue + 0.75, 0.7, 0.25) * sky;",
    "      let sc = vec2f(0.0, 0.3); let sd = length(p - sc); let stripes = step(0.0, sin((p.y - t * 0.05) * 60.0) + (p.y - hor) * 6.0 - 0.6);",
    "      col += mix(hsv(u.hue + 0.12, 0.7, 1.0), hsv(u.hue, 0.8, 1.0), (0.75 - p.y)) * smoothstep(0.52, 0.5, sd) * stripes * 1.3;",
    "      col += hsv(u.hue, 0.7, 1.0) * exp(-sd * 3.0) * 0.4; }",
    "  } else if (m == 5) {",                                     // Gyroid-Raymarching
    "    var ro = vec3f(0.0, 0.0, t * 1.6); var rd = normalize(vec3f(p * 0.8, 1.0));",
    "    let rr = rot(t * 0.1) * rd.xy; rd = vec3f(rr, rd.z);",
    "    var d = 0.0; var hit = 0.0; var glow = 0.0;",
    "    for (var i = 0; i < 48; i++) { let q = ro + rd * d; let s = gyroid(q * 1.6) / 1.6 * 0.7; glow += 0.012 / (0.02 + abs(s));",
    "      if (s < 0.002) { hit = 1.0; break; } d += s; if (d > 12.0) { break; } }",
    "    let q = ro + rd * d; let band = 0.5 + 0.5 * sin(q.z * 2.0 - t * 6.0);",
    "    col = hsv(u.hue + 0.05 * sin(q.z), 0.75, 1.0) * (glow * 0.09 * (0.35 + band * (0.8 + 1.8 * k)));",
    "    col *= exp(-d * 0.2); col += hsv(u.hue + 0.1, 0.6, 1.0) * hit * exp(-d * 0.4) * 0.06;",
    "  } else if (m == 6) {",                                     // Tiefe, Wellenringe
    "    let w = 0.5 + 0.5 * sin(r * 18.0 - t * 1.5); col = hsv(u.hue, 0.6, 0.12) * (1.0 - r * 0.5) + hsv(u.hue, 0.5, 1.0) * pow(w, 30.0) * 0.06 * exp(-r);",
    "  } else {",                                                 // Schockwellen
    "    let ph = fract(u.T * (4.0 / u.extra.x)); let wv = exp(-abs(r - ph * 2.2) * 18.0) * (1.0 - ph);",
    "    col = hsv(u.hue, 0.7, 1.0) * wv * 1.6 + hsv(u.hue + 0.05, 0.8, 0.15) * exp(-r * 1.2);",
    "  }",
    "  return col;",
    "}",
    "@fragment fn fs(i: VF) -> @location(0) vec4f { return vec4f(back(i.uv), 1.0); }"
  ].join("\n");

  var BLUR = COMMON + "\n" + FULL + [
    "@group(0) @binding(1) var src: texture_2d<f32>;",
    "@group(0) @binding(2) var smp: sampler;",
    "@fragment fn fs(i: VF) -> @location(0) vec4f {",
    "  let dir = u.extra.yz; let px = dir / vec2f(textureDimensions(src));",
    "  var w = array<f32, 5>(0.227, 0.194, 0.122, 0.054, 0.016); var c = textureSample(src, smp, i.uv).rgb * w[0];",
    "  for (var k = 1; k < 5; k++) { let o = px * f32(k) * 1.8; c += (textureSample(src, smp, i.uv + o).rgb + textureSample(src, smp, i.uv - o).rgb) * w[k]; }",
    "  if (u.extra.w > 0.5) { c = max(c - vec3f(0.9), vec3f(0.0)); }",
    "  return vec4f(c, 1.0); }"
  ].join("\n");

  var COMPOSE = COMMON + "\n" + FULL + [
    "@group(0) @binding(1) var hdr: texture_2d<f32>;",
    "@group(0) @binding(2) var smp: sampler;",
    "@group(0) @binding(3) var bloom: texture_2d<f32>;",
    "fn aces(x: vec3f) -> vec3f { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3f(0.0), vec3f(1.0)); }",
    "@fragment fn fs(i: VF) -> @location(0) vec4f {",
    "  let c0 = i.uv - 0.5; let ca = (0.0015 + 0.006 * u.kick * u.energy) * length(c0);",
    "  var c = vec3f(textureSample(hdr, smp, i.uv + c0 * ca * 4.0).r, textureSample(hdr, smp, i.uv).g, textureSample(hdr, smp, i.uv - c0 * ca * 4.0).b);",
    "  c += textureSample(bloom, smp, i.uv).rgb * (1.1 + 0.8 * u.kick);",
    "  c = aces(c * 1.05) + vec3f(u.flash);",
    "  c *= 1.0 - 0.55 * dot(c0, c0) * 2.0;",
    "  let gr = fract(sin(dot(i.uv * u.res + u.time * 61.0, vec2f(12.9898, 78.233))) * 43758.5453);",
    "  c += (gr - 0.5) * 0.035;",
    "  return vec4f(pow(clamp(c, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 1.0)), 1.0); }"
  ].join("\n");

  // ---------- WebGPU einrichten ----------
  var gpu = null, ok = false, error = "";
  var gcan = document.createElement("canvas"); gcan.width = RW; gcan.height = RH; gcan.id = "gpu";
  // Im automatisierten Browser (Tests, Video) wird nur zurückgelesen: dort zerstört das Anzeigen
  // einer WebGPU-Fläche ohne Bildschirm das Gerät. Echte Browser zeigen die Fläche direkt.
  var LIVE = !navigator.webdriver;
  if (LIVE) out.parentNode.insertBefore(gcan, out);   // liegt unter der Textebene (#demo bleibt durchsichtig)
  var capCan = document.createElement("canvas"); capCan.width = RW; capCan.height = RH;
  var capCtx = capCan.getContext("2d");
  var UBYTES = 96;
  function uniformData(st, ux) {
    var d = new Float32Array(UBYTES / 4);
    d.set([st.time, st.T, st.kick, st.beat, st.bg, st.formA, st.formB, st.mixK, st.energy, st.flash, st.hue, RW / RH, gpu ? gpu.nTarget : 0, N, RW, RH,
      st.cam[0], st.cam[1], st.cam[2], st.cam[3], ux ? ux[0] : st.beatLen, ux ? ux[1] : 0, ux ? ux[2] : 0, ux ? ux[3] : 0]);
    return d;
  }

  function init() {
    if (!navigator.gpu) { error = "Dieser Browser kann kein WebGPU."; return Promise.resolve(); }
    return navigator.gpu.requestAdapter().then(function (adapter) {
      if (!adapter) throw new Error("Kein WebGPU-Adapter gefunden.");
      return adapter.requestDevice();
    }).then(function (dev) {
      dev.lost.then(function (info) { ok = false; error = "GPU verloren: " + info.reason + " " + info.message; });
      return dev;
    }).then(function (dev) {
      var fmt = navigator.gpu.getPreferredCanvasFormat(), ctx = LIVE ? gcan.getContext("webgpu") : null;
      if (ctx) ctx.configure({ device: dev, format: fmt, alphaMode: "opaque" });
      // Für Video und Tests: dasselbe Bild in eine eigene Textur, die zurückgelesen werden kann
      var cap = dev.createTexture({ size: [RW, RH], format: "rgba8unorm", usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC });
      var capBuf = dev.createBuffer({ size: RW * RH * 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
      function mod(code) { return dev.createShaderModule({ code: code }); }
      var errs = [];
      dev.pushErrorScope("validation");
      var ubuf = [], k;
      // eigener Uniform-Puffer je Durchgang (Blur-Richtungen unterscheiden sich)
      for (k = 0; k < 5; k++) ubuf.push(dev.createBuffer({ size: UBYTES, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST }));
      var pbuf = dev.createBuffer({ size: N * 32, usage: GPUBufferUsage.STORAGE });
      var MAXT = 16384, tbuf = dev.createBuffer({ size: MAXT * 8, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
      var HDR = "rgba16float";
      var hdr = dev.createTexture({ size: [RW, RH], format: HDR, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
      var BW = Math.max(1, RW >> 1), BH = Math.max(1, RH >> 1);
      var b1 = dev.createTexture({ size: [BW, BH], format: HDR, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
      var b2 = dev.createTexture({ size: [BW, BH], format: HDR, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
      var smp = dev.createSampler({ magFilter: "linear", minFilter: "linear", addressModeU: "clamp-to-edge", addressModeV: "clamp-to-edge" });

      var comp = dev.createComputePipeline({ layout: "auto", compute: { module: mod(COMPUTE), entryPoint: "main" } });
      var back = dev.createRenderPipeline({ layout: "auto", vertex: { module: mod(BACK), entryPoint: "vs" }, fragment: { module: mod(BACK), entryPoint: "fs", targets: [{ format: HDR }] }, primitive: { topology: "triangle-list" } });
      var add = { color: { srcFactor: "one", dstFactor: "one", operation: "add" }, alpha: { srcFactor: "one", dstFactor: "one", operation: "add" } };
      var part = dev.createRenderPipeline({ layout: "auto", vertex: { module: mod(PARTICLES), entryPoint: "vs" }, fragment: { module: mod(PARTICLES), entryPoint: "fs", targets: [{ format: HDR, blend: add }] }, primitive: { topology: "triangle-list" } });
      var blur = dev.createRenderPipeline({ layout: "auto", vertex: { module: mod(BLUR), entryPoint: "vs" }, fragment: { module: mod(BLUR), entryPoint: "fs", targets: [{ format: HDR }] }, primitive: { topology: "triangle-list" } });
      var comp2 = dev.createRenderPipeline({ layout: "auto", vertex: { module: mod(COMPOSE), entryPoint: "vs" }, fragment: { module: mod(COMPOSE), entryPoint: "fs", targets: [{ format: fmt }] }, primitive: { topology: "triangle-list" } });
      var comp3 = fmt === "rgba8unorm" ? comp2 : dev.createRenderPipeline({ layout: "auto", vertex: { module: mod(COMPOSE), entryPoint: "vs" }, fragment: { module: mod(COMPOSE), entryPoint: "fs", targets: [{ format: "rgba8unorm" }] }, primitive: { topology: "triangle-list" } });

      function bg(pipe, entries) { return dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: entries.map(function (r, i) { return { binding: i, resource: r }; }) }); }
      var groups = {
        comp: bg(comp, [{ buffer: ubuf[0] }, { buffer: pbuf }, { buffer: tbuf }]),
        back: bg(back, [{ buffer: ubuf[0] }]),
        part: bg(part, [{ buffer: ubuf[0] }, { buffer: pbuf }]),
        blurH: bg(blur, [{ buffer: ubuf[1] }, hdr.createView(), smp]),
        blurV: bg(blur, [{ buffer: ubuf[2] }, b1.createView(), smp]),
        blurH2: bg(blur, [{ buffer: ubuf[3] }, b2.createView(), smp]),
        compose: bg(comp2, [{ buffer: ubuf[4] }, hdr.createView(), smp, b2.createView()]),
        composeCap: bg(comp3, [{ buffer: ubuf[4] }, hdr.createView(), smp, b2.createView()])
      };
      gpu = { dev: dev, ctx: ctx, ubuf: ubuf, tbuf: tbuf, MAXT: MAXT, nTarget: 0, word: null, hdr: hdr, b1: b1, b2: b2,
        comp: comp, back: back, part: part, blur: blur, comp2: comp2, comp3: comp3, cap: cap, capBuf: capBuf, groups: groups };
      return dev.popErrorScope().then(function (e) {
        if (e) throw new Error(e.message);
        return Promise.all([COMPUTE, PARTICLES, BACK, BLUR, COMPOSE].map(function (c) { return mod(c).getCompilationInfo(); }));
      }).then(function (infos) {
        infos.forEach(function (inf) { inf.messages.forEach(function (m) { if (m.type === "error") errs.push(m.lineNum + ": " + m.message); }); });
        if (errs.length) throw new Error(errs.join("; "));
        ok = true;
      });
    }).catch(function (e) { error = String(e && e.message || e); gpu = null; ok = false; });
  }

  // ---------- Schrift als Zielpunkte ----------
  var tcache = {};
  function textTargets(word) {
    if (tcache[word]) return tcache[word];
    var cw = 900, ch = 300, c = document.createElement("canvas"); c.width = cw; c.height = ch;
    var x = c.getContext("2d"), size = 230;
    x.font = "400 " + size + "px " + BIG;
    while (x.measureText(word).width > cw * 0.94 && size > 40) { size -= 10; x.font = "400 " + size + "px " + BIG; }
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(word, cw / 2, ch / 2 + 8);
    var d = x.getImageData(0, 0, cw, ch).data, pts = [];
    for (var yy = 0; yy < ch; yy += 2) for (var xx = 0; xx < cw; xx += 2) if (d[(yy * cw + xx) * 4 + 3] > 128) pts.push(xx, yy);
    var n = Math.min(pts.length / 2, gpu ? gpu.MAXT : 16384), arr = new Float32Array(Math.max(2, n * 2)), step = pts.length / 2 / Math.max(1, n);
    var sx = 1.7 / cw, aspect = RW / RH;
    for (var i = 0; i < n; i++) { var j = Math.floor(i * step) * 2; arr[2 * i] = (pts[j] - cw / 2) * sx * 1.0 / aspect * aspect * 0.62; arr[2 * i + 1] = -(pts[j + 1] - ch / 2) * sx * aspect * 0.62; }
    // Reihenfolge mischen, damit jede Teilmenge die ganze Schrift abdeckt
    for (i = n - 1; i > 0; i--) { var r = Math.floor((Math.sin(i * 91.7) * 43758.5453 % 1 + 1) % 1 * (i + 1)), ax = arr[2 * i], ay = arr[2 * i + 1]; arr[2 * i] = arr[2 * r]; arr[2 * i + 1] = arr[2 * r + 1]; arr[2 * r] = ax; arr[2 * r + 1] = ay; }
    var fontsOk = !document.fonts || !document.fonts.check || document.fonts.check("400 100px " + BIG);
    var res = { pts: arr, n: n };
    if (fontsOk) tcache[word] = res;
    return res;
  }
  function useWord(word) {
    if (!gpu || gpu.word === word) return;
    var tt = textTargets(word);
    gpu.dev.queue.writeBuffer(gpu.tbuf, 0, tt.pts);
    gpu.nTarget = tt.n; gpu.word = word;
  }

  // ---------- Szene je Zeitpunkt ----------
  function sceneAt(t) {
    var a = M.at(t), sec = a.section, T = t - S(sec), sc = SC[sec];
    var next = M.SECTIONS[M.SECTIONS.findIndex(function (s) { return s.name === sec; }) + 1];
    var len = (next ? next.start : M.DURATION) - S(sec);
    var w = wordAt(t), cd = countdownAt(t);
    var formA = sc.form, formB = sc.form, mixK = 0, word = null;
    // Partikel-Schrift in den Hooks und am Ende
    if (w && w[3]) {
      word = w[2];
      var into = t - w[0];
      var prev = sec === "outro" ? 6 : sec === "hook1" ? 3 : 8;
      formA = prev; formB = 4;
      mixK = ease(into / 0.35);
      if (sec === "outro") mixK = ease(into / 1.2) * (1 - ease((t - (M.DURATION - 3)) / 1.8));
    } else if (sec === "hook1" || sec === "hook2") {
      // im Takt: jede Phrase (2 Takte) springen die Partikel zwischen Knoten, Explosion und Galaxie
      var ph = Math.floor(T / (8 * 60 / M.BPM)), seq = sec === "hook1" ? [3, 7, 0, 3] : [8, 7, 3, 8];
      formA = seq[ph % 4]; formB = seq[(ph + 1) % 4]; mixK = ease(((T / (8 * 60 / M.BPM)) % 1 - 0.75) / 0.25);
    }
    else if (sec === "outro") { formA = 6; formB = 2; mixK = ease((T - (len - 4)) / 2.5); }
    // Übergänge zwischen Formen am Anfang eines Abschnitts
    var PREV = { strophe1: 0, zuendung: 1, drop1: 7, strophe2: 3, stille: 5, countdown: 6, drop2: 7 };
    if (!word && PREV[sec] !== undefined && T < 2.5) {
      formA = PREV[sec]; formB = sc.form; mixK = ease(T / (sec === "zuendung" ? len : sec === "drop1" || sec === "drop2" ? 2.5 : 2.0));
      if (sec === "drop1" || sec === "drop2") { formA = 7; formB = sc.form; }
    }
    if (sec === "countdown") { formA = 6; formB = 2; mixK = ease(T / len); }
    if (sec === "zuendung") { formA = 1; formB = 2; mixK = ease(T / len); }
    var hard = sec === "drop1" || sec === "drop2" || sec === "hook1" || sec === "hook2";
    var energy = { intro: 0.1, strophe1: 0.4, zuendung: 0.7, drop1: 1, hook1: 0.95, strophe2: 0.55, stille: 0.05, countdown: 0.6, drop2: 1, hook2: 1, outro: 0.3 }[sec];
    if (sec === "outro") energy = 0.6 * (1 - ease(T / len));
    // Blitz beim Einsatz der Drops, schwach auf harten Kicks
    var flash = 0;
    ["drop1", "drop2"].forEach(function (n) { var d = t - S(n); if (d >= 0 && d < 0.5) flash = Math.max(flash, 0.9 * (1 - d / 0.5)); });
    if (sec === "countdown") { CD.forEach(function (c) { var d = t - c; if (d >= 0 && d < 0.2) flash = Math.max(flash, 0.25 * (1 - d / 0.2)); }); }
    if (hard) flash = Math.max(flash, a.kick * 0.06);
    var hue = sc.hue + (sec === "drop2" ? 0.12 * Math.sin(t * 0.4) : 0);
    // Kamera: Drehung, Neigung, Abstand
    var cam = [t * (hard ? 0.35 : 0.15) + a.kick * 0.05, 0.35 * Math.sin(t * 0.17) + (sec === "strophe2" ? 0.35 : sec === "drop2" || sec === "hook2" ? 0.75 : 0), sec === "strophe1" ? 2.2 : sec === "strophe2" ? 2.6 : sec === "drop2" ? 3.6 - 0.4 * a.kick : 3.4 - 0.25 * a.kick, 0];
    var tt = t * ({ drop1: 1.5, drop2: 1.7, hook1: 1.4, hook2: 1.6 }[sec] || 1);
    return { a: a, sec: sec, T: T, len: len, word: word, overlay: w && !w[3] ? w[2] : "", cd: cd,
      u: { time: tt, T: T, kick: a.kick, beat: a.beatPhase, bg: sc.bg, formA: formA, formB: formB, mixK: mixK, energy: energy, flash: flash, hue: hue, cam: cam, beatLen: 60 / M.BPM * 4 } };
  }

  // ---------- Zeichnen ----------
  function gpuDraw(u, capture) {
    var dev = gpu.dev, q = dev.queue;
    q.writeBuffer(gpu.ubuf[0], 0, uniformData(u));
    var bw = Math.max(1, RW >> 1), bh = Math.max(1, RH >> 1);
    q.writeBuffer(gpu.ubuf[1], 0, uniformData(u, [u.beatLen, 1, 0, 1]));
    q.writeBuffer(gpu.ubuf[2], 0, uniformData(u, [u.beatLen, 0, 1, 0]));
    q.writeBuffer(gpu.ubuf[3], 0, uniformData(u, [u.beatLen, 1, 0, 0]));
    q.writeBuffer(gpu.ubuf[4], 0, uniformData(u));
    var enc = dev.createCommandEncoder();
    var cp = enc.beginComputePass(); cp.setPipeline(gpu.comp); cp.setBindGroup(0, gpu.groups.comp); cp.dispatchWorkgroups(Math.ceil(N / 64)); cp.end();
    var hv = gpu.hdr.createView();
    var rp = enc.beginRenderPass({ colorAttachments: [{ view: hv, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 1] }] });
    rp.setPipeline(gpu.back); rp.setBindGroup(0, gpu.groups.back); rp.draw(3);
    rp.setPipeline(gpu.part); rp.setBindGroup(0, gpu.groups.part); rp.draw(6, N);
    rp.end();
    function pass(view, group, pipe, n) { var p = enc.beginRenderPass({ colorAttachments: [{ view: view, loadOp: "clear", storeOp: "store", clearValue: [0, 0, 0, 1] }] }); p.setPipeline(pipe); p.setBindGroup(0, group); p.draw(n); p.end(); }
    pass(gpu.b1.createView(), gpu.groups.blurH, gpu.blur, 3);     // hell abschneiden + waagrecht
    pass(gpu.b2.createView(), gpu.groups.blurV, gpu.blur, 3);     // senkrecht
    pass(gpu.b1.createView(), gpu.groups.blurH2, gpu.blur, 3);    // noch einmal waagrecht (weiter)
    // b1 → b2 senkrecht: dafür die Gruppe blurV (liest b1) wiederverwenden
    pass(gpu.b2.createView(), gpu.groups.blurV, gpu.blur, 3);
    if (capture) {
      pass(gpu.cap.createView(), gpu.groups.composeCap, gpu.comp3, 3);
      enc.copyTextureToBuffer({ texture: gpu.cap }, { buffer: gpu.capBuf, bytesPerRow: RW * 4 }, [RW, RH]);
    } else pass(gpu.ctx.getCurrentTexture().createView(), gpu.groups.compose, gpu.comp2, 3);
    q.submit([enc.finish()]);
    void bw; void bh;
  }

  function text(s, x, y, size, font, col, al, glow, track) {
    if (al <= 0 || !s) return;
    g.save(); g.globalAlpha = al; g.font = size + "px " + font; g.textAlign = "center"; g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = (track || 0) + "px";
    if (glow) { g.shadowColor = glow; g.shadowBlur = size * 0.35; }
    g.fillStyle = col; g.fillText(s, x, y); g.restore();
  }

  var current = { section: "intro", scene: 0, lyric: "", word: "", particleWord: "", countdown: "", formA: 0, formB: 0, mixK: 0, bg: 0, flash: 0, energy: 0 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)

  var busy = null;   // laufendes Zurücklesen
  function prepare(t) {
    t = clamp(t, 0, M.DURATION);
    var s = sceneAt(t), a = s.a, ly = M.lyric(t);
    current = { section: s.sec, scene: SCENES[s.sec], lyric: ly ? ly.text : "", word: s.overlay || s.word || "", particleWord: s.word || "", countdown: s.cd,
      formA: s.u.formA, formB: s.u.formB, mixK: s.u.mixK, bg: s.u.bg, flash: s.u.flash, energy: s.u.energy, kick: a.kick };
    if (!dry && gpu && ok && s.word) useWord(s.word);
    return s;
  }
  /** Live: die GPU zeichnet direkt in ihre sichtbare Fläche, #demo trägt nur die Textebene. */
  function renderAt(t) {
    var s = prepare(t);
    if (dry) return s.sec;
    if (gpu && ok && !LIVE) { if (!busy) capture(t).catch(function () {}); return s.sec; }
    if (gpu && ok) { gpuDraw(s.u, false); g.clearRect(0, 0, W, H); }
    else {
      g.fillStyle = "#05030a"; g.fillRect(0, 0, W, H);
      if (error) { text("IGNITE", W / 2, H / 2 - 40, 120, BIG, "#ff3d6e", 1, "rgba(255,60,110,0.8)", 6); text(error + " Bitte das Video ansehen.", W / 2, H / 2 + 60, 24, SMALL, "#fff", 0.85, null, 1); }
    }
    overlay(t, s);
    return s.sec;
  }
  /** Video und Tests: Bild von der Grafikkarte zurücklesen und alles zusammen in #demo zeichnen. */
  function capture(t) {
    var s = prepare(t);
    if (dry || !gpu || !ok) { if (!dry) { g.fillStyle = "#05030a"; g.fillRect(0, 0, W, H); overlay(t, s); } return Promise.resolve(s.sec); }
    if (busy) return busy.then(function () { return capture(t); });
    gpuDraw(s.u, true);
    busy = gpu.capBuf.mapAsync(GPUMapMode.READ).then(function () {
      var px = new Uint8ClampedArray(gpu.capBuf.getMappedRange().slice(0));
      gpu.capBuf.unmap(); busy = null;
      capCtx.putImageData(new ImageData(px, RW, RH), 0, 0);
      g.imageSmoothingEnabled = true; g.drawImage(capCan, 0, 0, W, H);
      overlay(t, s);
      return s.sec;
    }, function (e) { busy = null; throw e; });
    return busy;
  }
  function overlay(t, s) {
    t = clamp(t, 0, M.DURATION);
    var a = s.a, ly = M.lyric(t);
    // ---- Liedzeile unten ----
    if (ly && s.sec !== "intro") {
      var la = Math.min(ease(ly.p / 0.08), ease((1 - ly.p) / 0.08)) * 0.9;
      text(ly.text, W / 2, H - 42, 22, SMALL, "#fff", la, "rgba(0,0,0,0.9)", 1);
    }
    var fade = Math.min(ease(t / 1.0), ease((M.DURATION - t) / 1.0));
    if (fade < 1) { g.fillStyle = "rgba(0,0,0," + (1 - fade).toFixed(3) + ")"; g.fillRect(0, 0, W, H); }
  }

  var runner = DemoRunner.run("ignite", {
    music: M, render: renderAt, state: function () { return current; }, bpm: true, still: S("drop1") + 4,
    fonts: ["400 150px " + BIG, "22px " + SMALL],
    parts: { intro: "Der Moment", strophe1: "Wände und Türen", zuendung: "Zündung", drop1: "Drop", hook1: "Push harder", strophe2: "Blitz und Donner",
      stille: "Stille", countdown: "3 · 2 · 1", drop2: "Zweiter Drop", hook2: "Break through", outro: "Unstoppable" },
    api: { get dry() { return dry; }, set dry(v) { dry = !!v; }, get ok() { return ok; }, get error() { return error; }, get particles() { return N; }, words: WORDS, capture: capture }
  });
  init().then(function () { if (!runner.running) renderAt(S("drop1") + 4); });
})();
