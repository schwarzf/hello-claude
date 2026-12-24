/**
 * FISCHFABRIK – Amiga-Demo: Die Katzenbande The Miaus bricht nachts in die Fischfabrik ein.
 * Musik: „Break the Lock“ der erfundenen Band The Miaus (FischfabrikMusik).
 * Gezeichnet wie auf dem Amiga: echte 320×180 Pixel, nur Farben aus der
 * 4096er-Palette (12 Bit), eigene Bitmap-Schrift, scharf auf 4×4 vergrößert.
 *   Intro     – Stadt bei Nacht, Suchscheinwerfer, leuchtende Katzenaugen, Logo „THE MIAUS“
 *   Einbruch  – die Band setzt ein: großes Katzengesicht mit Gaunermaske, „MIAU!“
 *   Strophe 1 – die Bande schleicht über die Dächer zur Fischfabrik
 *   Refrain 1 – „Break the lock!“: das Schloss springt, Alarm, Flucht mit Fischen über die Dächer
 *   Zwischen  – klassischer Demo-Screen: Schachbrett, Katzenköpfe als Bobs, Sinus-Scroller
 *   Strophe 2 – in der Fabrik: Fließband voller Fische, der Wachhund schläft
 *   Refrain 2 – der Hund wacht auf, Verfolgungsjagd, dann Tanz auf den Dächern
 *   Bridge    – stille Nacht: Katzen-Silhouetten vor dem Vollmond, „THE MIAUS“ als Graffiti
 *   Aufbau    – „Open the gates!“: das große Tor geht auf, goldenes Licht
 *   Finale    – Fischregen über der Stadt, Feuerwerk, die ganze Bande tanzt
 *   Outro     – satte Katzen, Abspann, Guru Meditation
 * Jedes Bild ist eine reine Funktion der Zeit.
 */
