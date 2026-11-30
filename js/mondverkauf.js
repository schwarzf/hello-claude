/**
 * Der Mann, der den Mond verkaufen wollte – Test (20 s), inspiriert vom
 * „Meme Story“-Stil (B6) des Skills „stickman-video-director“ (MIT), aber mit
 * eigenen, per Code gemalten Figuren: gemalte Flächen mit weichem Licht und
 * Pinsel-Textur, Tuschelinien mit wechselnder Stärke, Arme und Beine als je ein
 * durchgehender Strich mit festen Gliedlängen (Zwei-Knochen-IK), übertriebene
 * Meme-Gesichter, eine zusammenhängende Kulisse mit seitlicher Kamera und
 * Reaktions-Großaufnahmen, einzeilige Untertitel nach Sinnabschnitten.
 *
 * Die Sprecherspur (Piper „Thorsten“) gibt das Timing vor; jedes Bild ist eine
 * reine Funktion der Zeit (renderAt).
 */
(function () {
  "use strict";

  var A = window.MondMusik, T = window.Toon;
  var canvas = document.getElementById("demo");
  if (!canvas || !A || !T) return;
  var ctx = canvas.getContext("2d", { willReadFrequently: true });
  var W = 640, H = 360, INK = "#2a1d18", CAP = '"Archivo Black", "Arial Black", sans-serif';
  var lerp = T.lerp, clamp = T.clamp, hash = T.hash, ease = T.EASE.inOut, noise = T.noise;

  // Untertitel: Sinnabschnitte innerhalb der gesprochenen Sätze [Satz, von, bis, Text]
  var CAPTIONS = [[0, 0, 0.5, "1969 landeten Menschen"], [0, 0.5, 1, "zum ersten Mal auf dem Mond."], [1, 0, 0.48, "Kurt Pfiffig fand: Nett."], [1, 0.48, 1, "Aber was bringt's?"],
    [2, 0, 0.55, "Also verkaufte er ihn."], [2, 0.55, 1, "Stück für Stück."], [3, 0, 1, "Seine ersten Kunden: drei Katzen."], [4, 0, 0.5, "Sie hatten nur eine Frage:"], [4, 0.5, 1, "Gibt es dort Mäuse?"],
    [5, 0, 1, "Kurt lächelte."], [6, 0, 1, "„Riesige.“"]];

  // ---------- Malwerkzeug ----------

  var tex = (function () { var c = document.createElement("canvas"); c.width = c.height = 192; var g = c.getContext("2d"); for (var i = 0; i < 900; i++) { g.fillStyle = "rgba(" + (hash(i) > 0.5 ? "255,255,255" : "0,0,0") + "," + (0.03 + hash(i, 2) * 0.05) + ")"; g.beginPath(); g.ellipse(hash(i, 3) * 192, hash(i, 4) * 192, 2 + hash(i, 5) * 10, 1 + hash(i, 6) * 4, hash(i, 7) * 3, 0, 7); g.fill(); } return ctx.createPattern(c, "repeat"); })();
  function smoothPath(pts, closed) {
    var n = pts.length; ctx.beginPath();
    if (!closed) { ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < n - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); ctx.lineTo(pts[n - 1][0], pts[n - 1][1]); return; }
    ctx.moveTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2);
    for (var j = 1; j <= n; j++) { var p = pts[j % n], q = pts[(j + 1) % n]; ctx.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
    ctx.closePath();
  }
  /** Tuschestrich mit wechselnder Stärke (dünn an den Enden, etwas wackelig) */
  function ink(pts, w, color, seed, taper) {
    var n = pts.length, L = [], R = [];
    for (var i = 0; i < n; i++) {
      var a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = i / (n - 1);
      var ww = w * (0.75 + 0.35 * noise(i * 0.9 + (seed || 0))) * (taper === false ? 1 : Math.min(1, 0.35 + Math.sin(k * Math.PI) * 1.1));
      L.push([pts[i][0] - dy / l * ww / 2, pts[i][1] + dx / l * ww / 2]); R.push([pts[i][0] + dy / l * ww / 2, pts[i][1] - dx / l * ww / 2]);
    }
    smoothPath(L.concat(R.reverse()), true); ctx.fillStyle = color || INK; ctx.fill();
  }
  function closedInk(pts, w, seed) { ink(pts.concat([pts[0], pts[1]]), w, INK, seed, false); }
  /** gemalte Fläche: Grundfarbe, weiches Licht von oben links, dunklere Unterkante, Pinsel-Textur, Tuschekontur */
  function paint(pts, base, o) {
    o = o || {};
    var xs = pts.map(function (p) { return p[0]; }), ys = pts.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var shape = function () { if (o.sharp) { ctx.beginPath(); pts.forEach(function (p, i) { ctx[i ? "lineTo" : "moveTo"](p[0], p[1]); }); ctx.closePath(); } else smoothPath(pts, true); };
    ctx.save(); shape(); ctx.fillStyle = base; ctx.fill(); ctx.clip();
    var g = ctx.createLinearGradient(x0, y0, x1 * 0.4 + x0 * 0.6, y1);
    g.addColorStop(0, "rgba(255,245,220," + (o.light === undefined ? 0.28 : o.light) + ")"); g.addColorStop(0.55, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(30,10,40," + (o.shade === undefined ? 0.35 : o.shade) + ")");
    ctx.fillStyle = g; ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
    ctx.fillStyle = tex; ctx.fillRect(x0 - 2, y0 - 2, x1 - x0 + 4, y1 - y0 + 4);
    ctx.restore();
    if (o.ink === false) return;
    if (o.sharp) { shape(); ctx.lineJoin = "round"; ctx.lineWidth = o.inkW || 2.2; ctx.strokeStyle = INK; ctx.stroke(); }   // gerade Kanten: Kontur als Strich
    else closedInk(pts, o.inkW || 2.2, o.seed);
  }
  function ellipsePts(cx, cy, rx, ry, n, rot) { var p = []; for (var i = 0; i < (n || 14); i++) { var a = i / (n || 14) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry, r = rot || 0; p.push([cx + x * Math.cos(r) - y * Math.sin(r), cy + x * Math.sin(r) + y * Math.cos(r)]); } return p; }
  function text(str, x, y, size, color, font, align, rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.font = size + "px " + (font || CAP); ctx.textAlign = align || "center"; ctx.textBaseline = "middle"; ctx.fillStyle = color; ctx.fillText(str, 0, 0); ctx.restore(); }

  // ---------- Figuren ----------

  /** Glied als ein Tuschestrich: Schulter → Ellbogen → Hand, feste Längen, Ellbogen auf der angegebenen Seite */
  function limb(sx, sy, tx, ty, l1, l2, w, bendSide) {
    var a = T.ik(l1, l2, tx - sx, ty - sy, bendSide > 0), ex = sx + Math.sin(a[0]) * l1, ey = sy + Math.cos(a[0]) * l1, hx = ex + Math.sin(a[0] + a[1]) * l2, hy = ey + Math.cos(a[0] + a[1]) * l2;
    ink([[sx, sy], [lerp(sx, ex, 0.5), lerp(sy, ey, 0.5)], [ex, ey], [lerp(ex, hx, 0.5), lerp(ey, hy, 0.5)], [hx, hy]], w, INK, sx + sy, false);
    return [hx, hy];
  }
  /** Meme-Gesicht auf einem Kopf (Mitte cx, cy, Radius r). face: { look, brows (-1 böse … 1 hoch), grin (0…1), mouth: "o"|"grin"|"smug", blink, squint } */
  function memeFace(cx, cy, r, f) {
    var lk = (f.look || 0) * r * 0.12, sq = f.squint || 0, bl = f.blink ? 0.12 : 1;
    [-1, 1].forEach(function (s) {
      var ex = cx + s * r * 0.36 + lk, ey = cy - r * 0.08, er = r * 0.26;
      ctx.fillStyle = "#fffdf6"; ctx.beginPath(); ctx.ellipse(ex, ey, er, er * (1.15 - sq * 0.6) * bl, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(ex + lk * 0.6, ey + r * 0.02, er * 0.32, er * 0.4 * (1 - sq * 0.5) * bl, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.fillRect(ex + lk * 0.6 - er * 0.2, ey - er * 0.25, er * 0.18, er * 0.18);
      var by = ey - er * 1.25 - (f.brows || 0) * r * 0.12;
      ink([[ex - s * er * 1.1, by + (f.brows < 0 ? -r * 0.12 : 0)], [ex, by - r * 0.08], [ex + s * er * 1.0, by + (f.brows < 0 ? r * 0.1 : 0)]], r * 0.2, INK, s * 3);
    });
    var my = cy + r * 0.48, mw = r * (0.35 + (f.grin || 0) * 0.35);
    if (f.mouth === "o") { ctx.fillStyle = "#5a1a1a"; ctx.beginPath(); ctx.ellipse(cx + lk, my, r * 0.14, r * 0.18, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke(); }
    else if (f.mouth === "grin") { ctx.fillStyle = "#fffdf6"; ctx.beginPath(); ctx.moveTo(cx - mw + lk, my - r * 0.05); ctx.quadraticCurveTo(cx + lk, my + r * 0.42 * (f.grin || 0.6), cx + mw + lk, my - r * 0.05); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.moveTo(cx - mw * 0.8 + lk, my + r * 0.05); ctx.lineTo(cx + mw * 0.8 + lk, my + r * 0.05); ctx.lineWidth = 1; ctx.stroke(); }
    else ink([[cx - mw + lk, my - r * 0.02], [cx + lk, my + r * 0.08 * (f.grin || 0.5)], [cx + mw + lk, my - r * 0.16 * (f.grin || 0.5)]], r * 0.1, INK, 9);
  }
  /**
   * Kurt Pfiffig: großer Meme-Kopf, karierter Anzug, Fliege, Zylinder, Schnurrbart.
   * p: { handF:[x,y], handB:[x,y] (relativ zur Hüfte), lean, bob, face, walk }
   */
  function kurt(x, y, s, p, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    var bob = p.bob || 0, lean = p.lean || 0, wk = p.walk === undefined ? null : p.walk;
    var hip = [0, -40 - bob];
    // Beine (ein Strich je Bein)
    [-1, 1].forEach(function (d, i) { var ph = wk === null ? 0 : Math.sin(wk + i * Math.PI) * 9, lift = wk === null ? 0 : Math.max(0, Math.sin(wk + i * Math.PI + 1.5)) * 5; limb(hip[0] + d * 5, hip[1], d * 6 + ph, -lift, 20, 20, 5.5, 1); ink([[d * 6 + ph - 3, -lift - 1], [d * 6 + ph + 9, -lift - 1]], 6, INK, i); });
    // Arm hinten
    var sh = [hip[0] + lean * 30, hip[1] - 32];
    var hb = p.handB || [-14, -20];
    limb(sh[0] - 6, sh[1] + 4, hb[0], hb[1] - bob, 17, 16, 5, -1);
    // Rumpf: karierter Anzug
    var torso = [[hip[0] - 14, hip[1] + 4], [sh[0] - 15, sh[1] + 2], [sh[0] - 6, sh[1] - 4], [sh[0] + 8, sh[1] - 4], [sh[0] + 15, sh[1] + 2], [hip[0] + 14, hip[1] + 4]];
    paint(torso, "#6f8a3a", { seed: 2 });
    ctx.save(); smoothPath(torso, true); ctx.clip(); ctx.strokeStyle = "rgba(40,50,20,0.35)"; ctx.lineWidth = 1.5;
    for (var k = -30; k <= 30; k += 7) { ctx.beginPath(); ctx.moveTo(k, hip[1] + 10); ctx.lineTo(k + lean * 20, sh[1] - 10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-30, hip[1] - 4 - (k + 30) * 0.5); ctx.lineTo(30, hip[1] - 4 - (k + 30) * 0.5); ctx.stroke(); } ctx.restore();
    paint([[sh[0] - 6, sh[1] - 1], [sh[0], sh[1] + 4], [sh[0] + 6, sh[1] - 1], [sh[0], sh[1] + 1]], "#c8302a", { inkW: 1.4 });
    // Kopf (groß, Meme-Proportion)
    var hx = sh[0] + 2, hy = sh[1] - 22, r = 21;
    paint(ellipsePts(hx, hy, r, r * 1.02, 16), "#f0d2b4", { seed: 4 });
    memeFace(hx + 3, hy, r, p.face || {});
    ink([[hx - 9, hy + r * 0.32], [hx - 2, hy + r * 0.26], [hx + 3, hy + r * 0.3], [hx + 8, hy + r * 0.26], [hx + 15, hy + r * 0.34]], 4.5, "#3a2418", 5);
    // Zylinder
    paint([[hx - r * 1.05, hy - r * 0.78], [hx + r * 1.1, hy - r * 0.82], [hx + r * 1.12, hy - r * 0.66], [hx - r * 1.05, hy - r * 0.62]], "#2a2632", { inkW: 1.6, light: 0.15, sharp: true });
    paint([[hx - r * 0.62, hy - r * 0.78], [hx + r * 0.7, hy - r * 0.8], [hx + r * 0.6, hy - r * 1.8], [hx - r * 0.55, hy - r * 1.78]], "#2a2632", { inkW: 1.8, light: 0.2, sharp: true });
    ctx.fillStyle = "#c8302a"; ctx.fillRect(hx - r * 0.6, hy - r * 1.02, r * 1.28, r * 0.16);
    // Arm vorn
    var hf = p.handF || [16, -22];
    var hand = limb(sh[0] + 7, sh[1] + 4, hf[0], hf[1] - bob, 17, 16, 5.5, 1);
    ctx.fillStyle = "#fffdf6"; ctx.beginPath(); ctx.arc(hand[0], hand[1], 4.5, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    return { hand: [x + hand[0] * s, y + hand[1] * s], head: [x + hx * s, y + hy * s] };
  }
  /** Katze im Meme-Stil: runder Körper, großer Kopf, riesige Augen; sitzend oder gehend */
  function cat(x, y, s, fur, p, t, seed) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s * (p.dir || 1), s);
    var bob = p.walk !== undefined ? Math.abs(Math.sin(p.walk)) * 2 : 0;
    var tw = Math.sin(t * 2 + seed) * 6;
    ink([[-16, -10], [-28, -14], [-34, -28 + tw * 0.3], [-30 + tw, -42]], 5, INK, seed);
    ink([[-16, -10], [-28, -14], [-34, -28 + tw * 0.3], [-30 + tw, -42]], 3, fur[0], seed);
    if (p.walk !== undefined) [-1, 1].forEach(function (d, i) { var ph = Math.sin(p.walk + i * Math.PI) * 5; ink([[d * 9, -6 - bob], [d * 9 + ph, 0]], 4.5, INK, i); });
    paint(ellipsePts(0, -14 - bob, 18, 13, 14), fur[0], { seed: seed, inkW: 2 });
    paint(ellipsePts(4, -12 - bob, 9, 8, 10), fur[1], { ink: false, light: 0.1 });
    if (p.walk === undefined) [-1, 1].forEach(function (d) { paint(ellipsePts(6 + d * 6, -2, 5, 3, 8), fur[0], { inkW: 1.4 }); });
    var hx = 10, hy = -36 - bob - (p.lift || 0), r = 14;
    [-1, 1].forEach(function (d) { paint([[hx + d * r * 0.95, hy - r * 0.2], [hx + d * r * 0.85, hy - r * 1.35], [hx + d * r * 0.2, hy - r * 0.85]], fur[0], { inkW: 1.6 }); paint([[hx + d * r * 0.8, hy - r * 0.45], [hx + d * r * 0.78, hy - r * 1.05], [hx + d * r * 0.38, hy - r * 0.8]], "#f0a8b0", { ink: false }); });
    paint(ellipsePts(hx, hy, r * 1.1, r, 16), fur[0], { seed: seed + 1 });
    memeFace(hx, hy + 1, r, p.face || {});
    ctx.fillStyle = "#e58a9c"; ctx.beginPath(); ctx.moveTo(hx - 2.5, hy + r * 0.25); ctx.lineTo(hx + 2.5, hy + r * 0.25); ctx.lineTo(hx, hy + r * 0.38); ctx.fill();
    ctx.strokeStyle = "rgba(42,29,24,0.8)"; ctx.lineWidth = 0.9; [-1, 1].forEach(function (d) { for (var k = 0; k < 2; k++) { ctx.beginPath(); ctx.moveTo(hx + d * r * 0.5, hy + r * 0.4 + k * 3); ctx.lineTo(hx + d * r * 1.5, hy + r * 0.3 + k * 6); ctx.stroke(); } });
    ctx.restore();
    return [x + hx * s * (p.dir || 1), y + hy * s];
  }

  // ---------- Kulissen ----------

  function sky(top, bottom) { var g = ctx.createLinearGradient(0, -200, 0, 400); g.addColorStop(0, top); g.addColorStop(1, bottom); ctx.fillStyle = g; ctx.fillRect(-1200, -600, 4400, 1400); }
  function stars(n, x0, w, y0, h, t) { for (var i = 0; i < n; i++) { var tw = 0.6 + 0.4 * Math.sin(t * 2 + i); ctx.globalAlpha = tw; ctx.fillStyle = "#fff8e0"; ctx.fillRect(x0 + hash(i, 1) * w, y0 + hash(i, 2) * h, 1.5, 1.5); } ctx.globalAlpha = 1; }
  function moon(x, y, r, t, stamps) {
    var g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.2); g.addColorStop(0, "rgba(255,240,190,0.35)"); g.addColorStop(1, "rgba(255,240,190,0)"); ctx.fillStyle = g; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
    paint(ellipsePts(x, y, r, r, 22), "#f4e6b0", { light: 0.2, shade: 0.25, inkW: 2.4 });
    [[-0.3, -0.25, 0.18], [0.35, 0.1, 0.22], [0.0, 0.45, 0.14], [-0.45, 0.25, 0.1]].forEach(function (k) { paint(ellipsePts(x + k[0] * r, y + k[1] * r, k[2] * r, k[2] * r * 0.85, 10), "#dccb8c", { inkW: 1.2, light: 0.05 }); });
    if (stamps) {   // Grundstücksraster und „VERKAUFT“-Stempel
      ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip(); ctx.strokeStyle = "rgba(160,40,30,0.55)"; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]);
      for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x + i * r * 0.4, y - r); ctx.lineTo(x + i * r * 0.4, y + r); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - r, y + i * r * 0.4); ctx.lineTo(x + r, y + i * r * 0.4); ctx.stroke(); }
      ctx.setLineDash([]); ctx.restore();
      stamps.forEach(function (st) { if (st.k <= 0) return; ctx.globalAlpha = Math.min(1, st.k * 3); text("VERKAUFT", x + st.x * r, y + st.y * r, r * 0.22 * (1 + (1 - Math.min(1, st.k * 4)) * 0.8), "#c8302a", CAP, "center", -0.25); ctx.globalAlpha = 1; });
    }
  }
  function house(x, w, h, col, roof, seed) {
    paint([[x, 300], [x, 300 - h], [x + w, 300 - h], [x + w, 300]], col, { seed: seed, sharp: true });
    paint([[x - 6, 300 - h], [x + w / 2, 300 - h - w * 0.45], [x + w + 6, 300 - h]], roof, { seed: seed + 1, sharp: true });
    for (var r = 0; r < Math.floor((h - 30) / 34); r++) for (var c = 0; c < Math.floor(w / 30); c++) { var lit = hash(seed + c, r) > 0.45; paint([[x + 10 + c * 30, 300 - h + 18 + r * 34], [x + 26 + c * 30, 300 - h + 18 + r * 34], [x + 26 + c * 30, 300 - h + 38 + r * 34], [x + 10 + c * 30, 300 - h + 38 + r * 34]], lit ? "#ffd884" : "#3a3450", { inkW: 1.3, light: lit ? 0.4 : 0.1, sharp: true }); }
  }
  function speedLines(cx, cy, n, r0, r1, seed) { ctx.strokeStyle = "rgba(255,255,255,0.7)"; for (var i = 0; i < n; i++) { var a = hash(i, seed) * Math.PI * 2, rr = r0 + hash(i, seed + 1) * 20; ctx.lineWidth = 1 + hash(i, seed + 2) * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.stroke(); } }

  // ---------- Kamera (eine zusammenhängende Straßenkulisse) ----------

  var CAM = T.track([[5.0, [450, 200, 1.15]], [5.8, [470, 200, 1.2], "out"], [8.3, [500, 195, 1.15]], [9.0, [560, 195, 1.2]], [11.4, [580, 195, 1.15]], [12.6, [640, 200, 1.0]], [14.2, [700, 210, 1.05]],
    [14.6, [760, 230, 1.9], "out"], [17.4, [770, 225, 2.0]], [17.5, [566, 196, 2.5], "hold"], [18.5, [566, 194, 2.65]], [20.3, [566, 194, 2.65], "hold"], [20.42, [566, 190, 3.0], "out"], [21.3, [566, 192, 2.85]]]);

  function sceneSpace(t) {
    var k = clamp(t / 5, 0, 1), z = 1 + k * 0.08;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    sky("#0a0a24", "#2a1a44"); stars(90, 0, W, 0, H, t);
    // Erde unten links
    paint(ellipsePts(60, 420, 210, 190, 24), "#3a78c8", { light: 0.3, shade: 0.4, inkW: 2.6 });
    [[0, 300, 70, 30], [120, 290, 50, 22], [40, 260, 40, 16]].forEach(function (c, i) { paint(ellipsePts(c[0], c[1], c[2], c[3], 12, 0.3), "#5aa04a", { inkW: 1.6, seed: i }); });
    moon(500, 110, 62, t, null);
    // Rakete fliegt von der Erde zum Mond
    var f = clamp((t - 1.6) / 2.6, 0, 1), ef = ease(f), rx = lerp(150, 488, ef), ry = lerp(250, 60, ef) - Math.sin(f * Math.PI) * 60, ang = Math.atan2(lerp(-80, -60, f), 100) + (f > 0.92 ? (f - 0.92) * -18 : 0);
    if (t > 1.4) {
      ctx.save(); ctx.translate(rx, ry); ctx.rotate(ang + Math.PI / 2);
      if (f < 0.98) { ctx.fillStyle = "rgba(255,180,60,0.9)"; ctx.beginPath(); ctx.moveTo(-5, 16); ctx.lineTo(0, 30 + Math.sin(t * 40) * 5); ctx.lineTo(5, 16); ctx.fill(); }
      paint([[0, -20], [8, -4], [7, 16], [-7, 16], [-8, -4]], "#e8e4dc", { inkW: 1.8 }); paint(ellipsePts(0, -3, 3.5, 3.5, 8), "#5ab0e8", { inkW: 1.2 });
      paint([[-7, 8], [-13, 18], [-7, 16]], "#c8302a", { inkW: 1.2 }); paint([[7, 8], [13, 18], [7, 16]], "#c8302a", { inkW: 1.2 });
      ctx.restore();
    }
    if (t > 4.25) { var pk = clamp((t - 4.25) / 0.25, 0, 1); ink([[478, 52], [478, 52 - 18 * pk]], 2.4, INK, 3); if (pk > 0.5) paint([[478, 34], [494, 38], [478, 43]], "#f4f4f4", { inkW: 1.2 }); text("PLOPP!", 520, 30, 14 * pk, "#fffdf4", CAP, "center", -0.15); }
    ctx.restore();
  }

  function sceneStreet(t) {
    var c = CAM(t), shake = (t > A.STOP && t < A.STOP + 0.3) ? (hash(Math.floor(t * 60), 3) - 0.5) * 6 : 0;
    ctx.save(); ctx.translate(W / 2 + shake, H / 2); ctx.scale(c[2], c[2]); ctx.translate(-c[0], -c[1]);
    // Himmel und Mond (weit weg: bewegt sich weniger mit)
    ctx.save(); ctx.translate(c[0] * 0.75, c[1] * 0.4);
    sky("#141236", "#5a3a6a"); stars(60, -300, 900, -150, 260, t);
    var stamps = [{ x: -0.35, y: -0.3, k: (t - 9.25) }, { x: 0.3, y: 0.25, k: (t - 9.95) }];
    moon(-20, -40, 58, t, t > 8.6 ? stamps : null);
    ctx.restore();
    // Häuser (Mittelgrund, etwas Parallax)
    ctx.save(); ctx.translate(c[0] * 0.25, 0);
    [[-80, 110, 170, "#7a5a8a", "#4a2e44"], [50, 90, 130, "#5a6a9a", "#3a2a4a"], [160, 120, 190, "#8a6a5a", "#4a2a2a"], [300, 100, 150, "#6a7a6a", "#3a3a3a"], [420, 130, 200, "#7a5a8a", "#4a2e44"], [570, 100, 140, "#5a6a9a", "#3a2a4a"], [690, 120, 180, "#8a6a5a", "#4a2a2a"], [830, 110, 160, "#6a7a6a", "#3a3a3a"]].forEach(function (h, i) { house(h[0], h[1], h[2], h[3], h[4], i * 7); });
    ctx.restore();
    // Straße, Laterne
    paint([[-400, 296], [1400, 296], [1400, 400], [-400, 400]], "#4a4054", { light: 0.1, shade: 0.4, inkW: 2, sharp: true });
    for (var i = 0; i < 12; i++) paint([[-300 + i * 140, 336], [-240 + i * 140, 336], [-240 + i * 140, 340], [-300 + i * 140, 340]], "#d8d0b8", { ink: false, sharp: true });
    ink([[380, 298], [380, 170]], 5, INK, 4); paint(ellipsePts(380, 166, 9, 7, 10), "#ffe8a0", { light: 0.5 });
    var lg = ctx.createRadialGradient(380, 170, 5, 380, 230, 160); lg.addColorStop(0, "rgba(255,220,140,0.35)"); lg.addColorStop(1, "rgba(255,220,140,0)"); ctx.fillStyle = lg; ctx.fillRect(220, 120, 320, 200);
    // Kurt
    var kp;
    if (t < 8.3) {
      var shrug = clamp((t - 6.8) / 0.4, 0, 1) * (1 - clamp((t - 7.9) / 0.4, 0, 1));
      kp = { handF: [lerp(10, 30, shrug), lerp(-26, -66, shrug)], handB: [lerp(-12, -30, shrug), lerp(-22, -64, shrug)], lean: -0.05,
        face: { look: t < 6.6 ? -0.2 : 0.5, brows: shrug > 0.3 ? 1 : 0.2, mouth: shrug > 0.3 ? "smug" : "o", grin: 0.3, blink: (t * 1.3) % 3 < 0.12 } };
      if (t < 6.6) { kp.handF = [18, -78]; kp.face.look = -0.4; }   // blickt mit dem Fernglas zum Mond
    } else {
      var stamp1 = Math.max(0, 1 - Math.abs(t - 9.25) * 6), stamp2 = Math.max(0, 1 - Math.abs(t - 9.95) * 6), hammer = Math.max(stamp1, stamp2);
      kp = { handF: [8, lerp(-74, -46, hammer)], handB: [-14, -36], lean: 0.04 + hammer * 0.05, face: { look: 0.6, brows: 0.6, mouth: "grin", grin: 0.6, blink: (t * 1.1) % 3.4 < 0.12 } };
      if (t > 11.5) kp.face = { look: 0.8, brows: 1, mouth: "grin", grin: 0.9 };
      if (t > 17.4) {   // Großaufnahme: das Lächeln wächst, dann „Riesige.“ mit wackelnden Augenbrauen
        var g2 = clamp((t - 17.6) / 0.9, 0, 1), wag = t > 19.5 ? Math.sin((t - 19.5) * 22) * Math.max(0, 1 - (t - 19.5) * 0.9) : 0;
        kp = { handF: [20, -30], handB: [-12, -26], lean: 0.02, face: { look: 0.2, brows: 0.4 + wag, mouth: g2 > 0.5 ? "grin" : "smug", grin: 0.4 + g2 * 0.6, squint: t > 19.5 ? 0.45 : 0.2 } };
      }
    }
    var kd = kurt(560, 300, 1.15, kp, t);
    if (t < 6.6) { ctx.save(); ctx.translate(kd.hand[0], kd.hand[1]); paint([[-7, -5], [7, -5], [7, 5], [-7, 5]], "#2a2632", { inkW: 1.4 }); ctx.restore(); }
    // Kurts Stand mit Schild (ab Satz 3)
    var standK = clamp((t - 8.3) / 0.5, 0, 1);
    if (standK > 0) {
      var sy = lerp(300, 118, ease(standK));
      ink([[506, 262], [506, sy + 20]], 3.5, INK, 2); ink([[634, 262], [634, sy + 20]], 3.5, INK, 3);
      paint([[492, sy - 22], [648, sy - 26], [650, sy + 22], [490, sy + 24]], "#f4ead4", { seed: 9, sharp: true });
      text("MONDGRUNDSTÜCKE", 570, sy - 8, 14, "#2a1d18"); text("SUPERBILLIG!", 570, sy + 11, 16, "#c8302a");
      paint([[500, 300], [500, 262], [640, 262], [640, 300]], "#9a5a32", { seed: 8, sharp: true });
      paint([[495, 262], [645, 262], [640, 254], [500, 254]], "#c87a42", { inkW: 1.6, sharp: true });
      // Mondkarte auf dem Tresen, Kasse
      if (t < 11.6) { paint(ellipsePts(560, 252, 22, 6, 14), "#f4e6b0", { inkW: 1.4 }); if (t > 9.25) text("✓", 552, 250, 9, "#c8302a"); if (t > 9.95) text("✓", 566, 252, 9, "#c8302a"); }
      paint([[606, 254], [606, 236], [636, 236], [636, 254]], "#5a5a6a", { inkW: 1.6, sharp: true });
      if (t > 10.6 && t < 11.4) { var ck = (t - 10.6) / 0.8; text("KA-CHING!", 615, 220 - ck * 14, 13, "#ffd84a", CAP, "center", -0.1); for (var s2 = 0; s2 < 6; s2++) { ctx.fillStyle = "#ffd84a"; ctx.fillRect(615 + Math.cos(s2) * 20 * ck, 236 + Math.sin(s2 * 2) * 14 * ck, 3, 3); } }
    }
    // die Katzen kommen von rechts und setzen sich
    var cats = [["#e8913a", "#fbe1c0"], ["#2a2626", "#4a4444"], ["#d8d8dc", "#ffffff"]], heads = [];
    if (t > 11.6) cats.forEach(function (fur, i) {
      var arrive = 12.2 + i * 0.4, k = clamp((t - (arrive - 1)) / 1, 0, 1), tx = 720 + i * 44, cx = lerp(tx + 180, tx, ease(k)), walking = k < 1;
      var face = { look: t > 14.4 ? -0.3 : -0.6, brows: t > 16 ? 0.8 : 0.3, mouth: t > 14.4 && t < 17 ? "o" : "smug", grin: 0.3, blink: (t * 1.4 + i) % 3 < 0.12 };
      if (t > 16.35 && t < 17.4) { face.brows = 1; face.mouth = "o"; }
      heads.push(cat(cx, 300, 1.25, fur, { dir: -1, walk: walking ? t * 12 + i : undefined, face: face, lift: t > 16.3 && t < 17.4 ? Math.abs(Math.sin(t * 8 + i)) * 2 : 0 }, t, i * 5));
    });
    // Gedankenblase mit Maus
    if (t > 15.6 && t < 17.45) {
      var bk = clamp((t - 15.6) / 0.3, 0, 1), bx = 772, by = 170;
      ctx.globalAlpha = bk;
      [[748, 232, 3], [756, 216, 5]].forEach(function (d) { ctx.fillStyle = "#fffdf6"; ctx.beginPath(); ctx.arc(d[0], d[1], d[2], 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); });
      paint(ellipsePts(bx, by, 40 * bk, 26 * bk, 16), "#fffdf6", { light: 0, shade: 0.05, inkW: 1.8 });
      if (t > 16.35) { paint(ellipsePts(bx, by + 4, 11, 7, 10), "#a8a0a0", { inkW: 1.4 }); paint(ellipsePts(bx + 10, by - 2, 5, 5, 8), "#a8a0a0", { inkW: 1.2 }); ctx.fillStyle = INK; ctx.fillRect(bx + 12, by - 3, 1.6, 1.6); ink([[bx - 11, by + 6], [bx - 20, by + 2], [bx - 24, by - 4]], 1.6, INK, 7); }
      if (t > 16.9) text("?", bx + 34, by - 20, 18, "#c8302a", CAP, "center", 0.2);
      ctx.globalAlpha = 1;
    }
    // Pointe: Zoom-Ruck mit Speedlines beim Tusch
    if (t > 20.35 && t < 21.4) speedLines(kd.head[0], kd.head[1], 26, 40, 160, Math.floor(t * 8));
    ctx.restore();
    return kd;
  }

  function caption(t) {
    var said = "";
    CAPTIONS.forEach(function (c) { var L = A.LINES[c[0]], a = L.t + c[1] * L.d, b = L.t + c[2] * L.d + (c[2] === 1 ? 0.25 : 0); if (t >= a && t < b) said = c[3]; });
    if (!said) return "";
    ctx.save(); ctx.font = "22px " + CAP; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round";
    ctx.lineWidth = 7; ctx.strokeStyle = "#1a1210"; ctx.strokeText(said, W / 2, H - 30); ctx.fillStyle = "#fffdf4"; ctx.fillText(said, W / 2, H - 30); ctx.restore();
    return said;
  }

  // ---------- ein Bild ----------

  var current = { scene: "weltraum" };
  function renderAt(t) {
    t = clamp(t, 0, A.DURATION);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    var scene = t < 5.0 ? "weltraum" : t < 21.4 ? "strasse" : "ende";
    if (scene === "weltraum") sceneSpace(t); else sceneStreet(Math.min(t, 21.4));
    // weicher Schnitt vom Weltraum auf die Straße
    var cut = Math.max(0, 1 - Math.abs(t - 5.0) / 0.18); if (cut > 0) { ctx.fillStyle = "rgba(0,0,0," + cut + ")"; ctx.fillRect(0, 0, W, H); }
    var said = caption(t);
    T.filters.vignette(ctx, 0.35);
    if (scene === "ende") { ctx.fillStyle = "rgba(10,8,20," + clamp((t - 21.4) / 0.3, 0, 0.85) + ")"; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.font = "26px " + CAP; ctx.textAlign = "center"; ctx.fillStyle = "#fffdf4"; ctx.fillText("Fortsetzung folgt …", W / 2, H / 2); ctx.restore(); }
    current = { scene: scene, said: said };
    return scene;
  }

  // ---------- Ablauf ----------

  var running = false, withSound = false, clock = 0, last = null, offset = 0, frames = 0, startEl = document.getElementById("start");
  function songTime() { var t = withSound ? A.time() : null; return t === null ? clock - offset : t; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) { last = now; return; }
    clock += last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
    var t = songTime();
    if (t > A.DURATION + 0.8) { running = false; if (A.playing) A.stop(); if (startEl) startEl.hidden = false; var p = document.getElementById("play"); if (p) p.textContent = "▶ Nochmal"; return; }
    renderAt(t); frames++;
  }
  function begin(sound) { withSound = sound; if (A.playing) A.stop(); if (sound) A.start(); offset = clock; running = true; if (startEl) startEl.hidden = true; }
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
  if (document.fonts && document.fonts.load) document.fonts.load("22px " + CAP).then(function () { if (!running) renderAt(12.8); }).catch(function () {});
  renderAt(12.8);
  requestAnimationFrame(frame);

  window.mondverkauf = {
    renderAt: renderAt, get scene() { return current.scene; }, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    setTime: function (t) { withSound = false; if (A.playing) A.stop(); offset = clock - t; }, duration: function () { return A.DURATION; }
  };
})();
