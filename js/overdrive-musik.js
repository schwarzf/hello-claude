/**
 * OverdriveMusik – eigene Hardstyle-Komposition für die Demo „OVERDRIVE“.
 * 150 BPM in fis-Moll (fis – D – A – E), komplett live per Web Audio:
 *   - Hardstyle-Kick: Sinus mit schnellem Tonhöhen-Fall, stark verzerrt,
 *     dahinter der „Reverse Bass“ auf jeder Offbeat-Achtel (Hüllkurve rückwärts:
 *     schwillt an und reißt ab) – beides durch denselben Verzerrer
 *   - Screech: Sägezahn mit Tonhöhen-Biegungen durch einen resonanten,
 *     wandernden Bandpass und eigene Verzerrung
 *   - Supersaw: sieben verstimmte Sägezähne pro Ton für Akkorde und die
 *     euphorische Melodie, mit Sidechain (duckt bei jedem Kick)
 *   - Aufbauten mit Snare-Roll (1/4 → 1/8 → 1/16 → 1/32), Rauschen-Riser,
 *     Filterfahrt, eine Schlag-Pause und „3 – 2 – 1“ vor dem Drop
 * Ablauf: Intro – Aufbau – Drop 1 – Break – Aufbau 2 – Drop 2 – Outro.
 * at(t) liefert der Grafik Teil, Takt, Kick-Puls, Energie und Countdown.
 */
