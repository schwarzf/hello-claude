/**
 * MondMusik – Ton für „Der Mann, der den Mond verkaufen wollte“ (Test, ~21 s).
 * Sprecher: freie Offline-Stimme Piper „Thorsten“ (CC0), vorab erzeugt als
 * audio/mondverkauf-sprecher.mp3. Alles andere entsteht live per Web Audio:
 * verschmitzte Pizzicato-Musik (gezupfte Saiten), die unter der Stimme leiser
 * wird, Geräusche passend zur Handlung, Plattenkratzer und ein Tusch zur Pointe.
 *
 * Zeiten sind in Sekunden angegeben, weil die Stimme den Takt vorgibt (LINES).
 */
(function (global) {
  "use strict";

  var VOICE = "audio/mondverkauf-sprecher.mp3";
  // tatsächliches Timing der Sprecherspur (aus der Aufnahme gemessen)
  var LINES = [
    { t: 0.7, d: 3.84, text: "Neunzehnhundertneunundsechzig landeten Menschen zum ersten Mal auf dem Mond." },
    { t: 5.24, d: 2.656, text: "Kurt Pfiffig fand: Nett. Aber was bringt's?" },
    { t: 8.496, d: 2.4, text: "Also verkaufte er ihn. Stück für Stück." },
    { t: 11.596, d: 2.176, text: "Seine ersten Kunden: drei Katzen." },
    { t: 14.372, d: 2.72, text: "Sie hatten nur eine Frage: Gibt es dort Mäuse?" },
    { t: 17.592, d: 0.88, text: "Kurt lächelte." },
    { t: 19.572, d: 0.704, text: "Riesige." }
  ];
  var DURATION = 22.2, BPM = 104, BEAT = 60 / BPM, STOP = 18.6;   // bei STOP reißt die Musik ab (Plattenkratzer)
  // Geräusche: [Zeit, Art]
  var SFX = [[1.6, "rakete"], [4.25, "plopp"], [6.6, "hmm"], [9.25, "stempel"], [9.95, "stempel"], [10.6, "kasse"], [12.1, "schritte"], [12.6, "miau1"], [13.0, "miau2"], [13.4, "miau3"],
    [16.35, "quiek"], [16.9, "fragezeichen"], [STOP, "kratzer"], [20.35, "tusch"]];

  function hash(n) { var h = Math.sin(n * 91.7 + 13.1) * 43758.5453; return h - Math.floor(h); }
  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tanhCurve(drive, ceiling) { var n = 2048, c = new Float32Array(n), norm = Math.tanh(drive); for (var i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * drive) / norm * ceiling; return c; }
  function makeNoise(ctx, s) { var n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), x = 83; for (var i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; } return b; }
  function makeImpulse(ctx, s) { var n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(2, n, ctx.sampleRate), x = 29; for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = ((x / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 3); } } return b; }
  function pluckData(sr, f, sec, seed) {
    if (global.Musik && global.Musik.makePluck) return global.Musik.makePluck(sr, f, sec, seed);
    var n = Math.floor(sr * sec), out = new Float32Array(n), p = Math.max(2, Math.round(sr / f)), buf = new Float32Array(p), s = seed || 1, idx = 0;
    for (var i = 0; i < p; i++) { s = (s * 16807) % 2147483647; buf[i] = (s / 2147483647) * 2 - 1; }
    for (var t = 0; t < n; t++) { var nx = (idx + 1) % p, v = buf[idx]; out[t] = v; buf[idx] = 0.993 * 0.5 * (v + buf[nx]); idx = nx; }
    return out;
  }

  // Musik: verschmitztes Pizzicato in F-Dur, Bass im Wechselschritt, Besen
  var CHORDS = [[41, [65, 69, 72]], [36, [64, 67, 70]], [38, [65, 69, 74]], [36, [64, 67, 72]]];
  var MELODY = [[0, 0.5, 77], [0.5, 0.5, 76], [1, 0.5, 74], [1.5, 0.5, 72], [2, 1, 69], [3, 0.5, 72], [3.5, 0.5, 74], [4, 0.5, 76], [4.5, 0.5, 77], [5, 1, 79], [6, 0.5, 77], [6.5, 1.5, 74]];
  function notes() {
    var N = { bass: [], pizz: [], lead: [], drum: [] }, bars = Math.ceil(STOP / (BEAT * 4)) + 1;
    for (var b = 0; b < bars; b++) {
      var c = CHORDS[b % 4], t0 = 0.3 + b * 4 * BEAT;
      [0, 2].forEach(function (o, i) { N.bass.push({ t: t0 + o * BEAT, midi: c[0] + (i ? 7 : 0) }); });
      [1, 3].forEach(function (o) { c[1].forEach(function (m, k) { N.pizz.push({ t: t0 + o * BEAT + k * 0.015, midi: m }); }); });
      [0.5, 1.5, 2.5, 3.5].forEach(function (o) { N.drum.push({ t: t0 + o * BEAT, v: 0.4 }); });
      if (b % 2 === 0 && b >= 2) MELODY.forEach(function (n) { if (n[0] < 8) N.lead.push({ t: t0 + n[0] * BEAT, d: n[1] * BEAT * 0.9, midi: n[2] + 12 }); });
    }
    function cut(list) { return list.filter(function (e) { return e.t < STOP - 0.05; }); }
    return { bass: cut(N.bass), pizz: cut(N.pizz), lead: cut(N.lead), drum: cut(N.drum) };
  }
  var song = notes();

  /** Lautstärke der Musik: unter der Stimme abgesenkt (Ducking) */
  function duckAt(t) { for (var i = 0; i < LINES.length; i++) { var L = LINES[i]; if (t > L.t - 0.15 && t < L.t + L.d + 0.2) return 0.45; } return 1; }

  function createEngine(ctx, dest, start, voiceBuf) {
    var master = ctx.createGain(), lim = ctx.createWaveShaper(); master.gain.value = 1; lim.curve = tanhCurve(1.3, 0.92); master.connect(lim).connect(dest);
    var rev = ctx.createConvolver(), wet = ctx.createGain(); rev.buffer = makeImpulse(ctx, 1.6); wet.gain.value = 0.3; rev.connect(wet).connect(master);
    var music = ctx.createGain(); music.gain.value = 0.55; music.connect(master); var ms = ctx.createGain(); ms.gain.value = 0.25; music.connect(ms).connect(rev);
    // Ducking-Kurve vorab setzen
    for (var x = 0; x < DURATION; x += 0.05) music.gain.setTargetAtTime(0.55 * duckAt(x) * (x > STOP ? 0 : 1), Math.max(0, start + x), 0.06);
    var fx = ctx.createGain(); fx.gain.value = 0.5; fx.connect(master); var fs = ctx.createGain(); fs.gain.value = 0.2; fx.connect(fs).connect(rev);
    var noise = makeNoise(ctx, 2), plucks = {};
    function osc(t, type, f, len, d2, vol, a, rel) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (a || 0.005)); g.gain.setTargetAtTime(0.0001, t + len, rel || 0.05); o.connect(g).connect(d2); o.start(t); o.stop(t + len + (rel || 0.05) * 6); return o; }
    function noiseHit(t, vol, type, f, len, q, d2) { var s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(fl).connect(g).connect(d2 || fx); s.start(t, (t * 0.7) % 1); s.stop(t + len + 0.02); return { f: fl, g: g }; }
    function sweep(t, type, f0, f1, len, vol, d2) { var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.85); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(d2 || fx); o.start(t); o.stop(t + len + 0.02); }
    function pluck(t, midi, len, vol, d2, cut) {
      if (!plucks[midi]) { var d = pluckData(ctx.sampleRate, midiToFreq(midi), 1.5, midi * 31 + 7), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); plucks[midi] = b; }
      var s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = plucks[midi]; f.type = "lowpass"; f.frequency.value = cut || 2500;
      g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + len, 0.05); s.connect(f).connect(g).connect(d2); s.start(t); s.stop(t + len + 0.4);
    }
    function miau(t, f0, vol) { var o = ctx.createOscillator(), g = ctx.createGain(), bp = ctx.createBiquadFilter(); o.type = "sawtooth"; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.35, t + 0.18); o.frequency.exponentialRampToValueAtTime(f0 * 0.8, t + 0.5); bp.type = "bandpass"; bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(1700, t + 0.22); bp.frequency.linearRampToValueAtTime(800, t + 0.5); bp.Q.value = 5; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.04); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55); o.connect(bp).connect(g).connect(fx); o.start(t); o.stop(t + 0.6); }
    var S = function (x) { return start + x; };
    song.bass.forEach(function (n) { if (S(n.t) >= 0) pluck(S(n.t), n.midi, BEAT * 1.5, 0.9, music, 700); });
    song.pizz.forEach(function (n) { if (S(n.t) >= 0) pluck(S(n.t), n.midi, 0.18, 0.35, music, 3000); });
    song.lead.forEach(function (n) { if (S(n.t) >= 0) { var o = osc(S(n.t), "triangle", midiToFreq(n.midi), n.d, music, 0.12, 0.02, 0.06); o.detune.setValueAtTime(-20, S(n.t)); o.detune.linearRampToValueAtTime(0, S(n.t) + 0.05); } });
    song.drum.forEach(function (n) { if (S(n.t) >= 0) noiseHit(S(n.t), 0.08 * n.v, "highpass", 6000, 0.08, 0, music); });
    SFX.forEach(function (e) {
      var t = S(e[0]); if (t < 0) return;
      switch (e[1]) {
        case "rakete": var r = noiseHit(t, 0.001, "bandpass", 300, 2.4, 1.5); r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(0.001, t); r.g.gain.exponentialRampToValueAtTime(0.35, t + 0.8); r.g.gain.exponentialRampToValueAtTime(0.001, t + 2.4); r.f.frequency.exponentialRampToValueAtTime(2500, t + 2.2); break;
        case "plopp": sweep(t, "sine", 600, 90, 0.18, 0.7); break;
        case "hmm": sweep(t, "triangle", 220, 180, 0.35, 0.08); break;
        case "stempel": sweep(t, "sine", 160, 60, 0.15, 0.9); noiseHit(t, 0.3, "lowpass", 900, 0.06); break;
        case "kasse": osc(t, "sine", 2637, 0.02, fx, 0.25, 0.002, 0.35); osc(t + 0.06, "sine", 3520, 0.02, fx, 0.2, 0.002, 0.5); noiseHit(t, 0.15, "highpass", 4000, 0.15); break;
        case "schritte": for (var i = 0; i < 6; i++) noiseHit(t + i * 0.13, 0.12, "bandpass", 2500, 0.03, 2); break;
        case "miau1": miau(t, 620, 0.25); break; case "miau2": miau(t, 760, 0.22); break; case "miau3": miau(t, 520, 0.28); break;
        case "quiek": sweep(t, "sine", 2800, 3800, 0.12, 0.12); sweep(t + 0.15, "sine", 3000, 4200, 0.1, 0.1); break;
        case "fragezeichen": osc(t, "sine", 880, 0.05, fx, 0.15, 0.003, 0.15); osc(t + 0.12, "sine", 1175, 0.08, fx, 0.15, 0.003, 0.2); break;
        case "kratzer": var k = noiseHit(t, 0.5, "bandpass", 1800, 0.35, 3); k.f.frequency.exponentialRampToValueAtTime(400, t + 0.3); sweep(t, "sawtooth", 300, 60, 0.3, 0.12); break;
        case "tusch": [[0, 46], [0, 53], [0.32, 45], [0.32, 52]].forEach(function (n) { osc(t + n[0], "sawtooth", midiToFreq(n[1]), 0.28, fx, 0.12, 0.01, 0.15); osc(t + n[0], "sine", midiToFreq(n[1] - 12), 0.28, fx, 0.25, 0.01, 0.15); }); noiseHit(t + 0.32, 0.25, "highpass", 4000, 1.2); break;
      }
    });
    if (voiceBuf) { var v = ctx.createBufferSource(), vg = ctx.createGain(); v.buffer = voiceBuf; vg.gain.value = 1; v.connect(vg).connect(master); if (start >= 0) v.start(start); else v.start(0, -start); }
    return { master: master };
  }

  var voiceData = null;
  function loadVoice() { if (!voiceData) voiceData = fetch(VOICE).then(function (r) { if (!r.ok) throw new Error("Sprecher fehlt"); return r.arrayBuffer(); }); return voiceData; }
  function decode(ctx, ab) { return new Promise(function (ok, fail) { var p = ctx.decodeAudioData(ab.slice(0), ok, fail); if (p && p.then) p.then(ok, fail); }); }
  var ctx = null, engine = null, playing = false, startTime = 0, liveVoice = null;
  function start(offset) {
    offset = offset || 0;
    ctx = global.Musik ? global.Musik.getContext() : new (global.AudioContext || global.webkitAudioContext)();
    if (!ctx || playing) return;
    if (ctx.state !== "running") ctx.resume();
    startTime = ctx.currentTime + 0.15 - offset; playing = true;
    var go = function (buf) { if (!playing) return; engine = createEngine(ctx, ctx.destination, startTime, buf); };
    if (liveVoice) go(liveVoice); else loadVoice().then(function (ab) { return decode(ctx, ab); }).then(function (b) { liveVoice = b; go(b); }).catch(function () { go(null); });
  }
  function stop() { if (!playing) return; playing = false; if (engine) { var g = engine.master.gain, now = ctx.currentTime, old = engine; g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.2); setTimeout(function () { old.master.disconnect(); }, 400); } engine = null; }
  function time() { return playing ? Math.max(0, ctx.currentTime - startTime) : null; }
  /** offline rendern (für Tests und das Video) – inklusive Sprecherspur */
  function render(seconds, sampleRate, from) {
    var OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext, sr = sampleRate || 44100;
    var off = new OAC(2, Math.ceil(sr * seconds), sr);
    return loadVoice().then(function (ab) { return decode(off, ab); }).catch(function () { return null; }).then(function (buf) { createEngine(off, off.destination, -(from || 0), buf); return off.startRendering(); });
  }
  function lineAt(t) { for (var i = 0; i < LINES.length; i++) if (t >= LINES[i].t && t < LINES[i].t + LINES[i].d) return i; return -1; }

  global.MondMusik = { LINES: LINES, SFX: SFX, DURATION: DURATION, STOP: STOP, BEAT: BEAT, song: song, lineAt: lineAt, duckAt: duckAt, start: start, stop: stop, time: time, render: render, get playing() { return playing; } };
})(typeof window !== "undefined" ? window : globalThis);
