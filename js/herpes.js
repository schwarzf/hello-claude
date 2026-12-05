/**
 * Herpes – einfach erklärt: ein Erklärvideo (~1:42 min) für die 8. Klasse.
 * Die Bilder sind KI-gemalte Schulbuch-Illustrationen (Gemini, img/herpes/);
 * hier kommen per Code dazu: ruhige Kamerafahrten, Beschriftungen mit
 * Zeigelinien, ein Virus-Punkt, der den Nerv entlang zum Nervenknoten wandert
 * und später zurück, Symbole für die Auslöser, eine Tipp-Übersicht, eine
 * Zusammenfassung, Kapitelmarken und Untertitel. Beschriftungen erscheinen
 * genau dann, wenn der Sprecher das Wort sagt (Zeit anteilig im Satz).
 * Jedes Bild ist eine reine Funktion der Zeit (renderAt).
 */
(function () {
  "use strict";

  var A = window.HerpesMusik;
  var canvas = document.getElementById("demo");
  if (!canvas || !A) return;
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height, IW = 1376, IH = 768;
  var FONT = '"Nunito", "Segoe UI", Arial, sans-serif', INK = "#1f2a36", ACCENT = "#d9534f", BLUE = "#2f6fb0";

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function pop(k) { k = clamp(k, 0, 1); var s = 1.70158; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); }   // leicht überschwingend

  /** Zeitpunkt, zu dem der Sprecher ein Wort sagt (anteilig nach Zeichen im Satz) */
  function at(line, word) { var L = A.LINES[line], i = L.text.indexOf(word); if (i < 0) throw new Error("Wort fehlt: " + word); return L.t + L.d * i / L.text.length; }

  var NAMES = ["h1", "h2", "h2b", "h3", "h4", "h5", "h6a", "h6b", "h6c", "h6d", "h7", "h8", "h9", "h10"], IM = {}, loaded = 0;
  NAMES.forEach(function (n) { var im = new Image(); im.onload = function () { loaded++; if (!running) renderAt(still); }; im.src = "img/herpes/" + n + ".jpg?v=202612051844"; IM[n] = im; });

  // Einstellungen: [von, bis, Bild, Kamera Anfang, Kamera Ende, Name]; Kamera = [Mitte x, Mitte y, Zoom] in Bildpixeln.
  // Die Schnitte liegen kurz vor dem Satz, zu dem sie gehören.
  function B(i) { return A.LINES[i].t - 0.25; }
  var T_SEX = at(9, "Er wird") - 0.15, T_HEIL = at(6, "Nach ein bis") - 0.3;
  var SHOTS = [
    [0, B(1), "h1", [688, 384, 1.0], [800, 390, 1.18], "titel"],
    [B(1), B(2), "h2", [688, 384, 1.0], [720, 384, 1.06], "erreger"],
    [B(2), B(3), "h2", null, null, "aufbau"],
    [B(3), B(4), "h2b", [688, 384, 1.0], [688, 400, 1.06], "vermehrung"],
    [B(4), B(5), "h3", [688, 400, 1.0], [688, 400, 1.04], "ansteckung"],
    [B(5), B(6), "h4", [760, 470, 1.25], [760, 470, 1.32], "ruhe"],
    [B(6), T_HEIL, "h4", [760, 470, 1.32], [790, 470, 1.32], "ausbruch"],
    [T_HEIL, B(7), "h5", [688, 384, 1.0], [688, 384, 1.04], "heilung"],
    [B(7), B(8), "h10", [688, 384, 1.0], [720, 380, 1.12], "babys"],
    [B(8), B(9), "tipps", null, null, "tipps"],
    [B(9), T_SEX, "h7", [688, 400, 1.0], [688, 410, 1.05], "typen"],
    [T_SEX, B(10), "h8", [688, 384, 1.0], [700, 390, 1.06], "arzt"],
    [B(10), A.DURATION, "h9", [688, 384, 1.0], [688, 384, 1.06], "fazit"]
  ];
  // Weg des Virus: von der Lippe den Nerv entlang zum Nervenknoten (Bildpixel in h4)
  var NERV = [[915, 520], [884, 545], [885, 595], [850, 597], [780, 587], [740, 570], [715, 540], [700, 505], [690, 465], [677, 432], [667, 416]];
  var KNOTEN = NERV[NERV.length - 1], LIPPE = NERV[0];

  // Zeitpunkte der Ereignisse (aus dem gesprochenen Text abgeleitet)
  var EV = {
    virus: at(1, "Herpes-simplex"), meisten: at(1, "Die meisten"),
    klein: at(2, "Es ist winzig"), dna: at(2, "Innen liegt"), kapsel: at(2, "Darum sitzt"), huelle: at(2, "Außen"),
    dock: at(3, "dockt"), vermehr: at(3, "Es bringt"), neu: at(3, "neue Viren"),
    kuss: at(4, "Küssen"), glas: at(4, "Gläser"), stift: at(4, "Lippenpflegestifte"), fluessig: at(4, "Besonders"),
    hin: at(5, "wandert"), knoten: at(5, "Nervenknoten"), ruhe: at(5, "lebenslang"),
    stress: at(6, "Stress"), fieber: at(6, "Fieber"), sonne: at(6, "Sonne"), zurueck: at(6, "Dann wandert"), blaeschen: at(6, "neue Bläschen"), wochen: at(6, "Nach ein bis"),
    baby: at(7, "Neugeborene"), abwehr: at(7, "Ihr Abwehrsystem"), gefahr: at(7, "Eine Ansteckung"),
    creme: at(8, "früh eine Creme"), beruehren: at(8, "Bläschen nicht"), teilen: at(8, "nichts teilen"), babys: at(8, "keine Babys"),
    typ1: at(9, "Ein naher"), typ2: at(9, "meist Typ zwei"), sex: at(9, "beim Sex"), kondom: at(9, "Kondome"), arzt: at(9, "Bei Beschwerden"),
    haeufig: A.LINES[10].t, heilbar: A.LINES[11].t, schaemen: A.LINES[12].t
  };
  // Kamera beim Aufbau: erst das ganze Virus, dann nah aufs Erbgut, auf die Kapsel, wieder zurück
  var AUFBAU_CAM = [[0, [880, 384, 1.0]], [EV.dna - 0.2, [870, 330, 2.0]], [EV.kapsel - 0.2, [800, 430, 1.5]], [EV.huelle - 0.2, [860, 384, 1.02]]];
  function keyCam(t, keys) { var c = keys[0][1]; for (var i = 1; i < keys.length; i++) { if (t < keys[i][0]) break; var k = ease((t - keys[i][0]) / 0.9), a = c; c = [lerp(a[0], keys[i][1][0], k), lerp(a[1], keys[i][1][1], k), lerp(a[2], keys[i][1][2], k)]; } return c; }
  A.CLICKS.length = 0;
  Object.keys(EV).forEach(function (k) { if (["hin", "zurueck", "blaeschen", "ruhe", "fluessig", "abwehr"].indexOf(k) < 0) A.CLICKS.push(EV[k]); });

  // Untertitel: jeder Satz in Abschnitte (an Satzzeichen), Zeit anteilig
  var SUBS = [];
  A.LINES.forEach(function (L) {
    var parts = L.text.match(/[^.;:!?]+[.;:!?]?/g).map(function (p) { return p.trim(); }).filter(Boolean), chunks = [];
    parts.forEach(function (p) { if (p.length > 62 && p.indexOf(", ") > 0) { var c = p.lastIndexOf(", ", Math.floor(p.length * 0.6)); if (c < 10) c = p.indexOf(", "); chunks.push(p.slice(0, c + 1)); chunks.push(p.slice(c + 2)); } else chunks.push(p); });
    for (var m = chunks.length - 2; m >= 0; m--) if (chunks[m].length < 22 || chunks[m + 1].length < 14) chunks.splice(m, 2, chunks[m] + " " + chunks[m + 1]);   // zu kurze Stücke zusammenlegen
    var pos = 0;
    chunks.forEach(function (c, i) { var a = L.t + L.d * pos / L.text.length; pos += c.length + 1; var b = i === chunks.length - 1 ? L.t + L.d + 0.35 : L.t + L.d * pos / L.text.length; SUBS.push([a, b, c]); });
  });

  // ---------- Zeichnen ----------

  var cam = { s: 1, cx: 0, cy: 0 };
  function drawImage(img, cx, cy, z) {
    var s = Math.max(W / IW, H / IH) * z, hw = W / 2 / s, hh = H / 2 / s;
    cx = clamp(cx, hw, IW - hw); cy = clamp(cy, hh, IH - hh); cam = { s: s, cx: cx, cy: cy };
    if (img && img.complete && img.naturalWidth) ctx.drawImage(img, W / 2 - cx * s, H / 2 - cy * s, IW * s, IH * s);
    else { ctx.fillStyle = "#f4f1ea"; ctx.fillRect(0, 0, W, H); }
  }
  function P(x, y) { return [W / 2 + (x - cam.cx) * cam.s, H / 2 + (y - cam.cy) * cam.s]; }   // Bildpixel → Bildschirm
  function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  /** Beschriftung: weißes Kärtchen, optional mit Zeigelinie zu einem Punkt (Bildschirmkoordinaten) */
  function label(text, x, y, k, o) {
    if (k <= 0) return; o = o || {};
    var size = o.size || 26, a = clamp(k * 3, 0, 1), sc = pop(k);
    ctx.save(); ctx.globalAlpha = a; ctx.font = "800 " + size + "px " + FONT;
    var w = ctx.measureText(text).width + size * 1.1, h = size * 1.7, bx = o.align === "left" ? x : o.align === "right" ? x - w : x - w / 2, by = y - h / 2;
    if (o.to) { ctx.strokeStyle = o.color || INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lerp(bx, bx + w, 0.5) + (o.to[0] < bx ? -w / 2 : o.to[0] > bx + w ? w / 2 : 0), y); ctx.lineTo(lerp(x, o.to[0], ease(k * 1.5)), lerp(y, o.to[1], ease(k * 1.5))); ctx.stroke(); ctx.fillStyle = o.color || INK; ctx.beginPath(); ctx.arc(o.to[0], o.to[1], 6 * clamp(k * 2 - 0.5, 0, 1), 0, 7); ctx.fill(); }
    ctx.translate(bx + w / 2, y); ctx.scale(sc, sc); ctx.translate(-(bx + w / 2), -y);
    ctx.shadowColor = "rgba(0,0,0,0.18)"; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
    rrect(bx, by, w, h, h * 0.28); ctx.fillStyle = o.bg || "#ffffff"; ctx.fill(); ctx.shadowColor = "transparent";
    ctx.lineWidth = 3; ctx.strokeStyle = o.color || INK; ctx.stroke();
    ctx.fillStyle = o.fg || INK; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(text, bx + w / 2, y + size * 0.05);
    ctx.restore();
  }
  function since(t, ev) { return (t - ev) / 0.45; }
  function virusDot(x, y, r, t, sleeping) {
    ctx.save(); ctx.translate(x, y);
    var g = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 2.4); g.addColorStop(0, "rgba(217,83,79,0.55)"); g.addColorStop(1, "rgba(217,83,79,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 2.4, 0, 7); ctx.fill();
    ctx.strokeStyle = "#8e2b28"; ctx.lineWidth = 2.5; for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 + t * (sleeping ? 0.2 : 1.5); ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45); ctx.stroke(); }
    ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = "#8e2b28"; ctx.stroke();
    ctx.restore();
  }
  function along(path, k) {   // Punkt auf dem Pfad, k von 0 bis 1
    var len = 0, seg = []; for (var i = 1; i < path.length; i++) { var l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); seg.push(l); len += l; }
    var d = clamp(k, 0, 1) * len; for (i = 0; i < seg.length; i++) { if (d <= seg[i]) { var f = d / seg[i]; return [lerp(path[i][0], path[i + 1][0], f), lerp(path[i][1], path[i + 1][1], f)]; } d -= seg[i]; }
    return path[path.length - 1];
  }
  function zzz(x, y, t, a) { ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = BLUE; ctx.font = "800 26px " + FONT; for (var i = 0; i < 3; i++) { var f = ((t * 0.7 + i / 3) % 1); ctx.globalAlpha = a * Math.sin(f * Math.PI); ctx.font = "800 " + (16 + f * 16) + "px " + FONT; ctx.fillText("z", x + f * 40, y - f * 60); } ctx.restore(); }
  /** einfache Symbole für die Auslöser */
  function icon(kind, x, y, k, size) {
    if (k <= 0) return; var s = pop(k) * (size || 34);
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = clamp(k * 3, 0, 1);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, s * 1.35, 0, 7); ctx.fill(); ctx.stroke();
    if (kind === "sonne") { ctx.fillStyle = "#f2b01e"; ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, 7); ctx.fill(); ctx.strokeStyle = "#f2b01e"; ctx.lineWidth = 4; for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * s * 0.65, Math.sin(a) * s * 0.65); ctx.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95); ctx.stroke(); } }
    if (kind === "fieber") { ctx.fillStyle = "#e8ecf0"; rrect(-s * 0.16, -s * 0.85, s * 0.32, s * 1.3, s * 0.16); ctx.fill(); ctx.stroke(); ctx.fillStyle = ACCENT; ctx.beginPath(); ctx.arc(0, s * 0.55, s * 0.3, 0, 7); ctx.fill(); ctx.fillRect(-s * 0.08, -s * 0.5, s * 0.16, s * 1.05); }
    if (kind === "stress") { ctx.fillStyle = "#7a5cc8"; ctx.beginPath(); ctx.moveTo(s * 0.15, -s * 0.9); ctx.lineTo(-s * 0.45, s * 0.1); ctx.lineTo(0, s * 0.1); ctx.lineTo(-s * 0.15, s * 0.9); ctx.lineTo(s * 0.45, -s * 0.15); ctx.lineTo(0, -s * 0.15); ctx.closePath(); ctx.fill(); }
    if (kind === "ok") { ctx.strokeStyle = "#2e9d5b"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-s * 0.45, 0); ctx.lineTo(-s * 0.1, s * 0.35); ctx.lineTo(s * 0.5, -s * 0.4); ctx.stroke(); }
    if (kind === "nein") { ctx.strokeStyle = ACCENT; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.4); ctx.lineTo(s * 0.4, s * 0.4); ctx.moveTo(s * 0.4, -s * 0.4); ctx.lineTo(-s * 0.4, s * 0.4); ctx.stroke(); }
    ctx.restore();
  }

  function shotAt(t) { for (var i = 0; i < SHOTS.length; i++) if (t < SHOTS[i][1]) return i; return SHOTS.length - 1; }

  function overlays(si, t) {
    var s = SHOTS[si], p;
    switch (s[5]) {
      case "titel":   // Titel mit Autorin und Lippenbläschen
        var tk = clamp(Math.min(t / 0.6, (5.4 - t) / 0.5), 0, 1);
        if (tk > 0) { ctx.save(); ctx.globalAlpha = tk; ctx.fillStyle = INK; ctx.font = "900 62px " + FONT; ctx.textAlign = "left"; ctx.fillText("Herpes", 70, 230); ctx.font = "700 34px " + FONT; ctx.fillStyle = BLUE; ctx.fillText("einfach erklärt", 72, 280); ctx.font = "700 22px " + FONT; ctx.fillStyle = "#5a6672"; ctx.fillText("von Helena Schwarz · Präsentation Biologie", 73, 330); ctx.restore(); }
        p = P(930, 385); label("Lippenherpes", W * 0.3, H * 0.62, since(t, at(0, "Bläschen")), { to: p, color: ACCENT });
        break;
      case "erreger":   // das Virus, häufig
        label("Herpes-simplex-Virus (HSV)", 70, 120, since(t, EV.virus), { align: "left", size: 30, color: ACCENT });
        var mk = since(t, EV.meisten);
        if (mk > 0) {   // 8 von 10 Erwachsenen (Symbol)
          ctx.save(); ctx.globalAlpha = clamp(mk * 3, 0, 1); ctx.fillStyle = "rgba(255,255,255,0.92)"; rrect(60, 440, 500, 150, 20); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
          for (var i = 0; i < 10; i++) { var x = 98 + i * 45, y = 495, on = i < 8, k = clamp(mk * 2 - i * 0.12, 0, 1); ctx.fillStyle = on && k > 0.5 ? ACCENT : "#b9c2cc"; ctx.beginPath(); ctx.arc(x, y - 14, 9, 0, 7); ctx.fill(); rrect(x - 12, y - 2, 24, 30, 9); ctx.fill(); }
          ctx.fillStyle = INK; ctx.font = "800 21px " + FONT; ctx.textAlign = "left"; ctx.fillText("Die meisten Erwachsenen tragen es in sich", 82, 560); ctx.restore();
        }
        break;
      case "aufbau":   // Aufbau: winzig, Erbgut, Kapsel, Hülle
        label("winzig: etwa 0,0002 mm", 60, 110, since(t, EV.klein), { align: "left", size: 26, color: BLUE, bg: "#f1f6fc" });
        label("nur im Elektronenmikroskop sichtbar", 60, 170, since(t, EV.klein + 1.0), { align: "left", size: 20, color: BLUE, bg: "#f1f6fc" });
        label("Erbgut (DNA): Bauplan für neue Viren", 60, 300, since(t, EV.dna + 0.5), { align: "left", size: 24, to: P(870, 330) });
        label("Eiweißkapsel mit 20 Flächen", 60, 390, since(t, EV.kapsel + 0.5), { align: "left", size: 24, to: P(760, 470) });
        label("Hülle mit Stacheln", 60, 480, since(t, EV.huelle + 0.4), { align: "left", size: 24, to: P(650, 560) });
        break;
      case "vermehrung":   // Andocken und Vermehrung in der Zelle
        label("1. Andocken mit den Stacheln", 230, 90, since(t, EV.dock), { size: 22, to: P(155, 360), color: ACCENT });
        label("2. Die Zelle baut neue Viren", 600, 165, since(t, EV.vermehr), { size: 22, to: P(760, 520), color: ACCENT });
        label("3. Neue Viren verlassen die Zelle", 1010, 90, since(t, EV.neu + 0.4), { size: 22, to: P(1240, 330), color: ACCENT });
        label("Körperzelle", P(260, 520)[0], P(260, 520)[1], since(t, EV.dock + 0.8), { size: 22, color: BLUE });
        break;
      case "ansteckung":
        label("Küssen", P(240, 0)[0], H * 0.2, since(t, EV.kuss), { color: ACCENT });
        label("gemeinsame Gläser", P(620, 0)[0], H * 0.2, since(t, EV.glas), { color: ACCENT });
        label("Lippenpflegestifte", P(1120, 0)[0], H * 0.2, since(t, EV.stift), { color: ACCENT });
        label("Am ansteckendsten: die Flüssigkeit in den Bläschen", W / 2, H * 0.78, since(t, EV.fluessig), { size: 28, bg: "#fff4f3", color: ACCENT });
        break;
      case "ruhe":   // Virus wandert zum Nervenknoten und ruht
        var k = clamp((t - EV.hin) / 2.6, 0, 1), q = along(NERV, ease(k)), sc = P(q[0], q[1]);
        if (t > EV.hin - 0.6) virusDot(sc[0], sc[1], 11, t, k >= 1);
        if (k >= 1) zzz(sc[0] + 14, sc[1] - 16, t, clamp((t - EV.hin - 2.6) / 0.4, 0, 1));
        label("Nerv", P(800, 640)[0], P(800, 640)[1] + 30, since(t, EV.hin + 0.4), { to: P(800, 592) });
        label("Nervenknoten", W * 0.2, H * 0.22, since(t, EV.knoten), { to: P(KNOTEN[0], KNOTEN[1]), color: BLUE });
        label("Ruhezustand – ein Leben lang", W * 0.2, H * 0.36, since(t, EV.ruhe), { color: BLUE, bg: "#f1f6fc" });
        break;
      case "ausbruch":   // Auslöser wecken das Virus, es wandert zurück
        icon("stress", W * 0.1, H * 0.2, since(t, EV.stress)); label("Stress", W * 0.1, H * 0.33, since(t, EV.stress), { size: 22 });
        icon("fieber", W * 0.24, H * 0.2, since(t, EV.fieber)); label("Fieber", W * 0.24, H * 0.33, since(t, EV.fieber), { size: 22 });
        icon("sonne", W * 0.38, H * 0.2, since(t, EV.sonne)); label("Sonne", W * 0.38, H * 0.33, since(t, EV.sonne), { size: 22 });
        var back = clamp((t - EV.zurueck) / 1.9, 0, 1), awake = t > EV.stress, wob = awake && back === 0 ? Math.sin(t * 30) * 2 : 0;
        q = along(NERV.slice().reverse(), ease(back)); sc = P(q[0], q[1]);
        virusDot(sc[0] + wob, sc[1], 11, t, !awake);
        if (!awake) zzz(sc[0] + 14, sc[1] - 16, t, 1);
        var bk = clamp((t - EV.blaeschen) / 0.5, 0, 1);
        if (bk > 0) { var l = P(LIPPE[0] + 8, LIPPE[1] + 8); [[0, 0, 9], [14, 8, 7], [-4, 14, 6]].forEach(function (b) { ctx.fillStyle = "rgba(255,240,240," + bk + ")"; ctx.strokeStyle = "rgba(217,83,79," + bk + ")"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(l[0] + b[0], l[1] + b[1], b[2] * pop(bk), 0, 7); ctx.fill(); ctx.stroke(); }); label("neue Bläschen", W * 0.82, H * 0.2, bk, { to: [l[0] + 6, l[1] - 4], color: ACCENT }); }
        break;
      case "heilung":
        var wk = since(t, EV.wochen);
        if (wk > 0) { ctx.save(); ctx.globalAlpha = clamp(wk * 3, 0, 1); ctx.strokeStyle = BLUE; ctx.fillStyle = BLUE; ctx.lineWidth = 6; var y0 = H * 0.2, x0 = W * 0.12, x1 = lerp(x0, W * 0.88, ease(wk)); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x1 + 14, y0); ctx.lineTo(x1 - 6, y0 - 12); ctx.lineTo(x1 - 6, y0 + 12); ctx.fill(); ctx.restore(); label("Heilung in etwa 1 bis 2 Wochen", W / 2, H * 0.2 - 4, wk, { color: BLUE, size: 26 }); }
        break;
      case "babys":   // Gefahr für Neugeborene
        label("Neugeborene und Babys", W * 0.05, H * 0.14, since(t, EV.baby), { align: "left", size: 28, color: ACCENT });
        label("Abwehrsystem noch schwach", W * 0.05, H * 0.26, since(t, EV.abwehr), { align: "left", size: 24 });
        label("Ansteckung kann lebensbedrohlich sein", W * 0.05, H * 0.38, since(t, EV.gefahr), { align: "left", size: 26, color: "#ffffff", bg: ACCENT, fg: "#ffffff" });
        break;
      case "typen":
        label("Typ 1: meist Lippenherpes", P(370, 0)[0], H * 0.13, since(t, EV.typ1), { color: "#c8682a", size: 26 });
        label("Typ 2: meist Genitalherpes", P(995, 0)[0], H * 0.13, since(t, EV.typ2), { color: BLUE, size: 26 });
        break;
      case "arzt":
        label("Übertragung beim Sex", W * 0.05, H * 0.58, since(t, EV.sex), { align: "left", size: 26 });
        label("Kondome verringern das Risiko", W * 0.05, H * 0.68, since(t, EV.kondom), { align: "left", size: 26, color: "#2e9d5b" });
        label("Bei Beschwerden: zur Ärztin oder zum Arzt", W * 0.05, H * 0.78, since(t, EV.arzt), { align: "left", size: 26, color: BLUE });
        break;
      case "fazit":   // Zusammenfassung
        var sk = clamp((t - s[0]) / 0.4, 0, 1);
        if (sk > 0) {
          ctx.save(); ctx.globalAlpha = sk * 0.95; ctx.fillStyle = "#ffffff"; rrect(W * 0.08, H * 0.08, W * 0.84, H * 0.36, 24); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
          ctx.save(); ctx.globalAlpha = sk; ctx.fillStyle = INK; ctx.font = "900 34px " + FONT; ctx.textAlign = "left"; ctx.fillText("Das Wichtigste", W * 0.11, H * 0.14); ctx.restore();
          [["Herpes ist sehr häufig.", EV.haeufig], ["Nicht heilbar – aber gut behandelbar.", EV.heilbar], ["Kein Grund, sich zu schämen.", EV.schaemen]].forEach(function (it, i) {
            var k2 = since(t, it[1]); if (k2 <= 0) return; var y = H * (0.22 + i * 0.075);
            icon("ok", W * 0.13, y, k2, 17); ctx.save(); ctx.globalAlpha = clamp(k2 * 3, 0, 1); ctx.fillStyle = INK; ctx.font = "800 30px " + FONT; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(it[0], W * 0.13 + 60, y); ctx.restore();
          });
        }
        break;
    }
  }
  /** die Tipp-Übersicht: vier Bilder im Raster, nacheinander */
  function tips(t) {
    ctx.fillStyle = "#f4f1ea"; ctx.fillRect(0, 0, W, H);
    var tw = W * 0.36, th = tw * 9 / 16, gx = (W - 2 * tw) / 3, gy = H * 0.12;
    [["h6a", "Früh: Creme aus der Apotheke", EV.creme, "ok"], ["h6b", "Nicht berühren, Hände waschen", EV.beruehren, "ok"], ["h6c", "Nichts teilen", EV.teilen, "ok"], ["h6d", "Keine Babys küssen", EV.babys, "nein"]].forEach(function (c, i) {
      var k = clamp((t - c[2] + 0.2) / 0.5, 0, 1); if (k <= 0) return;
      var x = gx + (i % 2) * (tw + gx), y = gy + Math.floor(i / 2) * (th + H * 0.05), s = lerp(0.9, 1, ease(k)), img = IM[c[0]];
      ctx.save(); ctx.globalAlpha = ease(k); ctx.translate(x + tw / 2, y + th / 2); ctx.scale(s, s); ctx.translate(-tw / 2, -th / 2);
      ctx.save(); rrect(0, 0, tw, th, 18); ctx.clip(); if (img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, tw, th); ctx.restore();
      rrect(0, 0, tw, th, 18); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
      label(c[1], x + tw / 2, y + th - 26, k, { size: 22, color: c[3] === "nein" ? ACCENT : "#2e9d5b" });
      icon(c[3], x + 36, y + 36, k, 22);
    });
    ctx.save(); ctx.fillStyle = INK; ctx.font = "900 30px " + FONT; ctx.textAlign = "center"; ctx.fillText("Was hilft?", W / 2, H * 0.075); ctx.restore();
  }

  function chapterAt(t) { var k = ""; A.LINES.forEach(function (L) { if (t >= L.t - 0.4) k = L.kap; }); return k; }
  function subAt(t) { var s = ""; SUBS.forEach(function (x) { if (t >= x[0] && t < x[1]) s = x[2]; }); return s; }

  var current = { shot: 0, said: "", kapitel: "" }, still = 20;
  function renderAt(t) {
    t = clamp(t, 0, A.DURATION);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#f4f1ea"; ctx.fillRect(0, 0, W, H);
    var si = shotAt(t), s = SHOTS[si], k = ease((t - s[0]) / (s[1] - s[0]));
    if (s[2] === "tipps") tips(t);
    else if (s[5] === "aufbau") { var c = keyCam(t, AUFBAU_CAM); drawImage(IM.h2, c[0], c[1], c[2]); }
    else drawImage(IM[s[2]], lerp(s[3][0], s[4][0], k), lerp(s[3][1], s[4][1], k), lerp(s[3][2], s[4][2], k));
    overlays(si, t);
    // weiche Überblendung an jedem Schnitt
    SHOTS.forEach(function (x, i) { if (!i) return; var d = Math.abs(t - x[0]); if (d < 0.18) { ctx.fillStyle = "rgba(244,241,234," + (1 - d / 0.18) * 0.9 + ")"; ctx.fillRect(0, 0, W, H); } });
    // Kapitelmarke
    var kap = chapterAt(t);
    if (kap && s[2] !== "tipps" && s[5] !== "fazit") { ctx.save(); ctx.font = "800 22px " + FONT; var w = ctx.measureText(kap).width + 36; rrect(W - w - 24, 20, w, 40, 20); ctx.fillStyle = BLUE; ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(kap, W - w / 2 - 24, 41); ctx.restore(); }
    // Untertitel
    var said = subAt(t);
    if (said) {
      ctx.save(); var size = 30; ctx.font = "700 " + size + "px " + FONT; while (ctx.measureText(said).width > W * 0.9 && size > 18) { size--; ctx.font = "700 " + size + "px " + FONT; }
      var w2 = ctx.measureText(said).width + 40; rrect(W / 2 - w2 / 2, H - 74, w2, 52, 14); ctx.fillStyle = "rgba(20,28,38,0.82)"; ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(said, W / 2, H - 47); ctx.restore();
    }
    // Abblende am Schluss
    var end = clamp((t - (A.DURATION - 1.2)) / 1.0, 0, 1); if (end > 0) { ctx.fillStyle = "rgba(244,241,234," + end + ")"; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.globalAlpha = end; ctx.fillStyle = INK; ctx.font = "900 48px " + FONT; ctx.textAlign = "center"; ctx.fillText("Herpes – einfach erklärt", W / 2, H / 2); ctx.restore(); }
    if (t < 0.35) { ctx.fillStyle = "rgba(244,241,234," + (1 - t / 0.35) + ")"; ctx.fillRect(0, 0, W, H); }
    current = { shot: si, said: said, kapitel: kap };
    return si;
  }

  // ---------- Ablauf ----------
  var running = false, withSound = false, clock = 0, last = null, offset = 0, frames = 0, startEl = document.getElementById("start");
  function songTime() { var t = withSound ? A.time() : null; return t === null ? clock - offset : t; }
  function frame(now) {
    requestAnimationFrame(frame);
    if (!running) { last = now; return; }
    clock += last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
    var t = songTime();
    if (t > A.DURATION + 0.5) { running = false; if (A.playing) A.stop(); if (startEl) startEl.hidden = false; var p = document.getElementById("play"); if (p) p.textContent = "▶ Nochmal"; return; }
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
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("800 20px " + FONT), document.fonts.load("900 20px " + FONT)]).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.herpes = {
    renderAt: renderAt, SHOTS: SHOTS, shotName: function (t) { return SHOTS[shotAt(t)][5]; }, EV: EV, SUBS: SUBS, at: at, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    get ready() { return loaded === NAMES.length; },
    setTime: function (t) { withSound = false; if (A.playing) A.stop(); offset = clock - t; }, duration: function () { return A.DURATION; }
  };
})();