(function (global) {
  "use strict";

  var BPM = 150, BEAT = 60 / BPM, BAR = 4 * BEAT, T0 = 0.2;
  var SECTIONS = [
    { name: "intro", bars: 8 }, { name: "aufbau", bars: 8 }, { name: "drop1", bars: 16 }, { name: "break", bars: 8 },
    { name: "aufbau2", bars: 8 }, { name: "drop2", bars: 16 }, { name: "outro", bars: 4 }
  ];
  var starts = {}, b = 0;
  SECTIONS.forEach(function (s) { s.start = b; starts[s.name] = b; b += s.bars; });
  var BARS = b, DURATION = T0 + BARS * BAR + 3.0;
  function sectionStart(name) { return T0 + starts[name] * BAR; }

  // Akkorde je Takt (Grundton für Bass, Töne für Supersaw), fis – D – A – E
  var CHORDS = [[42, [66, 69, 73]], [38, [66, 69, 74]], [45, [64, 69, 73]], [40, [64, 68, 71]]];
  // euphorische Melodie: 8 Achtel pro Takt, passend zum Akkord
  var MELODY = [[73, 78, 81, 78, 85, 81, 78, 81], [74, 78, 81, 78, 86, 81, 78, 81], [76, 81, 85, 81, 88, 85, 81, 85], [76, 80, 83, 80, 88, 83, 85, 88]];
  // Screech-Muster pro Takt: [Sechzehntel, Halbtöne über dem Grundton, Biegung]
  var SCREECH = [[2, 24, 12], [6, 24, -7], [10, 31, 5], [11, 31, -12], [14, 27, 9]];

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function hash(n) { var h = Math.sin(n * 91.7 + 13.1) * 43758.5453; return h - Math.floor(h); }

  /** alle Noten und Ereignisse des Stücks (für Ton und Grafik) */
  function compose() {
    var S = { kick: [], rbass: [], clap: [], hat: [], snare: [], saw: [], lead: [], screech: [], riser: [], crash: [], count: [], pad: [] };
    SECTIONS.forEach(function (sec) {
      for (var i = 0; i < sec.bars; i++) {
        var bar = sec.start + i, t0 = T0 + bar * BAR, ch = CHORDS[i % 4], mel = MELODY[i % 4], last = i === sec.bars - 1, n = sec.name;
        var drop = n === "drop1" || n === "drop2", build = n === "aufbau" || n === "aufbau2";
        if (n === "intro" || n === "break") S.pad.push({ t: t0, d: BAR, notes: ch[1], v: n === "intro" ? Math.min(1, (i + 1) / 4) : 1 });
        if (n === "intro" && i >= 4) for (var k = 0; k < 8; k++) S.lead.push({ t: t0 + k * BEAT / 2, d: BEAT * 0.4, midi: mel[k] - 12, v: 0.3 + (i - 4) * 0.1, soft: true });
        if (build) {
          for (var q = 0; q < 4; q++) {
            if (!(last && q === 3)) S.kick.push({ t: t0 + q * BEAT, hard: false });   // Schlag-Pause vor dem Drop
            if (q % 2 === 1 && i < sec.bars - 2) S.clap.push({ t: t0 + q * BEAT });
            S.hat.push({ t: t0 + q * BEAT + BEAT / 2 });
          }
          S.saw.push({ t: t0, d: BAR * 0.95, notes: ch[1], v: 0.5 + i / sec.bars * 0.5, cut: 400 + Math.pow(i / sec.bars, 2) * 5000 });
          // Snare-Roll in der zweiten Hälfte: immer dichter
          if (i >= sec.bars / 2) { var dens = i < sec.bars - 2 ? 4 : i < sec.bars - 1 ? 8 : 16, until = last ? 3 : 4; for (var r = 0; r < dens * until / 4; r++) S.snare.push({ t: t0 + r * BAR / dens, v: 0.4 + 0.6 * (i - sec.bars / 2) / (sec.bars / 2) }); }
          if (i === sec.bars / 2) S.riser.push({ t: t0, d: BAR * sec.bars / 2 - BEAT });
          if (last) for (var c = 0; c < 3; c++) S.count.push({ t: t0 + c * BEAT, n: 3 - c });
        }
        if (drop) {
          for (q = 0; q < 4; q++) {
            S.kick.push({ t: t0 + q * BEAT, hard: true, root: ch[0] - 12 });
            S.rbass.push({ t: t0 + q * BEAT + BEAT / 2, d: BEAT / 2, midi: ch[0] - 12 });
            S.hat.push({ t: t0 + q * BEAT + BEAT / 2, open: true });
          }
          if (i % 4 === 0) S.crash.push({ t: t0 });
          if (n === "drop1" || i % 2 === 0) SCREECH.forEach(function (s) { S.screech.push({ t: t0 + s[0] * BEAT / 4, d: BEAT * 0.45, midi: ch[0] + s[1], bend: s[2] }); });
          if (n === "drop2" || i >= 8) for (k = 0; k < 8; k++) S.lead.push({ t: t0 + k * BEAT / 2, d: BEAT * 0.42, midi: mel[k], v: 0.8 });
          S.saw.push({ t: t0, d: BEAT * 0.35, notes: ch[1], v: 0.7, cut: 6000, stab: true });
          S.saw.push({ t: t0 + 1.5 * BEAT, d: BEAT * 0.35, notes: ch[1], v: 0.6, cut: 6000, stab: true });
        }
        if (n === "break") {
          S.saw.push({ t: t0, d: BAR, notes: ch[1], v: 0.7, cut: 900 + i * 350 });
          for (k = 0; k < 8; k++) S.lead.push({ t: t0 + k * BEAT / 2, d: BEAT * 0.45, midi: mel[k], v: 0.45 + i * 0.05, soft: i < 4 });
          if (i === 0) S.crash.push({ t: t0 });
        }
        if (n === "outro") {
          var outroKicks = [4, 4, 2, 1][i];
          for (q = 0; q < outroKicks; q++) S.kick.push({ t: t0 + q * BEAT, hard: true, root: 30 });
          if (i === 0) S.crash.push({ t: t0 });
          if (last) S.crash.push({ t: t0 + BAR, final: true });
        }
      }
    });
    S.kick.sort(function (a, c) { return a.t - c.t; });
    return S;
  }
  var song = compose();
  var KICKS = song.kick.map(function (k) { return k.t; });

  /** Zustand zur Zeit t für die Grafik */
  function at(t) {
    var bt = (t - T0) / BAR, bar = Math.floor(bt);
    if (bt < 0) return { section: "intro", bar: 0, inBar: 0, beat: 0, beatPhase: 0, progress: 0, kick: 0, energy: 0, count: 0, drop: false, sinceKick: 99 };
    if (bar >= BARS) return { section: "ende", bar: BARS, inBar: 0, beat: 0, beatPhase: 0, progress: 1, kick: 0, energy: 0, count: 0, drop: false, sinceKick: 99 };
    var sec = SECTIONS[0]; SECTIONS.forEach(function (s) { if (bar >= s.start) sec = s; });
    var lo = 0, hi = KICKS.length - 1, last = -1;   // letzter Kick ≤ t (binäre Suche)
    while (lo <= hi) { var m = (lo + hi) >> 1; if (KICKS[m] <= t) { last = m; lo = m + 1; } else hi = m - 1; }
    var since = last < 0 ? 99 : t - KICKS[last], hard = last >= 0 && song.kick[last].hard;
    var inBar = bt - bar, progress = (bar - sec.start + inBar) / sec.bars, n = sec.name;
    var energy = { intro: 0.1 + progress * 0.2, aufbau: 0.3 + progress * 0.5, drop1: 0.9, "break": 0.35, aufbau2: 0.4 + progress * 0.6, drop2: 1, outro: 0.8 * (1 - progress) }[n];
    var count = 0; song.count.forEach(function (c) { if (t >= c.t && t < c.t + BEAT) count = c.n; });
    return { section: n, bar: bar, barInSection: bar - sec.start, inBar: inBar, beat: Math.floor(inBar * 4), beatPhase: (inBar * 4) % 1, progress: progress,
      kick: since < 0.6 ? Math.exp(-since * (hard ? 9 : 12)) : 0, hard: hard, energy: energy, count: count, drop: n === "drop1" || n === "drop2", sinceKick: since };
  }

  // ---------- Klang ----------
  function curve(drive, ceiling) { var n = 4096, c = new Float32Array(n), norm = Math.tanh(drive); for (var i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * drive) / norm * ceiling; return c; }
  function makeNoise(ctx, s) { var n = Math.floor(ctx.sampleRate * s), bf = ctx.createBuffer(1, n, ctx.sampleRate), d = bf.getChannelData(0), x = 77; for (var i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; } return bf; }
  function makeImpulse(ctx, s) { var n = Math.floor(ctx.sampleRate * s), bf = ctx.createBuffer(2, n, ctx.sampleRate), x = 11; for (var c = 0; c < 2; c++) { var d = bf.getChannelData(c); for (var i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = ((x / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 2.2); } } return bf; }

  function createEngine(ctx, dest, start) {
    var S = function (x) { return start + x; }, V = function (x) { return x + start >= 0; };
    var master = ctx.createGain(), lim = ctx.createWaveShaper(); master.gain.value = 0.85; lim.curve = curve(1.5, 0.9); master.connect(lim).connect(dest);
    var rev = ctx.createConvolver(), wet = ctx.createGain(); rev.buffer = makeImpulse(ctx, 2.4); wet.gain.value = 0.3; rev.connect(wet).connect(master);
    // Kick-Bus: alles durch einen kräftigen Verzerrer, danach Tiefpass
    var kbus = ctx.createGain(), kdist = ctx.createWaveShaper(), klp = ctx.createBiquadFilter(), kout = ctx.createGain();
    kbus.gain.value = 1; kdist.curve = curve(7, 1); kdist.oversample = "4x"; klp.type = "lowpass"; klp.frequency.value = 5200; kout.gain.value = 0.3;
    kbus.connect(kdist).connect(klp).connect(kout).connect(master);
    // Synth-Bus mit Sidechain (duckt bei jedem harten Kick)
    var syn = ctx.createGain(), side = ctx.createGain(); syn.gain.value = 1; side.gain.value = 1; syn.connect(side).connect(master); var ss = ctx.createGain(); ss.gain.value = 0.35; side.connect(ss).connect(rev);
    song.kick.forEach(function (k) { var t = S(k.t); if (t < 0) return; side.gain.setValueAtTime(k.hard ? 0.25 : 0.55, t); side.gain.setTargetAtTime(1, t + 0.03, 0.08); });
    // Screech-Bus
    var sbus = ctx.createGain(), sdist = ctx.createWaveShaper(), shp = ctx.createBiquadFilter(); sbus.gain.value = 0.5; sdist.curve = curve(5, 0.9); shp.type = "highpass"; shp.frequency.value = 250;
    sbus.connect(sdist).connect(shp).connect(side);
    var noise = makeNoise(ctx, 3);

    function kick(t, hard, root) {
      var o = ctx.createOscillator(), g = ctx.createGain(), f0 = hard ? 260 : 180, f1 = hard ? midiToFreq(root || 30) : 48;
      o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1 * 1.6, t + 0.03); o.frequency.exponentialRampToValueAtTime(f1, t + 0.09);
      var len = hard ? 0.3 : 0.22;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(hard ? 1.6 : 1.1, t + 0.003); g.gain.setValueAtTime(hard ? 1.4 : 1, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(g).connect(hard ? kbus : master); o.start(t); o.stop(t + len + 0.02);
      if (!hard) { var cg = ctx.createGain(); cg.gain.value = 0.5; g.disconnect(); g.connect(cg).connect(kdist); }   // sanfter verzerrt im Aufbau
      // Klick vorne
      var s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), ng = ctx.createGain(); s.buffer = noise; hp.type = "highpass"; hp.frequency.value = 3000; ng.gain.setValueAtTime(hard ? 0.5 : 0.3, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.015);
      s.connect(hp).connect(ng).connect(master); s.start(t, (t * 0.37) % 2); s.stop(t + 0.03);
    }
    function reverseBass(t, d, midi) {
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(); o.type = "sawtooth"; o2.type = "sine"; o.frequency.value = o2.frequency.value = midiToFreq(midi);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.75, t + d * 0.92); g.gain.linearRampToValueAtTime(0.0001, t + d);
      o.connect(g); o2.connect(g); g.connect(kbus); o.start(t); o2.start(t); o.stop(t + d + 0.01); o2.stop(t + d + 0.01);
    }
    function noiseHit(t, vol, type, fr, len, q, d2, rate) { var s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; if (rate) s.playbackRate.value = rate; fl.type = type; fl.frequency.value = fr; if (q) fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(fl).connect(g).connect(d2 || master); s.start(t, (t * 0.71) % 2); s.stop(t + len + 0.02); return { f: fl, g: g }; }
    function supersaw(t, d, midi, vol, cut, stab, dst) {
      var g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cut; f.Q.value = 0.8;
      var a = stab ? 0.004 : 0.05, r = stab ? 0.12 : 0.3;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + d); g.gain.linearRampToValueAtTime(0.0001, t + d + r);
      f.connect(g).connect(dst || syn);
      [-0.32, -0.19, -0.08, 0, 0.08, 0.19, 0.32].forEach(function (det, i) { var o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = midiToFreq(midi); o.detune.value = det * 100; o.connect(f); var st = t - 0.003 * hash(i + midi); o.start(Math.max(0, st)); o.stop(t + d + r + 0.05); });
    }
    function screech(t, d, midi, bend) {
      var o = ctx.createOscillator(), g = ctx.createGain(), bp = ctx.createBiquadFilter(), f = midiToFreq(midi);
      o.type = "sawtooth"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * Math.pow(2, bend / 12), t + d * 0.8);
      bp.type = "bandpass"; bp.Q.value = 9; bp.frequency.setValueAtTime(900, t); bp.frequency.exponentialRampToValueAtTime(3800, t + d * 0.4); bp.frequency.exponentialRampToValueAtTime(1200, t + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.01); g.gain.setValueAtTime(1, t + d * 0.8); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 18; lg.gain.value = 60; lfo.connect(lg).connect(o.detune); lfo.start(t); lfo.stop(t + d + 0.02);
      o.connect(bp).connect(g).connect(sbus); o.start(t); o.stop(t + d + 0.02);
    }

    song.kick.forEach(function (k) { if (V(k.t)) kick(S(k.t), k.hard, k.root); });
    song.rbass.forEach(function (n) { if (V(n.t)) reverseBass(S(n.t), n.d, n.midi); });
    song.clap.forEach(function (c) { if (V(c.t)) { var t = S(c.t); [0, 0.012, 0.024].forEach(function (o, i) { noiseHit(t + o, 0.45 - i * 0.1, "bandpass", 1500, 0.12 + i * 0.03, 1.2, syn); }); } });
    song.hat.forEach(function (h) { if (V(h.t)) noiseHit(S(h.t), h.open ? 0.22 : 0.15, "highpass", 7000, h.open ? 0.12 : 0.05, 0, master); });
    song.snare.forEach(function (n) { if (V(n.t)) { var t = S(n.t); noiseHit(t, 0.35 * n.v, "bandpass", 2200, 0.09, 0.8, syn); } });
    song.crash.forEach(function (c) { if (V(c.t)) { var t = S(c.t); noiseHit(t, c.final ? 0.5 : 0.35, "highpass", 5000, c.final ? 3 : 1.8, 0, master, 0.8); var r = noiseHit(t, 0.4, "lowpass", 400, 0.8, 0, rev); r.f.frequency.exponentialRampToValueAtTime(80, t + 0.8); } });
    song.riser.forEach(function (r) {
      if (!V(r.t)) return; var t = S(r.t), s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; fl.type = "bandpass"; fl.Q.value = 2;
      fl.frequency.setValueAtTime(300, Math.max(0, t)); fl.frequency.exponentialRampToValueAtTime(9000, t + r.d); g.gain.setValueAtTime(0.0001, Math.max(0, t)); g.gain.exponentialRampToValueAtTime(0.35, t + r.d); g.gain.linearRampToValueAtTime(0, t + r.d + 0.02);
      s.connect(fl).connect(g).connect(syn); s.start(Math.max(0, t)); s.stop(t + r.d + 0.05);
      var o = ctx.createOscillator(), og = ctx.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(110, Math.max(0, t)); o.frequency.exponentialRampToValueAtTime(1760, t + r.d); og.gain.setValueAtTime(0.0001, Math.max(0, t)); og.gain.exponentialRampToValueAtTime(0.06, t + r.d); og.gain.linearRampToValueAtTime(0, t + r.d + 0.02); o.connect(og).connect(syn); o.start(Math.max(0, t)); o.stop(t + r.d + 0.05);
    });
    song.count.forEach(function (c) { if (V(c.t)) { var t = S(c.t), o = ctx.createOscillator(), g = ctx.createGain(); o.type = "square"; o.frequency.value = [0, 1760, 1320, 880][c.n]; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g).connect(master); o.start(t); o.stop(t + 0.2); } });
    song.pad.forEach(function (p) { if (V(p.t)) p.notes.forEach(function (m) { supersaw(S(p.t), p.d, m - 12, 0.05 * p.v, 1800, false, syn); }); });
    song.saw.forEach(function (s) { if (V(s.t)) s.notes.forEach(function (m) { supersaw(S(s.t), s.d, m, (s.stab ? 0.09 : 0.07) * s.v, s.cut, s.stab); }); });
    song.lead.forEach(function (n) { if (V(n.t)) { supersaw(S(n.t), n.d, n.midi, 0.1 * n.v, n.soft ? 3000 : 8000, false); if (!n.soft) supersaw(S(n.t), n.d, n.midi + 12, 0.04 * n.v, 8000, false); } });
    song.screech.forEach(function (n) { if (V(n.t)) screech(S(n.t), n.d, n.midi, n.bend); });
    return { master: master };
  }

  var ctx = null, engine = null, playing = false, startTime = 0;
  function start(offset) {
    offset = offset || 0;
    ctx = global.Musik ? global.Musik.getContext() : new (global.AudioContext || global.webkitAudioContext)();
    if (!ctx || playing) return;
    if (ctx.state !== "running") ctx.resume();
    startTime = ctx.currentTime + 0.25 - offset; playing = true; engine = createEngine(ctx, ctx.destination, startTime);
  }
  function stop() { if (!playing) return; playing = false; if (engine) { var g = engine.master.gain, now = ctx.currentTime, old = engine; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.2); setTimeout(function () { old.master.disconnect(); }, 400); } engine = null; }
  function time() { return playing ? Math.max(0, ctx.currentTime - startTime) : null; }
  function render(seconds, sampleRate, from) {
    var OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext, sr = sampleRate || 44100;
    var off = new OAC(2, Math.ceil(sr * seconds), sr); createEngine(off, off.destination, -(from || 0)); return off.startRendering();
  }

  global.OverdriveMusik = { BPM: BPM, BEAT: BEAT, BAR: BAR, T0: T0, SECTIONS: SECTIONS, BARS: BARS, DURATION: DURATION, song: song, KICKS: KICKS, at: at, sectionStart: sectionStart, start: start, stop: stop, time: time, render: render, get playing() { return playing; } };
})(typeof window !== "undefined" ? window : globalThis);
