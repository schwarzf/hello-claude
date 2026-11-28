/**
 * MiauAIMusik – „MIAU.AI“: eigene Komposition, die zusammen mit der KI
 * „lernt“. Erst Computer-Piepser, dann ein 4-Kanal-Tracker-Modul mit
 * 8-Bit-Körnung (wie auf dem Amiga), im latenten Raum moderne Flächen, beim
 * Upscaling ein Drop mit Supersaw und Sidechain, im Finale das Miau-Motiv als
 * Synthwave-Hymne – und zum Schluss leise Glocken für die Botschaft.
 * Jedes Ereignis trägt seine „Epoche“ (era): 0 = Piepser, 1 = Tracker, 2 = modern.
 */
(function (global) {
  "use strict";

  var BPM = 120, BEAT = 60 / BPM, BAR = 4;
  var SECTIONS = [{ name: "boot", bars: 6 }, { name: "training", bars: 12 }, { name: "entrauschen", bars: 12 }, { name: "latent", bars: 12 }, { name: "upscaling", bars: 12 }, { name: "finale", bars: 14 }];
  (function () { var b = 0; SECTIONS.forEach(function (s) { s.start = b; b += s.bars; }); })();
  var TOTAL_BARS = SECTIONS.reduce(function (n, s) { return n + s.bars; }, 0);
  var DURATION = TOTAL_BARS * BAR * BEAT + 4;
  function sec(name) { return SECTIONS.filter(function (s) { return s.name === name; })[0]; }
  function at(name, bar, beat) { return (sec(name).start + bar) * BAR + (beat || 0); }
  var CH = { Am: [45, [57, 60, 64]], F: [41, [57, 60, 65]], C: [36, [55, 60, 64]], G: [43, [55, 59, 62]], Fmaj7: [41, [57, 60, 64]], Em: [40, [55, 59, 64]], Dm: [38, [57, 62, 65]] };
  // das Miau-Motiv (2 Takte): [Schlag, Länge, Ton]
  var MOTIF = [[0, 0.5, 72], [0.5, 0.5, 76], [1, 1, 79], [2, 0.5, 76], [2.5, 0.5, 74], [3, 1, 72], [4, 1, 69], [5, 0.5, 72], [5.5, 0.5, 74], [6, 2, 67]];
  // Wann wechselt die Grafik-Epoche? (für Bild und Ton)
  var ERA = [{ t: 0, era: 0 }, { t: at("training", 0), era: 1 }, { t: at("latent", 0), era: 2 }];
  function hash(n) { var h = Math.sin(n * 91.7 + 13.1) * 43758.5453; return h - Math.floor(h); }

  function build() {
    var S = { lead: [], bass: [], arp: [], pad: [], drums: [], sfx: [] };
    function motif(t, era, shift, v) { MOTIF.forEach(function (n) { S.lead.push({ t: t + n[0], d: n[1] * 0.9, midi: n[2] + (shift || 0), v: v, era: era }); }); }
    function arp(t, ch, era, v, speed) { var ns = CH[ch][1], n = 4 * (speed || 4); for (var i = 0; i < n; i++) S.arp.push({ t: t + i / (speed || 4), d: 0.9 / (speed || 4), midi: ns[i % 3] + 12 + (i % 6 > 2 ? 12 : 0), v: v, era: era }); }
    function bass(t, ch, era, v, pat) { var r = CH[ch][0]; (pat || [[0, 0.45, 0], [0.5, 0.45, 12], [1, 0.45, 0], [1.5, 0.45, 12], [2, 0.45, 0], [2.5, 0.45, 12], [3, 0.45, 7], [3.5, 0.45, 12]]).forEach(function (p) { S.bass.push({ t: t + p[0], d: p[1], midi: r + p[2], v: v, era: era }); }); }
    function drums(t, kind, v) {
      if (kind === "tracker") { S.drums.push({ t: t, type: "k8", v: v }, { t: t + 1.5, type: "k8", v: v * 0.8 }, { t: t + 2, type: "k8", v: v }, { t: t + 1, type: "s8", v: v }, { t: t + 3, type: "s8", v: v }); for (var i = 0; i < 8; i++) S.drums.push({ t: t + i / 2, type: "h8", v: v * (i % 2 ? 0.5 : 0.8) }); }
      else if (kind === "soft") { S.drums.push({ t: t, type: "k", v: v * 0.6 }, { t: t + 2, type: "k", v: v * 0.6 }); for (var j = 0; j < 4; j++) S.drums.push({ t: t + j + 0.5, type: "h", v: v * 0.4 }); }
      else if (kind === "four") { for (var k = 0; k < 4; k++) S.drums.push({ t: t + k, type: "k", v: v }, { t: t + k + 0.5, type: "o", v: v * 0.5 }); S.drums.push({ t: t + 1, type: "c", v: v * 0.8 }, { t: t + 3, type: "c", v: v * 0.8 }); }
    }
    function roll(t, beats, v) { for (var i = 0; i < beats * 4; i++) { var k = i / (beats * 4); if (k < 0.5 && i % 2) continue; S.drums.push({ t: t + i / 4, type: "s", v: v * (0.3 + 0.7 * k) }); } }
    var b, t, ch, prog = ["Am", "F", "C", "G"];

    // Boot: Computer-Piepser, der erste Versuch geht schief
    for (b = 0; b < 6; b++) { t = at("boot", b); for (var i = 0; i < 8; i++) if (hash(b * 8 + i) > 0.35) S.lead.push({ t: t + i / 2, d: 0.12, midi: 72 + Math.floor(hash(i + b * 3) * 24), v: 0.35, era: 0 }); }
    S.sfx.push({ t: at("boot", 2, 0), type: "ding" }, { t: at("boot", 3, 0), type: "fehler" }, { t: at("boot", 4, 2), type: "fehler" });
    motif(at("boot", 4), 0, 0, 0.45);

    // Training: Tracker-Modul, Fehlerkurve fällt; jede vierte Takt ein „Epochen“-Arpeggio
    for (b = 0; b < 12; b++) {
      t = at("training", b); ch = prog[b % 4];
      bass(t, ch, 1, 0.8); arp(t, ch, 1, b < 4 ? 0.4 : 0.55); drums(t, "tracker", b < 2 ? 0.6 : 0.85);
      if (b % 4 === 0) S.sfx.push({ t: t, type: "epoche" });
    }
    motif(at("training", 4), 1, 0, 0.7); motif(at("training", 8), 1, 12, 0.7); motif(at("training", 10), 1, 0, 0.7);

    // Entrauschen: aus Rauschen wird eine Katze; drei Grafik-Epochen, jede klingt voller
    for (b = 0; b < 12; b++) {
      t = at("entrauschen", b); ch = prog[b % 4];
      var era = b < 8 ? 1 : 2;
      bass(t, ch, era, 0.8); arp(t, ch, era, 0.45, b < 4 ? 4 : 8); drums(t, b < 8 ? "tracker" : "soft", 0.8);
      if (b >= 4) S.pad.push({ t: t, d: 4, notes: CH[ch][1], v: (b - 3) * 0.06 });
    }
    S.sfx.push({ t: at("entrauschen", 0), type: "rauschen", d: 48 }, { t: at("entrauschen", 4), type: "levelup" }, { t: at("entrauschen", 8), type: "levelup" });
    motif(at("entrauschen", 2), 1, 0, 0.6); motif(at("entrauschen", 6), 1, 0, 0.65); motif(at("entrauschen", 10), 2, 0, 0.7);

    // Latenter Raum: schwebende Flächen, Glocken, ein weicher Beat
    for (b = 0; b < 12; b++) {
      t = at("latent", b); ch = ["Fmaj7", "G", "Em", "Am"][b % 4];
      S.pad.push({ t: t, d: 4, notes: CH[ch][1].map(function (m) { return m + 12; }), v: 0.5 });
      bass(t, ch, 2, 0.28, [[0, 1.8, 12], [2, 1.8, 12]]);
      for (var k = 0; k < 8; k++) if (hash(b * 8 + k + 100) > 0.4) S.arp.push({ t: t + k / 2, d: 1.5, midi: CH[ch][1][k % 3] + 24, v: 0.35, era: 2, bell: true });
      if (b >= 4) drums(t, "soft", 0.7);
    }
    S.sfx.push({ t: at("latent", 0), type: "whoosh" }, { t: at("latent", 8), type: "whoosh" });
    motif(at("latent", 6), 2, 0, 0.5);

    // Upscaling: Pixel → Voxel → glatt; Aufbau mit Wirbel, dann der Drop
    for (b = 0; b < 12; b++) {
      t = at("upscaling", b); ch = prog[b % 4];
      if (b < 4) { arp(t, ch, 1, 0.5); bass(t, ch, 1, 0.7); drums(t, "tracker", 0.7); }
      else if (b < 8) { arp(t, ch, 2, 0.45, 8); bass(t, ch, 2, 0.8); S.pad.push({ t: t, d: 4, notes: CH[ch][1], v: 0.3 + (b - 4) * 0.1, saw: true }); if (b < 6) drums(t, "four", 0.8); }
      else { drums(t, "four", 1); bass(t, ch, 2, 1, [[0.5, 0.4, 0], [1.5, 0.4, 0], [2.5, 0.4, 0], [3.5, 0.4, 12]]); S.pad.push({ t: t, d: 4, notes: CH[ch][1], v: 0.55, saw: true }); }
    }
    S.sfx.push({ t: at("upscaling", 4), type: "glitch" }, { t: at("upscaling", 6), type: "riser", d: 8 }, { t: at("upscaling", 8), type: "glitch" }, { t: at("upscaling", 8), type: "boom" });
    roll(at("upscaling", 6), 8, 0.85);
    motif(at("upscaling", 8), 2, 12, 0.85); motif(at("upscaling", 10), 2, 12, 0.85);

    // Finale: Synthwave-Hymne, dann leise Glocken für die Botschaft
    for (b = 0; b < 14; b++) {
      t = at("finale", b); ch = ["C", "G", "Am", "F"][b % 4];
      if (b < 8) { drums(t, "four", 0.95); bass(t, ch, 2, 0.95, [[0.5, 0.4, 0], [1.5, 0.4, 0], [2.5, 0.4, 0], [3.5, 0.4, 12]]); S.pad.push({ t: t, d: 4, notes: CH[ch][1], v: 0.5, saw: true }); arp(t, ch, 2, 0.4, 8); }
      else { S.pad.push({ t: t, d: 4, notes: CH[ch][1].map(function (m) { return m + 12; }), v: 0.45 }); for (var q = 0; q < 4; q++) S.arp.push({ t: t + q, d: 2, midi: CH[ch][1][q % 3] + 24, v: 0.3, era: 2, bell: true }); }
    }
    motif(at("finale", 0), 2, 0, 0.9); motif(at("finale", 2), 2, 0, 0.9); motif(at("finale", 4), 2, 12, 0.9); motif(at("finale", 6), 2, 12, 0.9);
    motif(at("finale", 11), 0, 12, 0.4);   // ganz zum Schluss: das Motiv noch einmal als Piepser – wie am Anfang
    t = at("finale", 13); S.pad.push({ t: t, d: 4, notes: [60, 64, 67, 72], v: 0.5 }); S.bass.push({ t: t, d: 4, midi: 36, v: 0.6, era: 2 });

    Object.keys(S).forEach(function (k) { S[k].sort(function (x, y) { return x.t - y.t; }); });
    return S;
  }
  var song = build();

  function at2(time) {
    var beat = time / BEAT, bar = Math.floor(beat / BAR), s, i;
    if (bar >= TOTAL_BARS) return { section: "ende", index: SECTIONS.length, bar: bar - TOTAL_BARS, beat: beat, inBar: beat % BAR, progress: 1 };
    for (i = 0; i < SECTIONS.length; i++) if (bar < SECTIONS[i].start + SECTIONS[i].bars) { s = SECTIONS[i]; break; }
    return { section: s.name, index: i, bar: bar - s.start, beat: beat, inBar: beat % BAR, progress: (beat / BAR - s.start) / s.bars };
  }
  function sectionStart(name) { return sec(name).start * BAR * BEAT; }

  // ---------- Klangerzeugung ----------

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tanhCurve(drive, ceiling) { var n = 2048, c = new Float32Array(n), norm = Math.tanh(drive); for (var i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * drive) / norm * ceiling; return c; }
  function crushCurve(levels) { var n = 4096, c = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; c[i] = Math.round(x * levels) / levels; } return c; }
  function makeNoise(ctx, seconds) { var n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), s = 77; for (var i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; } return b; }
  function makeImpulse(ctx, seconds) { var n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(2, n, ctx.sampleRate), s = 23; for (var ch = 0; ch < 2; ch++) { var d = b.getChannelData(ch); for (var i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = ((s / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 2.5); } } return b; }

  function createEngine(ctx, destination, startTime, fromBeat) {
    var master = ctx.createGain(), limiter = ctx.createWaveShaper();
    master.gain.value = 1.0; limiter.curve = tanhCurve(1.5, 0.9); master.connect(limiter).connect(destination);
    var reverb = ctx.createConvolver(), wet = ctx.createGain(); reverb.buffer = makeImpulse(ctx, 2.4); wet.gain.value = 0.45; reverb.connect(wet).connect(master);
    var echo = ctx.createDelay(1), fb = ctx.createGain(), eo = ctx.createGain(); echo.delayTime.value = BEAT * 0.75; fb.gain.value = 0.3; eo.gain.value = 0.3; echo.connect(fb).connect(echo); echo.connect(eo).connect(master);
    // Epoche 1 (Tracker): 8-Bit-Körnung und etwas Tiefpass, hart links/rechts
    var paula = ctx.createWaveShaper(), plp = ctx.createBiquadFilter(); paula.curve = crushCurve(64); plp.type = "lowpass"; plp.frequency.value = 8000; paula.connect(plp).connect(master);
    var duck = ctx.createGain(); duck.connect(master);
    function bus(v, dest, rev, ec, pan) {
      var g = ctx.createGain(); g.gain.value = v; var o = g;
      if (pan && ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); o = p; }
      o.connect(dest);
      if (rev) { var r = ctx.createGain(); r.gain.value = rev; o.connect(r).connect(reverb); }
      if (ec) { var e = ctx.createGain(); e.gain.value = ec; o.connect(e).connect(echo); }
      return g;
    }
    var B = {
      beep: bus(0.3, master, 0.1, 0.2),
      lead8: bus(0.24, paula, 0, 0, -0.6), bass8: bus(0.42, paula, 0, 0, 0.6), arp8: bus(0.13, paula, 0, 0, 0.6), drum8: bus(0.6, paula, 0, 0, -0.6),
      lead: bus(0.15, master, 0.25, 0.8), bass: bus(0.4, duck), arp: bus(0.09, master, 0.3, 0.5), bell: bus(0.14, master, 0.5, 0.5), pad: bus(0.13, duck, 0.4), drum: bus(0.55, master, 0.08), fx: bus(0.35, master, 0.3)
    };
    var noise = makeNoise(ctx, 2);
    function beatTime(b, i) { return startTime + b * BEAT + (hash(b * 3.3 + i) - 0.5) * 0.004; }
    function osc(t, type, f, len, dest, vol, a, rel, detune) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; if (detune) o.detune.value = detune; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (a || 0.005)); g.gain.setTargetAtTime(0.0001, t + len, rel || 0.05); o.connect(g).connect(dest); o.start(t); o.stop(t + len + (rel || 0.05) * 6); return o; }
    function noiseHit(t, vol, type, freq, len, q, dest) { var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = noise; f.type = type; f.frequency.value = freq; if (q) f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); src.connect(f).connect(g).connect(dest || B.drum); src.start(t, (t * 1.3) % 1); src.stop(t + len + 0.02); return { f: f, g: g }; }
    function sweep(t, type, f0, f1, len, vol, dest) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.8); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(dest || B.drum); o.start(t); o.stop(t + len + 0.02); }
    function lead(t, e) {
      var d = e.d * BEAT, f = midiToFreq(e.midi);
      if (e.era === 0) { osc(t, "square", f, d, B.beep, 0.5 * e.v, 0.002, 0.02); return; }
      if (e.era === 1) { var o = osc(t, "square", f, d, B.lead8, 0.5 * e.v, 0.003, 0.04); if (d > 0.3) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6; lg.gain.setValueAtTime(0, t + 0.1); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.3); l.connect(lg).connect(o.frequency); l.start(t); l.stop(t + d + 0.1); } return; }
      var fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(f * 8, t); fl.frequency.exponentialRampToValueAtTime(f * 3, t + d); fl.connect(B.lead);
      [-10, 0, 10].forEach(function (dt) { osc(t, "sawtooth", f, d, fl, 0.35 * e.v, 0.01, 0.1, dt); });
    }
    function bass(t, e) {
      var d = e.d * BEAT, f = midiToFreq(e.midi);
      if (e.era === 1) { osc(t, "triangle", f, d, B.bass8, 0.7 * e.v, 0.003, 0.03); return; }
      var fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(220, t + 0.2); fl.Q.value = 4; fl.connect(B.bass);
      osc(t, "sawtooth", f, d, fl, 0.5 * e.v, 0.005, 0.04); osc(t, "sine", f, d, B.bass, 0.45 * e.v, 0.005, 0.04);
    }
    function arp(t, e) {
      var f = midiToFreq(e.midi), d = e.d * BEAT;
      if (e.bell) { osc(t, "sine", f, 0.01, B.bell, 0.4 * e.v, 0.002, d * 0.4); osc(t, "sine", f * 2.76, 0.01, B.bell, 0.1 * e.v, 0.002, 0.15); return; }
      if (e.era === 1) { osc(t, "square", f, d, B.arp8, 0.5 * e.v, 0.002, 0.02); return; }
      osc(t, "sawtooth", f, d, B.arp, 0.4 * e.v, 0.003, 0.05); osc(t, "square", f * 2, d, B.arp, 0.12 * e.v, 0.003, 0.05);
    }
    function pad(t, e) { var fl = ctx.createBiquadFilter(); fl.type = "lowpass"; fl.frequency.value = e.saw ? 3200 : 1600; fl.connect(B.pad); e.notes.forEach(function (m) { (e.saw ? [-14, 0, 14] : [-7, 7]).forEach(function (dt) { osc(t, e.saw ? "sawtooth" : "triangle", midiToFreq(m), e.d * BEAT, fl, 0.3 * e.v, 0.2, 0.4, dt); }); }); }
    function drum(t, e) {
      if (e.type === "k8") sweep(t, "square", 120, 40, 0.18, 0.7 * e.v, B.drum8);
      else if (e.type === "s8") noiseHit(t, 0.45 * e.v, "bandpass", 1800, 0.12, 0.6, B.drum8);
      else if (e.type === "h8") noiseHit(t, 0.2 * e.v, "highpass", 7000, 0.03, 0, B.drum8);
      else if (e.type === "k") { sweep(t, "sine", 150, 45, 0.28, e.v); duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(0.35, t); duck.gain.setTargetAtTime(1, t + 0.03, 0.08); }
      else if (e.type === "c") { [0, 0.012, 0.024].forEach(function (o) { noiseHit(t + o, 0.3 * e.v, "bandpass", 1500, 0.1, 1.2); }); }
      else if (e.type === "o") noiseHit(t, 0.15 * e.v, "highpass", 7000, 0.15);
      else if (e.type === "h") noiseHit(t, 0.18 * e.v, "highpass", 8500, 0.04);
      else if (e.type === "s") { noiseHit(t, 0.32 * e.v, "bandpass", 2400, 0.12, 0.8); sweep(t, "triangle", 240, 180, 0.08, 0.2 * e.v); }
    }
    function fx(t, e) {
      var d = (e.d || 1) * BEAT, i, n;
      if (e.type === "ding") { osc(t, "square", 1568, 0.08, B.beep, 0.3, 0.002, 0.1); osc(t + 0.1, "square", 2093, 0.15, B.beep, 0.3, 0.002, 0.15); }
      else if (e.type === "fehler") { osc(t, "square", 110, 0.35, B.fx, 0.25, 0.005, 0.05); osc(t, "square", 116, 0.35, B.fx, 0.2, 0.005, 0.05); }
      else if (e.type === "epoche") { for (i = 0; i < 6; i++) osc(t + i * 0.05, "square", midiToFreq(72 + [0, 4, 7, 12, 16, 19][i]), 0.05, B.arp8, 0.35, 0.002, 0.03); }
      else if (e.type === "levelup") { for (i = 0; i < 10; i++) osc(t + i * 0.06, i < 5 ? "square" : "sawtooth", midiToFreq(67 + [0, 4, 7, 12, 16, 19, 24, 28, 31, 36][i]), 0.08, B.fx, 0.12, 0.003, 0.08); }
      else if (e.type === "rauschen") { n = noiseHit(t, 0.001, "highpass", 2500, d, 0, B.fx); n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(0.12, t); n.g.gain.exponentialRampToValueAtTime(0.002, t + d); n.f.frequency.exponentialRampToValueAtTime(9000, t + d); }
      else if (e.type === "whoosh") { n = noiseHit(t, 0.3, "bandpass", 300, 2, 2, B.fx); n.f.frequency.exponentialRampToValueAtTime(4000, t + 1.6); }
      else if (e.type === "glitch") { for (i = 0; i < 10; i++) { noiseHit(t + i * 0.03, 0.25, "bandpass", 500 + hash(i) * 5000, 0.025, 4, B.fx); if (i % 3 === 0) osc(t + i * 0.03, "square", 80 + hash(i * 2) * 900, 0.02, B.fx, 0.2, 0.001, 0.01); } }
      else if (e.type === "riser") { n = noiseHit(t, 0.001, "bandpass", 400, d, 2, B.fx); n.g.gain.cancelScheduledValues(t); n.g.gain.setValueAtTime(0.001, t); n.g.gain.exponentialRampToValueAtTime(0.35, t + d); n.g.gain.setValueAtTime(0.0001, t + d + 0.01); n.f.frequency.exponentialRampToValueAtTime(7000, t + d); }
      else if (e.type === "boom") { sweep(t, "sine", 110, 30, 1.2, 1, B.fx); noiseHit(t, 0.5, "lowpass", 1200, 0.7, 0, B.fx); }
    }
    var tracks = [{ list: song.drums, play: drum }, { list: song.lead, play: lead }, { list: song.bass, play: bass }, { list: song.arp, play: arp }, { list: song.pad, play: pad }, { list: song.sfx, play: fx }];
    tracks.forEach(function (tr) { tr.i = 0; while (tr.i < tr.list.length && tr.list[tr.i].t < (fromBeat || 0)) tr.i++; });
    return { master: master, scheduleUntil: function (until) { tracks.forEach(function (tr, ti) { while (tr.i < tr.list.length) { var e = tr.list[tr.i], t = beatTime(e.t, ti); if (t >= until) break; if (t >= 0) tr.play(t, e); tr.i++; } }); } };
  }

  var ctx = null, engine = null, timer = null, playing = false, startTime = 0;
  function start(offset) { offset = offset || 0; ctx = global.Musik ? global.Musik.getContext() : new (global.AudioContext || global.webkitAudioContext)(); if (!ctx || playing) return; if (ctx.state !== "running") ctx.resume(); startTime = ctx.currentTime + 0.12 - offset; engine = createEngine(ctx, ctx.destination, startTime, offset / BEAT); timer = setInterval(function () { if (ctx.state === "running") engine.scheduleUntil(ctx.currentTime + 0.25); }, 40); engine.scheduleUntil(ctx.currentTime + 0.25); playing = true; }
  function stop() { if (!playing) return; clearInterval(timer); var g = engine.master.gain, now = ctx.currentTime, old = engine; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.3); setTimeout(function () { old.master.disconnect(); }, 600); engine = null; playing = false; }
  function time() { return playing ? Math.max(0, ctx.currentTime - startTime) : null; }
  function render(seconds, sampleRate, from) { var OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext; var off = new OAC(2, Math.ceil((sampleRate || 44100) * seconds), sampleRate || 44100); from = from || 0; createEngine(off, off.destination, -from, from / BEAT).scheduleUntil(seconds); return off.startRendering(); }

  global.MiauAIMusik = { BPM: BPM, BEAT: BEAT, BAR: BAR, SECTIONS: SECTIONS, TOTAL_BARS: TOTAL_BARS, DURATION: DURATION, MOTIF: MOTIF, ERA: ERA, song: song, at: at2, sectionStart: sectionStart, start: start, stop: stop, time: time, render: render, get playing() { return playing; } };
})(typeof window !== "undefined" ? window : globalThis);
