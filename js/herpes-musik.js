/**
 * HerpesMusik – Ton für das Erklärvideo „Herpes – einfach erklärt“ (~1:42 min).
 * Sprecher: Gemini-Stimme „Puck“ in sachlichem Erklärstil, vorab erzeugt als
 * audio/herpes-sprecher.mp3. Live per Web Audio dazu: eine ruhige, freundliche
 * Hintergrundmusik (weiche Flächen, gezupfte Arpeggios in C-Dur), die unter
 * der Stimme deutlich leiser wird, und leise Klicks, wenn Beschriftungen erscheinen.
 */
(function (global) {
  "use strict";

  var VOICE = "audio/herpes-sprecher.mp3";
  // Timing der Sprecherspur (aus der Aufnahme gemessen), dazu das Kapitel
  var LINES = [
    { t: 0.9, d: 4.94, kap: "Was ist Herpes?", text: "Herpes ist eine sehr häufige Virusinfektion. Typisch sind juckende Bläschen an der Lippe." },
    { t: 6.44, d: 5.13, kap: "Der Erreger", text: "Auslöser ist das Herpes-simplex-Virus. Die meisten Erwachsenen tragen es in sich." },
    { t: 12.17, d: 13.11, kap: "Aufbau des Virus", text: "Wie ist das Virus aufgebaut? Es ist winzig, viel kleiner als eine Zelle. Innen liegt sein Erbgut, die DNA. Darum sitzt eine Eiweißkapsel mit zwanzig Flächen. Außen schützt eine Hülle mit Stacheln." },
    { t: 25.78, d: 7.59, kap: "Aufbau des Virus", text: "Mit diesen Stacheln dockt das Virus an unsere Zellen an. Allein kann es sich nicht vermehren: Es bringt die Zelle dazu, neue Viren herzustellen." },
    { t: 34.07, d: 9.32, kap: "Ansteckung", text: "Es wird durch direkten Kontakt übertragen, zum Beispiel beim Küssen oder über gemeinsame Gläser und Lippenpflegestifte. Besonders ansteckend ist die Flüssigkeit in den Bläschen." },
    { t: 43.99, d: 6.67, kap: "Im Körper", text: "Danach wandert das Virus in einen Nervenknoten und bleibt dort lebenslang, in einer Art Ruhezustand." },
    { t: 51.26, d: 8.92, kap: "Ausbruch", text: "Stress, Fieber oder starke Sonne können es wecken. Dann wandert es zurück zur Lippe, und neue Bläschen entstehen. Nach ein bis zwei Wochen heilen sie ab." },
    { t: 61.08, d: 9.88, kap: "Gefahr für Babys", text: "Besonders gefährlich ist Herpes für Neugeborene und Babys. Ihr Abwehrsystem ist noch schwach. Eine Ansteckung kann lebensbedrohlich sein, im schlimmsten Fall sogar tödlich." },
    { t: 71.66, d: 9.45, kap: "Was hilft?", text: "Das hilft: früh eine Creme aus der Apotheke, Bläschen nicht berühren, Hände waschen, nichts teilen und keine Babys küssen." },
    { t: 81.71, d: 9.48, kap: "Genitalherpes", text: "Ein naher Verwandter, meist Typ zwei, verursacht Genitalherpes. Er wird beim Sex übertragen; Kondome verringern das Risiko. Bei Beschwerden: zum Arzt." },
    { t: 91.99, d: 1.23, kap: "Das Wichtigste", text: "Herpes ist häufig." },
    { t: 94.07, d: 2.68, kap: "Das Wichtigste", text: "Es ist nicht heilbar, aber gut behandelbar." },
    { t: 97.6, d: 1.84, kap: "Das Wichtigste", text: "Und es ist kein Grund, sich zu schämen." }
  ];
  var DURATION = 101.6, BPM = 92, BEAT = 60 / BPM, BAR = 4 * BEAT;
  var CLICKS = [];   // Zeiten, zu denen Beschriftungen erscheinen (füllt herpes.js)

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tanhCurve(drive, ceiling) { var n = 2048, c = new Float32Array(n), norm = Math.tanh(drive); for (var i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * drive) / norm * ceiling; return c; }
  function makeImpulse(ctx, s) { var n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(2, n, ctx.sampleRate), x = 29; for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = ((x / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 3); } } return b; }
  function pluckData(sr, f, sec, seed) {
    if (global.Musik && global.Musik.makePluck) return global.Musik.makePluck(sr, f, sec, seed);
    var n = Math.floor(sr * sec), out = new Float32Array(n), p = Math.max(2, Math.round(sr / f)), buf = new Float32Array(p), s = seed || 1, idx = 0;
    for (var i = 0; i < p; i++) { s = (s * 16807) % 2147483647; buf[i] = (s / 2147483647) * 2 - 1; }
    for (var t = 0; t < n; t++) { var nx = (idx + 1) % p, v = buf[idx]; out[t] = v; buf[idx] = 0.994 * 0.5 * (v + buf[nx]); idx = nx; }
    return out;
  }

  // C – Am – F – G, ruhig und freundlich
  var CHORDS = [[48, [60, 64, 67, 72]], [45, [57, 60, 64, 69]], [41, [57, 60, 65, 69]], [43, [55, 59, 62, 67]]];
  function notes() {
    var N = { pad: [], arp: [], bass: [] }, bars = Math.ceil((DURATION - 1.5) / BAR);
    for (var b = 0; b < bars; b++) {
      var c = CHORDS[b % 4], t0 = 0.2 + b * BAR;
      N.bass.push({ t: t0, midi: c[0], d: BAR * 0.95 });
      N.pad.push({ t: t0, d: BAR, notes: c[1].slice(0, 3) });
      for (var k = 0; k < 8; k++) N.arp.push({ t: t0 + k * BEAT / 2, midi: c[1][[0, 1, 2, 3, 2, 1, 2, 3][k]] + 12 });
    }
    return N;
  }
  var song = notes();

  /** Lautstärke der Musik: unter der Stimme deutlich leiser */
  function duckAt(t) { for (var i = 0; i < LINES.length; i++) { var L = LINES[i]; if (t > L.t - 0.2 && t < L.t + L.d + 0.25) return 0.35; } return 1; }

  function createEngine(ctx, dest, start, voiceBuf) {
    var master = ctx.createGain(), lim = ctx.createWaveShaper(); master.gain.value = 1; lim.curve = tanhCurve(1.1, 0.92); master.connect(lim).connect(dest);
    var rev = ctx.createConvolver(), wet = ctx.createGain(); rev.buffer = makeImpulse(ctx, 1.8); wet.gain.value = 0.35; rev.connect(wet).connect(master);
    var music = ctx.createGain(); music.gain.value = 0.4; music.connect(master); var ms = ctx.createGain(); ms.gain.value = 0.4; music.connect(ms).connect(rev);
    var fade = function (x) { return Math.min(1, x / 1.5) * Math.min(1, Math.max(0, (DURATION - x) / 2.5)); };
    for (var x = 0; x < DURATION; x += 0.05) music.gain.setTargetAtTime(0.4 * duckAt(x) * fade(x), Math.max(0, start + x), 0.08);
    var fx = ctx.createGain(); fx.gain.value = 0.35; fx.connect(master);
    var plucks = {}, S = function (x) { return start + x; };
    function pluck(t, midi, len, vol, cut) {
      if (t < 0) return;
      if (!plucks[midi]) { var d = pluckData(ctx.sampleRate, midiToFreq(midi), 1.6, midi * 17 + 3), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.getChannelData(0).set(d); plucks[midi] = b; }
      var s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter(); s.buffer = plucks[midi]; f.type = "lowpass"; f.frequency.value = cut;
      g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0, t + len, 0.1); s.connect(f).connect(g).connect(music); s.start(t); s.stop(t + len + 0.8);
    }
    function pad(t, len, midi, vol) {
      if (t + len + 1 < 0) return;
      var g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1100;
      var a = Math.max(0, t); g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(vol, a + 0.8); g.gain.setValueAtTime(vol, Math.max(a, t + len - 0.3)); g.gain.linearRampToValueAtTime(0.0001, Math.max(a + 0.01, t + len + 0.6));
      f.connect(g).connect(music);
      [-5, 5].forEach(function (det) { var o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = midiToFreq(midi); o.detune.value = det; o.connect(f); o.start(a); o.stop(t + len + 0.8); });
    }
    song.pad.forEach(function (p) { p.notes.forEach(function (m) { pad(S(p.t), p.d, m, 0.05); }); });
    song.bass.forEach(function (n) { pad(S(n.t), n.d, n.midi - 12, 0.08); });
    song.arp.forEach(function (n) { pluck(S(n.t), n.midi, 0.3, 0.22, 2600); });
    CLICKS.forEach(function (c) { var t = S(c); if (t < 0) return; var o = ctx.createOscillator(), g = ctx.createGain(); o.type = "sine"; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.06); g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.connect(g).connect(fx); o.start(t); o.stop(t + 0.1); });
    if (voiceBuf) { var v = ctx.createBufferSource(), vg = ctx.createGain(); v.buffer = voiceBuf; vg.gain.value = 1.05; v.connect(vg).connect(master); if (start >= 0) v.start(start); else v.start(0, -start); }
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
  function render(seconds, sampleRate, from) {
    var OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext, sr = sampleRate || 44100;
    var off = new OAC(2, Math.ceil(sr * seconds), sr);
    return loadVoice().then(function (ab) { return decode(off, ab); }).catch(function () { return null; }).then(function (buf) { createEngine(off, off.destination, -(from || 0), buf); return off.startRendering(); });
  }
  function lineAt(t) { for (var i = 0; i < LINES.length; i++) if (t >= LINES[i].t && t < LINES[i].t + LINES[i].d) return i; return -1; }

  global.HerpesMusik = { LINES: LINES, CLICKS: CLICKS, DURATION: DURATION, BEAT: BEAT, song: song, lineAt: lineAt, duckAt: duckAt, start: start, stop: stop, time: time, render: render, get playing() { return playing; } };
})(typeof window !== "undefined" ? window : globalThis);
