/**
 * MIAU.AI – eine Demo über eine KI, die lernt, Katzen zu zeichnen, und dabei
 * durch 35 Jahre Grafikgeschichte reist: vom Amiga-Pixel (320×200, Copper-Bars,
 * Sinus-Scroller) über das Entrauschen wie bei Bild-KIs (16 Farben → 4096 →
 * Echtfarbe) bis zur modernen WebGL-Demo (Punktwolke im „latenten Raum“,
 * per Raymarching gerechnete 3D-Katze, die stufenlos von groben Voxeln zur
 * glatten, neonbeleuchteten Form wird).
 *
 * Ebenen: eine Amiga-Fläche (320×200, groß skaliert), eine WebGL2-Fläche
 * (640×400) und die Ausgabe (640×400), in der beides zusammenkommt.
 * Jedes Bild ist eine reine Funktion der Songzeit (renderAt).
 */
(function () {
  "use strict";

  var M = window.MiauAIMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d", { willReadFrequently: true });
  var W = 640, H = 400, BEAT = M.BEAT, BARS = M.BAR * BEAT;
  var FONT = '"Press Start 2P", monospace', MONO = '"IBM Plex Mono", "Courier New", monospace';
  var amiga = document.createElement("canvas"); amiga.width = 320; amiga.height = 200;
  var actx = amiga.getContext("2d", { willReadFrequently: true });
  var INK = "#111";
  var RAINBOW = ["#ff3b3b", "#ff9f1c", "#ffe14d", "#4cd964", "#3b9dff", "#8e5bff"];

  function hash(x, y) { var h = Math.sin(x * 127.1 + (y || 0) * 311.7) * 43758.5453; return h - Math.floor(h); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }

  // ---------- Amiga-Werkzeuge (auf der 320×200-Fläche) ----------

  var g = actx;
  function rect(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function text(str, x, y, size, color, align) { g.font = size + "px " + FONT; g.textBaseline = "middle"; g.textAlign = align || "left"; g.fillStyle = "#000"; g.fillText(str, Math.round(x + 1), Math.round(y + 1)); g.fillStyle = color; g.fillText(str, Math.round(x), Math.round(y)); }
  function copperBars(t, n, y, amp) {
    var cols = [[255, 60, 60], [255, 160, 30], [255, 230, 70], [70, 220, 100], [60, 150, 255], [150, 90, 255]];
    for (var i = n - 1; i >= 0; i--) { var yy = Math.round(y + Math.sin(t * 2 + i * 0.6) * amp), c = cols[i % 6]; for (var k = -4; k <= 4; k++) { var l = 1 - Math.abs(k) / 5; rect(0, yy + k, 320, 1, "rgb(" + Math.round(c[0] * l + 120 * l * l) + "," + Math.round(c[1] * l + 120 * l * l) + "," + Math.round(c[2] * l + 120 * l * l) + ")"); } }
  }
  function scroller(t, str, y) {
    g.font = "8px " + FONT; g.textBaseline = "middle"; g.textAlign = "left";
    var total = str.length * 8, off = (t * 50) % total;
    for (var i = 0; i < str.length; i++) { var x = i * 8 - off; if (x < -8) x += total; if (x > 320) continue; var yy = Math.round(y + Math.sin(t * 4 + x * 0.04) * 5); g.fillStyle = "#000"; g.fillText(str[i], Math.round(x) + 1, yy + 1); g.fillStyle = "hsl(" + ((i * 20 + t * 100) % 360) + ",95%,62%)"; g.fillText(str[i], Math.round(x), yy); }
  }
  // Pixel-Katze von vorn (wie in den früheren Katzen-Demos)
  var FRONT = [
    "..k........k....", ".kpk......kpk...", ".kbbk....kbbk...", ".kbbbkkkkbbbk...", "kbbbbbbbbbbbbk..", "kbbeebbbbeebbk..", "kbbeebbbbeebbk..", "kbbbbwwwwbbbbk..",
    ".kbbwwnnwwbbk...", "..kbwwwwwwbk....", ".kbbbwwwwbbbk...", "kbbbbwwwwbbbbk..", "kbbbwwwwwwbbbk..", "kbbbwwwwwwbbbk..", "kbbbwwwwwwbbbk..", "kbbwwwwwwwwbbk..",
    "kbbbbbbbbbbbbk..", "kbwwbkkkkbwwbk..", ".kkkk....kkkk..."
  ];
  var MINI = ["k.....k", "kbk.kbk", "kbbbbbk", "kebbbek", "kbwnwbk", ".kwwwk.", "..kkk.."];
  var PAL = { k: INK, e: INK, w: "#fff", p: "#ffb3c8", n: "#ff6f9a" };
  /** Pixelkatze mit „Lernfehlern“: err 0 = perfekt, 1 = ziemlich daneben */
  function pixelCat(x, y, s, fur, err, seed) {
    var eyeShift = Math.round(err * 3);
    for (var r = 0; r < FRONT.length; r++) for (var c = 0; c < 16; c++) {
      var ch = FRONT[r][c]; if (ch === ".") continue;
      var cc = c;
      if (ch === "e" && c > 7) cc = c + eyeShift;              // ein Auge verrutscht
      var col = ch === "b" ? fur(c, r) : PAL[ch];
      if (hash(c + seed * 7, r) < err * 0.25) col = "hsl(" + Math.floor(hash(c, r + seed) * 360) + ",80%,55%)";
      rect(x + cc * s, y + r * s, s, s, col);
    }
    var legs = Math.round(err * 3);                             // zu viele Beine
    for (var l = 0; l < legs; l++) { rect(x + (5 + l * 2) * s, y + 19 * s, s * 1.5, s * 3, INK); rect(x + (5 + l * 2) * s + s * 0.3, y + 19 * s, s, s * 2.4, fur(3, 3)); }
    if (err > 0.65) { rect(x + 14 * s, y + 7 * s, s * 2, s * 2, INK); rect(x + 15 * s, y + 6 * s, s, s, fur(1, 1)); }   // ein Ohr an der Seite
  }
  function tabby(c, r) { return (r + Math.floor(c / 3)) % 4 === 0 ? "#b8641c" : "#f0a040"; }
  function furColor(hex) { return function () { return hex; }; }
  function rainbowFur(t) { return function (c, r) { return RAINBOW[((Math.floor((r + c * 0.25) / 2) + Math.floor(t * 5)) % 6 + 6) % 6]; }; }
  function miniCat(x, y, col) { for (var r = 0; r < 7; r++) for (var c = 0; c < 7; c++) { var ch = MINI[r][c]; if (ch !== ".") rect(x + c, y + r, 1, 1, ch === "b" ? col : PAL[ch]); } }

  // ---------- Vektor-Katzenporträt (Ziel beim Entrauschen, Varianten im latenten Raum) ----------

  var VARIANTS = [
    { name: "getigert", fur: [240, 160, 64], dark: [176, 96, 28], eye: [90, 200, 90], bg: [40, 70, 140] },
    { name: "schwarz", fur: [44, 40, 48], dark: [20, 18, 24], eye: [240, 210, 60], bg: [90, 40, 120] },
    { name: "weiß", fur: [238, 234, 228], dark: [190, 184, 176], eye: [80, 160, 240], bg: [30, 100, 110] },
    { name: "Siam", fur: [236, 220, 190], dark: [90, 66, 50], eye: [70, 140, 240], bg: [120, 50, 60] },
    { name: "grau", fur: [140, 146, 160], dark: [90, 96, 110], eye: [230, 190, 60], bg: [40, 90, 70] }
  ];
  function mixC(a, b, k) { return a.map(function (v, i) { return Math.round(lerp(v, b[i], k)); }); }
  function css(c) { return "rgb(" + c[0] + "," + c[1] + "," + c[2] + ")"; }
  function catPortrait(c, x, y, s, v, t) {
    c.save(); c.translate(x, y); c.scale(s, s);
    var bg = c.createRadialGradient(0, 0, 10, 0, 0, 120); bg.addColorStop(0, css(mixC(v.bg, [255, 255, 255], 0.25))); bg.addColorStop(1, css(v.bg));
    c.fillStyle = bg; c.fillRect(-160, -100, 320, 200);
    function poly(pts, col) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = col; c.fill(); }
    // Körper, Ohren, Kopf
    c.fillStyle = css(v.fur); c.beginPath(); c.ellipse(0, 90, 70, 60, 0, 0, Math.PI * 2); c.fill();
    [-1, 1].forEach(function (d) { poly([[d * 52, -30], [d * 44, -84], [d * 12, -52]], css(v.fur)); poly([[d * 46, -38], [d * 42, -72], [d * 20, -50]], "rgb(240,160,170)"); });
    c.fillStyle = css(v.fur); c.beginPath(); c.ellipse(0, -10, 62, 52, 0, 0, Math.PI * 2); c.fill();
    if (v.dark) { c.fillStyle = css(v.dark); for (var i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * 12, -52, 4, 14, i * 0.2, 0, Math.PI * 2); c.fill(); } [-1, 1].forEach(function (d) { for (var k = 0; k < 2; k++) { c.beginPath(); c.ellipse(d * 54, -6 + k * 12, 10, 3, d * 0.2, 0, Math.PI * 2); c.fill(); } }); }
    c.fillStyle = css(mixC(v.fur, [255, 255, 255], 0.55)); c.beginPath(); c.ellipse(0, 18, 30, 20, 0, 0, Math.PI * 2); c.fill();
    // Augen mit Glanzpunkt, Nase, Mund, Schnurrhaare
    var blink = Math.sin(t * 1.3) > 0.97 ? 0.15 : 1;
    [-1, 1].forEach(function (d) { c.fillStyle = css(v.eye); c.beginPath(); c.ellipse(d * 24, -12, 12, 13 * blink, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#111"; c.beginPath(); c.ellipse(d * 24, -12, 4, 11 * blink, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fff"; c.fillRect(d * 24 - 6, -20, 4, 4); });
    poly([[-7, 8], [7, 8], [0, 16]], "rgb(230,120,140)");
    c.strokeStyle = "#222"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 16); c.quadraticCurveTo(-6, 26, -14, 22); c.moveTo(0, 16); c.quadraticCurveTo(6, 26, 14, 22); c.stroke();
    c.strokeStyle = "rgba(255,255,255,0.8)"; c.lineWidth = 1.2; [-1, 1].forEach(function (d) { for (var k = 0; k < 3; k++) { c.beginPath(); c.moveTo(d * 26, 14 + k * 5); c.lineTo(d * 84, 4 + k * 12); c.stroke(); } });
    c.restore();
  }
  function variantAt(k) { var n = VARIANTS.length, i = Math.floor(k) % n, j = (i + 1) % n, f = ease(k - Math.floor(k)), a = VARIANTS[i], b = VARIANTS[j]; return { fur: mixC(a.fur, b.fur, f), dark: mixC(a.dark, b.dark, f), eye: mixC(a.eye, b.eye, f), bg: mixC(a.bg, b.bg, f), name: f < 0.5 ? a.name : b.name }; }
  var target = document.createElement("canvas"); target.width = 320; target.height = 200;
  catPortrait(target.getContext("2d"), 160, 110, 0.9, VARIANTS[0], 0);

  // ---------- WebGL2: Punktwolke und Raymarching-Katze ----------

  var glc = document.createElement("canvas"); glc.width = W; glc.height = H;
  var gl = null, progRay = null, progPts = null, ok = false, error = "";
  try { gl = glc.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false }); } catch (e) { gl = null; }
  var VS_QUAD = "#version 300 es\nin vec2 p; out vec2 uv; void main(){ uv = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
  var FS_RAY = [
    "#version 300 es", "precision highp float;", "in vec2 uv; out vec4 o;",
    "uniform vec2 uRes; uniform float uTime, uVoxel, uAng, uNeon, uGlitch, uHeight, uDist, uCatX;",
    "float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }",
    "float sdE(vec3 p, vec3 r){ float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }",
    "float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h) - r; }",
    // sitzende Katze, Blick nach +x
    "float cat(vec3 p){",
    "  p.x -= uCatX;",
    "  float d = sdE(p - vec3(0.0, 0.46, 0.0), vec3(0.42, 0.44, 0.3));",
    "  d = smin(d, length(p - vec3(0.14, 1.04, 0.0)) - 0.29, 0.1);",
    "  d = smin(d, sdE(p - vec3(0.38, 0.97, 0.0), vec3(0.12, 0.09, 0.14)), 0.06);",
    "  for (int s = -1; s <= 1; s += 2) { float z = float(s);",
    "    d = smin(d, sdCap(p, vec3(0.08, 1.2, z * 0.13), vec3(0.06, 1.32, z * 0.19), 0.07), 0.05);",
    "    d = smin(d, sdCap(p, vec3(0.06, 1.3, z * 0.18), vec3(0.05, 1.37, z * 0.21), 0.035), 0.03);",
    "    d = smin(d, sdCap(p, vec3(0.24, 0.42, z * 0.13), vec3(0.3, 0.04, z * 0.13), 0.075), 0.06);",
    "    d = smin(d, sdE(p - vec3(-0.08, 0.1, z * 0.2), vec3(0.24, 0.12, 0.12)), 0.06); }",
    "  float sw = sin(uTime * 1.7) * 0.12;",
    "  d = smin(d, sdCap(p, vec3(-0.36, 0.12, 0.0), vec3(-0.72, 0.1, 0.12), 0.07), 0.06);",
    "  d = smin(d, sdCap(p, vec3(-0.72, 0.1, 0.12), vec3(-0.86 + sw, 0.5, 0.18), 0.065), 0.05);",
    "  return d; }",
    "vec3 catNormal(vec3 p){ vec2 e = vec2(0.002, 0.0); return normalize(vec3(cat(p + e.xyy) - cat(p - e.xyy), cat(p + e.yxy) - cat(p - e.yxy), cat(p + e.yyx) - cat(p - e.yyx))); }",
    // Farbe: getigert, weißer Bauch, grüne leuchtende Augen
    "vec3 furCol(vec3 p, vec3 n){",
    "  vec3 q = p - vec3(uCatX, 0.0, 0.0);",
    "  vec3 c = vec3(0.95, 0.58, 0.22);",
    "  if (sin(q.y * 22.0 + q.x * 6.0) > 0.55 && q.x < 0.3) c = vec3(0.68, 0.35, 0.1);",
    "  if (q.x > 0.2 && q.y < 0.95 && q.y > 0.15 && abs(q.z) < 0.16) c = vec3(0.98, 0.95, 0.9);",
    "  return c; }",
    "float eyes(vec3 p){ vec3 q = p - vec3(uCatX, 0.0, 0.0); float e = 1e9; for (int s = -1; s <= 1; s += 2) e = min(e, length(q - vec3(0.38, 1.09, float(s) * 0.12)) - 0.045); return e; }",
    "vec3 sky(vec3 rd){",
    "  float h = rd.y;",
    "  vec3 c = mix(vec3(0.98, 0.35, 0.55), vec3(0.08, 0.02, 0.2), smoothstep(0.0, 0.5, h));",
    "  c = mix(c, vec3(0.02, 0.0, 0.06), smoothstep(0.4, 0.9, h));",
    "  vec2 sp = vec2(atan(rd.z, rd.x) - 3.14159, h - 0.12);",
    "  float sun = length(sp * vec2(1.0, 1.0)) - 0.22;",
    "  if (sun < 0.0 && (h > 0.12 || fract(h * 40.0) > 0.35)) c = mix(vec3(1.0, 0.85, 0.3), vec3(1.0, 0.3, 0.6), smoothstep(0.32, -0.05, h));",
    "  float st = fract(sin(dot(floor(rd.xy * 220.0), vec2(12.9898, 78.233))) * 43758.5);",
    "  if (h > 0.35 && st > 0.996) c += vec3(0.8);",
    "  return c; }",
    "vec3 floorCol(vec3 p, float dist){",
    "  vec2 gp = p.xz * 2.0 + vec2(0.0, uTime * 0.6); vec2 f = abs(fract(gp) - 0.5);",
    "  float line = smoothstep(0.47, 0.5, max(f.x, f.y));",
    "  vec3 c = vec3(0.04, 0.0, 0.08) + line * vec3(0.1, 0.9, 1.0) * (0.6 + uNeon);",
    "  return mix(c, vec3(0.5, 0.1, 0.4), clamp(dist / 14.0, 0.0, 1.0)); }",
    "vec3 shade(vec3 p, vec3 n, vec3 rd, vec3 base){",
    "  vec3 l = normalize(vec3(0.6, 0.8, 0.5));",
    "  float dif = max(dot(n, l), 0.0), rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);",
    "  vec3 c = base * (0.25 + 0.9 * dif);",
    "  c += rim * mix(vec3(1.0, 0.2, 0.7), vec3(0.2, 0.9, 1.0), 0.5 + 0.5 * n.z) * (0.4 + 1.2 * uNeon);",
    "  c += pow(max(dot(reflect(rd, n), l), 0.0), 24.0) * 0.5;",
    "  return c; }",
    // Voxel-Durchlauf (DDA) für die grobe Stufe
    "bool voxels(vec3 ro, vec3 rd, out vec3 hit, out vec3 nrm){",
    "  float v = uVoxel; vec3 bmin = vec3(uCatX - 1.1, 0.0, -0.5), bmax = vec3(uCatX + 0.7, 1.7, 0.5);",
    "  vec3 t0 = (bmin - ro) / rd, t1 = (bmax - ro) / rd; vec3 tmn = min(t0, t1), tmx = max(t0, t1);",
    "  float tn = max(max(tmn.x, tmn.y), tmn.z), tf = min(min(tmx.x, tmx.y), tmx.z); if (tn > tf || tf < 0.0) return false;",
    "  vec3 p = ro + rd * max(tn, 0.0) + rd * 0.0001; vec3 cell = floor(p / v); vec3 st = sign(rd);",
    "  vec3 tD = abs(v / rd); vec3 tM = ((cell + max(st, 0.0)) * v - p) / rd; vec3 n = -st * step(tmn.yzx, tmn) * step(tmn.zxy, tmn);",
    "  for (int i = 0; i < 160; i++) {",
    "    vec3 c = (cell + 0.5) * v; if (c.x < bmin.x - v || c.x > bmax.x + v || c.y < -v || c.y > bmax.y + v || abs(c.z) > bmax.z + v) return false;",
    "    if (cat(c) < 0.0) { hit = c; nrm = n; return true; }",
    "    if (tM.x < tM.y && tM.x < tM.z) { cell.x += st.x; tM.x += tD.x; n = vec3(-st.x, 0.0, 0.0); }",
    "    else if (tM.y < tM.z) { cell.y += st.y; tM.y += tD.y; n = vec3(0.0, -st.y, 0.0); }",
    "    else { cell.z += st.z; tM.z += tD.z; n = vec3(0.0, 0.0, -st.z); } }",
    "  return false; }",
    "void main(){",
    "  vec2 q = (uv * uRes - 0.5 * uRes) / uRes.y;",
    "  if (uGlitch > 0.0) q.x += (fract(sin(floor(uv.y * 24.0) * 91.3 + uTime * 40.0) * 43758.5) - 0.5) * 0.12 * uGlitch;",
    "  vec3 ta = vec3(0.0, 0.7, 0.0), ro = ta + vec3(cos(uAng) * uDist, uHeight, sin(uAng) * uDist);",
    "  vec3 ww = normalize(ta - ro), uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0))), vv = cross(uu, ww);",
    "  vec3 rd = normalize(q.x * uu + q.y * vv + 1.6 * ww);",
    "  vec3 col = sky(rd);",
    "  float tf = rd.y < 0.0 ? -ro.y / rd.y : 1e9;",
    "  if (tf < 1e8) col = floorCol(ro + rd * tf, tf);",
    "  vec3 hp, n; bool hit = false; float th = 1e9;",
    "  if (uVoxel > 0.0) { if (voxels(ro, rd, hp, n)) { hit = true; th = length(hp - ro); } }",
    "  else { float t = 0.0; for (int i = 0; i < 110; i++) { float d = cat(ro + rd * t); if (d < 0.001) { hit = true; break; } t += d; if (t > 12.0) break; } if (hit) { hp = ro + rd * t; n = catNormal(hp); th = t; } }",
    "  if (hit && th < tf) {",
    "    vec3 base = furCol(hp, n);",
    "    if (uVoxel > 0.0) base = floor(base * 4.0 + 0.5) / 4.0;",
    "    col = shade(hp, n, rd, base);",
    "    if (eyes(hp) < 0.01) col = vec3(0.3, 1.0, 0.5) * (1.2 + uNeon);",
    "  } else if (tf < 1e8) {",
    "    vec3 fp = ro + rd * tf; float sh = cat(fp + vec3(0.0, 0.05, 0.0)); col *= 0.55 + 0.45 * smoothstep(0.0, 0.35, sh);",
    "  }",
    "  if (uGlitch > 0.0) col = mix(col, vec3(col.r, col.b, col.g), step(0.6, fract(sin(floor(uv.y * 40.0) + uTime * 33.0) * 999.0)) * uGlitch);",
    "  col = pow(col, vec3(0.9));",
    "  o = vec4(col, 1.0); }"
  ].join("\n");
  var VS_PTS = [
    "#version 300 es", "uniform mat4 uView; uniform float uTime, uFov; out vec3 vCol; out float vA;",
    "float h(float n){ return fract(sin(n) * 43758.5453); }",
    "void main(){",
    "  float id = float(gl_VertexID); int k = gl_VertexID % 5;",
    "  vec3 cs[5]; cs[0] = vec3(-3.0, 0.5, -4.0); cs[1] = vec3(3.0, -1.0, -9.0); cs[2] = vec3(-1.5, 1.5, -14.0); cs[3] = vec3(2.5, 1.0, -19.0); cs[4] = vec3(-2.5, -1.0, -24.0);",
    "  vec3 col[5]; col[0] = vec3(1.0, 0.62, 0.25); col[1] = vec3(0.6, 0.3, 1.0); col[2] = vec3(0.95, 0.95, 1.0); col[3] = vec3(1.0, 0.4, 0.5); col[4] = vec3(0.4, 0.8, 1.0);",
    "  vec3 r = vec3(h(id * 1.13) - 0.5, h(id * 2.71) - 0.5, h(id * 3.37) - 0.5); float rr = pow(h(id * 5.9), 2.0) * 3.2;",
    "  vec3 p = cs[k] + normalize(r + 1e-4) * rr + vec3(sin(uTime * 0.4 + id) * 0.05, cos(uTime * 0.3 + id) * 0.05, 0.0);",
    "  if (h(id * 7.7) > 0.85) { p = vec3((h(id * 2.2) - 0.5) * 16.0, (h(id * 3.3) - 0.5) * 9.0, -h(id * 4.4) * 30.0); }",
    "  vec4 v = uView * vec4(p, 1.0);",
    "  float z = -v.z; gl_Position = vec4(v.x * uFov, v.y * uFov * 1.6, z * 1.0 - 0.2, z);",
    "  gl_PointSize = clamp(42.0 / max(z, 0.1), 1.0, 26.0);",
    "  vCol = col[k]; vA = clamp(1.6 - z / 18.0, 0.0, 1.0) * (z > 0.15 ? 1.0 : 0.0); }"
  ].join("\n");
  var FS_PTS = "#version 300 es\nprecision mediump float; in vec3 vCol; in float vA; out vec4 o; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d); if (r > 0.5) discard; float a = smoothstep(0.5, 0.0, r); o = vec4(vCol * (a + 0.35 * smoothstep(0.18, 0.0, r)), a * vA); }";
  function compile(vs, fs) {
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    var p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
    return { p: p, u: u };
  }
  var quad = null, ptsVao = null, NPTS = 9000;
  if (gl) {
    try {
      progRay = compile(VS_QUAD, FS_RAY); progPts = compile(VS_PTS, FS_PTS);
      quad = gl.createVertexArray(); gl.bindVertexArray(quad);
      var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(progRay.p, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ptsVao = gl.createVertexArray();
      ok = true;
    } catch (e) { error = String(e.message || e); ok = false; }
  }
  function rayFrame(t, o) {
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND);
    gl.useProgram(progRay.p); gl.bindVertexArray(quad);
    var u = progRay.u;
    gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uVoxel, o.voxel); gl.uniform1f(u.uAng, o.ang); gl.uniform1f(u.uNeon, o.neon);
    gl.uniform1f(u.uGlitch, o.glitch); gl.uniform1f(u.uHeight, o.height); gl.uniform1f(u.uDist, o.dist); gl.uniform1f(u.uCatX, o.catX || 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function lookAt(e, c) {
    var z = [e[0] - c[0], e[1] - c[1], e[2] - c[2]], l = Math.hypot(z[0], z[1], z[2]); z = z.map(function (v) { return v / l; });
    var x = [z[2], 0, -z[0]], lx = Math.hypot(x[0], x[1], x[2]); x = x.map(function (v) { return v / lx; });
    var y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]), -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]), -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]), 1];
  }
  function cloudFrame(t, k) {
    gl.viewport(0, 0, W, H); gl.clearColor(0.01, 0.0, 0.04, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(progPts.p); gl.bindVertexArray(ptsVao);
    var z = lerp(4, -20, k), e = [Math.sin(t * 0.3) * 2.2, Math.sin(t * 0.21) * 1.2, z], c = [Math.sin(t * 0.3 + 0.6) * 1.2, Math.sin(t * 0.2) * 0.6, z - 6];
    gl.uniformMatrix4fv(progPts.u.uView, false, new Float32Array(lookAt(e, c))); gl.uniform1f(progPts.u.uTime, t); gl.uniform1f(progPts.u.uFov, 1.2);
    gl.drawArrays(gl.POINTS, 0, NPTS);
  }

  // ---------- Szenen ----------

  var BOOT = ["MIAU.AI V0.1  (C) 1989", "SPEICHER: 512 KB CHIP-RAM", "LADE NEURONALES NETZ ........ OK", "AUFGABE: LERNE KATZE", "", "ZEICHNE VERSUCH 1 ..."];
  function sceneBoot(t, info) {
    var bt = info.beat - M.SECTIONS[0].start * M.BAR;
    rect(0, 0, 320, 200, "#0a1a4a");
    if (bt < 16) {
      var chars = Math.floor(bt * 14);
      BOOT.forEach(function (l, i) { var shown = clamp(chars - BOOT.slice(0, i).join("").length - i * 6, 0, l.length); text(l.slice(0, shown), 12, 20 + i * 12, 8, "#ddeeff"); });
      if (Math.floor(t * 3) % 2) rect(12 + (Math.min(chars, 80) % 30) * 8, 20 + BOOT.length * 12 - 4, 7, 9, "#ddeeff");
      if (bt >= 8) { var e1 = bt < 12 ? 1 : 0.85; pixelCat(200, 86, 4, tabby, e1, Math.floor(bt / 4)); text(bt < 12 ? "VERSUCH 1" : "VERSUCH 2", 200, 180, 8, "#ffe14d"); text("FEHLER: ZU VIELE BEINE", 12, 180, 8, "#ff6060"); }
      return;
    }
    copperBars(t, 6, 30, 16);
    pixelCat(128, 70, 3, tabby, 0.7, 3);
    text("VERSUCH 3: FAST!", 160, 150, 8, "#ffe14d", "center");
    scroller(t, "HALLO, ICH BIN MIAU. ICH MOECHTE LERNEN, KATZEN ZU ZEICHNEN ...   DAS KANN DAUERN ...   ", 182);
  }

  function sceneTraining(t, info) {
    var p = info.progress, bt = info.beat - M.SECTIONS[1].start * M.BAR, epoch = Math.floor(1 + Math.pow(p, 1.5) * 998);
    rect(0, 0, 320, 200, "#060a24");
    // Trainingsdaten: eine Wand aus kleinen Pixelkatzen
    var furs = ["#f0a040", "#2c2830", "#eeeae4", "#8c92a0", "#e8dcc0", "#c06030"];
    for (var r = 0; r < 22; r++) for (var c = 0; c < 9; c++) { var y = ((r * 10 - t * 40) % 220 + 220) % 220 - 10; miniCat(4 + c * 9, y, furs[Math.floor(hash(c, r) * 6)]); }
    rect(86, 0, 2, 200, "#3a4a8a");
    // neuronales Netz mit Signalen im Takt
    var layers = [[110, 6], [158, 8], [206, 8], [250, 4]];
    function node(L, i) { var l = layers[L]; return [l[0], 30 + (i + 0.5) * (130 / l[1])]; }
    g.strokeStyle = "rgba(120,150,255,0.18)"; g.lineWidth = 1;
    for (var L = 0; L < 3; L++) for (var a = 0; a < layers[L][1]; a++) for (var b = 0; b < layers[L + 1][1]; b++) { var A = node(L, a), B = node(L + 1, b); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.stroke(); }
    var beatI = Math.floor(info.beat), f = info.beat - beatI;
    for (var s = 0; s < 10; s++) { var L2 = s % 3, a2 = Math.floor(hash(beatI, s) * layers[L2][1]), b2 = Math.floor(hash(beatI, s + 50) * layers[L2 + 1][1]), A2 = node(L2, a2), B2 = node(L2 + 1, b2); rect(lerp(A2[0], B2[0], f) - 1, lerp(A2[1], B2[1], f) - 1, 3, 3, "#ffe14d"); }
    layers.forEach(function (l, Li) { for (var i = 0; i < l[1]; i++) { var n = node(Li, i), act = hash(beatI + Li, i); rect(n[0] - 3, n[1] - 3, 7, 7, "#1a2a6a"); rect(n[0] - 2, n[1] - 2, 5, 5, "hsl(" + (200 + act * 60) + ",90%," + (30 + act * 50) + "%)"); } });
    // Ergebnis: die gezeichnete Katze wird mit jeder Epoche besser
    rect(262, 38, 54, 64, "#000"); pixelCat(267, 44, 2.6, tabby, clamp(1 - p * 1.15, 0, 1), Math.floor(bt));
    text("AUSGABE", 289, 110, 8, "#9ab0ff", "center");
    // Fehlerkurve wie auf dem Oszilloskop
    rect(150, 156, 166, 40, "#001a00"); g.strokeStyle = "#40ff60"; g.lineWidth = 1; g.beginPath();
    for (var x = 0; x <= 160 * p; x++) { var e = x / 160, loss = 1 / (1 + e * 9) + Math.sin(e * 80) * 0.03 * (1 - e); var yy = 192 - loss * 32; if (x === 0) g.moveTo(153 + x, yy); else g.lineTo(153 + x, yy); }
    g.stroke(); text("FEHLER", 154, 162, 8, "#40ff60");
    text("EPOCHE " + epoch, 96, 14, 8, "#ffe14d");
    var notes = ["HMM ... OHREN?", "WENIGER BEINE!", "AUGEN GERADE!", "ICH LERNE!"];
    text(notes[Math.min(3, Math.floor(p * 4))], 96, 178, 8, "#ff9fd0");
  }

  /** Entrauschen: Rauschen wird Schritt für Schritt zur Katze, in drei Grafik-Epochen */
  var small = document.createElement("canvas"), sctx = small.getContext("2d", { willReadFrequently: true });
  var PAL16 = [[0, 0, 0], [255, 255, 255], [240, 160, 64], [176, 96, 28], [40, 70, 140], [90, 120, 200], [90, 200, 90], [230, 120, 140], [20, 30, 70], [200, 200, 220], [120, 70, 30], [255, 220, 170], [60, 60, 60], [150, 150, 150], [30, 110, 50], [250, 240, 200]];
  function nearest16(r, gg, b) { var best = 0, bd = 1e9; for (var i = 0; i < 16; i++) { var c = PAL16[i], d = (c[0] - r) * (c[0] - r) + (c[1] - gg) * (c[1] - gg) + (c[2] - b) * (c[2] - b); if (d < bd) { bd = d; best = i; } } return PAL16[best]; }
  function sceneEntrauschen(t, info) {
    var p = info.progress, step = Math.min(49, Math.floor(p * 50)), era = info.bar < 4 ? 0 : info.bar < 8 ? 1 : 2;
    var res = [[40, 25], [80, 50], [320, 200]][era], amount = Math.pow(1 - step / 49, 1.4);
    small.width = res[0]; small.height = res[1];
    sctx.imageSmoothingEnabled = true; sctx.drawImage(target, 0, 0, res[0], res[1]);
    var img = sctx.getImageData(0, 0, res[0], res[1]), d = img.data;
    for (var y = 0; y < res[1]; y++) for (var x = 0; x < res[0]; x++) {
      var i = (y * res[0] + x) * 4, nx = Math.floor(x * 320 / res[0] / 4), ny = Math.floor(y * 200 / res[1] / 4);
      for (var c = 0; c < 3; c++) d[i + c] = lerp(d[i + c], hash(nx * 3 + c + step * 0.001, ny + step * 17) * 255, amount);
      if (era === 0) { var q = nearest16(d[i], d[i + 1], d[i + 2]); d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; }
      else if (era === 1) { d[i] = Math.round(d[i] / 17) * 17; d[i + 1] = Math.round(d[i + 1] / 17) * 17; d[i + 2] = Math.round(d[i + 2] / 17) * 17; }
    }
    sctx.putImageData(img, 0, 0);
    return { era: era, step: step };
  }

  // ---------- Ausgabe ----------

  function blitAmiga() { octx.imageSmoothingEnabled = false; octx.drawImage(amiga, 0, 0, W, H); }
  function hud(lines, x, y, color) { octx.font = "14px " + MONO; octx.textAlign = "left"; octx.textBaseline = "top"; lines.forEach(function (l, i) { octx.fillStyle = "rgba(0,0,0,0.55)"; octx.fillRect(x - 4, y + i * 20 - 2, octx.measureText(l).width + 8, 19); octx.fillStyle = color || "#9effd0"; octx.fillText(l, x, y + i * 20); }); }
  function glitch(amount, seed) {
    if (amount <= 0) return;
    var img = octx.getImageData(0, 0, W, H), src = new Uint8ClampedArray(img.data), d = img.data;
    for (var y = 0; y < H; y++) {
      var band = Math.floor(y / 12), off = hash(band, seed) > 0.6 ? Math.round((hash(band * 3, seed) - 0.5) * 80 * amount) : 0;
      for (var x = 0; x < W; x++) { var sx = clamp(x + off, 0, W - 1), i = (y * W + x) * 4, j = (y * W + sx) * 4, jr = (y * W + clamp(sx + Math.round(6 * amount), 0, W - 1)) * 4; d[i] = src[jr]; d[i + 1] = src[j + 1]; d[i + 2] = src[j + 2]; }
    }
    octx.putImageData(img, 0, 0);
  }
  function message(t, k) {
    var lines = ["Ich habe gelernt, Katzen zu zeichnen.", "Ihr habt mir gezeigt, warum."];
    octx.save(); octx.font = "20px " + MONO; octx.textAlign = "center"; octx.textBaseline = "middle";
    var total = lines.join("").length, shown = Math.floor(k * total * 1.2), used = 0;
    lines.forEach(function (l, i) {
      var s = l.slice(0, clamp(shown - used, 0, l.length)); used += l.length;
      octx.shadowColor = "rgba(120,255,220,0.9)"; octx.shadowBlur = 14; octx.fillStyle = "#eafff8"; octx.fillText(s, W / 2, 150 + i * 34);
    });
    octx.restore();
  }

  var current = { scene: "boot" };
  function renderAt(t) {
    t = Math.max(0, t);
    var info = M.at(t), sec = info.section, bt = info.beat - (sec === "ende" ? M.TOTAL_BARS * M.BAR : M.SECTIONS[info.index].start * M.BAR), extra = {};
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.globalAlpha = 1; octx.globalCompositeOperation = "source-over"; octx.shadowBlur = 0;
    octx.fillStyle = "#000"; octx.fillRect(0, 0, W, H);
    if (sec === "boot") { sceneBoot(t, info); blitAmiga(); }
    else if (sec === "training") { sceneTraining(t, info); blitAmiga(); }
    else if (sec === "entrauschen") {
      var e = sceneEntrauschen(t, info); extra = e;
      octx.imageSmoothingEnabled = e.era === 2; octx.drawImage(small, 0, 0, W, H);
      hud(["SCHRITT " + (e.step + 1) + "/50", ["40×25 · 16 FARBEN", "80×50 · 4096 FARBEN", "320×200 · ECHTFARBE"][e.era]], 14, 14, e.era === 2 ? "#9effd0" : "#ffe14d");
      var talk = e.step < 10 ? "Nur Rauschen …" : e.step < 22 ? "Da – zwei Ohren?" : e.step < 36 ? "Mehr Schnurrhaare!" : "Eine Katze. Ich sehe eine Katze!";
      hud([talk], 14, H - 34, "#ffffff");
    }
    else if (sec === "latent") {
      if (ok) { cloudFrame(t, info.progress); octx.drawImage(glc, 0, 0); }
      var vk = info.progress * 4.99, v = variantAt(vk);
      octx.save(); octx.beginPath(); octx.rect(W - 196, 20, 176, 116); octx.clip(); catPortrait(octx, W - 108, 84, 0.56, v, t); octx.restore();
      octx.strokeStyle = "#9effd0"; octx.lineWidth = 2; octx.strokeRect(W - 196, 20, 176, 116);
      var z = [Math.sin(vk * 1.3), Math.cos(vk * 0.7), Math.sin(vk * 2.1 + 1)].map(function (n) { return (n >= 0 ? "+" : "") + n.toFixed(2); });
      hud(["LATENTER RAUM", "z = [" + z.join(", ") + ", …]", "Katze: " + v.name], 18, 18);
      extra = { variant: v.name };
    }
    else {
      // Upscaling und Finale: die Raymarching-Katze
      var o = { voxel: 0, ang: Math.sin(t * 0.35) * 0.9, neon: 0.2, glitch: 0, height: 0.6, dist: 3.4, catX: 0 };
      if (sec === "upscaling") {
        var b = bt / 4;
        if (b < 4) { o = null; }
        else if (b < 8) { o.voxel = lerp(0.16, 0.045, ease((b - 4) / 4)); o.neon = 0.1; }
        else { o.voxel = 0; o.neon = ease((b - 8) / 2); }
        var gl1 = Math.max(0, 1 - Math.abs(b - 4) * 5), gl2 = Math.max(0, 1 - Math.abs(b - 8) * 5);
        if (o) o.glitch = Math.max(gl1, gl2);
        extra = { stage: b < 4 ? "pixel" : b < 8 ? "voxel" : "glatt" };
        if (!o) {
          // Stufe 1: die alte Pixelkatze, hochskaliert
          rect(0, 0, 320, 200, "#0a1a4a"); copperBars(t, 4, 30, 10);
          pixelCat(128, 60, 4, tabby, 0, 0);
          text("STUFE 1: PIXEL  16×19", 160, 184, 8, "#ffe14d", "center"); blitAmiga();
        }
      } else {
        o.neon = 1; o.dist = lerp(3.4, 4.2, ease(bt / 16)); o.catX = 0.55; o.ang = 0.25 + Math.sin(t * 0.2) * 0.25;
        extra = { stage: "finale" };
      }
      if (o && ok) { rayFrame(t, o); octx.drawImage(glc, 0, 0); }
      if (o && !ok) { octx.fillStyle = "#fff"; octx.font = "14px " + MONO; octx.fillText("WebGL2 fehlt – hier wäre die 3D-Katze.", 20, 40); }
      if (sec === "upscaling" && o) hud([o.voxel > 0 ? "STUFE 2: VOXEL  " + (1 / o.voxel).toFixed(0) + "³" : "STUFE 3: GLATT · RAYMARCHING"], 14, 14);
      if (sec !== "upscaling") {
        // Finale: die alte Pixelkatze sitzt neben der neuen
        g.clearRect(0, 0, 320, 200);
        pixelCat(40, 96, 3, tabby, 0, 0);
        octx.imageSmoothingEnabled = false; octx.drawImage(amiga, 0, 0, 320, 200, 0, 0, W, H);
        if (bt < 32) {
          octx.globalCompositeOperation = "lighter"; octx.globalAlpha = 0.5;
          for (var i = 0; i < 5; i++) { var yy = 40 + Math.sin(t * 2 + i * 0.6) * 22; var gr = octx.createLinearGradient(0, yy - 8, 0, yy + 8); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, RAINBOW[i]); gr.addColorStop(1, "rgba(0,0,0,0)"); octx.fillStyle = gr; octx.fillRect(0, yy - 8, W, 16); }
          octx.globalAlpha = 1; octx.globalCompositeOperation = "source-over";
        }
        var mk = clamp((bt - 36) / 16, 0, 1);
        if (mk > 0) { octx.fillStyle = "rgba(0,0,0," + (0.55 * Math.min(1, mk * 3)) + ")"; octx.fillRect(0, 0, W, H); message(t, mk); }
        if (sec === "ende" || bt >= 52) { octx.save(); octx.font = "bold 40px " + MONO; octx.textAlign = "center"; octx.shadowColor = "#ff4fd0"; octx.shadowBlur = 18; octx.fillStyle = "#fff"; octx.fillText("MIAU.AI", W / 2, 80); octx.restore(); }
      }
    }
    // Glitch-Übergänge zwischen den Teilen
    var secStart = sec === "ende" ? -99 : M.sectionStart(sec), into = t - secStart;
    if (into >= 0 && into < 0.35 && sec !== "boot") glitch(1 - into / 0.35, Math.floor(t * 30));
    current = { scene: sec, extra: extra };
    return sec;
  }

  // ---------- Ablauf ----------

  var LABELS = { boot: "BOOT 1989", training: "TRAINING", entrauschen: "ENTRAUSCHEN", latent: "LATENTER RAUM", upscaling: "UPSCALING", finale: "FINALE", ende: "ENDE" };
  var running = false, withSound = false, clock = 0, last = null, offset = 0, frames = 0;
  var partEl = document.getElementById("part"), startEl = document.getElementById("start");
  function songTime() { var t = withSound ? M.time() : null; return t === null ? clock - offset : t; }
  function finish() { running = false; if (M.playing) M.stop(); if (startEl) startEl.hidden = false; var p = document.getElementById("play"); if (p) p.textContent = "▶ NOCHMAL"; requestAnimationFrame(idle); }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) { last = now; return; }
    clock += last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
    var t = songTime();
    if (t > M.DURATION + 1) { finish(); return; }
    var scene = renderAt(t); frames++;
    if (partEl && partEl.textContent !== "TEIL: " + LABELS[scene]) partEl.textContent = "TEIL: " + LABELS[scene];
  }
  function begin(sound) { withSound = sound; if (M.playing) M.stop(); if (sound) M.start(); offset = clock; running = true; if (startEl) startEl.hidden = true; var s = document.getElementById("btn-sound"); if (s) s.setAttribute("aria-pressed", String(sound)); }
  if (startEl) {
    ["pointerdown", "touchend"].forEach(function (type) { document.getElementById("play").addEventListener(type, function () { if (window.Musik) Musik.unlock(); }); });
    document.getElementById("play").addEventListener("click", function () { begin(true); });
    document.getElementById("play-silent").addEventListener("click", function () { begin(false); });
    document.getElementById("btn-sound").addEventListener("click", function () {
      if (!running) return;
      var t = songTime();
      if (M.playing) { M.stop(); withSound = false; offset = clock - t; } else { if (window.Musik) Musik.unlock(); M.start(Math.min(t, M.DURATION)); withSound = true; }
      this.setAttribute("aria-pressed", String(withSound));
    });
    document.getElementById("btn-crt").addEventListener("click", function () { var off = document.getElementById("screen").classList.toggle("no-crt"); this.setAttribute("aria-pressed", String(!off)); });
    document.getElementById("btn-full").addEventListener("click", function () {
      var el = document.getElementById("screen"), req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (req) { try { var r = req.call(el); if (r && r.catch) r.catch(function () {}); } catch (e) { /* kein Vollbild */ } }
    });
    document.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter") && !running) { e.preventDefault(); begin(true); } });
  }
  var idleN = 0;
  function idle(now) { if (running) return; if (idleN++ % 3 === 0) renderAt(30 + ((now || 0) / 1000) % 5); requestAnimationFrame(idle); }
  if (document.fonts && document.fonts.load) { document.fonts.load("8px " + FONT).catch(function () {}); document.fonts.load("14px " + MONO).catch(function () {}); }
  requestAnimationFrame(idle); requestAnimationFrame(frame);

  window.miauai = {
    renderAt: renderAt, get ok() { return ok; }, get error() { return error; }, get scene() { return current.scene; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
