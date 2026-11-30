/**
 * Der Jäger und seine Beute – ein Kurzfilm (~21 s) im Stil einer Tierdoku-Parodie.
 * Die sechs Einstellungen sind KI-gemalte Bilder (Gemini, img/jaeger/); bewegt
 * werden sie hier per Code: langsame Kamerafahrten wie im Naturfilm, ein
 * Kriechen mit leichtem Wippen, eine wackelnde Gurke, der Schreck-Sprung mit
 * Kamerastoß, Kinobalken, Bauchbinde und einzeilige Untertitel.
 * Jedes Bild ist eine reine Funktion der Zeit (renderAt).
 */
(function () {
  "use strict";

  var A = window.JaegerMusik;
  var canvas = document.getElementById("demo");
  if (!canvas || !A) return;
  var ctx = canvas.getContext("2d");
  var W = canvas.width, H = canvas.height, IW = 1376, IH = 768, BAR = Math.round(H * 0.105);
  var CAP = '"Archivo Black", "Arial Black", sans-serif', DOC = '"Cormorant Garamond", Georgia, serif';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hash(n) { var h = Math.sin(n * 127.1 + 31.7) * 43758.5453; return h - Math.floor(h); }

  var imgs = [], loaded = 0;
  for (var i = 1; i <= 6; i++) { var im = new Image(); im.onload = function () { loaded++; if (!running) renderAt(still); }; im.src = "img/jaeger/szene" + i + ".jpg?v=202611302232"; imgs.push(im); }

  /**
   * Einstellungen: [von, bis, Bild, Kamera am Anfang, Kamera am Ende]
   * Kamera = [Mitte x, Mitte y, Zoom] in Bildpixeln (Zoom 1 = ganzes Bild)
   */
  var SHOTS = [
    [0, 5.6, 0, [700, 400, 1.0], [470, 430, 1.32]],          // Savanne Wohnzimmer, langsam auf die Katze
    [5.6, 10.3, 1, [690, 360, 1.05], [700, 400, 1.3]],        // Anschleichen
    [10.3, 10.95, 2, [660, 460, 1.25], [665, 470, 1.4]],      // die Gurke
    [10.95, 14.15, 3, [688, 384, 1.12], [688, 384, 1.0]],    // Schreck-Sprung
    [14.15, 17.3, 4, [688, 420, 1.0], [700, 500, 1.35]],      // hinter der Socke
    [17.3, A.DURATION, 5, [688, 400, 1.0], [688, 330, 1.45]]  // Großaufnahme: Warten auf den Tod
  ];
  var CAPTIONS = [[0, 0, 0.47, "Hier sehen wir den Löwen der Vorstadt."], [0, 0.47, 1, "Seit drei Stunden jagt er seine Beute."], [1, 0, 0.45, "Er nähert sich vorsichtig."], [1, 0.45, 1, "Jeder Fehler könnte sein letzter sein."],
    [2, 0, 1, "Die Gurke bewegt sich."], [3, 0, 1, "Der Löwe hat eine neue Strategie entwickelt."], [4, 0, 1, "Er wartet auf den Tod."]];

  function shotAt(t) { for (var i = 0; i < SHOTS.length; i++) if (t < SHOTS[i][1]) return i; return SHOTS.length - 1; }

  /** Bild mit Kamera zeichnen (Mitte cx, cy im Bild, Zoom z), dazu optional Versatz/Drehung */
  function drawShot(img, cx, cy, z, dx, dy, rot) {
    var scale = Math.max(W / IW, H / IH) * z;
    ctx.save(); ctx.translate(W / 2 + (dx || 0), H / 2 + (dy || 0)); if (rot) ctx.rotate(rot); ctx.scale(scale, scale);
    var hw = W / 2 / scale, hh = H / 2 / scale; cx = clamp(cx, hw, IW - hw); cy = clamp(cy, hh, IH - hh);   // nie über den Bildrand hinaus
    ctx.translate(-cx, -cy);
    if (img.complete && img.naturalWidth) ctx.drawImage(img, 0, 0, IW, IH); else { ctx.fillStyle = "#3a2a1a"; ctx.fillRect(0, 0, IW, IH); }
    ctx.restore();
    return { scale: scale, cx: cx, cy: cy };
  }
  /** Gurke im Bild 3 wackeln lassen: Ausschnitt um die Gurke leicht drehen */
  function wobbleCucumber(img, cam, ang) {
    var gx = 667, gy = 480, rx = 440, ry = 150;
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.scale(cam.scale, cam.scale); ctx.translate(-cam.cx, -cam.cy);
    ctx.beginPath(); ctx.ellipse(gx, gy, rx, ry, 0, 0, Math.PI * 2); ctx.clip();
    ctx.translate(gx, gy + 60); ctx.rotate(ang); ctx.translate(-gx, -(gy + 60));
    ctx.drawImage(img, 0, 0, IW, IH);
    ctx.restore();
  }

  function captionText(t) {
    var said = "";
    CAPTIONS.forEach(function (c) { var L = A.LINES[c[0]], a = L.t + c[1] * L.d, b = L.t + c[2] * L.d + (c[2] === 1 ? 0.3 : 0); if (t >= a && t < b) said = c[3]; });
    return said;
  }
  function fitText(str, size, maxW) { ctx.font = size + "px " + CAP; while (ctx.measureText(str).width > maxW && size > 10) { size--; ctx.font = size + "px " + CAP; } return size; }

  var current = { shot: 0, said: "" }, still = 6.5;
  function renderAt(t) {
    t = clamp(t, 0, A.DURATION);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
    var si = shotAt(t), s = SHOTS[si], k = (t - s[0]) / (s[1] - s[0]), img = imgs[s[2]];
    var e = si === 3 ? 1 - Math.pow(1 - clamp(k, 0, 1), 3) : ease(k);   // Sprung: schnell, dann ausklingend
    var cx = lerp(s[3][0], s[4][0], e), cy = lerp(s[3][1], s[4][1], e), z = lerp(s[3][2], s[4][2], e), dx = 0, dy = 0, rot = 0;
    if (si === 1) { dy = Math.sin(t * 5.2) * 2.2; dx = Math.sin(t * 2.6) * 1.5; }   // Wippen beim Kriechen (Handkamera)
    if (si === 3) {   // Kamerastoß beim Sprung, die Katze „fliegt“ nach oben
      var hit = Math.max(0, 1 - (t - s[0]) / 0.45); dx = (hash(Math.floor(t * 60)) - 0.5) * 26 * hit; dy = (hash(Math.floor(t * 60) + 7) - 0.5) * 20 * hit + (1 - ease((t - s[0]) / 0.5)) * 60; rot = (hash(Math.floor(t * 60) + 3) - 0.5) * 0.03 * hit;
    }
    if (si === 5) { dx = Math.sin(t * 31) * 0.8 * clamp((t - 18) / 1, 0, 1); }   // Zittern vor Angst
    var cam = drawShot(img, cx, cy, z, dx, dy, rot);
    if (si === 2) {   // die Gurke bewegt sich – ein kleines, bedrohliches Kippeln
      var gk = t - A.GURKE, ang = gk > 0 ? Math.sin(gk * 22) * 0.05 * Math.exp(-gk * 3.5) : 0;
      if (ang) wobbleCucumber(img, cam, ang);
    }
    if (si === 3 && t - s[0] < 0.12) { ctx.fillStyle = "rgba(255,255,255," + (0.6 * (1 - (t - s[0]) / 0.12)) + ")"; ctx.fillRect(0, 0, W, H); }   // Schreck-Blitz
    // kurze Schwarzblende zwischen manchen Einstellungen (wie im Naturfilm)
    [5.6, 14.15, 17.3].forEach(function (c) { var d = Math.abs(t - c); if (d < 0.16) { ctx.fillStyle = "rgba(0,0,0," + (1 - d / 0.16) * 0.85 + ")"; ctx.fillRect(0, 0, W, H); } });
    if (t < 0.5) { ctx.fillStyle = "rgba(0,0,0," + (1 - t / 0.5) + ")"; ctx.fillRect(0, 0, W, H); }
    // Filmkorn und warme Vignette
    var g = ctx.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.7); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(20,10,0,0.45)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // Kinobalken
    ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, BAR); ctx.fillRect(0, H - BAR, W, BAR);
    // Bauchbinde wie in einer Tierdoku
    var lt = clamp(Math.min((t - 1.0) / 0.5, (5.2 - t) / 0.5), 0, 1);
    if (lt > 0) {
      ctx.save(); ctx.globalAlpha = lt; var x0 = W * 0.06, y0 = H * 0.17;
      ctx.fillStyle = "rgba(255,240,200,0.9)"; ctx.fillRect(x0, y0, 4, H * 0.14);
      ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 6;
      ctx.fillStyle = "#fff8e8"; ctx.font = "italic " + Math.round(H * 0.072) + "px " + DOC; ctx.fillText("Felis catus suburbanus", x0 + 12, y0);
      ctx.fillStyle = "rgba(255,240,210,0.85)"; ctx.font = Math.round(H * 0.042) + "px " + DOC; ctx.fillText("Wohnzimmer, Reihenhaus · 16:42 Uhr", x0 + 12, y0 + H * 0.085);
      ctx.restore();
    }
    // Untertitel (einzeilig, nach Sinnabschnitten)
    var said = captionText(t);
    if (said) {
      var size = fitText(said, Math.round(H * 0.047), W * 0.92), y = H - BAR / 2;   // in den unteren Kinobalken
      ctx.save(); ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"; ctx.lineWidth = size * 0.22; ctx.strokeStyle = "#141008";
      ctx.strokeText(said, W / 2, y); ctx.fillStyle = "#fffaf0"; ctx.fillText(said, W / 2, y); ctx.restore();
    }
    // Abspann
    var end = clamp((t - 20.2) / 0.6, 0, 1);
    if (end > 0) {
      ctx.fillStyle = "rgba(0,0,0," + end * 0.8 + ")"; ctx.fillRect(0, 0, W, H);
      ctx.save(); ctx.globalAlpha = end; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#fff4dc";
      ctx.font = Math.round(H * 0.08) + "px " + CAP; ctx.fillText("Der Jäger und seine Beute", W / 2, H * 0.46);
      ctx.font = "italic " + Math.round(H * 0.045) + "px " + DOC; ctx.fillText("Eine Naturdokumentation", W / 2, H * 0.58); ctx.restore();
    }
    current = { shot: si, said: said, loaded: loaded };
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
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load("20px " + CAP), document.fonts.load("italic 20px " + DOC)]).then(function () { if (!running) renderAt(still); }).catch(function () {});
  renderAt(still);
  requestAnimationFrame(frame);

  window.jaeger = {
    renderAt: renderAt, SHOTS: SHOTS, get state() { return current; }, get frames() { return frames; }, get running() { return running; },
    get ready() { return loaded === 6; },
    setTime: function (t) { withSound = false; if (A.playing) A.stop(); offset = clock - t; }, duration: function () { return A.DURATION; }
  };
})();
