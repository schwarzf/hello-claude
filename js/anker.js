/**
 * ANKER – Amiga-Demo: Katzen als Piraten auf großer Fahrt.
 * Musik: „Cut the Rope“ der erfundenen Band The Miaus, erzeugt mit Googles
 * Musik-KI Lyria 3.5 (AnkerMusik). Gezeichnet wird wie auf dem Amiga: in
 * echten 320×180 Pixeln, nur Farben aus der 4096er-Palette (12 Bit), mit
 * eigener Bitmap-Schrift. Jedes Pixel wird scharf auf 4×4 vergrößert, dazu
 * feine Bildröhren-Zeilen.
 *   Intro     – Sternenfeld, Copper-Balken, wehende Piratenflagge, Chrom-Logo
 *   Strophe 1 – Hafen bei Nacht, Leuchtturm, schlafender Wärter, das Schiff
 *               liegt vor Anker
 *   Refrain 1 – „Cut the Rope!“: der Kapitän kappt das Tau, das Schiff läuft aus
 *   Bläser    – klassischer Demo-Screen: Schachbrettboden, Bobs mit Trompete,
 *               Sinus-Scroller mit Grüßen
 *   Strophe 2 – Abendrot und hohe Wellen, springende Fische
 *   Rufe      – Sturm: Regen, Blitze auf jeder Kick
 *   Refrain 2 – der Krake taucht auf, die Kanonen feuern im Takt
 *   Bridge    – stille Nacht, Mondspiegelung, eine Katze im Ausguck
 *   Aufbau    – „Raise the sails!“: die Segel gehen hoch, es dämmert
 *   Finale    – Sonnenaufgang, Feuerwerk, die ganze Crew tanzt
 *   Outro     – Ankunft an der Schatzinsel, Abspann, Guru Meditation
 * Jedes Bild ist eine reine Funktion der Zeit.
 */
