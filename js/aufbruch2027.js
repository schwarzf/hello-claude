/**
 * 2027 – motivierende Demo zum neuen Jahr (Canvas 2D, 1280×720).
 * Musik: „Rise Up“, eine Neujahrshymne, erzeugt mit Lyria 3.5 (Aufbruch2027Musik).
 *   Intro     – Nacht über der Stadt, die Uhr läuft auf Mitternacht, Countdown 3 · 2 · 1
 *   Refrain 1 – Mitternacht: Feuerwerk, die Funken formen „2027“
 *   Feier     – Feuerwerk über der Stadt im Takt, Konfetti
 *   Strophe 1 – „the old year waves goodbye“: 2026 zerfällt, Laternen tragen die Sorgen fort
 *   Pre       – der Horizont beginnt zu glühen
 *   Refrain 2 – Sonnenaufgang über den Hügeln, eine Läuferin startet: „RISE UP“
 *   Lauf      – Freunde laufen mit, das Tempo steigt
 *   Strophe 2 – RUN · BREATHE · LAUGH · LOVE
 *   Bridge    – Regen; wer fällt, steht wieder auf; kleine Schritte werden zum Weg
 *   Aufbau    – „Are you ready?“: zwölf Stufen, Januar bis Dezember
 *   Finale    – auf dem Gipfel: Fahne „2027“, Sonne, Feuerwerk, alle tanzen
 *   Outro     – „HAPPY NEW YEAR“ und „MAKE IT COUNT“
 * Jedes Bild ist eine reine Funktion der Zeit.
 */
