/**
 * JaegerMusik – Ton für „Der Jäger und seine Beute“ (~21 s).
 * Sprecher: Gemini-Stimme „Charon“ als ruhiger Tierfilm-Erzähler, vorab erzeugt
 * als audio/jaeger-sprecher.mp3. Live per Web Audio dazu: getragene Streicher
 * wie in einer Naturdoku, Tremolo-Spannung beim Anschleichen, Stille vor der
 * Gurke, ein Schreck-Akzent beim Sprung, ein feierliches Horn zur „Strategie“
 * und ein einzelner tiefer Ton zum Schluss. Unter der Stimme wird die Musik leiser.
 */
(function (global) {
  "use strict";

  var VOICE = "audio/jaeger-sprecher.mp3";
  var LINES = [
    { t: 0.3, d: 5.06, text: "Hier sehen wir den Löwen der Vorstadt. Seit drei Stunden jagt er seine Beute." },
    { t: 5.7, d: 4.56, text: "Er nähert sich vorsichtig. Jeder Fehler könnte sein letzter sein." },
    { t: 11.2, d: 2.76, text: "Die Gurke bewegt sich." },
    { t: 14.3, d: 2.75, text: "Der Löwe hat eine neue Strategie entwickelt." },
    { t: 17.8, d: 1.97, text: "Er wartet auf den Tod." }
  ];
  var DURATION = 21.6, GURKE = 10.5, SPRUNG = 10.95;
  var SFX = [[6.3, "gras"], [7.4, "gras"], [8.5, "gras"], [9.5, "gras"], [GURKE, "gurke"], [SPRUNG, "schreck"], [14.15, "socke"], [19.9, "ende"]];

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function tanhCurve(drive, ceiling) { var n = 2048, c = new Float32Array(n), norm = Math.tanh(drive); for (var i = 0; i < n; i++) c[i] = Math.tanh((i / (n - 1) * 2 - 1) * drive) / norm * ceiling; return c; }
  function makeNoise(ctx, s) { var n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), x = 83; for (var i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 2147483647) * 2 - 1; } return b; }
  function makeImpulse(ctx, s) { var n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(2, n, ctx.sampleRate), x = 29; for (var c = 0; c < 2; c++) { var d = b.getChannelData(c); for (var i = 0; i < n; i++) { x = (x * 16807) % 2147483647; d[i] = ((x / 2147483647) * 2 - 1) * Math.pow(1 - i / n, 2.5); } } return b; }

  // Streicher-Akkorde [Start, Dauer, Töne, Lautstärke] – d-Moll, getragen
  var PADS = [[0, 2.9, [50, 57, 62, 65], 0.5], [2.8, 2.9, [46, 53, 62, 65], 0.5], [5.6, 4.85, [45, 52, 61, 64], 0.55],
    [11.5, 2.6, [50, 57, 62, 65], 0.35], [14.2, 1.7, [46, 53, 58, 62], 0.55], [15.8, 1.8, [48, 55, 60, 64], 0.55], [17.6, 3.4, [38, 50], 0.4]];
  var song = { pads: PADS, tremolo: [5.7, GURKE - 0.08], horn: [[14.25, 1.5, [58, 62, 65]], [15.8, 1.7, [60, 64, 67]]] };

  function duckAt(t) { for (var i = 0; i < LINES.length; i++) { var L = LINES[i]; if (t > L.t - 0.15 && t < L.t + L.d + 0.2) return 0.5; } return 1; }

  function createEngine(ctx, dest, start, voiceBuf) {
    var master = ctx.createGain(), lim = ctx.createWaveShaper(); master.gain.value = 1; lim.curve = tanhCurve(1.2, 0.92); master.connect(lim).connect(dest);
    var rev = ctx.createConvolver(), wet = ctx.createGain(); rev.buffer = makeImpulse(ctx, 2.6); wet.gain.value = 0.45; rev.connect(wet).connect(master);
    var music = ctx.createGain(); music.gain.value = 0.5; music.connect(master); var ms = ctx.createGain(); ms.gain.value = 0.5; music.connect(ms).connect(rev);
    for (var x = 0; x < DURATION; x += 0.05) {   // Ducking und die Stille vor der Gurke
      var hush = x > GURKE - 0.1 && x < SPRUNG ? 0 : 1;
      music.gain.setTargetAtTime(0.5 * duckAt(x) * hush, Math.max(0, start + x), hush ? 0.08 : 0.02);
    }
    var fx = ctx.createGain(); fx.gain.value = 0.6; fx.connect(master); var fs = ctx.createGain(); fs.gain.value = 0.25; fx.connect(fs).connect(rev);
    var noise = makeNoise(ctx, 3);
    var S = function (x) { return start + x; };
    function voice(t, len, midi, vol, type, cutoff, d2, att, rel, vib) {
      if (t + len + rel < 0) return;
      var g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff; f.Q.value = 0.7;
      g.gain.setValueAtTime(0.0001, Math.max(0, t)); g.gain.linearRampToValueAtTime(vol, Math.max(0, t) + att); g.gain.setValueAtTime(vol, Math.max(0, t + len)); g.gain.linearRampToValueAtTime(0.0001, Math.max(0, t + len + rel));
      f.connect(g).connect(d2);
      [-7, 6].forEach(function (det) {
        var o = ctx.createOscillator(); o.type = type; o.frequency.value = midiToFreq(midi); o.detune.value = det;
        if (vib) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 5.2; lg.gain.value = vib; l.connect(lg).connect(o.detune); l.start(Math.max(0, t)); l.stop(Math.max(0, t + len + rel + 0.1)); }
        o.connect(f); o.start(Math.max(0, t)); o.stop(Math.max(0, t + len + rel + 0.1));
      });
      return g;
    }
    function noiseHit(t, vol, type, fr, len, q, d2) { if (t < 0) return null; var s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; fl.type = type; fl.frequency.value = fr; if (q) fl.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(fl).connect(g).connect(d2 || fx); s.start(t, (t * 0.7) % 2); s.stop(t + len + 0.02); return { f: fl, g: g }; }
    function sweep(t, type, f0, f1, len, vol, d2) { if (t < 0) return; var o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.85); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(d2 || fx); o.start(t); o.stop(t + len + 0.02); }

    // Streicherflächen
    PADS.forEach(function (p) { p[2].forEach(function (m) { voice(S(p[0]), p[1], m, p[3] * 0.09, "sawtooth", m < 48 ? 500 : 1400, music, 0.9, 0.9, 6); }); });
    // Tremolo-Spannung beim Anschleichen: zwei reibende Töne, die lauter werden
    (function () {
      var t0 = S(song.tremolo[0]), t1 = S(song.tremolo[1]); if (t1 < 0) return;
      [[69, 0.05], [70, 0.04], [57, 0.05]].forEach(function (n) {
        var g = voice(t0, t1 - t0, n[0], n[1], "sawtooth", 2200, music, 1.5, 0.05, 0);
        if (!g) return;
        var trem = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.type = "square"; lfo.frequency.value = 11; lg.gain.value = 0.5; trem.gain.value = 0.5; lfo.connect(lg).connect(trem.gain);
        g.disconnect(); g.connect(trem).connect(music); lfo.start(Math.max(0, t0)); lfo.stop(Math.max(0, t1 + 0.2));
        g.gain.linearRampToValueAtTime(n[1] * 2.2, Math.max(0, t1 - 0.05));
      });
    })();
    // feierliches Horn zur „neuen Strategie“
    song.horn.forEach(function (h) { h[2].forEach(function (m) { voice(S(h[0]), h[1], m, 0.07, "sawtooth", 900, music, 0.12, 0.5, 4); }); });

    SFX.forEach(function (e) {
      var t = S(e[0]); if (t < 0) return;
      switch (e[1]) {
        case "gras": for (var i = 0; i < 3; i++) noiseHit(t + i * 0.09, 0.05, "bandpass", 3500 + i * 700, 0.12, 1.5); break;
        case "gurke": var r = noiseHit(t, 0.12, "bandpass", 700, 0.3, 2); if (r) r.f.frequency.exponentialRampToValueAtTime(300, t + 0.3); sweep(t, "sine", 90, 70, 0.3, 0.25); break;
        case "schreck":
          sweep(t, "sine", 120, 35, 0.9, 0.9); noiseHit(t, 0.5, "lowpass", 1500, 0.6);   // Pauke/Schlag
          [76, 77, 82].forEach(function (m) { voice(t, 0.55, m, 0.06, "sawtooth", 5000, fx, 0.01, 0.4, 40); });   // kreischende Geigen
          var o = ctx.createOscillator(), g = ctx.createGain(), bp = ctx.createBiquadFilter(); o.type = "sawtooth"; o.frequency.setValueAtTime(700, t + 0.05); o.frequency.linearRampToValueAtTime(1300, t + 0.25); o.frequency.exponentialRampToValueAtTime(500, t + 0.7);
          bp.type = "bandpass"; bp.frequency.value = 1800; bp.Q.value = 3; g.gain.setValueAtTime(0.0001, t + 0.05); g.gain.exponentialRampToValueAtTime(0.25, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
          o.connect(bp).connect(g).connect(fx); o.start(t + 0.05); o.stop(t + 0.8); break;   // Fauchen/Kreischen der Katze
        case "socke": noiseHit(t, 0.12, "lowpass", 600, 0.15); break;
        case "ende": sweep(t, "sine", 55, 50, 1.6, 0.35); break;   // ein tiefer, schicksalhafter Ton
      }
    });
    if (voiceBuf) { var v = ctx.createBufferSource(), vg = ctx.createGain(); v.buffer = voiceBuf; vg.gain.value = 1.1; v.connect(vg).connect(master); if (start >= 0) v.start(start); else v.start(0, -start); }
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

  global.JaegerMusik = { LINES: LINES, SFX: SFX, DURATION: DURATION, GURKE: GURKE, SPRUNG: SPRUNG, song: song, lineAt: lineAt, duckAt: duckAt, start: start, stop: stop, time: time, render: render, get playing() { return playing; } };
})(typeof window !== "undefined" ? window : globalThis);