(function () {
  "use strict";

  var M = window.AnkerMusik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
  var LW = 320, LH = 180;   // echte Amiga-Pixel
  var lo = document.createElement("canvas"); lo.width = LW; lo.height = LH;
  var g = lo.getContext("2d");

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
  var SKIES = {
    night: [[0, "#001"], [0.6, "#125"], [1, "#347"]],
    dusk: [[0, "#213"], [0.45, "#935"], [0.8, "#f73"], [1, "#fc6"]],
    storm: [[0, "#111"], [0.6, "#223"], [1, "#445"]],
    calm: [[0, "#000"], [0.7, "#012"], [1, "#124"]],
    dawn: [[0, "#325"], [0.45, "#c46"], [0.8, "#f94"], [1, "#ffb"]],
    day: [[0, "#27c"], [0.7, "#6ae"], [1, "#bdf"]]
  };
  var SEAS = {
    night: { deep: [[0, "#124"], [1, "#012"]], back: "#135", front: "#246", crest: "#68a" },
    dusk: { deep: [[0, "#a46"], [1, "#214"]], back: "#425", front: "#536", crest: "#f96" },
    storm: { deep: [[0, "#334"], [1, "#112"]], back: "#233", front: "#344", crest: "#9aa" },
    calm: { deep: [[0, "#013"], [1, "#001"]], back: "#012", front: "#013", crest: "#235" },
    dawn: { deep: [[0, "#e85"], [1, "#326"]], back: "#538", front: "#649", crest: "#fc8" },
    day: { deep: [[0, "#4ad"], [1, "#137"]], back: "#28b", front: "#39c", crest: "#eff" }
  };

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

  // ---------- Pixel-Sprites ----------
  var SPR = {
    crew: [".kk......kk.", ".kok....kok.", ".krrrrrrrrk.", "krrwrrrrwrrk", ".kooooooook.", ".kogkookkkok", ".koooppoook.", ".kowwwwwwok.",
      "..kkkkkkkk..", ".kwbwbwbwbk.", "kowbwbwbwbok", ".kwbwbwbwbk.", ".kkkkkkkkkk.", ".knnnkknnnk.", ".knnk..knnk.", ".kkk....kkk."],
    captain: ["...kkkkkk...", ".kkhhhhhhkk.", "khhhhyyhhhhk", "kkkkkkkkkkkk", ".kooooooook.", ".kkkooogkok.", ".koooppoook.", ".kowwwwwwok.",
      "..kkkkkkkk..", ".krrrrrrrrk.", "krryrrrryrrk", "korrrrrrrrok", ".kkkkyykkkk.", ".kbbbkkbbbk.", ".kbbk..kbbk.", ".kkk....kkk."],
    skull: ["w.......w", "ww.....ww", "wwwwwwwww", "wkkwwwkkw", "wwwwkwwww", ".wwwwwww.", "..w.w.w.."],
    mini: ["w...w", "wwwww", "wkwkw", ".www."],
    gullA: ["w...w", ".w.w.", "..w.."], gullB: ["..w..", ".w.w.", "w...w"],
    fish: [".bbb.b", "bkbbbb", ".bbb.b"],
    chest: ["..kkkkkkkk..", ".knnnnnnnnk.", "knnnnyynnnnk", "kkkkkkkkkkkk", "knnnnyynnnnk", "knnnnkknnnnk", "knnnnnnnnnnk", "kkkkkkkkkkkk"]
  };
  var FURS = ["#f80", "#999", "#eee", "#555", "#c63", "#fb6"];
  var BASEPAL = { k: "#000", g: "#4e4", p: "#f9a", w: "#fff", r: "#e22", b: "#36c", n: "#642", y: "#fc0", h: "#223" };
  var cache = {};
  function sprite(name, pal, flip) {
    var key = name + JSON.stringify(pal) + (flip ? "f" : "");
    if (cache[key]) return cache[key];
    var rows = SPR[name], c = document.createElement("canvas"); c.width = rows[0].length; c.height = rows.length;
    var x = c.getContext("2d");
    rows.forEach(function (row, r) { for (var i = 0; i < row.length; i++) { var ch = row[i]; if (ch === ".") continue; x.fillStyle = (pal && pal[ch]) || BASEPAL[ch] || "#f0f"; x.fillRect(flip ? row.length - 1 - i : i, r, 1, 1); } });
    return (cache[key] = c);
  }
  function catPal(fur) { return { o: fur }; }

  // ---------- Schiff (eigene Leinwand, wird spaltenweise geschert = Schaukeln ohne Unschärfe) ----------
  var SW = 172, SH = 112, WL = 96, DECK = 80;
  var shipC = document.createElement("canvas"); shipC.width = SW; shipC.height = SH;
  var sctx = shipC.getContext("2d");
  function S(x, y, w, h, c) { sctx.fillStyle = c; sctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function Sspr(img, x, y) { sctx.drawImage(img, Math.round(x), Math.round(y)); }
  var DECKCATS = [[42, 0, "trumpet"], [56, 2, "sax"], [86, 1, "trombone"], [100, 3, null], [118, 4, "trumpet"]];
  /** Instrument einer Katze (links oben x, y) */
  function instrument(ctxF, kind, x, y) {
    var Y = "#fc0", D = "#c80";
    if (kind === "trumpet") { ctxF(x + 8, y + 7, 8, 1, Y); ctxF(x + 16, y + 6, 2, 3, Y); ctxF(x + 11, y + 6, 1, 1, D); ctxF(x + 13, y + 6, 1, 1, D); }
    else if (kind === "sax") { ctxF(x + 9, y + 7, 1, 5, Y); ctxF(x + 10, y + 11, 3, 2, Y); ctxF(x + 12, y + 9, 2, 2, D); }
    else if (kind === "trombone") { ctxF(x + 8, y + 7, 13, 1, Y); ctxF(x + 12, y + 9, 9, 1, Y); ctxF(x + 20, y + 7, 1, 3, Y); ctxF(x + 21, y + 5, 2, 4, Y); }
  }
  function drawShip(o) {
    sctx.clearRect(0, 0, SW, SH);
    var t = o.t;
    // Masten und Rahen
    S(74, 8, 2, DECK - 8, "#631"); S(112, 22, 2, DECK - 22, "#631");
    S(54, 18, 44, 1, "#520"); S(96, 30, 34, 1, "#520");
    // Segel
    var s = o.sails;
    if (s > 0.08) {
      var h1 = Math.round(46 * s), h2 = Math.round(34 * s), bl = o.billow;
      for (var r = 0; r < h1; r++) { var k = r / Math.max(1, h1 - 1), b = Math.round(Math.sin(k * Math.PI) * 4 * bl); S(56 + Math.round(b * 0.4), 19 + r, 38 + b - Math.round(b * 0.4), 1, r > h1 - 4 ? "#ddb" : "#ffd"); S(56 + Math.round(b * 0.4), 19 + r, 1, 1, "#bb9"); }
      for (r = 0; r < h2; r++) { var k2 = r / Math.max(1, h2 - 1), b2 = Math.round(Math.sin(k2 * Math.PI) * 3 * bl); S(98 + Math.round(b2 * 0.4), 31 + r, 28 + b2 - Math.round(b2 * 0.4), 1, r > h2 - 3 ? "#ddb" : "#ffd"); }
      if (s > 0.6) { var sk = SPR.skull, sy0 = 19 + Math.round(h1 / 2) - 7; for (r = 0; r < sk.length; r++) for (var i = 0; i < 9; i++) if (sk[r][i] === "w") S(66 + i * 2, sy0 + r * 2, 2, 2, "#111"); }
    } else { S(55, 19, 41, 3, "#ddb"); S(97, 31, 31, 3, "#ddb"); }
    // Flagge an der Mastspitze, weht spaltenweise
    for (var c = 0; c < 14; c++) { var fo = Math.round(Math.sin(t * 7 - c * 0.7) * (c / 13) * 1.5); S(76 + c, 2 + fo, 1, 8, "#111"); }
    var mi = SPR.mini; for (r = 0; r < mi.length; r++) for (i = 0; i < 5; i++) if (mi[r][i] === "w") { var cc = 80 + i, fo2 = Math.round(Math.sin(t * 7 - (cc - 76) * 0.7) * ((cc - 76) / 13) * 1.5); S(cc, 4 + r + fo2, 1, 1, "#fff"); }
    // Ausguck
    if (o.nest) {
      Sspr(sprite("crew", catPal(FURS[2])), 69, 1 + (o.nestBob || 0));
      if (o.lantern) { S(83, 8, 2, 3, "#ff8"); S(83, 7, 2, 1, "#640"); for (var lx = -4; lx <= 6; lx++) for (var ly = -4; ly <= 5; ly++) if (((lx + ly) & 1) === 0 && lx * lx + ly * ly < 22 && !(lx >= 0 && lx < 2 && ly >= 0 && ly < 3)) S(83 + lx, 8 + ly, 1, 1, "#a82"); }
    }
    S(66, 12, 18, 5, "#741"); S(66, 12, 18, 1, "#520");
    // Katzen an Deck
    (o.cats || []).forEach(function (ct) {
      var img = sprite("crew", catPal(FURS[ct.fur])), y = DECK - 16 - ct.bob;
      Sspr(img, ct.x, y);
      if (ct.paws) { S(ct.x - 1, y + 5, 2, 3, FURS[ct.fur]); S(ct.x + 11, y + 5, 2, 3, FURS[ct.fur]); }
      if (ct.inst) instrument(S, ct.inst, ct.x, y);
    });
    // Achterkastell mit Kapitän
    var cap = o.captain;
    if (cap) {
      var cy = 64 - 16 - (cap.bob || 0);
      Sspr(sprite("captain", catPal(FURS[0])), 14, cy);
      if (cap.sword !== undefined) {   // Säbel: Winkel 0 = hoch erhoben, 1 = zugeschlagen
        var a = -1.2 + cap.sword * 2.4;
        for (var sl = 2; sl < 13; sl++) S(14 + 11 + Math.round(Math.sin(a) * sl), cy + 9 - Math.round(Math.cos(a) * sl), 1, 1, sl < 4 ? "#fc0" : "#ccf");
      }
    }
    S(10, 64, 28, DECK - 64, "#953"); S(10, 64, 28, 2, "#520"); S(10, 58, 1, 6, "#520"); S(37, 58, 1, 6, "#520"); S(10, 58, 28, 1, "#520");
    for (i = 0; i < 3; i++) S(15 + i * 8, 70, 3, 2, o.windows ? "#fe8" : "#431");
    // Rumpf
    for (var y = DECK; y < SH; y++) {
      var d = y - DECK, l = 12 + d * 0.7, rr = 142 - d * 1.5;
      var col = d < 2 ? "#520" : d === 6 ? "#fc0" : ((d >> 2) & 1 ? "#953" : "#a64");
      S(l, y, rr - l, 1, col);
    }
    for (y = DECK - 8; y < DECK; y++) S(128, y, 14 + (DECK - y) * 0.8, 1, "#a64");
    for (i = 0; i < 24; i++) S(142 + i, 72 - Math.round(i * 0.5), 1, 2, "#631");   // Bugspriet
    // Schanzkleid vor den Beinen
    S(38, 74, 92, 1, "#520"); S(38, 75, 92, DECK - 75, "#842");
    for (i = 0; i < 4; i++) {
      var px0 = 40 + i * 22; S(px0, DECK + 9, 5, 3, "#000");
      var fire = o.fire && o.fire[i];
      if (fire) { S(px0 + 1, DECK + 10, 3, 1, "#444"); if (fire > 0.5) { S(px0 - 1, DECK + 8, 7, 5, "#ff8"); S(px0 + 1, DECK + 9, 3, 3, "#fff"); } }
    }
  }
  /** Schiff auf die Pixel-Leinwand: Spalten verschoben = Schräglage ohne Unschärfe */
  function blitShip(x, y, slope) {
    x = Math.round(x); y = Math.round(y);
    for (var c = 0; c < SW; c++) g.drawImage(shipC, c, 0, 1, SH, x + c, y + Math.round((c - SW / 2) * slope), 1, SH);
  }

  // ---------- Meer ----------
  function waveY(x, t, amp, scroll, layer) {
    var u = x + scroll * (0.6 + layer * 0.4);
    return amp * (0.6 * Math.sin(u * 0.045 - t * 1.6 + layer * 2) + 0.4 * Math.sin(u * 0.11 + t * 2.3 + layer));
  }
  function waveLayer(base, amp, t, scroll, layer, col, crest) {
    for (var x = 0; x < LW; x++) { var y = Math.round(base + waveY(x, t, amp, scroll, layer)); R(x, y, 1, LH - y, col); P(x, y, crest); }
  }

  // ---------- Sterne, Mond, Sonne ----------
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
  function sun(x, y, r, horizon) {
    for (var dy = -r; dy <= r; dy++) {
      var yy = y + dy; if (yy >= horizon) break;
      var gap = dy > 0 && ((dy + 2) % 6) < Math.min(4, 1 + dy / 6);
      if (gap) continue;
      var w = Math.floor(Math.sqrt(r * r - dy * dy)); R(x - w, yy, 2 * w + 1, 1, rgb(grad([[0, "#ff8"], [0.5, "#fa4"], [1, "#f46"]], (dy + r) / (2 * r))));
    }
  }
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

  // ---------- Abschnitte ----------
  // Abspann: nur die Welt der Demo, keine Technik- oder Herstellernamen
  var CRED = ["THE MIAUS", "CUT THE ROPE", "", "CAPTAIN", "WHISKERS", "", "CREW", "ALL PAWS ON DECK", "", "NO DOGS WERE HARMED", "", "GREETINGS TO ALL CATS", "ON THE SEVEN SEAS"];
  var SCROLLER = "AHOY!  THE MIAUS ARE BACK ON THE SEVEN SEAS ...  GREETINGS TO ALL CATS WITH A HORN ...  NO DOGS ON BOARD!  ";
  var SCENES = { intro: 0, strophe1: 1, refrain1: 2, blaeser: 3, strophe2: 4, rufe: 5, refrain2: 6, bridge: 7, aufbau: 8, finale: 9, outro: 10 };
  var SKY = { intro: "night", strophe1: "night", refrain1: "night", blaeser: "night", strophe2: "dusk", rufe: "storm", refrain2: "storm", bridge: "calm", aufbau: "calm", finale: "dawn", outro: "day" };
  var AMP = { intro: 1, strophe1: 1.2, refrain1: 3, blaeser: 2, strophe2: 6, rufe: 9, refrain2: 7, bridge: 0.8, aufbau: 2.5, finale: 3.5, outro: 2 };
  var SPEED = { intro: 0, strophe1: 0, refrain1: 45, blaeser: 30, strophe2: 30, rufe: 50, refrain2: 15, bridge: 5, aufbau: 30, finale: 75, outro: 25 };
  var names = M.SECTIONS.map(function (s) { return s.name; });
  function secAt(t) { var s = M.SECTIONS[0]; M.SECTIONS.forEach(function (x) { if (t >= x.start) s = x; }); return s; }
  function prevName(n) { var i = names.indexOf(n); return i > 0 ? names[i - 1] : n; }
  function amp(t) { var s = secAt(t), k = ease((t - s.start) / 1.5); return AMP[prevName(s.name)] + (AMP[s.name] - AMP[prevName(s.name)]) * k; }
  // Fahrt: Geschwindigkeit weich zwischen den Abschnitten, Strecke vorab aufsummiert
  function speed(t) { var s = secAt(t), k = ease((t - s.start) / 2); var v = SPEED[prevName(s.name)] + (SPEED[s.name] - SPEED[prevName(s.name)]) * k; if (s.name === "outro") v *= clamp((M.DURATION - 20 - t) / 6, 0, 1); return v; }
  var DT = 0.05, SCROLL = [0];
  for (var st = DT; st <= M.DURATION + 1; st += DT) SCROLL.push(SCROLL[SCROLL.length - 1] + speed(st - DT / 2) * DT);
  function scroll(t) { var x = clamp(t, 0, M.DURATION) / DT, i = Math.floor(x); return SCROLL[i] + (SCROLL[Math.min(SCROLL.length - 1, i + 1)] - SCROLL[i]) * (x - i); }
  function kicksIn(a, b) { var r = []; M.KICKS.forEach(function (k, i) { if (k >= a && k < b) r.push([k, i]); }); return r; }

  var CUT = M.sectionStart("refrain1"), KRAKEN_A = M.sectionStart("refrain2"), KRAKEN_B = M.sectionStart("bridge");
  /** Höhe des Kraken: taucht zu Beginn von Refrain 2 auf, versinkt an dessen Ende */
  function krakenRise(t) {
    if (t >= M.sectionStart("rufe") + 5 && t < KRAKEN_A) return 0.25 * ease((t - M.sectionStart("rufe") - 5) / 4);   // erste Fangarme im Sturm
    if (t < KRAKEN_A || t >= KRAKEN_B) return 0;
    return Math.min(0.25 + 0.75 * ease((t - KRAKEN_A) / 2.5), 1 - ease((t - (KRAKEN_B - 4)) / 3.5));
  }
  /** Kanonenschüsse: jede Kick, solange der Krake ganz oben ist */
  function shots(t) {
    var a = KRAKEN_A + 2.5, b = KRAKEN_B - 4;
    return kicksIn(a, Math.min(b, t + 0.001)).filter(function (k) { return t - k[0] < 1.8; });
  }
  function sails(t) {
    var a = M.sectionStart("aufbau"), f = M.sectionStart("finale");
    if (t < CUT) return 0;
    if (t < M.sectionStart("bridge")) return ease((t - CUT) / 1.5);
    if (t < a) return 1 - ease((t - M.sectionStart("bridge")) / 3);   // in der Flaute eingeholt
    if (t < f) return ease((t - a - 0.4) / 3.5);
    if (t > M.DURATION - 24) return 1 - ease((t - (M.DURATION - 24)) / 3);
    return 1;
  }

  // ---------- Szenen ----------
  function seaScene(t, sky, A, sc, horizon, extra) {
    copper(SKIES[sky], 0, horizon);
    if (extra && extra.behind) extra.behind();
    var se = SEAS[sky];
    copper(se.deep, horizon, LH);
    waveLayer(horizon + 6, A * 0.4, t, sc * 0.5, 0, se.back, se.crest);
  }
  function crew(t, a, mode) {
    var bp = a.beatPhase, beat = M.at(t).beat;
    return DECKCATS.map(function (d, i) {
      var c = { x: d[0], fur: d[1], inst: d[2], bob: 0, paws: false };
      if (mode === "idle") c.bob = Math.round(Math.max(0, Math.sin(t * 1.5 + i)) * 1);
      if (mode === "play") c.bob = (i + beat) % 2 === 0 ? Math.round(Math.sin(bp * Math.PI) * 2) : 0;
      if (mode === "dance") { c.bob = Math.round(Math.abs(Math.sin((bp + i * 0.25) * Math.PI)) * 4); c.paws = !c.inst && (beat % 2 === 0); }
      return c;
    });
  }
  function shipAt(t, x, base, A, sc, o) {
    var cx = x + SW / 2, w0 = waveY(cx - 30, t, A, sc, 1), w1 = waveY(cx + 30, t, A, sc, 1), wc = waveY(cx, t, A, sc, 1);
    var slope = clamp((w1 - w0) / 60, -0.35, 0.35) * (o.rock || 1);
    o.t = t; drawShip(o); blitShip(x, base + wc - WL + 2, slope);
    return slope;
  }

  var current = { section: "intro", scene: 0, lyric: "", sails: 0, cut: false, kraken: 0, shots: 0, flash: 0, slope: 0, guru: false, credits: false, scroll: 0, fireworks: 0, fish: 0 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)

  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], T = t - M.sectionStart(sec), A = amp(t), sc = scroll(t);
    var st = { section: sec, scene: scene, lyric: "", sails: sails(t), cut: t >= CUT, kraken: krakenRise(t), shots: 0, flash: 0, slope: 0, guru: false, credits: false, scroll: sc, fireworks: 0, fish: 0, logo: false };
    var horizon = 112, base = 132;
    var fade = Math.min(ease(t / 0.8), 1);
    if (!dry) R(0, 0, LW, LH, "#000");

    if (scene === 0) {   // ---- Intro: Titelbild ----
      st.logo = true;
      if (!dry) {
        starfield(t, 140, 0.25);
        for (var i = 0; i < 4; i++) copperBar(Math.round(118 + Math.sin(t * 1.8 + i * 0.8) * 26), ["#f40", "#fc0", "#0cf", "#c3f"][i], 9);
        // große Piratenflagge, weht spaltenweise
        var fx = 124, fy = 10;
        for (var c = 0; c < 72; c++) { var off = Math.round(Math.sin(t * 5 - c * 0.15) * (c / 72) * 4); R(fx + c, fy + off, 1, 42, "#111"); }
        var sk = SPR.skull;
        for (var r = 0; r < sk.length; r++) for (var k = 0; k < 9; k++) if (sk[r][k] !== ".") { var xx = fx + 18 + k * 4; for (var dx = 0; dx < 4; dx++) { var o2 = Math.round(Math.sin(t * 5 - (xx + dx - fx) * 0.15) * ((xx + dx - fx) / 72) * 4); R(xx + dx, fy + 6 + r * 4 + o2, 1, 4, sk[r][k] === "w" ? "#fff" : "#111"); } }
        R(fx - 2, fy - 2, 2, 80, "#863");
        logo(t, 58, a.beatPhase);
        if (t > 4.2) textC("CUT THE ROPE", 92, function (r) { return FIRE[r * 2]; }, 2, "#000");
        var typed = "A MIAUS PRODUCTION ON THE SEVEN SEAS".slice(0, Math.max(0, Math.floor((t - 6) * 14)));
        if (typed) textC(typed, 112, "#9bf", 1, "#013");
      }
    } else if (scene === 1 || scene === 2) {   // ---- Hafen, dann Auslaufen ----
      var hx = -sc;   // Hafen wandert beim Auslaufen nach links aus dem Bild
      if (!dry) {
        copper(SKIES.night, 0, horizon); stars(t, horizon - 10, 70); moon(262, 28);
        // Stadt am Horizont
        for (i = 0; i < 14; i++) {
          var bx = Math.round(hx * 0.3 + 150 + i * 13), bh = 10 + Math.floor(hash(i + 7) * 14);
          if (bx > -14 && bx < LW) { R(bx, horizon - bh, 12, bh, "#113"); for (var wi = 0; wi < 4; wi++) if (hash(i * 9 + wi) > 0.45) R(bx + 2 + (wi % 2) * 6, horizon - bh + 3 + Math.floor(wi / 2) * 5, 2, 2, hash(i * 9 + wi + Math.floor(t * 0.5)) > 0.15 ? "#fd6" : "#431"); }
        }
        // Leuchtturm mit Lichtkegel (gerastert wie auf dem Amiga)
        var lx = Math.round(hx * 0.6 + 52);
        if (lx > -40) {
          var beam = Math.cos(t * 1.4), side = beam >= 0 ? 1 : -1, len = Math.abs(beam) * 150;
          for (var bxx = 0; bxx < len; bxx++) { var hw = Math.round(1 + bxx * 0.12); for (var by = -hw; by <= hw; by++) if (((bxx + by) & 1) === 0) P(lx + side * (bxx + 6), 30 + by, "#ffa"); }
          R(lx - 5, 34, 10, horizon - 34, "#eee"); for (i = 0; i < 4; i++) R(lx - 5, 40 + i * 16, 10, 7, "#d22");
          R(lx - 7, 33, 14, 2, "#222"); R(lx - 4, 25, 8, 8, "#ff8"); R(lx - 5, 22, 10, 3, "#222"); R(lx - 1, 19, 2, 3, "#222");
          R(lx - 14, horizon - 6, 28, 8, "#334");
          // der Wärter schläft: Zzz steigen auf
          for (i = 0; i < 3; i++) { var zt = (t * 0.6 + i / 3) % 1; text("Z", lx + 8 + zt * 14, 36 - zt * 22, zt < 0.6 ? "#cdf" : "#68a", 1); }
        }
        R(0, horizon, LW, LH - horizon, "#012"); copper(SEAS.night.deep, horizon, LH);
        waveLayer(horizon + 6, A * 0.4, t, sc * 0.5, 0, SEAS.night.back, SEAS.night.crest);
        // Steg mit Poller
        var px = Math.round(hx + 0);
        if (px > -120) { for (i = 0; i < 6; i++) R(px + 6 + i * 18, 122, 3, 30, "#321"); R(px, 118, 112, 4, "#753"); R(px, 122, 112, 1, "#421"); R(px + 98, 112, 6, 6, "#222"); R(px + 97, 111, 8, 2, "#444"); }
      }
      // Schiff
      var shipX = 118, cap = { bob: 0 };
      if (t > CUT - 1.6 && t < CUT + 0.6) cap.sword = t < CUT - 0.1 ? 0 : ease((t - CUT + 0.1) / 0.25);
      if (t > CUT + 0.6 && t < CUT + 3) cap.sword = 0;   // Säbel hoch: los geht's
      var mode = scene === 1 ? "idle" : "dance";
      if (!dry) {
        st.slope = shipAt(t, shipX, base, A, sc, { sails: st.sails, billow: 1, cats: crew(t, a, mode), captain: cap, windows: true, rock: 1 });
        // Tau vom Poller zum Heck
        var bxp = Math.round(hx + 101), byp = 113, ex = shipX + 14, ey = base - WL + 2 + 66 + Math.round(waveY(shipX + SW / 2, t, A, sc, 1));
        if (t < CUT) { for (i = 0; i <= 20; i++) { var kk = i / 20; P(bxp + (ex - bxp) * kk, byp + (ey - byp) * kk + Math.sin(kk * Math.PI) * 6, "#cb8"); } }
        else {
          var dt = t - CUT, sag = Math.min(1, dt * 3);
          for (i = 0; i <= 10; i++) { kk = i / 10; P(bxp + (ex - bxp) * 0.5 * kk * (1 - sag * 0.8), byp + kk * (10 + sag * 14), "#cb8"); }
          for (i = 0; i <= 6; i++) { kk = i / 6; P(ex - kk * 3, ey + kk * (4 + sag * 8), "#cb8"); }
        }
        waveLayer(base + 4, A, t, sc, 2, SEAS.night.front, SEAS.night.crest);
      }
    } else if (scene === 3) {   // ---- Bläser: klassischer Demo-Screen ----
      if (!dry) {
        var HZ = 100;
        for (i = 0; i < HZ; i++) R(0, i, LW, 1, rgb(grad([[0, "#000"], [1, "#204"]], i / HZ)));
        for (i = 0; i < 5; i++) copperBar(Math.round(48 + Math.sin(t * 2.2 + i * 0.55) * 40), ["#f22", "#f90", "#ff2", "#2f6", "#29f"][i], 7);
        // Schachbrett-Meer
        var img = g.createImageData(LW, LH - HZ), dd = img.data, sway = Math.sin(t * 0.9) * 3;
        for (var y = 0; y < LH - HZ; y++) {
          var z = 30 / (y + 2), fog = clamp(y / 40, 0, 1);
          var c0 = mix([0, 17, 51], [17, 68, 136], fog).map(q), c1 = mix([34, 51, 85], [170, 221, 255], fog).map(q);
          for (var x = 0; x < LW; x++) {
            var u = (x - 160) * z * 0.04 + sway, v = z + t * 3, ch = ((Math.floor(u) + Math.floor(v)) & 1) ? c1 : c0, o = (y * LW + x) * 4;
            dd[o] = ch[0]; dd[o + 1] = ch[1]; dd[o + 2] = ch[2]; dd[o + 3] = 255;
          }
        }
        g.putImageData(img, 0, HZ);
        // Bobs: drei Katzen mit Instrumenten, mit Spur
        for (var bi = 0; bi < 3; bi++) for (var tr = 4; tr >= 0; tr--) {
          var tt = t - tr * 0.07, bxb = 154 + Math.sin(tt * 1.3 + bi * 2.1) * 120, byb = 60 + Math.sin(tt * 2.3 + bi * 1.3) * 34;
          g.drawImage(sprite("crew", catPal(FURS[[0, 2, 4][bi]])), Math.round(bxb), Math.round(byb));
          instrument(R, ["trumpet", "sax", "trombone"][bi], Math.round(bxb), Math.round(byb));
        }
        // Sinus-Scroller
        var msg = SCROLLER, sx0 = LW - T * 95;
        for (i = 0; i < msg.length; i++) {
          var gx = sx0 + i * 12; if (gx < -12 || gx > LW) continue;
          text(msg[i], gx, 0, function (r) { return FIRE[r * 2]; }, 2, "#000", function (gx2) { return 136 + Math.round(Math.sin(gx2 * 0.035 + t * 4) * 12); });
        }
      }
    } else if (scene === 4 || scene === 5 || scene === 6) {   // ---- offene See: Abendrot, Sturm, Krake ----
      var sky = scene === 4 ? "dusk" : "storm", kick = a.kick, light = 0, shipX2 = scene === 6 ? 40 : 96;
      if (scene === 6) shipX2 = 96 - 56 * ease(T / 2);
      if (scene === 5) { var lk = kicksIn(M.sectionStart("rufe"), t + 0.001).filter(function (k) { return t - k[0] < 0.14; }); if (lk.length) light = 1; }
      if (scene === 6 && a.kick > 0.5 && st.kraken > 0.9) light = 0.5;
      st.flash = light;
      var fish = scene === 4 ? M.notes(Math.max(M.sectionStart("strophe2"), t - 1.1), t).filter(function (n) { return n[2] > 0.35; }) : [];
      st.fish = fish.length;
      st.shots = scene === 6 ? shots(t).length : 0;
      if (!dry) {
        var skyStops = light ? [[0, "#446"], [0.5, "#99c"], [1, "#ccf"]] : SKIES[sky];
        copper(skyStops, 0, horizon);
        if (scene === 4) { sun(250, horizon - 4, 26, horizon); for (i = 0; i < 4; i++) { var gt = (t * 0.07 + i * 0.27) % 1; g.drawImage(sprite(Math.sin(t * 8 + i) > 0 ? "gullA" : "gullB", { w: "#312" }), Math.round(LW - gt * 360), 20 + i * 9 + Math.round(Math.sin(t + i) * 3)); } }
        if (scene !== 4) { for (i = 0; i < 6; i++) { var cx = ((i * 70 - sc * 0.15) % 420 + 420) % 420 - 50; disc(Math.round(cx), 16 + (i % 3) * 8, 16, light ? "#bbd" : "#223"); disc(Math.round(cx + 14), 20 + (i % 3) * 8, 12, light ? "#aac" : "#112"); } }
        if (light && scene === 5) {   // Blitz
          var lkI = kicksIn(M.sectionStart("rufe"), t + 0.001).pop()[1], lxp = 30 + hash(lkI) * 260, lyp = 0;
          while (lyp < horizon) { var nx = lxp + (hash(lkI + lyp) - 0.5) * 14, ny = lyp + 6; for (var s2 = 0; s2 < 6; s2++) { R(lxp + (nx - lxp) * s2 / 6, lyp + s2, 2, 1, "#fff"); P(lxp + (nx - lxp) * s2 / 6 - 1, lyp + s2, "#aaf"); } lxp = nx; lyp = ny; }
        }
        var se = SEAS[sky];
        copper(se.deep, horizon, LH);
        waveLayer(horizon + 6, A * 0.4, t, sc * 0.5, 0, se.back, se.crest);
        // Fische springen zu Melodietönen
        fish.forEach(function (n) { var age = t - n[0], fx2 = 20 + hash(n[3]) * 280, dir = hash(n[3] + 1) > 0.5 ? 1 : -1, fyy = horizon + 14 - Math.sin(age / 1.1 * Math.PI) * 26; g.drawImage(sprite("fish", { b: "#cde" }, dir < 0), Math.round(fx2 + dir * age * 30), Math.round(fyy)); });
        // Krake hinter dem Schiff
        var kr = st.kraken;
        if (kr > 0) {
          var hit = shots(t).some(function (s) { return t - s[0] > 0.4 && t - s[0] < 0.5; }), kc = hit ? "#fff" : "#a3c", kcy = base + 46 - kr * 76;
          for (var tn = 0; tn < 5; tn++) {
            var tbx = [190, 214, 288, 306, 240][tn], reach = [-1.2, -0.6, 0.3, 0.8, -0.2][tn], ph = tn * 1.7;
            for (var sg = 0; sg < 16; sg++) {
              var s3 = sg / 15, len2 = 80 * kr, sxp = tbx + Math.sin(t * 2.6 + ph + s3 * 3.2) * 10 * s3 + reach * s3 * 40, syp = base + 10 - s3 * len2;
              disc(Math.round(sxp), Math.round(syp), Math.round(6 * (1 - s3) + 1), kc);
              if (sg % 2 === 0 && sg < 13) P(sxp - 2, syp, "#f9c");
            }
          }
          disc(252, Math.round(kcy), 30, kc); disc(252, Math.round(kcy) + 12, 22, hit ? "#fff" : "#827");
          for (i = 0; i < 5; i++) disc(232 + i * 10, Math.round(kcy) - 18 + (i % 2) * 6, 2, "#d6e");
          disc(240, Math.round(kcy) - 2, 6, "#fff"); disc(264, Math.round(kcy) - 2, 6, "#fff");
          disc(237, Math.round(kcy) - 1, 3, "#000"); disc(261, Math.round(kcy) - 1, 3, "#000");
          for (i = 0; i < 8; i++) { P(234 + i, Math.round(kcy) - 10 + Math.floor(i / 2), "#000"); P(270 - i, Math.round(kcy) - 10 + Math.floor(i / 2), "#000"); }
        }
        // Schiff
        var fire = [0, 0, 0, 0];
        shots(t).forEach(function (s) { var age = t - s[0]; if (age < 0.12) fire[s[1] % 4] = 1; else if (age < 0.5) fire[s[1] % 4] = Math.max(fire[s[1] % 4], 0.3); });
        st.slope = shipAt(t, shipX2, base, A, sc, { sails: st.sails, billow: scene === 4 ? 1 : 1.6, cats: crew(t, a, scene === 6 ? "dance" : "play"), captain: { bob: scene === 5 ? Math.round(kick * 2) : 0 }, windows: true, fire: fire, rock: scene === 5 ? 1.4 : 1 });
        // Kanonenkugeln und Treffer
        shots(t).forEach(function (s) {
          var age = t - s[0], port = s[1] % 4, sx = shipX2 + 42 + port * 22, sy = base - WL + 2 + DECK + 10, tx = 240 + hash(s[1]) * 24, ty = base + 46 - st.kraken * 76 + (hash(s[1] + 3) - 0.5) * 20;
          if (age < 0.45) { var k3 = age / 0.45; R(sx + (tx - sx) * k3, sy + (ty - sy) * k3 - Math.sin(k3 * Math.PI) * 22, 2, 2, "#111"); }
          else burst(tx, ty, age - 0.45, s[1] * 13, 22, 40, EXPLO, 20);
          if (age < 0.6) for (var pf = 0; pf < 6; pf++) { var pa = age * 2; P(sx + 2 + hash(s[1] + pf) * 8 * pa * 4, sy - pa * 10 - hash(s[1] + pf + 9) * 6, pa < 0.5 ? "#ccc" : "#777"); }
        });
        waveLayer(base + 4, A, t, sc, 2, se.front, se.crest);
        // Regen
        if (scene !== 4) for (i = 0; i < 140; i++) { var rx = ((hash(i) * 400 - t * 120 - sc * 0.4) % 400 + 400) % 400 - 40, ry = (hash(i + 33) * 200 + t * 260) % 200 - 10; P(rx, ry, "#8ad"); P(rx - 1, ry + 1, "#68a"); P(rx - 2, ry + 2, "#468"); }
      }
    } else if (scene === 7 || scene === 8) {   // ---- Bridge: stille Nacht; Aufbau: Segel hoch, Dämmerung ----
      var dawnK = scene === 8 ? ease(T / (M.sectionStart("finale") - M.sectionStart("aufbau"))) : 0;
      if (!dry) {
        for (y = 0; y < horizon; y++) R(0, y, LW, 1, rgb(mix(grad(SKIES.calm, y / horizon), grad(SKIES.dawn, y / horizon), dawnK)));
        stars(t, horizon - 4, Math.round(110 * (1 - dawnK)));
        if (scene === 7) {
          moon(70, 30);
          var shoot = (T % 9) / 9; if (T % 9 < 1.2) for (i = 0; i < 8; i++) P(300 - shoot * 9 * 120 - i, 12 + shoot * 9 * 30 - i * 0.25, i < 2 ? "#fff" : "#88a");
        }
        if (scene === 8) for (i = 0; i < 4; i++) copperBar(Math.round(LH - (T * 60 + i * 22) % 200), ["#f60", "#fc2", "#f3a", "#fff"][i], 7);
        copper([[0, hex3(mix([0, 17, 51], [204, 102, 85], dawnK))], [1, "#001"]], horizon, LH);
        // Mondspiegelung
        if (scene === 7) for (y = horizon + 2; y < LH; y += 2) { var ww = Math.round(4 + (y - horizon) * 0.3 + Math.sin(t * 2 + y * 0.7) * 3), wx = 70 + Math.round(Math.sin(t * 1.3 + y * 0.4) * 3); R(wx - ww, y, ww * 2, 1, (y >> 1) % 3 === 0 ? "#ffd" : "#aa8"); }
        // Möwen ziehen davon („the gulls forget our names“)
        var ly = M.LYRICS[14];
        if (scene === 7 && t > ly[0] - 1) for (i = 0; i < 5; i++) { var gk = (t - ly[0] + 1 - i * 0.4) * 22; if (gk < 0) continue; g.drawImage(sprite(Math.sin(t * 9 + i) > 0 ? "gullA" : "gullB", { w: "#ddd" }), Math.round(150 + gk * 1.4 + i * 6), Math.round(70 - gk * 0.5 - i * 4)); }
      }
      var nestOn = scene === 7;
      if (!dry) {
        st.slope = shipAt(t, 110, base, A, sc, { sails: st.sails, billow: scene === 8 ? 1.4 : 0.3, cats: crew(t, a, scene === 8 ? "dance" : "idle"), captain: { bob: 0, sword: scene === 8 ? 0 : undefined }, windows: true, nest: nestOn, lantern: nestOn, nestBob: 0, rock: scene === 8 ? 1 : 0.5 });
        waveLayer(base + 4, A, t, sc, 2, scene === 8 ? rgb(mix([17, 34, 68], [102, 68, 136], dawnK)) : "#013", scene === 8 ? "#fc8" : "#235");
        if (scene === 8) { var shake = Math.round((hash(Math.floor(t * 30)) - 0.5) * 2 * dawnK * 2); if (shake) g.drawImage(lo, shake, 0); }
      }
    } else if (scene === 9) {   // ---- Finale: Sonnenaufgang, Feuerwerk ----
      var fw = kicksIn(M.sectionStart("finale"), t + 0.001).filter(function (k, i) { return i % 2 === 0 && t - k[0] < 1.8; });
      st.fireworks = fw.length;
      if (!dry) {
        copper(SKIES.dawn, 0, horizon);
        sun(160, horizon - 2, 40, horizon);
        fw.forEach(function (k) {
          var age = t - k[0], fx3 = 30 + hash(k[1]) * 260, peak = 20 + hash(k[1] + 1) * 40;
          if (age < 0.45) { var yy2 = horizon - (horizon - peak) * (age / 0.45); P(fx3, yy2, "#fff"); P(fx3, yy2 + 1, "#fa4"); }
          else burst(fx3, peak, age - 0.45, k[1] * 7, 44, 52, FIREWORK[k[1] % 4], 14, true);
        });
        copper(SEAS.dawn.deep, horizon, LH);
        for (y = horizon + 1; y < LH; y += 3) { var w2 = Math.round(30 - (y - horizon) * 0.2 + Math.sin(t * 3 + y) * 4); if (w2 > 0) R(160 - w2, y, w2 * 2, 1, "#fd8"); }
        waveLayer(horizon + 6, A * 0.4, t, sc * 0.5, 0, SEAS.dawn.back, SEAS.dawn.crest);
        st.slope = shipAt(t, 70, base, A, sc, { sails: st.sails, billow: 1.6, cats: crew(t, a, "dance"), captain: { bob: Math.round(Math.abs(Math.sin(a.beatPhase * Math.PI)) * 3), sword: 0 }, windows: true });
        waveLayer(base + 4, A, t, sc, 2, SEAS.dawn.front, SEAS.dawn.crest);
        // Goldmünzen sprühen auf jeder Kick
        kicksIn(t - 1.2, t + 0.001).forEach(function (k) { burst(150, base - 50, t - k[0], k[1] * 3, 10, 50, ["#ff8", "#fc0", "#fa0", "#c80", "#a60"], 60); });
      }
    } else {   // ---- Outro: Schatzinsel, Abspann, Guru Meditation ----
      var arrive = ease(T / 10), end = M.DURATION, stop = M.sectionStart("outro") + 18.6;
      var islX = Math.round(LW + 70 - arrive * 140);
      st.credits = t < stop; st.guru = t > end - 4;
      if (!dry) {
        if (t < stop + 0.6) {
          copper(SKIES.day, 0, horizon);
          for (i = 0; i < 3; i++) { var cxx = ((i * 130 - sc * 0.1) % 400 + 400) % 400 - 40; disc(Math.round(cxx), 22 + i * 7, 9, "#fff"); disc(Math.round(cxx + 10), 24 + i * 7, 7, "#fff"); disc(Math.round(cxx - 9), 25 + i * 7, 6, "#eef"); }
          copper(SEAS.day.deep, horizon, LH);
          waveLayer(horizon + 6, A * 0.4, t, sc * 0.5, 0, SEAS.day.back, SEAS.day.crest);
          // Insel mit Palme und Schatztruhe
          disc(islX, base + 34, 58, "#eb7", base + 10); disc(islX - 10, base + 34, 50, "#fd9", base + 10);
          for (i = 0; i < 30; i++) R(islX + 14 + Math.round(Math.sin(i * 0.08) * 6 + i * 0.25), base - 18 - i, 3, 1, i % 4 === 0 ? "#641" : "#852");
          var top = [islX + 22, base - 49];
          for (var lf = 0; lf < 6; lf++) { var la = lf / 6 * 6.283 + Math.sin(t * 2) * 0.1; for (var lsg = 0; lsg < 14; lsg++) R(top[0] + Math.cos(la) * lsg, top[1] + Math.sin(la) * lsg * 0.5 + lsg * lsg * 0.04, 2, 1, lsg % 3 ? "#3a3" : "#272"); }
          var chX = islX - 20, chY = base - 30;
          g.drawImage(sprite("chest"), chX, chY);
          if (T > 9) { R(chX + 2, chY - 3, 8, 3, "#642"); kicksIn(M.sectionStart("outro") + 9, t + 0.001).forEach(function (k) { burst(chX + 6, chY - 2, t - k[0], k[1] * 5, 8, 34, ["#ff8", "#fc0", "#fa0", "#c80"], 55); }); }
          st.slope = shipAt(t, 30 - arrive * 10, base, A, sc, { sails: st.sails, billow: 1, cats: crew(t, a, "play"), captain: { bob: 0 }, windows: true });
          waveLayer(base + 4, A, t, sc, 2, SEAS.day.front, SEAS.day.crest);
          // Abspann

          var cy0 = 100 - (T - 1) * 13;
          CRED.forEach(function (line, li) { var yy3 = Math.round(cy0 + li * 11); if (line && yy3 > -8 && yy3 < 100) textC(line, yy3, li < 2 ? function (r) { return CHROME[r * 3]; } : "#fff", 1, "#013"); });
          // harte Schläge zum Schluss: Standbild-Blitz
          kicksIn(M.sectionStart("outro") + 14.5, t + 0.001).forEach(function (k) { if (t - k[0] < 0.08 && t - k[0] >= 0) { R(0, 0, LW, LH, "#fff"); st.flash = 1; } });
        } else {
          starfield(t, 60, 0.05);
          var tk = clamp((t - stop - 1) / 1, 0, 1);
          if (tk > 0) textC("THE END", 60, function (r) { return CHROME[r * 3]; }, 3, "#000");
          if (st.guru) {
            var on = Math.floor((t - end + 4) / 0.8) % 2 === 0;
            R(0, 0, LW, 44, "#000"); R(4, 4, LW - 8, 36, on ? "#f00" : "#000"); R(7, 7, LW - 14, 30, "#000");
            textC("SOFTWARE FAILURE. A CAT WENT OVERBOARD.", 12, "#f00"); textC("GURU MEDITATION #00000CAT.0000ROPE", 25, "#f00");
          }
        }
      }
    }

    // ---- Liedzeile unten, wie ein Untertitel auf dem Amiga ----
    var ly2 = M.lyric(t);
    if (ly2) {
      st.lyric = ly2.text;
      if (!dry) {
        var words = ly2.text.toUpperCase().split(" "), lines = [""];
        words.forEach(function (w) { var cand = lines[lines.length - 1] ? lines[lines.length - 1] + " " + w : w; if (textW(cand) > LW - 16 && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = cand; });
        var shown = Math.floor(clamp(ly2.p / 0.35, 0, 1) * ly2.text.length), used = 0;
        var col = /CUT THE ROPE|RAISE THE SAILS/i.test(ly2.text) ? function (r) { return FIRE[r * 2]; } : sec === "bridge" ? "#adf" : "#fff";
        var by0 = LH - 4 - lines.length * 10;
        R(0, by0 - 3, LW, LH - by0 + 3, "#012"); R(0, by0 - 4, LW, 1, "#48c");
        lines.forEach(function (ln, li) { var part = ln.slice(0, Math.max(0, shown - used)); used += ln.length + 1; if (part) text(part, Math.round((LW - textW(ln)) / 2), by0 + li * 10, col, 1, "#000"); });
      }
    }

    // ---- Ausgabe: scharf vergrößert, Bildröhren-Zeilen, Blende ----
    if (!dry) {
      var shakeX = 0, shakeY = 0;
      if (a.hard && a.kick > 0.4 && scene !== 3) { shakeX = Math.round((hash(t * 31) - 0.5) * 2 * a.kick) * 4; shakeY = Math.round((hash(t * 17) - 0.5) * 2 * a.kick) * 4; }
      octx.imageSmoothingEnabled = false;
      octx.fillStyle = "#000"; octx.fillRect(0, 0, W, H);
      octx.drawImage(lo, 0, 0, LW, LH, shakeX, shakeY, W, H);
      octx.drawImage(SCAN, 0, 0);
      var endFade = scene === 10 && t > M.sectionStart("outro") + 18.6 ? 1 : 1;
      var f2 = Math.min(fade, endFade);
      if (scene === 10 && t > M.sectionStart("outro") + 18.6 && t < M.sectionStart("outro") + 19.4) f2 = 0;   // kurzer Schnitt ins Schwarz
      if (f2 < 1) { octx.fillStyle = "rgba(0,0,0," + (1 - f2).toFixed(3) + ")"; octx.fillRect(0, 0, W, H); }
    }
    current = st;
    return sec;
  }
  // Bildröhren-Zeilen: jede vierte Ausgabezeile etwas dunkler
  var SCAN = document.createElement("canvas"); SCAN.width = W; SCAN.height = H;
  (function () { var c = SCAN.getContext("2d"); c.fillStyle = "rgba(0,0,0,0.22)"; for (var y = 3; y < H; y += 4) c.fillRect(0, y, W, 1); })();

  // ---------- Ablauf ----------
  var running = false, withSound = false, clock = 0, last = null, offset = 0, frames = 0, startEl = document.getElementById("start");
  function songTime() { var t = withSound ? M.time() : null; return t === null ? clock - offset : t; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) { last = now; return; }
    clock += last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
    var t = songTime();
    if (t > M.DURATION + 0.3) { running = false; if (M.playing) M.stop(); if (startEl) startEl.hidden = false; var p = document.getElementById("play"); if (p) p.textContent = "▶ NOCHMAL"; return; }
    renderAt(t); frames++;
    showPart();
  }
  var PARTS = { intro: "Titel", strophe1: "Hafen", refrain1: "Leinen los", blaeser: "Bläser", strophe2: "Abendrot", rufe: "Sturm", refrain2: "Krake", bridge: "Flaute", aufbau: "Segel hoch", finale: "Sonnenaufgang", outro: "Schatzinsel" };
  function showPart() { var part = document.getElementById("part"); if (part) part.textContent = PARTS[current.section] || ""; }
  function begin(sound) { withSound = sound; if (M.playing) M.stop(); if (sound) M.start(); offset = clock; running = true; if (startEl) startEl.hidden = true; showPart(); }
  if (startEl) {
    ["pointerdown", "touchend"].forEach(function (type) { document.getElementById("play").addEventListener(type, function () { if (window.Musik) Musik.unlock(); }); });
    document.getElementById("play").addEventListener("click", function () { begin(true); });
    document.getElementById("play-silent").addEventListener("click", function () { begin(false); });
    document.getElementById("btn-full").addEventListener("click", function () {
      var el = document.getElementById("screen"), req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (document.fullscreenElement || document.webkitFullscreenElement) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else if (req) { try { var r = req.call(el); if (r && r.catch) r.catch(function () {}); } catch (e) { /* kein Vollbild */ } }
    });
  }
  renderAt(M.sectionStart("refrain2") + 6);
  requestAnimationFrame(frame);

  window.anker = {
    renderAt: renderAt, get dry() { return dry; }, set dry(v) { dry = !!v; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    get lores() { return lo; }, glyphs: GLYPHS, credits: CRED, scroller: SCROLLER, sprites: SPR,
    setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
  };
})();