(function () {
  "use strict";

  var M = window.Aufbruch2027Musik;
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var g = out.getContext("2d"), W = out.width, H = out.height;
  var BIG = '"Bebas Neue", Impact, sans-serif', SMALL = '"Montserrat", Arial, sans-serif';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function hex(c) { c = c.replace("#", ""); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function mixc(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
  function css(c, al) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (al === undefined ? 1 : al) + ")"; }
  function S(n) { return M.sectionStart(n); }
  function kicksIn(a, b) { var r = []; M.KICKS.forEach(function (k, i) { if (k >= a && k < b) r.push([k, i]); }); return r; }

  // ---------- Himmel: Schlüsselbilder über die ganze Zeit ----------
  var SKY = {
    night: ["#050816", "#141a44", "#2a2a66"], predawn: ["#1b1446", "#5a2d78", "#d8608a"], dawn: ["#3156a8", "#e9877a", "#ffc46e"],
    day: ["#2a74d8", "#68b2f0", "#d6f0ff"], rain: ["#1e2a38", "#3d4b5e", "#6b7b8e"], build: ["#0e0a2a", "#3a1f6e", "#9a4ab0"], golden: ["#3d66d0", "#f09a6a", "#ffe08a"]
  };
  var KEYS = [[0, "night"], [S("pre1"), "night"], [S("refrain2"), "predawn"], [S("refrain2") + 6, "dawn"], [S("lauf"), "day"], [S("pre2"), "day"],
    [S("bridge") + 1, "rain"], [S("aufbau") - 1.5, "rain"], [S("aufbau") + 0.5, "build"], [S("finale"), "golden"], [M.DURATION, "golden"]];
  function skyAt(t) {
    for (var i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) { var a = KEYS[i - 1], b = KEYS[i], k = ease((t - a[0]) / Math.max(0.001, b[0] - a[0])); return SKY[a[1]].map(function (c, j) { return mixc(hex(c), hex(SKY[b[1]][j]), k); }); }
    return SKY.golden.map(hex);
  }
  function sky(t) {
    var c = skyAt(t), gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, css(c[0])); gr.addColorStop(0.6, css(c[1])); gr.addColorStop(1, css(c[2]));
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  }
  function stars(t, al) {
    if (al <= 0) return;
    for (var i = 0; i < 160; i++) { var x = hash(i) * W, y = hash(i + 9) * H * 0.7, tw = 0.5 + 0.5 * Math.sin(t * 2 + i); g.fillStyle = "rgba(255,255,255," + (al * (0.25 + 0.6 * tw * hash(i + 3))).toFixed(3) + ")"; g.fillRect(x, y, hash(i + 5) > 0.9 ? 2 : 1, hash(i + 5) > 0.9 ? 2 : 1); }
  }
  // Stadt-Silhouette mit Fenstern
  function city(t, col, lit) {
    var x = 0, i = 0;
    while (x < W) {
      var w = 40 + hash(i * 3.1) * 70, h = 90 + hash(i * 5.7) * 190, top = H - h;
      g.fillStyle = col; g.fillRect(x, top, w + 1, h);
      if (hash(i * 2.2) > 0.7) g.fillRect(x + w / 2 - 2, top - 30, 4, 30);
      if (lit > 0) for (var wy = top + 12; wy < H - 10; wy += 16) for (var wx = x + 8; wx < x + w - 10; wx += 14) { var hv = hash(wx * 0.37 + wy * 1.13); if (hv > 0.62) { g.fillStyle = "rgba(255,210,130," + (lit * (hv > 0.9 ? 0.9 : 0.5)).toFixed(2) + ")"; g.fillRect(wx, wy, 6, 8); } }
      x += w; i++;
    }
  }
  // Hügel in Schichten
  function hills(t, cols, scroll) {
    cols.forEach(function (col, l) {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
      for (var x = 0; x <= W; x += 16) { var wx = x + scroll * (0.3 + l * 0.35); var y = H * (0.62 + l * 0.08) + Math.sin(wx * 0.004 + l * 2) * 40 + Math.sin(wx * 0.011 + l) * 18; g.lineTo(x, y); }
      g.lineTo(W, H); g.closePath(); g.fill();
    });
  }
  function hillY(x, scroll, l) { var wx = x + scroll * (0.3 + l * 0.35); return H * (0.62 + l * 0.08) + Math.sin(wx * 0.004 + l * 2) * 40 + Math.sin(wx * 0.011 + l) * 18; }
  function sun(x, y, r, al) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r * 4);
    gr.addColorStop(0, "rgba(255,250,220," + al + ")"); gr.addColorStop(0.25, "rgba(255,210,120," + (al * 0.8) + ")"); gr.addColorStop(1, "rgba(255,150,80,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 4, 0, 7); g.fill();
    g.fillStyle = "rgba(255,248,225," + al + ")"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function rays(x, y, al, rot) {
    if (al <= 0) return;
    g.save(); g.translate(x, y); g.rotate(rot); g.globalCompositeOperation = "lighter";
    for (var i = 0; i < 14; i++) { g.rotate(Math.PI * 2 / 14); g.fillStyle = "rgba(255,220,150," + (al * 0.08).toFixed(3) + ")"; g.beginPath(); g.moveTo(0, 0); g.lineTo(1400, -60); g.lineTo(1400, 60); g.closePath(); g.fill(); }
    g.restore();
  }

  // ---------- Figuren (Silhouetten) ----------
  /** pose: run (Laufphase oder null), up (Arme hoch 0…1), sit (0…1, am Boden) */
  function person(x, y, s, col, pose) {
    pose = pose || {};
    var run = pose.run, up = pose.up || 0, sit = pose.sit || 0, bob = run !== undefined && run !== null ? Math.abs(Math.sin(run)) * s * 0.06 : 0;
    var hipY = y - s * lerp(0.95, 0.35, sit) - bob, neckY = hipY - s * 0.62, lean = run !== undefined && run !== null ? s * 0.08 : 0;
    g.strokeStyle = col; g.fillStyle = col; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = s * 0.13;
    function limb(x0, y0, a1, l1, a2, l2) { var x1 = x0 + Math.sin(a1) * l1, y1 = y0 + Math.cos(a1) * l1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1 + Math.sin(a2) * l2, y1 + Math.cos(a2) * l2); g.stroke(); }
    // Beine
    if (run !== undefined && run !== null) { var a = Math.sin(run) * 0.9; limb(x, hipY, a, s * 0.48, a - 0.6 - Math.max(0, -Math.sin(run)) * 0.8, s * 0.48); limb(x, hipY, -a, s * 0.48, -a - 0.6 - Math.max(0, Math.sin(run)) * 0.8, s * 0.48); }
    else if (sit > 0.5) { limb(x, hipY, 1.4, s * 0.48, 0.1, s * 0.4); limb(x, hipY, 1.2, s * 0.48, 0.2, s * 0.4); }
    else { limb(x, hipY, 0.12, s * 0.48, 0.05, s * 0.48); limb(x, hipY, -0.12, s * 0.48, -0.05, s * 0.48); }
    // Rumpf, Kopf
    g.beginPath(); g.moveTo(x, hipY); g.lineTo(x + lean, neckY); g.stroke();
    g.beginPath(); g.arc(x + lean * 1.2, neckY - s * 0.2, s * 0.15, 0, 7); g.fill();
    // Arme
    if (run !== undefined && run !== null && up < 0.5) { var b = Math.sin(run) * 1.1; limb(x + lean, neckY + s * 0.05, -b, s * 0.34, -b + 1.3, s * 0.3); limb(x + lean, neckY + s * 0.05, b, s * 0.34, b + 1.3, s * 0.3); }
    else { var au = lerp(0.25, 2.7, up); limb(x + lean, neckY + s * 0.05, au, s * 0.36, au + lerp(0.3, 0.15, up), s * 0.32); limb(x + lean, neckY + s * 0.05, -au, s * 0.36, -au - lerp(0.3, 0.15, up), s * 0.32); }
  }

  // ---------- Feuerwerk und Konfetti ----------
  var FW = [[255, 210, 90], [255, 90, 120], [90, 200, 255], [170, 120, 255], [120, 255, 160], [255, 255, 255]];
  function firework(x, y, age, seed, big) {
    var life = 1.8; if (age < 0 || age > life) return;
    var n = big ? 90 : 60, col = FW[Math.floor(hash(seed) * FW.length)], col2 = FW[Math.floor(hash(seed + 1) * FW.length)];
    g.globalCompositeOperation = "lighter";
    if (age < 0.12) { g.fillStyle = css([255, 255, 230], 0.9 * (1 - age / 0.12)); g.beginPath(); g.arc(x, y, 30 * (age / 0.12 + 0.3), 0, 7); g.fill(); }
    for (var i = 0; i < n; i++) {
      var an = (i / n) * Math.PI * 2 + hash(seed + i) * 0.1, v = (big ? 330 : 240) * (0.7 + 0.3 * hash(seed + i * 1.7));
      var dr = 1 - Math.exp(-age * 2.2), px = x + Math.cos(an) * v * dr * 0.45, py = y + Math.sin(an) * v * dr * 0.45 + 60 * age * age;
      var al = clamp(1 - age / life, 0, 1), c = i % 3 ? col : col2, tw = hash(Math.floor(age * 20) + i) > 0.2 ? 1 : 0.3;
      g.fillStyle = css(c, al * tw); g.fillRect(px - 1.5, py - 1.5, 3, 3);
      g.fillStyle = css(c, al * 0.25); g.fillRect(px - 4, py - 4, 8, 8);
    }
    g.globalCompositeOperation = "source-over";
  }
  function fireworks(t, from, big) {
    kicksIn(Math.max(from, t - 2), t + 0.001).forEach(function (k) { firework(160 + hash(k[1]) * (W - 320), 90 + hash(k[1] + 4) * 220, t - k[0], k[1] * 7, big); });
  }
  function confetti(t, t0, n, al) {
    var age = t - t0; if (age < 0) return;
    var COL = ["#ffd25a", "#ff5a78", "#5ac8ff", "#aa78ff", "#78ffa0", "#ffffff"];
    for (var i = 0; i < n; i++) {
      var x = (hash(i) * W + Math.sin(age * (1 + hash(i + 2)) + i) * 30) % W, y = -20 + ((age * (60 + hash(i + 1) * 80) + hash(i + 5) * H) % (H + 40));
      g.save(); g.translate(x, y); g.rotate(age * 3 * (hash(i + 3) - 0.5) * 4); g.globalAlpha = al; g.fillStyle = COL[i % COL.length]; g.fillRect(-5, -3 * Math.abs(Math.cos(age * 4 + i)), 10, 6 * Math.abs(Math.cos(age * 4 + i)) + 1); g.restore();
    }
  }

  // ---------- „2027“ aus Funken ----------
  var TARGETS = null, TARGET_FONT_OK = false;
  function targets() {
    var fontOk = document.fonts && document.fonts.check ? document.fonts.check("400 300px " + BIG) : true;
    if (TARGETS && (TARGET_FONT_OK || !fontOk)) return TARGETS;
    var c = document.createElement("canvas"); c.width = 760; c.height = 300; var x = c.getContext("2d");
    x.fillStyle = "#fff"; x.font = "400 300px " + BIG; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("2027", 380, 160);
    var d = x.getImageData(0, 0, 760, 300).data, pts = [];
    for (var yy = 0; yy < 300; yy += 6) for (var xx = 0; xx < 760; xx += 6) if (d[(yy * 760 + xx) * 4 + 3] > 128) pts.push([xx - 380, yy - 160]);
    TARGETS = pts; TARGET_FONT_OK = fontOk; return pts;
  }
  /** Funken fliegen von (ox, oy) zum Schriftzug; k = 0…1 Fortschritt */
  function sparks2027(t, cx, cy, sc, k, ox, oy, al) {
    var pts = targets();
    g.globalCompositeOperation = "lighter";
    for (var i = 0; i < pts.length; i++) {
      var kk = ease(clamp(k * 1.4 - hash(i) * 0.4, 0, 1)), an = hash(i + 0.3) * 6.283, sp = 200 + hash(i + 0.7) * 400;
      var fx = ox + Math.cos(an) * sp * Math.min(1, k * 3), fy = oy + Math.sin(an) * sp * Math.min(1, k * 3) * 0.6;
      var x = lerp(fx, cx + pts[i][0] * sc, kk), y = lerp(fy, cy + pts[i][1] * sc, kk), tw = 0.6 + 0.4 * Math.sin(t * 9 + i * 1.7);
      var c = mixc([255, 200, 90], [255, 255, 240], hash(i + 2));
      g.fillStyle = css(c, al * tw); g.fillRect(x - 2, y - 2, 4, 4);
      g.fillStyle = css(c, al * 0.15 * tw); g.fillRect(x - 6, y - 6, 12, 12);
    }
    g.globalCompositeOperation = "source-over";
  }

  // ---------- Text ----------
  function bigText(s, x, y, size, col, al, glowCol, track) {
    if (al <= 0) return;
    g.save(); g.globalAlpha = al; g.font = "400 " + size + "px " + BIG; g.textAlign = "center"; g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = (track || 0) + "px";
    if (glowCol) { g.shadowColor = glowCol; g.shadowBlur = size * 0.3; }
    g.fillStyle = col; g.fillText(s, x, y); g.restore();
  }
  function smallText(s, x, y, size, col, al, track) {
    if (al <= 0) return;
    g.save(); g.globalAlpha = al; g.font = "700 " + size + "px " + SMALL; g.textAlign = "center"; g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = (track || 0) + "px";
    g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 8; g.fillStyle = col; g.fillText(s, x, y); g.restore();
  }
  /** Wort, das auf einem Zeitpunkt auftaucht und wieder verschwindet; Rückgabe: sichtbar? */
  function pop(t, t0, dur) { var k = t - t0; if (k < 0 || k > dur) return 0; return Math.min(ease(k / 0.25), ease((dur - k) / 0.4)); }
  function lineAt(i) { return M.LYRICS[i] ? M.LYRICS[i][0] : 1e9; }
  function findLine(re, from) { for (var i = 0; i < M.LYRICS.length; i++) if (M.LYRICS[i][0] >= (from || 0) && re.test(M.LYRICS[i][2])) return M.LYRICS[i][0]; return null; }

  var MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  var T321 = findLine(/three, two, one/i) || S("refrain1") - 1.3;
  var RUN_T = findLine(/run a little/i) || S("strophe2"), LAUGH_T = findLine(/laugh a little/i) || S("strophe2") + 4;
  var FALL_T = findLine(/if you fall/i) || S("bridge"), STEPS_T = findLine(/little steps/i) || S("bridge") + 8;
  var READY_T = findLine(/are you ready/i) || S("aufbau") + 1.5, FINAL_SHOUT = findLine(/^twenty twenty-seven/i, S("outro") - 1) || S("outro") + 7;
  var VIGNETTES = [[RUN_T, "RUN"], [RUN_T + (LAUGH_T - RUN_T) / 2, "BREATHE"], [LAUGH_T, "LAUGH"], [LAUGH_T + 2.3, "LOVE"]];

  var current = { section: "intro", lyric: "", countdown: "", year: 0, sunrise: 0, runners: 0, word: "", month: "", fireworks: 0, rain: 0, flag: false, standing: 1, steps: 0 };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)

  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, T = t - S(sec), beat = a.beatPhase;
    var st = { section: sec, lyric: "", countdown: "", year: 0, sunrise: 0, runners: 0, word: "", month: "", fireworks: 0, rain: 0, flag: false, standing: 1, steps: 0 };
    var night = ["intro", "refrain1", "feier", "strophe1", "pre1"].indexOf(sec) >= 0;
    if (!dry) { sky(t); stars(t, night ? 1 : sec === "aufbau" ? 0.6 : 0); }

    if (night) {
      // ---- Nacht: Stadt, Uhr, Countdown, Feuerwerk, 2027 ----
      var dawnK = sec === "pre1" ? ease(T / (S("refrain2") - S("pre1"))) : 0;
      if (!dry && dawnK > 0) { var gr = g.createRadialGradient(W / 2, H, 0, W / 2, H, 700); gr.addColorStop(0, "rgba(255,160,110," + (0.6 * dawnK) + ")"); gr.addColorStop(1, "rgba(255,120,120,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H); rays(W / 2, H + 40, dawnK, t * 0.05); }
      if (sec === "intro") {
        // Uhr: der Minutenzeiger läuft auf 12
        var k = clamp(t / T321, 0, 1), sec60 = 60 * (1 - k) * 0.75;
        if (!dry) {
          var cx = W / 2, cy = 260, r = 120, al = ease(t / 2);
          g.save(); g.globalAlpha = al; g.strokeStyle = "rgba(255,255,255,0.85)"; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke();
          for (var i = 0; i < 60; i++) { var an = i / 60 * Math.PI * 2, l = i % 5 ? 6 : 16; g.lineWidth = i % 5 ? 1.5 : 3; g.beginPath(); g.moveTo(cx + Math.sin(an) * (r - 6), cy - Math.cos(an) * (r - 6)); g.lineTo(cx + Math.sin(an) * (r - 6 - l), cy - Math.cos(an) * (r - 6 - l)); g.stroke(); }
          var hm = -sec60 / 3600 * Math.PI * 2 * 12, mm = -sec60 / 60 * Math.PI * 2 / 12 * 0.5, ss = -Math.floor(sec60 * 4) / 4 / 60 * Math.PI * 2;
          [[mm * 1, r * 0.55, 6], [mm * 12, r * 0.8, 4], [ss, r * 0.88, 1.5]].forEach(function (h) { g.lineWidth = h[2]; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(h[0]) * h[1], cy - Math.cos(h[0]) * h[1]); g.stroke(); });
          g.fillStyle = "#fff"; g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); g.restore();
          smallText("31 · 12 · 2026", W / 2, 430, 20, "#cfd6ff", ease((t - 2) / 2) * (1 - ease((t - T321 + 1) / 1)), 8);
        }
        // Countdown
        var cd = t >= T321 ? ["3", "2", "1"][Math.min(2, Math.floor((t - T321) / ((S("refrain1") - T321) / 3)))] : "";
        st.countdown = cd;
        if (!dry && cd) { var ck = ((t - T321) / ((S("refrain1") - T321) / 3)) % 1; bigText(cd, W / 2, 270, 260 + ck * 80, "#fff", 1 - ck * 0.6, "rgba(255,200,120,0.9)"); }
      } else {
        st.fireworks = kicksIn(t - 2, t + 0.001).length;
        if (!dry) fireworks(t, S("refrain1"), sec !== "strophe1");
        if (sec === "refrain1") {
          var yk = ease(T / 2.5); st.year = yk;
          if (!dry) { if (T < 0.5) { g.fillStyle = "rgba(255,255,255," + (0.9 * (1 - T / 0.5)) + ")"; g.fillRect(0, 0, W, H); } sparks2027(t, W / 2, 230, 0.9, T / 3, W / 2, 330, 1); smallText("HAPPY NEW YEAR", W / 2, 400, 26, "#fff", ease((T - 2.5) / 1), 14); }
        } else if (sec === "feier") {
          st.year = 1;
          if (!dry) { sparks2027(t, W / 2, 230, 0.9 + a.kick * 0.04, 1, W / 2, 330, 0.85); confetti(t, S("feier"), 140, 1); }
        } else if (sec === "strophe1") {
          // 2026 zerfällt, Laternen steigen auf
          var fall = ease(T / 6);
          if (!dry) {
            bigText("2026", W / 2, 230, 270, "rgba(255,255,255,0.75)", 1 - fall);
            for (var di = 0; di < 220 * fall; di++) { var dx = W / 2 + (hash(di) - 0.5) * 520 + T * 30 * hash(di + 1), dy = 230 + (hash(di + 2) - 0.5) * 200 - T * 20 * hash(di + 3); g.fillStyle = "rgba(255,255,255," + (0.6 * (1 - ease((T - 4) / 5))) + ")"; g.fillRect(dx, dy, 3, 3); }
            for (var li = 0; li < 26; li++) {
              var lt = T - 3 - hash(li) * 10; if (lt < 0) continue;
              var lx = 120 + hash(li + 4) * (W - 240) + Math.sin(lt * 0.8 + li) * 20, ly = H - 40 - lt * (35 + hash(li + 6) * 25), ls = 14 + hash(li + 8) * 10;
              var lg = g.createRadialGradient(lx, ly, 0, lx, ly, ls * 3); lg.addColorStop(0, "rgba(255,190,90,0.55)"); lg.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = lg; g.beginPath(); g.arc(lx, ly, ls * 3, 0, 7); g.fill();
              g.fillStyle = "rgba(255,200,110,0.95)"; g.beginPath(); g.moveTo(lx - ls * 0.6, ly - ls); g.lineTo(lx + ls * 0.6, ly - ls); g.lineTo(lx + ls * 0.45, ly + ls * 0.7); g.lineTo(lx - ls * 0.45, ly + ls * 0.7); g.closePath(); g.fill();
            }
          }
        }
      }
      if (!dry) city(t, sec === "pre1" ? css(mixc([8, 8, 24], [40, 20, 50], dawnK)) : "#07081a", 1 - dawnK * 0.5);
    } else if (sec === "refrain2" || sec === "lauf" || sec === "strophe2" || sec === "pre2") {
      // ---- Sonnenaufgang, Läuferinnen auf den Hügeln ----
      var sr = ease((t - S("refrain2")) / 8); st.sunrise = sr;
      var scrollV = (t - S("refrain2")) * (sec === "refrain2" ? 90 : sec === "lauf" ? 180 : 120) + (sec !== "refrain2" ? (S("lauf") - S("refrain2")) * 90 : 0);
      if (!dry) {
        sun(W * 0.68, lerp(H * 0.78, H * 0.3, sr), 46, 1); rays(W * 0.68, lerp(H * 0.78, H * 0.3, sr), 0.6 + a.kick * 0.4, t * 0.08);
        hills(t, ["#7a5aa8", "#4f3e86", "#2c2558"], scrollV);
      }
      var nRun = sec === "refrain2" ? 1 : sec === "lauf" ? 1 + Math.min(2, Math.floor(T / 2.2)) : 3;
      st.runners = nRun;
      if (!dry && sec !== "strophe2") for (var ri = 0; ri < nRun; ri++) { var rx = 420 - ri * 110, ry = hillY(rx, scrollV, 2); person(rx, ry, 80 - ri * 6, "#140f2a", { run: t * 9 + ri * 1.3 }); }
      if (sec === "refrain2") {
        var w1 = pop(t, S("refrain2"), 3.2);
        if (!dry) bigText("RISE UP", W / 2, 200, 170 + beat * 6, "#fff", w1, "rgba(255,190,110,0.9)", 8); if (w1 > 0) st.word = "RISE UP";
        var w2 = pop(t, findLine(/touch the sky/i, S("refrain2")) || S("refrain2") + 4, 3.5);
        if (!dry) bigText("TOUCH THE SKY", W / 2, 200, 120, "#fff", w2, "rgba(255,190,110,0.9)", 6); if (w2 > 0) st.word = "TOUCH THE SKY";
        var w3 = pop(t, findLine(/heartbeat/i, S("refrain2")) || S("refrain2") + 12, 4);
        if (!dry) bigText("ALIVE", W / 2, 200, 190 + beat * 10, "#fff", w3, "rgba(255,120,140,0.9)", 10); if (w3 > 0) st.word = "ALIVE";
      }
      if (sec === "strophe2") {
        // RUN · BREATHE · LAUGH · LOVE
        VIGNETTES.forEach(function (v, vi) {
          var al = pop(t, v[0], vi === 3 ? S("pre2") - v[0] : VIGNETTES[vi + 1][0] - v[0]);
          if (al <= 0) return; st.word = v[1];
          if (dry) return;
          var gx = W / 2, gy = hillY(W / 2, scrollV, 2);
          if (vi === 0) person(gx, gy, 110, "#140f2a", { run: t * 11 });
          if (vi === 1) { var br = 0.5 + 0.5 * Math.sin((t - v[0]) * 2.2); g.strokeStyle = "rgba(255,255,255," + (0.6 * al) + ")"; g.lineWidth = 3; g.beginPath(); g.arc(gx, gy - 70, 60 + br * 70, 0, 7); g.stroke(); person(gx, gy, 110, "#140f2a", { up: br * 0.5 }); }
          if (vi === 2) { for (var pi2 = 0; pi2 < 3; pi2++) person(gx - 120 + pi2 * 120, gy - Math.abs(Math.sin(t * 7 + pi2)) * 18, 95, "#140f2a", { up: 0.6 + 0.3 * Math.sin(t * 7 + pi2) }); smallText("HA HA HA", gx, gy - 190, 22, "#fff", al, 6); }
          if (vi === 3) { person(gx - 28, gy, 110, "#140f2a", { up: 0.35 }); person(gx + 28, gy, 104, "#140f2a", { up: 0.35 }); var hb = 1 + 0.12 * Math.sin(t * 8); g.save(); g.translate(gx, gy - 190); g.scale(hb, hb); g.fillStyle = "rgba(255,90,120," + al + ")"; g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(-40, -10, -22, -40, 0, -20); g.bezierCurveTo(22, -40, 40, -10, 0, 18); g.fill(); g.restore(); }
          bigText(v[1], W / 2, 130, 150, "#fff", al, "rgba(255,190,110,0.8)", 10);
        });
      }
      if (sec === "pre2" && !dry) { var pk = ease(T / (S("bridge") - S("pre2"))); g.fillStyle = "rgba(255,240,210," + (0.5 * pk) + ")"; g.fillRect(0, 0, W, H); }
    } else if (sec === "bridge") {
      // ---- Regen: wer fällt, steht wieder auf; kleine Schritte ----
      var stand = ease((t - FALL_T - 1.5) / 3.5); st.standing = stand; st.rain = 1 - ease((t - STEPS_T - 2) / 4);
      var steps = clamp(Math.floor((t - STEPS_T) / 0.45), 0, 14); st.steps = steps;
      if (!dry) {
        var ground = H * 0.78;
        g.fillStyle = "#1b2430"; g.fillRect(0, ground, W, H - ground);
        var lightK = ease((t - STEPS_T) / 6); var lg2 = g.createRadialGradient(W * 0.85, ground, 0, W * 0.85, ground, 500); lg2.addColorStop(0, "rgba(255,210,150," + (0.7 * lightK) + ")"); lg2.addColorStop(1, "rgba(255,180,120,0)"); g.fillStyle = lg2; g.fillRect(0, 0, W, H);
        for (var fp = 0; fp < steps; fp++) { var fx = 360 + fp * 55, fy = ground + 14 + (fp % 2 ? 8 : -8); g.fillStyle = "rgba(255,225,170," + (0.5 + 0.5 * lightK) + ")"; g.beginPath(); g.ellipse(fx, fy, 10, 5, 0, 0, 7); g.fill(); }
        var walkX = 300 + Math.max(0, t - STEPS_T) * 55 / 0.45 * 0.9;
        person(Math.min(walkX, 1100), ground, 120, "#0b0f16", t > STEPS_T ? { run: t * 5 } : { sit: 1 - stand, up: 0 });
        var rainA = st.rain;
        g.strokeStyle = "rgba(190,210,235," + (0.45 * rainA) + ")"; g.lineWidth = 1.5;
        for (var rd = 0; rd < 260; rd++) { var rx2 = (hash(rd) * W + t * 60) % W, ry2 = (hash(rd + 1) * H + t * (700 + hash(rd + 2) * 300)) % H; g.beginPath(); g.moveTo(rx2, ry2); g.lineTo(rx2 - 4, ry2 + 18); g.stroke(); }
        smallText("STAND UP", W / 2, 200, 34, "#fff", pop(t, FALL_T + 2, 4) , 18);
        smallText("SMALL STEPS", W / 2, 200, 34, "#fff", pop(t, STEPS_T + 0.5, 4.5), 18);
      }
    } else if (sec === "aufbau") {
      // ---- zwölf Stufen: Januar bis Dezember ----
      var L = S("finale") - S("aufbau"), kk2 = clamp(T / L, 0, 1), lit = Math.min(12, Math.ceil(12 * Math.pow(Math.min(1, kk2 / 0.88), 0.8)));
      st.month = lit > 0 ? MONTHS[lit - 1] : "";
      if (!dry) {
        for (var m = 0; m < 12; m++) {
          var bx = 120 + m * 88, by = H - 80 - m * 38, on = m < lit;
          g.fillStyle = on ? css(mixc([255, 160, 80], [255, 240, 160], m / 11)) : "rgba(255,255,255,0.08)"; g.fillRect(bx, by, 84, 12);
          if (on) { g.fillStyle = "rgba(255,200,120,0.18)"; g.fillRect(bx, by - 30, 84, 30); }
          smallText(MONTHS[m], bx + 42, by + 30, 15, on ? "#fff" : "rgba(255,255,255,0.35)", 1, 4);
        }
        var cm = Math.max(0, lit - 1), px2 = 120 + cm * 88 + 42, py2 = H - 80 - cm * 38;
        person(px2, py2, 70, "#fff", { run: t * 12 });
        smallText("ARE YOU READY?", W / 2, 110, 44, "#fff", pop(t, READY_T, 2.4), 14);
        smallText("HERE WE GO!", W / 2, 110, 54, "#ffd27a", pop(t, READY_T + 2.4, S("finale") - READY_T - 2.4 + 0.3), 16);
      }
    } else if (sec === "finale") {
      // ---- Gipfel: Fahne, Sonne, Feuerwerk, alle tanzen ----
      st.flag = true; st.fireworks = kicksIn(t - 2, t + 0.001).length;
      if (!dry) {
        if (T < 0.4) { g.fillStyle = "rgba(255,255,255," + (1 - T / 0.4) + ")"; g.fillRect(0, 0, W, H); }
        sun(W / 2, H * 0.36, 60 + a.kick * 6, 1); rays(W / 2, H * 0.36, 0.9 + a.kick * 0.5, t * 0.1);
        fireworks(t, S("finale"), true);
        // Gipfel
        g.fillStyle = "#3b2a6e"; g.beginPath(); g.moveTo(0, H); g.lineTo(W * 0.5, H * 0.62); g.lineTo(W, H); g.closePath(); g.fill();
        g.fillStyle = "#2a1f55"; g.beginPath(); g.moveTo(-100, H); g.lineTo(W * 0.22, H * 0.78); g.lineTo(W * 0.5, H); g.closePath(); g.fill(); g.beginPath(); g.moveTo(W * 0.5, H); g.lineTo(W * 0.8, H * 0.76); g.lineTo(W + 100, H); g.closePath(); g.fill();
        var topX = W * 0.5, topY = H * 0.62;
        g.strokeStyle = "#fff"; g.lineWidth = 4; g.beginPath(); g.moveTo(topX + 30, topY); g.lineTo(topX + 30, topY - 150); g.stroke();
        g.fillStyle = "#ff5a6e"; g.beginPath(); g.moveTo(topX + 32, topY - 150);
        for (var fl = 0; fl <= 20; fl++) g.lineTo(topX + 32 + fl * 6, topY - 150 + Math.sin(t * 6 - fl * 0.4) * 5 * fl / 20);
        for (fl = 20; fl >= 0; fl--) g.lineTo(topX + 32 + fl * 6, topY - 100 + Math.sin(t * 6 - fl * 0.4) * 5 * fl / 20);
        g.closePath(); g.fill();
        bigText("2027", topX + 92, topY - 125, 38, "#fff", 1);
        person(topX - 10, topY, 100, "#140f2a", { up: 0.75 + 0.25 * Math.sin(t * 7.5) });
        for (var dn = 0; dn < 6; dn++) { var ddx = [150, 260, 370, 910, 1020, 1130][dn]; person(ddx, H - 20 - Math.abs(Math.sin(t * 7.8 + dn)) * 14, 80, "#140f2a", { up: 0.5 + 0.5 * Math.abs(Math.sin(t * 3.9 + dn)) }); }
        confetti(t, S("finale"), 160, 1);
        bigText("RISE UP", W / 2, 120, 150 + beat * 8, "#fff", pop(t, S("finale"), 3), "rgba(255,200,120,0.9)", 8);
      }
      if (pop(t, S("finale"), 3) > 0) st.word = "RISE UP";
    } else {
      // ---- Outro: HAPPY NEW YEAR, MAKE IT COUNT ----
      st.year = 1; st.fireworks = kicksIn(t - 2, t + 0.001).length;
      if (!dry) {
        sun(W / 2, H * 0.95, 80, 1); rays(W / 2, H * 0.95, 1, t * 0.06);
        fireworks(t, S("outro"), true);
        if (T < 0.4) { g.fillStyle = "rgba(255,255,255," + (1 - T / 0.4) + ")"; g.fillRect(0, 0, W, H); }
        sparks2027(t, W / 2, 250, 1.05, 0.3 + T / 3, W / 2, 360, 1);
        smallText("HAPPY NEW YEAR", W / 2, 440, 34, "#fff", ease((T - 1.2) / 1), 18);
        smallText("MAKE IT COUNT", W / 2, 500, 28, "#fff", ease((T - 3) / 1), 14);
        confetti(t, S("outro"), 120, 1);
      }
    }

    // ---- Liedzeile unten, schlicht ----
    var ly = M.lyric(t);
    if (ly) {
      st.lyric = ly.text;
      if (!dry && sec !== "intro") smallText(ly.text.replace(/[()]/g, ""), W / 2, H - 40, 20, "#fff", Math.min(ease(ly.p / 0.1), ease((1 - ly.p) / 0.1)) * 0.92, 1);
    }
    if (!dry) { var fade = Math.min(ease(t / 1.2), ease((M.DURATION - t) / 1.5)); if (fade < 1) { g.fillStyle = "rgba(0,0,0," + (1 - fade).toFixed(3) + ")"; g.fillRect(0, 0, W, H); } }
    current = st;
    return sec;
  }

  DemoRunner.run("aufbruch2027", {
    music: M, render: renderAt, state: function () { return current; }, bpm: false, still: S("finale") + 5, fonts: ["400 300px " + BIG, "700 20px " + SMALL],
    parts: { intro: "Countdown", refrain1: "Mitternacht", feier: "Feuerwerk", strophe1: "Abschied von 2026", pre1: "Morgengrauen", refrain2: "Sonnenaufgang", lauf: "Lauf", strophe2: "Run · Breathe · Laugh · Love", pre2: "Licht", bridge: "Aufstehen", aufbau: "Zwölf Monate", finale: "Gipfel", outro: "Happy New Year" },
    api: { get dry() { return dry; }, set dry(v) { dry = !!v; }, months: MONTHS }
  });
})();