(function () {
  "use strict";

  var M = window.FischfabrikMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var LW = 320, LH = 180;   // echte Amiga-Pixel
  var lo = document.createElement("canvas"); lo.width = LW; lo.height = LH;
  var g = lo.getContext("2d"); g.imageSmoothingEnabled = false;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function R(x, y, w, h, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function P(x, y, c) { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); }

  // ---------- Farben: 12 Bit wie der Amiga (jeder Kanal 0–15) ----------
  function hex(c) { c = c.replace("#", ""); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function q(v) { return clamp(Math.round(v / 17), 0, 15) * 17; }
  function rgb(a) { return "rgb(" + q(a[0]) + "," + q(a[1]) + "," + q(a[2]) + ")"; }
  function hex3(a) { return "#" + a.map(function (v) { return clamp(Math.round(v / 17), 0, 15).toString(16); }).join(""); }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  /** Farbverlauf aus [Position, "#rgb"]-Stopps an der Stelle k (0–1) */
  function grad(stops, k) {
    for (var i = 1; i < stops.length; i++) if (k <= stops[i][0]) { var a = stops[i - 1], b = stops[i]; return mix(hex(a[1]), hex(b[1]), (k - a[0]) / Math.max(1e-6, b[0] - a[0])); }
    return hex(stops[stops.length - 1][1]);
  }
  /** Copper: jede Bildzeile bekommt ihre eigene Farbe */
  function copper(stops, y0, y1) { for (var y = y0; y < y1; y++) R(0, y, LW, 1, rgb(grad(stops, (y - y0) / Math.max(1, y1 - y0 - 1)))); }
  // ---------- Bitmap-Schrift 5×7 ----------
  var GLYPHS = {
    A: ".###.#...##...#######...##...##...#", B: "####.#...##...#####.#...##...#####.", C: ".###.#...##....#....#....#...#.###.",
    D: "####.#...##...##...##...##...#####.", E: "######....#....####.#....#....#####", F: "######....#....####.#....#....#....",
    G: ".###.#...##....#.####...##...#.####", H: "#...##...##...#######...##...##...#", I: ".###...#....#....#....#....#...###.",
    J: "..###...#....#....#....#.#..#..##..", K: "#...##..#.#.#..##...#.#..#..#.#...#", L: "#....#....#....#....#....#....#####",
    M: "#...###.###.#.##.#.##...##...##...#", N: "#...##...###..##.#.##..###...##...#", O: ".###.#...##...##...##...##...#.###.",
    P: "####.#...##...#####.#....#....#....", Q: ".###.#...##...##...##.#.##..#..##.#", R: "####.#...##...#####.#.#..#..#.#...#",
    S: ".#####....#.....###.....#....#####.", T: "#####..#....#....#....#....#....#..", U: "#...##...##...##...##...##...#.###.",
    V: "#...##...##...##...##...#.#.#...#..", W: "#...##...##...##.#.##.#.##.#.#.#.#.", X: "#...##...#.#.#...#...#.#.#...##...#",
    Y: "#...##...#.#.#...#....#....#....#..", Z: "#####....#...#...#...#...#....#####",
    "0": ".###.#...##..###.#.###..##...#.###.", "1": "..#...##....#....#....#....#...###.", "2": ".###.#...#....#...#...#...#...#####",
    "3": "####.....#....#.###.....#....#####.", "4": "...#...##..#.#.#..#.#####...#....#.", "5": "######....####.....#....##...#.###.",
    "6": ".###.#....#....####.#...##...#.###.", "7": "#####....#...#...#...#....#....#...", "8": ".###.#...##...#.###.#...##...#.###.",
    "9": ".###.#...##...#.####....#....#.###.",
    "!": "..#....#....#....#....#.........#..", "?": ".###.#...#....#...#...#.........#..", ".": "................................#..",
    ",": ".........................#...#.....", "'": "..#....#...#.......................", "-": "...............###.................",
    ":": ".......#....................#......", "/": "....#...#....#...#...#....#...#....", "&": ".##..#..#.#.#...#...#.#.##..#..##.#",
    "+": ".......#....#..#####..#....#.......", "(": "...#...#...#....#....#.....#.....#.", ")": ".#.....#.....#....#....#...#...#...",
    "#": ".#.#.#####.#.#..#.#.#####.#.#......", "*": ".....#.#.#.###.#####.###.#.#.#.....", " ": "..................................."
  };
  var GW5 = 5, GH7 = 7;
  function glyph(ch) { return GLYPHS[ch] || GLYPHS[ch.toUpperCase()] || GLYPHS["?"]; }
  function textW(s, sc) { sc = sc || 1; return s.length * 6 * sc - sc; }
  /** Text mit fester Farbe oder Farbe je Glyphenzeile (Funktion), optional mit Schatten */
  function text(s, x, y, col, sc, shadow, yOff) {
    sc = sc || 1; s = String(s).toUpperCase();
    for (var i = 0; i < s.length; i++) {
      var gl = glyph(s[i]), gx = Math.round(x + i * 6 * sc), gy = Math.round(y + (yOff ? yOff(gx, i) : 0));
      for (var r = 0; r < GH7; r++) {
        var c = typeof col === "function" ? col(r) : col;
        for (var k = 0; k < GW5; k++) if (gl[r * 5 + k] === "#") {
          if (shadow) R(gx + k * sc + sc, gy + r * sc + sc, sc, sc, shadow);
          R(gx + k * sc, gy + r * sc, sc, sc, c);
        }
      }
    }
  }
  function textC(s, y, col, sc, shadow) { text(s, Math.round((LW - textW(s, sc)) / 2), y, col, sc, shadow); }
  function stars(t, y1, n) {
    for (var i = 0; i < n; i++) {
      var x = Math.floor(hash(i) * LW), y = Math.floor(hash(i + 50) * y1), tw = hash(i + 99) * 6.28;
      var b = Math.sin(t * 2 + tw); P(x, y, b > 0.6 ? "#fff" : b > -0.2 ? "#aac" : "#556");
    }
  }
  function disc(cx, cy, r, col, ymax) {
    for (var dy = -r; dy <= r; dy++) { if (ymax !== undefined && cy + dy > ymax) break; var w = Math.floor(Math.sqrt(r * r - dy * dy)); R(cx - w, cy + dy, 2 * w + 1, 1, col); }
  }
  function moon(x, y) { disc(x, y, 11, "#ffd"); disc(x + 4, y - 3, 3, "#ddb"); disc(x - 4, y + 4, 2, "#ddb"); }
  /** Retro-Sonne mit Streifenlücken */
  /** 3D-Sternenfeld aus der Mitte */
  function starfield(t, n, speed) {
    for (var i = 0; i < n; i++) {
      var z = 1 - ((hash(i * 3.1) + t * speed) % 1), x = (hash(i * 7.7) - 0.5) * 2, y = (hash(i * 5.3) - 0.5) * 2;
      var sx = 160 + x / (z + 0.05) * 60, sy = 90 + y / (z + 0.05) * 40;
      if (sx < 0 || sx >= LW || sy < 0 || sy >= LH) continue;
      var c = z < 0.3 ? "#fff" : z < 0.6 ? "#99b" : "#446"; R(sx, sy, z < 0.2 ? 2 : 1, 1, c);
    }
  }
  /** Copper-Balken: helle Mitte, dunkle Ränder */
  function copperBar(y, base, h) {
    h = h || 9; var c = hex(base);
    for (var i = 0; i < h; i++) { var k = 1 - Math.abs(i - (h - 1) / 2) / ((h - 1) / 2); R(0, y + i, LW, 1, rgb(mix([0, 0, 0], mix(c, [255, 255, 255], Math.max(0, k - 0.7) * 2), 0.25 + k * 0.75))); }
  }

  // ---------- Logo ----------
  var CHROME = ["#fff", "#eef", "#cdf", "#9be", "#69c", "#358", "#124", "#742", "#a63", "#d94", "#fc6", "#ffa", "#fff", "#fda", "#c96", "#963", "#642", "#421", "#310", "#200", "#100"];
  var FIRE = ["#ff8", "#ff6", "#fd4", "#fb3", "#f92", "#f71", "#e50", "#c40", "#a30", "#820", "#610", "#410", "#300", "#200"];
  function logo(t, y, beatPhase) {
    var b = Math.round(Math.abs(Math.sin(beatPhase * Math.PI)) * 6);
    text("THE MIAUS", Math.round((LW - textW("THE MIAUS", 3)) / 2), y - b, function (r) { return CHROME[r * 3]; }, 3, "#000", function (gx, i) { return Math.round(Math.sin(t * 3 + i * 0.6) * 2); });
  }
  // ---------- Partikel (alle aus Ereigniszeiten berechnet) ----------
  function burst(x0, y0, age, seed, n, spd, cols, grav, big) {
    var life = 1.3; if (age < 0 || age > life) return 0;
    for (var i = 0; i < n; i++) {
      var a = hash(seed + i) * 6.283, v = spd * (0.4 + 0.6 * hash(seed + i + 0.5));
      var x = x0 + Math.cos(a) * v * age, y = y0 + Math.sin(a) * v * age + grav * age * age;
      var ci = Math.min(cols.length - 1, Math.floor(age / life * cols.length));
      if (x >= 0 && x < LW && y >= 0 && y < LH) { var sz = big && age < life * 0.5 ? 2 : 1; R(x, y, sz, sz, cols[ci]); }
    }
    return 1;
  }
  var FIREWORK = [["#fff", "#ff8", "#fd4", "#f82", "#c41", "#622"], ["#fff", "#aff", "#6ef", "#3ad", "#168", "#134"], ["#fff", "#faf", "#f6e", "#c3b", "#816", "#413"], ["#fff", "#afa", "#6e6", "#3b3", "#171", "#131"]];
  var EXPLO = ["#fff", "#ff8", "#fc4", "#f80", "#c40", "#842", "#555", "#333"];

  // ---------- Pixel-Sprites (Katzen mit spitzen Ohren, Gaunermaske, Ringelpulli und Schwanz) ----------
  var SPR = {
    runA: ["..........k...k.", "..........kk.kk.", "k.........kooook", "ko........kmymyk", "ko........kooopk", ".ko.kkkkkkkkokk.",
      "..kkwhwhwhwhwk..", "...kwhwhwhwhwk..", "...kkkkkkkkkkk..", "...ko.ko..ko.ko.", "..k....k..k....k"],
    runB: ["..........k...k.", "..........kk.kk.", "k.........kooook", "ko........kmymyk", "ko........kooopk", ".ko.kkkkkkkkokk.",
      "..kkwhwhwhwhwk..", "...kwhwhwhwhwk..", "...kkkkkkkkkkk..", "....kokk..kokk..", "....k..k..k..k.."],
    sit: ["k.......k", "kk.....kk", "kokkkkkok", "koooooook", "kmymmmymk", "kooopoook", ".koooook.", "kkwhwhwkk", "kwhwhwhwk", "kwhwhwhwk", "kokkkkkok", "kk.....kk"],
    dogA: ["..........kkk...", ".........knnnk..", "k.......kdnknnkk", ".k......kdnnnnnk", "..k.....kknnnkk.", "..kkkkkkkrrnnk..",
      "..knnnnnnnnnnk..", "..knnnnnnnnnnk..", "..kkkkkkkkkkkk..", "..kn.kn...kn.kn.", ".kn...kn.kn...kn"],
    dogB: ["..........kkk...", ".........knnnk..", "k.......kdnknnkk", ".k......kdnnnnnk", "..k.....kknnnkk.", "..kkkkkkkrrnnk..",
      "..knnnnnnnnnnk..", "..knnnnnnnnnnk..", "..kkkkkkkkkkkk..", "...knkn....knkn.", "...k..k....k..k."],
    fish: [".sss.s", "sksssss".slice(0, 6), ".sss.s"],
    bone: ["w.w.w.ww", "wwwwwwkw", "w.w.w.ww"],
    can: ["kkkkkk", "kssssk", "krrrrk", "krwwrk", "krrrrk", "kssssk", "kkkkkk"]
  };
  var BASEPAL = { k: "#000", w: "#fff", h: "#223", m: "#000", y: "#fe2", p: "#f9a", n: "#c84", d: "#642", r: "#e22", s: "#9bd" };
  var FURS = ["#f80", "#999", "#eee", "#a63"];
  var cache = {};
  function sprite(name, pal, flip) {
    var key = name + JSON.stringify(pal || 0) + (flip ? "f" : "");
    if (cache[key]) return cache[key];
    var rows = SPR[name], c = document.createElement("canvas"); c.width = rows[0].length; c.height = rows.length;
    var x = c.getContext("2d");
    rows.forEach(function (row, r) { for (var i = 0; i < row.length; i++) { var ch = row[i]; if (ch === ".") continue; x.fillStyle = (pal && pal[ch]) || BASEPAL[ch] || "#f0f"; x.fillRect(flip ? row.length - 1 - i : i, r, 1, 1); } });
    return (cache[key] = c);
  }
  function blit(img, x, y, sc) { sc = sc || 1; g.drawImage(img, Math.round(x), Math.round(y), img.width * sc, img.height * sc); }
  function catPal(i, blink) { var p = { o: FURS[i % 4] }; if (blink) p.y = "#000"; return p; }
  function blinkAt(t, i) { return ((t + i * 1.37) % 3.1) < 0.14; }
  /** laufende Katze, Füße auf (x, foot); mit Fisch im Maul */
  function cat(x, foot, i, frame, t, withFish, flip) {
    blit(sprite(frame ? "runB" : "runA", catPal(i, blinkAt(t, i)), flip), x, foot - 22, 2);
    if (withFish) blit(sprite("fish", null, !flip), flip ? x - 10 : x + 29, foot - 16, 2);
  }
  function dog(x, foot, frame, sleep) { blit(sprite(frame ? "dogB" : "dogA", sleep ? { n: "#c84", d: "#642", k: "#000", y: "#c84" } : { n: "#c84", d: "#642" }), x, foot - 22, 2); }
  /** sitzende Katze mit wedelndem Schwanz; sil = Silhouette (nur die Augen leuchten) */
  function sitCat(x, foot, i, t, sil, sleep) {
    var col = sil ? "#000" : FURS[i % 4], eye = sleep || blinkAt(t, i) ? (sil ? "#000" : "#000") : "#fe2";
    var pal = sil ? { k: "#000", o: "#000", w: "#000", h: "#000", m: "#000", p: "#000", y: eye } : { o: col, y: eye };
    blit(sprite("sit", pal), x, foot - 24, 2);
    for (var j = 0; j < 8; j++) R(x + 18 + Math.round(Math.sin(t * 1.6 + i * 1.3 + j * 0.35) * j * 0.5) + (j > 2 ? 2 : 0), foot - 4 - j * 2, 2, 2, sil ? "#000" : col);
  }
  /** großes Katzengesicht mit Gaunermaske (eindeutig eine Katze: Ohren, Schnurrhaare, Nase) */
  function catFace(cx, cy, s, fur, t, wink) {
    var f = hex(fur), dark = hex3(mix(f, [0, 0, 0], 0.35)), light = hex3(mix(f, [255, 255, 255], 0.5));
    [-1, 1].forEach(function (sd) {   // Ohren
      for (var r = 0; r < Math.round(s * 0.75); r++) {
        var k = r / (s * 0.75), w = Math.round(s * 0.42 * k), ex = cx + sd * Math.round(s * 0.58);
        R(ex - w - 1, cy - Math.round(s * 1.3) + r, 2 * w + 3, 1, "#000"); R(ex - w, cy - Math.round(s * 1.3) + r, 2 * w + 1, 1, fur);
        if (r > 3) R(ex - Math.round(w * 0.5), cy - Math.round(s * 1.3) + r, Math.round(w) + 1, 1, "#f9a");
      }
    });
    disc(cx, cy, s + 1, "#000"); disc(cx, cy, s, fur);
    for (var i = 0; i < 3; i++) R(cx - 2 - i * 4 + 4, cy - s + 2, 2, Math.round(s * 0.3), dark);   // Streifen auf der Stirn
    for (var dy = -Math.round(s * 0.42); dy <= Math.round(s * 0.05); dy++) { var w2 = Math.floor(Math.sqrt(s * s - dy * dy) * 0.98); R(cx - w2, cy + dy, 2 * w2 + 1, 1, "#000"); }   // Maske
    disc(cx, cy + Math.round(s * 0.42), Math.round(s * 0.36), light);   // Schnauze
    var er = Math.max(2, Math.round(s * 0.16));
    [-1, 1].forEach(function (sd) {
      var ex = cx + sd * Math.round(s * 0.4), ey = cy - Math.round(s * 0.18);
      if (wink && sd === 1) { R(ex - er, ey, 2 * er + 1, 1, "#fe2"); return; }
      disc(ex, ey, er, "#fe2"); R(ex - Math.max(1, Math.round(er * 0.25)), ey - er + 1, Math.max(1, Math.round(er * 0.5)), 2 * er - 1, "#000"); P(ex + 1, ey - er + 2, "#fff");
    });
    var ny = cy + Math.round(s * 0.22);
    for (var r2 = 0; r2 < Math.max(2, Math.round(s * 0.1)); r2++) R(cx - Math.round(s * 0.1) + r2, ny + r2, Math.round(s * 0.2) - 2 * r2 + 1, 1, "#f69");   // Nase
    R(cx, ny + Math.round(s * 0.1), 1, Math.round(s * 0.12), "#000");
    for (var m = 0; m < Math.round(s * 0.18); m++) { P(cx - m - 1, ny + Math.round(s * 0.22) + Math.round(Math.sin(m / (s * 0.18) * Math.PI) * 2), "#000"); P(cx + m + 1, ny + Math.round(s * 0.22) + Math.round(Math.sin(m / (s * 0.18) * Math.PI) * 2), "#000"); }
    for (var wi = -1; wi <= 1; wi++) for (var x = Math.round(s * 0.3); x < Math.round(s * 1.35); x++) {   // Schnurrhaare
      var yy = ny + Math.round(s * 0.12) + wi * 3 + Math.round((x - s * 0.3) * wi * 0.12);
      P(cx - x, yy, "#fff"); P(cx + x, yy, "#fff");
    }
  }

  // ---------- Stadt: zwei Ebenen, die Dächer vorne sind begehbar ----------
  var BACK = [], LB = 0, FRONT = [], LF = 0;
  for (var bi = 0; bi < 60; bi++) { var bw = 12 + Math.floor(hash(bi * 2.3) * 26); BACK.push({ x: LB, w: bw, h: 30 + Math.floor(hash(bi * 4.1) * 55), sp: hash(bi * 9.7) > 0.8 }); LB += bw + (hash(bi * 6.1) > 0.7 ? 3 : 0); }
  for (var fi = 0; fi < 40; fi++) {
    var fw = 46 + Math.floor(hash(fi * 3.3) * 50), gap = hash(fi * 1.7) < 0.4 ? 0 : 10 + Math.floor(hash(fi * 2.9) * 10);
    var chs = []; for (var c2 = 0; c2 < Math.floor(hash(fi * 7.3) * 3); c2++) chs.push(6 + Math.floor(hash(fi * 8.1 + c2) * (fw - 14)));
    FRONT.push({ x: LF, w: fw, y: 116 + Math.floor(hash(fi * 5.1) * 16), ch: chs, tank: hash(fi * 4.4) > 0.75, gap: gap }); LF += fw + gap;
  }
  function mod(a, n) { return ((a % n) + n) % n; }
  /** Höhe der Dachkante an Weltposition wx; über Lücken springen die Katzen im Bogen */
  function roofTop(wx) {
    wx = mod(wx, LF);
    for (var i = 0; i < FRONT.length; i++) {
      var r = FRONT[i];
      if (wx >= r.x && wx < r.x + r.w) return r.y;
      if (wx >= r.x + r.w && wx < r.x + r.w + r.gap) { var n = FRONT[(i + 1) % FRONT.length], k = (wx - r.x - r.w) / r.gap; return r.y + (n.y - r.y) * k - Math.sin(k * Math.PI) * 14; }
    }
    return 120;
  }
  function backCity(t, off, base, col, lit) {
    BACK.forEach(function (b) {
      [0, LB].forEach(function (wrap) {
        var sx = Math.round(mod(b.x - off, LB) - wrap); if (sx > LW || sx + b.w < 0) return;
        var top = base - b.h; R(sx, top, b.w, LH - top, col);
        if (b.sp) { R(sx + Math.floor(b.w / 2), top - 8, 1, 8, col); if (Math.floor(t * 1.5 + b.x) % 2) P(sx + Math.floor(b.w / 2), top - 9, "#f22"); }
        if (lit) for (var wy = top + 4; wy < LH; wy += 6) for (var wx = sx + 2; wx < sx + b.w - 2; wx += 4) {
          var hv = hash(b.x * 0.37 + wy * 1.3 + wx * 0.11 + Math.floor(t * 0.4 + b.x) * 0.01);
          if (hv > 0.82) P(wx, wy, hv > 0.95 ? "#ffa" : "#c95");
        }
      });
    });
  }
  function frontRoofs(t, off, sirens) {
    FRONT.forEach(function (r, ri) {
      [0, LF].forEach(function (wrap) {
        var sx = Math.round(mod(r.x - off, LF) - wrap); if (sx > LW || sx + r.w < -10) return;
        R(sx, r.y, r.w, LH - r.y, "#213"); R(sx, r.y, r.w, 2, sirens ? sirens : "#446"); R(sx, r.y + 2, r.w, 1, "#112");
        for (var wy = r.y + 8; wy < LH; wy += 10) for (var wx = sx + 5; wx < sx + r.w - 6; wx += 10) R(wx, wy, 4, 5, hash(ri * 3.7 + wy * 0.7 + wx * 0.13 - sx * 0.13) > 0.7 ? "#fc6" : "#112");
        r.ch.forEach(function (cx) { R(sx + cx, r.y - 10, 6, 10, "#743"); R(sx + cx - 1, r.y - 12, 8, 2, "#965"); });
        if (r.tank) { var tx = sx + r.w - 22; R(tx, r.y - 22, 16, 14, "#653"); R(tx - 1, r.y - 24, 18, 2, "#432"); R(tx + 2, r.y - 8, 1, 8, "#321"); R(tx + 13, r.y - 8, 1, 8, "#321"); }
      });
    });
  }
  /** Suchscheinwerfer: gerasterter Lichtkegel (Schachbrett-Dither statt Transparenz) */
  function beam(bx, ang, col) {
    var ta = Math.tan(ang);
    for (var y = 0; y < LH; y++) {
      var h = LH - y, cx = bx + ta * h, hw = 1 + h * 0.09;
      for (var x = Math.max(0, Math.ceil(cx - hw)); x <= Math.min(LW - 1, cx + hw); x++) if (((x + y) & 1) === 0) P(x, y, col);
    }
  }
  function nightSky(t, sirenIdx) {
    var sk = sirenIdx === 1 ? [[0, "#100"], [1, "#712"]] : sirenIdx === 2 ? [[0, "#001"], [1, "#127"]] : [[0, "#001"], [0.7, "#113"], [1, "#225"]];
    copper(sk, 0, LH);
    stars(t, 110, 70);
  }
  function beatIndex(a) { return a.bar * 4 + a.beat; }

  // ---------- Fabrik ----------
  function factory(x, t, opts) {
    var top = 52, bottom = LH;
    R(x, top, 150, bottom - top, "#433"); R(x, top, 150, 3, "#655");
    for (var by = top + 6; by < bottom; by += 5) for (var bx = x + ((by / 5) % 2 ? 0 : 4); bx < x + 150; bx += 8) R(bx, by, 1, 1, "#322");   // Ziegel
    // Sägezahndach
    for (var s = 0; s < 5; s++) for (var r = 0; r < 12; r++) R(x + s * 30, top - 12 + r, Math.round(r * 2.5), 1, r < 2 ? "#766" : "#544");
    // Schornsteine mit Rauch
    [20, 120].forEach(function (cx, ci) {
      R(x + cx, top - 40, 10, 40, "#533"); R(x + cx - 1, top - 42, 12, 3, "#755");
      for (var p = 0; p < 6; p++) { var age = (t * 0.6 + p / 6 + ci * 0.3) % 1; disc(Math.round(x + cx + 5 + age * 18 + Math.sin(age * 6 + p) * 3), Math.round(top - 44 - age * 30), Math.round(2 + age * 4), age < 0.5 ? "#556" : "#334"); }
    });
    // Leuchtschrift mit Fisch, flackert
    var on = opts.sign && !(hash(Math.floor(t * 8)) > 0.93);
    R(x + 14, top + 10, 122, 14, "#111");
    text("FISH FACTORY", x + 19, top + 14, on ? "#f4a" : "#423", 1, on ? "#602" : null);
    blit(sprite("fish", { s: on ? "#4ef" : "#234", k: "#000" }), x + 66, top + 27);
    // Fenster
    for (var wx = 0; wx < 4; wx++) { var lit = opts.alarm ? (Math.floor(t * 6) + wx) % 2 ? "#f22" : "#22f" : "#246"; R(x + 12 + wx * 36, top + 40, 18, 12, "#000"); R(x + 13 + wx * 36, top + 41, 16, 10, lit); R(x + 20 + wx * 36, top + 41, 1, 10, "#000"); }
    // Tor
    var gx = x + 50, gy = 128, gw = 50, gh = LH - gy, open = opts.gate || 0;
    R(gx - 2, gy - 3, gw + 4, gh + 3, "#222");
    if (open > 0) { for (var y = gy; y < LH; y++) R(gx, y, gw, 1, rgb(grad([[0, "#ffa"], [1, "#fa4"]], (y - gy) / gh))); }
    var dw = Math.round(gw / 2 * (1 - open));
    for (var d = 0; d < 2; d++) {
      var dx = d === 0 ? gx : gx + gw - dw; if (dw <= 0) continue;
      R(dx, gy, dw, gh, "#567"); for (var ly = gy + 3; ly < LH; ly += 4) R(dx, ly, dw, 1, "#456");
    }
    // Vorhängeschloss am Tor
    if (opts.lock === "closed") {
      var lx = gx + gw / 2 - 5, lyk = gy + 12;
      R(lx + 2, lyk - 6, 1, 6, "#ccc"); R(lx + 7, lyk - 6, 1, 6, "#ccc"); R(lx + 2, lyk - 7, 6, 1, "#ccc");
      R(lx, lyk, 10, 9, "#fc0"); R(lx, lyk, 10, 1, "#ff8"); R(lx + 4, lyk + 3, 2, 3, "#000");
    }
    // Zaun mit Stacheldraht vor der Fabrik
    if (opts.fence) for (var fx = -10; fx < 170; fx += 4) { if (fx > 46 && fx < 104) continue; R(x + fx, 140, 1, 40, "#668"); if (fx % 8 === 0) for (var fy = 142; fy < LH; fy += 4) P(x + fx + 2, fy, "#557"); }
    if (opts.fence) for (var bx2 = -10; bx2 < 170; bx2 += 3) if (bx2 < 46 || bx2 > 104) P(x + bx2, 138 + (bx2 % 2), "#99a");
    // Alarmleuchte auf dem Dach
    if (opts.alarm) { var ph = Math.floor(t * 8) % 2; R(x + 72, top - 5, 6, 5, ph ? "#f22" : "#811"); beam(x + 75, Math.sin(t * 9) * 1.2, ph ? "#f44" : "#c22"); }
  }

  // ---------- Ablauf ----------
  var CRED = ["THE MIAUS", "BREAK THE LOCK", "", "NO DOGS WERE HARMED", "ALL FISH WERE EATEN"];
  var SCROLLER = "THE MIAUS PRESENT: BREAK THE LOCK ...  A CAT HEIST IN 320 X 180 ...  GREETINGS TO ALL ALLEY CATS ...  NO DOGS ALLOWED!  MIAU!  ";
  var SCENES = { intro: 0, einbruch: 1, strophe1: 2, refrain1: 3, zwischen: 4, strophe2: 5, refrain2: 6, bridge: 7, aufbau: 8, finale: 9, outro: 10 };
  var names = M.SECTIONS.map(function (s) { return s.name; });
  function S0(n) { return M.sectionStart(n); }
  var BREAK = S0("refrain1") + 0.4, CHASE = S0("refrain1") + 4, WAKE = S0("refrain2"), RUN2 = S0("refrain2") + 2.6, DANCE = M.LYRICS.filter(function (l) { return l[0] > S0("refrain2") + 10; })[0][0];
  function secAt(t) { var s = M.SECTIONS[0]; M.SECTIONS.forEach(function (x) { if (t >= x.start) s = x; }); return s; }
  // Laufstrecke über die Dächer: Geschwindigkeit weich, Strecke vorab aufsummiert
  function speed(t) {
    var n = secAt(t).name;
    if (n === "strophe1") return 14 * clamp((S0("refrain1") - 3 - t) / 3, 0, 1) * ease((t - S0("strophe1")) / 1.5);
    if (n === "refrain1") return t < CHASE ? 0 : 75 * ease((t - CHASE) / 1.2);
    if (n === "refrain2") return t < RUN2 ? 0 : 90 * ease((t - RUN2) / 1.2) * clamp((DANCE + 1 - t) / 2, 0, 1);
    if (n === "finale") return 18;
    return 0;
  }
  var DT = 0.05, SCROLL = [0];
  for (var st0 = DT; st0 <= M.DURATION + 1; st0 += DT) SCROLL.push(SCROLL[SCROLL.length - 1] + speed(st0 - DT / 2) * DT);
  function scroll(t) { var x = clamp(t, 0, M.DURATION) / DT, i = Math.floor(x); return SCROLL[i] + (SCROLL[Math.min(SCROLL.length - 1, i + 1)] - SCROLL[i]) * (x - i); }
  function kicksIn(a, b) { var r = []; M.KICKS.forEach(function (k, i) { if (k >= a && k < b) r.push([k, i]); }); return r; }
  var FX = scroll(S0("refrain1")) + 150;   // Weltposition der Fabrik in Strophe 1

  var current = { section: "intro", scene: 0, lyric: "", cats: 0, miaus: false, face: false, lock: "closed", alarm: false, dog: null, fish: 0, fishRain: 0, fireworks: 0, gate: 0, guru: false, credits: false, flash: 0 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)

  /** die Bande auf den Dächern: 4 Katzen, Füße auf der Dachkante */
  function gang(t, sc, opts) {
    var xs = opts.xs || [170, 124, 78, 32];
    xs.forEach(function (x, i) {
      var wx = sc + x + 16, foot = roofTop(wx), moving = speed(t) > 1;
      var frame = moving ? Math.floor((sc + i * 5) / 7) % 2 : 0;
      if (opts.hop) { foot -= Math.round(Math.abs(Math.sin((opts.hop + i * 0.25) * Math.PI)) * 12); frame = 1; }
      cat(x, foot, i, frame, t, opts.fish);
    });
    return xs.length;
  }

  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], T = t - S0(sec), sc = scroll(t);
    var st = { section: sec, scene: scene, lyric: "", cats: 0, miaus: false, face: false, lock: t >= BREAK ? "broken" : "closed", alarm: false, dog: null, fish: 0, fishRain: 0, fireworks: 0, gate: 0, guru: false, credits: false, flash: 0 };
    var bi2 = beatIndex(a), siren = (bi2 % 2) + 1;
    if (!dry) R(0, 0, LW, LH, "#000");

    if (scene === 0) {   // ---- Intro: Stadt bei Nacht, Augen im Dunkeln, Logo ----
      st.miaus = t > 2.5; st.cats = Math.min(4, Math.floor(T / 1.6));
      if (!dry) {
        nightSky(t, 0); moon(262, 26);
        beam(70, Math.sin(t * 0.7) * 0.5, "#335"); beam(250, Math.sin(t * 0.55 + 2) * 0.5, "#335");
        backCity(t, 40, 150, "#102", true);
        frontRoofs(t, 300, null);
        // leuchtende Katzenaugen erscheinen nacheinander auf den Dächern
        for (var e = 0; e < st.cats; e++) {
          var ex = [40, 230, 120, 290][e], ey = roofTop(300 + ex) - 8;
          if (!blinkAt(t, e)) { R(ex, ey, 2, 1, "#fe2"); R(ex + 4, ey, 2, 1, "#fe2"); }
          R(ex - 1, ey - 3, 1, 2, "#112"); R(ex + 6, ey - 3, 1, 2, "#112");
        }
        if (st.miaus) logo(t, 30, a.beatPhase);
        if (t > 5.5) textC("PRESENT", 58, "#9bf", 1, "#013");
        if (t > 7.5) textC("BREAK THE LOCK", 72, function (r) { return FIRE[r * 2]; }, 2, "#000");
        var typed = "A CAT HEIST BY NIGHT".slice(0, Math.max(0, Math.floor((t - 9.5) * 14)));
        if (typed) textC(typed, 92, "#fff", 1, "#013");
      }
    } else if (scene === 1) {   // ---- Einbruch: großes Katzengesicht ----
      st.face = true; st.cats = 1; st.miaus = true;
      if (!dry) {
        copper([[0, "#102"], [1, "#204"]], 0, LH);
        for (var i = 0; i < 6; i++) copperBar(Math.round(90 + Math.sin(t * 2.2 + i * 0.7) * 70), ["#f22", "#f90", "#ff2", "#2f6", "#29f", "#c3f"][i], 9);
        var cy = Math.round(220 - 120 * ease(T / 0.7)) + Math.round(a.kick * 3);
        catFace(160, cy, 40, "#f80", t, T > 3.3 && T < 3.8);
        R(0, 0, LW, 17, "#000"); text("THE MIAUS", Math.round((LW - textW("THE MIAUS", 2)) / 2), 2, function (r) { return CHROME[r * 3]; }, 2, null);
        if (T > 1.2) { var pop = 1 + (T < 1.4 ? 1 : 0); text("MIAU!", 16, 150 - (pop - 1) * 3, function (r) { return FIRE[r * 2]; }, 2 + pop - 1, "#000"); }
      }
    } else if (scene === 2 || (scene === 3 && t < CHASE)) {   // ---- Schleichen zur Fabrik, Schloss knacken ----
      var fsx = Math.round(FX - sc);
      st.alarm = t >= BREAK; st.cats = 4;
      if (!dry) {
        nightSky(t, st.alarm ? siren : 0); moon(40, 24);
        if (!st.alarm) { beam(120, Math.sin(t * 0.6) * 0.55, "#335"); beam(280, Math.sin(t * 0.45 + 1) * 0.5, "#335"); }
        backCity(t, sc * 0.3, 150, "#102", true);
        frontRoofs(t, sc, null);
        factory(fsx, t, { sign: true, lock: st.lock, alarm: st.alarm, fence: true, gate: st.alarm ? 0.15 * ease((t - BREAK) / 0.6) : 0 });
        if (scene === 2) {
          // schleichen: geduckt, langsam; vor der Fabrik halten sie an
          gang(t, sc, { xs: [118, 84, 50, 16] });
          if (T > 10 && T < 14) text("PSST!", 120, 84, "#fff", 1, "#000");
        } else {
          // der Boss springt zum Schloss, das Schloss zerspringt, Alarm
          var k0 = ease((t - S0("refrain1")) / 0.4), bossX = Math.round(118 + (fsx + 44 - 118) * k0), bossF = Math.round(roofTop(sc + 134) + (152 - roofTop(sc + 134)) * k0 - Math.sin(k0 * Math.PI) * 20);
          cat(bossX, bossF, 0, 1, t, false);
          for (var gi = 1; gi < 4; gi++) cat([84, 50, 16][gi - 1], roofTop(sc + [84, 50, 16][gi - 1] + 16), gi, 0, t, false);
          if (!dry) burst(fsx + 75, 145, t - BREAK, 7, 26, 60, ["#fff", "#ff8", "#fc0", "#c80", "#640"], 70, true);
          if (st.alarm) { var on = Math.floor(t * 4) % 2; if (on) textC("ALARM!", 30, "#f22", 3, "#000"); }
        }
      }
    } else if (scene === 3 || scene === 6) {   // ---- Flucht über die Dächer (Refrain 1 und 2) ----
      st.alarm = true; st.cats = 4; st.fish = 4;
      var inside = scene === 6 && t < RUN2, dance = scene === 6 && t >= DANCE;
      st.dog = scene === 6 ? "awake" : null;
      if (inside) {
        st.fish = 0;
        if (!dry) interior(t, T + 12, true);
      } else if (!dry) {
        nightSky(t, siren);
        beam(60 + Math.sin(t * 0.8) * 30, Math.sin(t * 1.3) * 0.6, siren === 1 ? "#c33" : "#33c");
        beam(250, Math.sin(t * 1.1 + 1) * 0.6, siren === 1 ? "#33c" : "#c33");
        backCity(t, sc * 0.3, 150, "#102", true);
        frontRoofs(t, sc + (scene === 6 ? 4000 : 2000), dance ? null : siren === 1 ? "#a22" : "#22a");
        var off2 = sc + (scene === 6 ? 4000 : 2000);
        if (dance) {
          // Tanz auf den Dächern: hüpfen im Takt, der Hund bellt von unten
          gang(t, off2, { xs: [250, 204, 158, 112], fish: true, hop: a.beatPhase });
          dog(20, roofTop(off2 + 36), Math.floor(t * 4) % 2);
          if (Math.floor(t * 2) % 2) text("WUFF!", 20, roofTop(off2 + 36) - 34, "#fff", 1, "#000");
          text("MIAU!", 200 + Math.round(Math.sin(t * 3) * 6), 60, function (r) { return FIRE[r * 2]; }, 2, "#000");
        } else {
          gang(t, off2, { fish: true });
          if (scene === 6) {   // der Hund jagt hinterher
            var dx = -14 + Math.round(Math.sin(t * 0.9) * 10);
            dog(dx, roofTop(off2 + dx + 16), Math.floor(off2 / 9) % 2);
            if (Math.floor(t * 3) % 2) text("WUFF!", Math.max(2, dx + 4), roofTop(off2 + dx + 16) - 34, "#fff", 1, "#000");
          }
          if (scene === 3 && t < CHASE + 3) textC("RUN!", 40, "#fff", 3, "#000");
        }
      }
    } else if (scene === 4) {   // ---- Zwischen: klassischer Demo-Screen ----
      st.miaus = true; st.cats = 3;
      if (!dry) {
        var HZ = 100;
        for (i = 0; i < HZ; i++) R(0, i, LW, 1, rgb(grad([[0, "#000"], [1, "#402"]], i / HZ)));
        for (i = 0; i < 5; i++) copperBar(Math.round(48 + Math.sin(t * 2.2 + i * 0.55) * 40), ["#f22", "#f90", "#ff2", "#2f6", "#29f"][i], 7);
        var img = g.createImageData(LW, LH - HZ), dd = img.data;
        for (var y = 0; y < LH - HZ; y++) {
          var z = 30 / (y + 2), fog = clamp(y / 40, 0, 1);
          var c0 = mix([34, 0, 17], [136, 17, 51], fog).map(q), c1 = mix([68, 51, 85], [255, 204, 221], fog).map(q);
          for (var x = 0; x < LW; x++) {
            var u = (x - 160) * z * 0.04 + Math.sin(t * 0.9) * 3, v = z + t * 3, ch = ((Math.floor(u) + Math.floor(v)) & 1) ? c1 : c0, o = (y * LW + x) * 4;
            dd[o] = ch[0]; dd[o + 1] = ch[1]; dd[o + 2] = ch[2]; dd[o + 3] = 255;
          }
        }
        g.putImageData(img, 0, HZ);
        for (var b2 = 0; b2 < 3; b2++) for (var tr = 3; tr >= 0; tr--) {
          var tt = t - tr * 0.08;
          catFace(Math.round(160 + Math.sin(tt * 1.3 + b2 * 2.1) * 120), Math.round(66 + Math.sin(tt * 2.3 + b2 * 1.3) * 24), 13, FURS[b2], t, false);
        }
        var sx0 = LW - T * 95;
        for (i = 0; i < SCROLLER.length; i++) {
          var gx = sx0 + i * 12; if (gx < -12 || gx > LW) continue;
          text(SCROLLER[i], gx, 0, function (r) { return FIRE[r * 2]; }, 2, "#000", function (gx2) { return 136 + Math.round(Math.sin(gx2 * 0.035 + t * 4) * 12); });
        }
      }
    } else if (scene === 5) {   // ---- in der Fabrik, der Hund schläft ----
      st.cats = 4; st.dog = "sleep";
      if (!dry) interior(t, T, false);
    } else if (scene === 7) {   // ---- Bridge: Silhouetten vor dem Vollmond ----
      st.cats = 4; st.miaus = true;
      if (!dry) {
        copper([[0, "#000"], [0.7, "#012"], [1, "#124"]], 0, LH);
        stars(t * 0.5, 130, 120);
        var shoot = (T % 7) / 0.8; if (shoot < 1) for (var s2 = 0; s2 < 8; s2++) P(Math.round(40 + shoot * 120 - s2 * 3), Math.round(14 + shoot * 30 - s2 * 0.75), s2 < 2 ? "#fff" : "#88a");
        disc(200, 84, 40, "#ffd"); disc(186, 70, 7, "#eec"); disc(214, 96, 9, "#eec"); disc(222, 66, 4, "#eec");
        backCity(t, 600, 166, "#012", true);
        R(0, 130, LW, LH - 130, "#000");
        // Wassertank mit Graffiti
        R(22, 86, 70, 44, "#000"); R(24, 88, 66, 40, "#211"); R(20, 84, 74, 3, "#000");
        text("THE", 46, 94, "#f4a", 1, null); text("MIAUS", 33, 106, function (r) { return ["#4ef", "#4ef", "#4ce", "#3ac", "#3ac", "#28a", "#28a"][r]; }, 1, null);
        R(30, 130, 2, 0, "#000");
        for (var ci = 0; ci < 4; ci++) sitCat(152 + ci * 26, 130, ci, t, true, false);
      }
    } else if (scene === 8) {   // ---- Aufbau: „Open the gates!“ ----
      st.cats = 4; st.gate = ease((t - S0("aufbau") - 0.6) / 3);
      if (!dry) {
        nightSky(t, 0);
        for (i = 0; i < 4; i++) copperBar(Math.round(12 + ((T * (40 + T * 25) + i * 22) % 70)), ["#fc0", "#f80", "#f40", "#fc0"][i], 7);
        factory(85, t, { sign: true, lock: "broken", alarm: false, fence: false, gate: st.gate });
        // Lichtstrahlen aus dem Tor
        if (st.gate > 0.1) for (var ray = -5; ray <= 5; ray++) for (var d2 = 0; d2 < 60 * st.gate; d2 += 2) P(Math.round(160 + ray * d2 * 0.25), Math.round(150 - d2 * 0.4), "#ff8");
        for (ci = 0; ci < 4; ci++) { var cx2 = Math.round(152 + (ci - 1.5) * 34 - 16); blit(sprite("runA", { k: "#000", o: "#000", w: "#000", h: "#000", m: "#000", p: "#000", y: "#fe2" }, ci < 2), cx2, 138, 2); }
      }
    } else if (scene === 9) {   // ---- Finale: Fischregen, Feuerwerk, Tanz ----
      st.cats = 4; st.miaus = true; st.fishRain = 40;
      var fw2 = kicksIn(t - 1.3, t + 0.001); st.fireworks = fw2.length;
      if (!dry) {
        copper([[0, "#103"], [0.7, "#326"], [1, "#649"]], 0, LH); stars(t, 100, 50);
        fw2.forEach(function (k) { burst(40 + hash(k[1]) * 240, 20 + hash(k[1] + 3) * 50, t - k[0], k[1] * 9, 26, 46, FIREWORK[k[1] % 4], 22, true); });
        backCity(t, sc * 0.3 + 900, 150, "#213", true);
        for (var fsh = 0; fsh < 40; fsh++) {
          var fy2 = mod(t * (40 + hash(fsh) * 30) + hash(fsh + 7) * 220, 220) - 20, fx2 = mod(hash(fsh * 3) * LW + Math.sin(t * 2 + fsh) * 6 - sc * 0.5, LW + 10) - 5;
          blit(sprite("fish", { s: ["#9bd", "#fb6", "#f9a", "#bdf"][fsh % 4] }, fsh % 2 === 0), fx2, fy2, 2);
        }
        frontRoofs(t, sc + 6000, null);
        gang(t, sc + 6000, { xs: [250, 196, 142, 88], fish: true, hop: a.beatPhase });
        logo(t, 18, a.beatPhase);
      }
    } else {   // ---- Outro: satt, Abspann, Guru Meditation ----
      st.cats = 4; st.miaus = true; st.credits = t < M.DURATION - 2.4; st.guru = !st.credits;
      if (!dry) {
        if (st.credits) {
          copper([[0, "#000"], [1, "#124"]], 0, LH); stars(t, 120, 80); moon(270, 30);
          R(0, 140, LW, 40, "#000");
          for (ci = 0; ci < 4; ci++) sitCat(30 + ci * 30, 140, ci, t, false, true);
          for (i = 0; i < 5; i++) blit(sprite("bone"), 160 + i * 20, 132 + (i % 2) * 3, 2);
          text("Z", 40 + Math.round(T * 4), 106 - Math.round(T * 6), "#fff", 2); text("z", 100 + Math.round(T * 3), 104 - Math.round(T * 5), "#aac", 2);
          CRED.forEach(function (line, li) { if (line && T > li * 0.5) textC(line, li === 0 ? 14 : 26 + li * 12, li === 0 ? function (r) { return CHROME[r * 3]; } : "#fff", li === 0 ? 2 : 1, "#013"); });
        } else {
          var on2 = Math.floor((t - M.DURATION + 2.4) / 0.6) % 2 === 0;
          R(4, 4, LW - 8, 36, on2 ? "#f00" : "#000"); R(7, 7, LW - 14, 30, "#000");
          textC("SOFTWARE FAILURE. TOO MUCH FISH.", 12, "#f00"); textC("GURU MEDITATION #00000CAT.0000FISH", 25, "#f00");
          textC("THE MIAUS", 90, function (r) { return CHROME[r * 3]; }, 3, "#000");
        }
      }
    }

    // ---- Liedzeile unten, wie ein Untertitel ----
    var ly2 = M.lyric(t);
    if (ly2) {
      st.lyric = ly2.text;
      if (!dry) {
        var words = ly2.text.toUpperCase().split(" "), lines = [""];
        words.forEach(function (w) { var cand = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w; if (textW(cand) > LW - 16 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = cand; });
        var shown = Math.floor(clamp(ly2.p / 0.35, 0, 1) * ly2.text.length), used = 0;
        var col = /BREAK THE LOCK|OPEN THE GATES/i.test(ly2.text) ? function (r) { return FIRE[r * 2]; } : sec === "bridge" ? "#adf" : "#fff";
        var by0 = LH - 4 - lines.length * 10;
        R(0, by0 - 3, LW, LH - by0 + 3, "#102"); R(0, by0 - 4, LW, 1, "#c48");
        lines.forEach(function (ln, li) { var part = ln.slice(0, Math.max(0, shown - used)); used += ln.length + 1; if (part) text(part, Math.round((LW - textW(ln)) / 2), by0 + li * 10, col, 1, "#000"); });
      }
    }

    // ---- Ausgabe: scharf vergrößert, Bildröhren-Zeilen, Blende ----
    if (!dry) {
      var shakeX = 0, shakeY = 0;
      if (a.hard && a.kick > 0.4 && scene !== 4) { shakeX = Math.round((hash(t * 31) - 0.5) * 2 * a.kick) * 4; shakeY = Math.round((hash(t * 17) - 0.5) * 2 * a.kick) * 4; }
      octx.imageSmoothingEnabled = false;
      octx.fillStyle = "#000"; octx.fillRect(0, 0, W, H);
      octx.drawImage(lo, 0, 0, LW, LH, shakeX, shakeY, W, H);
      octx.drawImage(SCAN, 0, 0);
      var f2 = Math.min(ease(t / 0.8), 1);
      if (f2 < 1) { octx.fillStyle = "rgba(0,0,0," + (1 - f2).toFixed(3) + ")"; octx.fillRect(0, 0, W, H); }
    }
    current = st;
    return sec;
  }

  /** Fabrikhalle: Fließband mit Fischen, Dosenstapel, schlafender (oder erwachter) Wachhund */
  function interior(t, T, awake) {
    copper([[0, "#211"], [1, "#423"]], 0, LH);
    for (var by = 4; by < 120; by += 6) for (var bx = (by / 6) % 2 ? 0 : 6; bx < LW; bx += 12) R(bx, by, 1, 5, "#311"), R(0, by + 5, LW, 1, "#311");
    for (var wn = 0; wn < 3; wn++) { R(30 + wn * 100, 14, 40, 26, "#000"); copper([[0, "#001"], [1, "#124"]], 0, 0); R(31 + wn * 100, 15, 38, 24, "#113"); R(50 + wn * 100, 15, 1, 24, "#000"); P(40 + wn * 100, 20, "#fff"); P(60 + wn * 100, 30, "#aac"); }
    text("NO CATS ALLOWED", 200, 50, "#fff", 1, "#000");
    R(196, 46, 98, 1, "#e22"); R(196, 58, 98, 1, "#e22");
    // Lampen pendeln
    for (var l = 0; l < 3; l++) { var lx = 60 + l * 100 + Math.round(Math.sin(t * 1.2 + l) * 6); R(lx, 0, 1, 40, "#222"); R(lx - 4, 40, 9, 3, "#666"); for (var yy = 44; yy < 104; yy += 2) for (var xx = lx - (yy - 44) * 0.3; xx < lx + (yy - 44) * 0.3; xx += 2) P(xx + (yy % 4 ? 1 : 0), yy, "#543"); }
    R(0, 150, LW, 30, "#211");
    // Dosenstapel
    for (var row = 0; row < 4; row++) for (var cc = 0; cc < 4 - row; cc++) blit(sprite("can"), 6 + cc * 8 + row * 4, 143 - row * 7);
    // Fließband
    R(60, 112, 180, 6, "#333"); for (var sx = 60 - mod(t * 30, 8); sx < 240; sx += 8) R(Math.max(60, sx), 113, 4, 4, "#555");
    R(66, 118, 4, 32, "#222"); R(230, 118, 4, 32, "#222");
    for (var f = 0; f < 7; f++) { var fxx = 60 + mod(t * 30 + f * 26, 170); blit(sprite("fish"), fxx, 107); }
    // Katzen: eine fährt auf dem Band mit, zwei schnappen Fische, eine sitzt auf den Dosen
    var ride = 60 + mod(t * 30, 150);
    cat(ride, 112, 0, 0, t, false);
    cat(84, 150, 1, Math.floor(t * 4) % 2, t, true);
    cat(176, 150 - Math.round(Math.abs(Math.sin(t * 3)) * 8), 2, 1, t, true, true);
    sitCat(12, 122, 3, t, false, false);
    // Wachhund im Korb
    R(246, 140, 62, 10, "#743"); R(244, 138, 66, 3, "#965");
    if (!awake) {
      dog(250, 146, 1, true);
      var zt = T % 3; text("Z", 290 + Math.round(zt * 4), 112 - Math.round(zt * 10), "#fff", 2); if (zt > 1) text("Z", 302 + Math.round((zt - 1) * 4), 112 - Math.round((zt - 1) * 10), "#aac");
    } else {
      dog(250, 140 - Math.round(Math.abs(Math.sin(t * 8)) * 8), 0, false);
      text("WUFF!", 236, 92, "#fff", 2, "#000");
      text("!", 98, 112, "#f22", 2, "#000"); text("!", 192, 112, "#f22", 2, "#000");
    }
  }

  // Bildröhren-Zeilen: jede vierte Ausgabezeile etwas dunkler
  var SCAN = document.createElement("canvas"); SCAN.width = W; SCAN.height = H;
  (function () { var c = SCAN.getContext("2d"); c.fillStyle = "rgba(0,0,0,0.22)"; for (var y = 3; y < H; y += 4) c.fillRect(0, y, W, 1); })();

  // ---------- Ablauf (gemeinsam: js/demo-runner.js) ----------
  DemoRunner.run("fischfabrik", {
    music: M, render: renderAt, state: function () { return current; }, bpm: false, still: S0("refrain1") + 8, fonts: [],
    parts: { intro: "Titel", einbruch: "Einbruch", strophe1: "Über die Dächer", refrain1: "Alarm", zwischen: "Demo-Screen", strophe2: "Fabrikhalle", refrain2: "Wachhund", bridge: "Vollmond", aufbau: "Tor auf", finale: "Fischregen", outro: "Abspann" },
    api: { get dry() { return dry; }, set dry(v) { dry = !!v; }, get lores() { return lo; }, glyphs: GLYPHS, credits: CRED, scroller: SCROLLER, sprites: SPR }
  });
})();
