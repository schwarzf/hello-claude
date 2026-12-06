/**
 * LyriaTrack – gemeinsamer Unterbau für Demos mit einem fertigen Musikstück
 * (MP3, z. B. von Googles Musik-KI Lyria) und einer einmaligen Analyse
 * (tools/audio/analyse.py). Jedes *-musik.js ruft nur noch
 *   LyriaTrack.define("XyzMusik", { src, data, drop, hard, lyrics })
 * auf und bekommt dieselbe Schnittstelle:
 *   at(t)        – Teil, Takt, Kick-Puls, Energie, Melodieton, Liedzeile
 *   spec(t)      – 16 Frequenzbänder (0–1)
 *   notes(a, b)  – Melodietöne zwischen a und b
 *   lyric(t)     – gesungene Zeile { i, text, start, end, p } oder null
 *   start/stop/time/render – Abspielen live und offline (für Videos)
 * data: { dur, beats, kicks [[t, stärke]], sections [[name, start]],
 *         melody [[t, tonklasse, stärke]], env, spec } (env/spec: 20 fps, 0–z)
 * drop: Abschnitte mit dem stärksten Druck; hard: zusätzlich harte Abschnitte.
 */
(function (global) {
  "use strict";

  var FPS = 20, DIG = "0123456789abcdefghijklmnopqrstuvwxyz";
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  /** letzter Index i mit arr[i] ≤ t (binäre Suche), sonst −1 */
  function lastIdx(arr, t) { var lo = 0, hi = arr.length - 1, r = -1; while (lo <= hi) { var m = (lo + hi) >> 1; if (arr[m] <= t + 1e-6) { r = m; lo = m + 1; } else hi = m - 1; } return r; }
  function dec(str, t) { var x = t * FPS, i = clamp(Math.floor(x), 0, str.length - 2), f = clamp(x - i, 0, 1); return (DIG.indexOf(str[i]) * (1 - f) + DIG.indexOf(str[i + 1]) * f) / 35; }

  function create(o) {
    var DATA = o.data, SRC = o.src, LYRICS = o.lyrics || [];
    var dropSet = {}, hardSet = {};
    (o.drop || []).forEach(function (n) { dropSet[n] = hardSet[n] = true; });
    (o.hard || []).forEach(function (n) { hardSet[n] = true; });
    var BEATS = DATA.beats, KICKS = DATA.kicks.map(function (k) { return k[0]; }), KSTR = DATA.kicks.map(function (k) { return k[1]; });
    var MELODY = DATA.melody || [], MT = MELODY.map(function (m) { return m[0]; });
    var SECTIONS = DATA.sections.map(function (s, i) { return { name: s[0], start: s[1], end: i + 1 < DATA.sections.length ? DATA.sections[i + 1][1] : DATA.dur }; });
    var DURATION = DATA.dur, BEAT = (BEATS[BEATS.length - 1] - BEATS[0]) / (BEATS.length - 1), BAR = 4 * BEAT, BPM = Math.round(60 / BEAT);
    var starts = {}; SECTIONS.forEach(function (s) { starts[s.name] = s.start; s.beat = firstBeat(s.start); });
    function sectionStart(name) { return starts[name]; }
    function firstBeat(t) { var i = lastIdx(BEATS, t); return i < 0 ? 0 : (Math.abs(BEATS[i] - t) < 0.05 || i + 1 >= BEATS.length ? i : i + 1); }
    function lyric(t) { for (var i = 0; i < LYRICS.length; i++) { var l = LYRICS[i]; if (t >= l[0] && t < l[1]) return { i: i, text: l[2], start: l[0], end: l[1], p: (t - l[0]) / (l[1] - l[0]) }; } return null; }

    /** Zustand zur Zeit t für die Grafik */
    function at(t) {
      var sec = SECTIONS[0]; SECTIONS.forEach(function (s) { if (t >= s.start) sec = s; });
      var bi = lastIdx(BEATS, t), b0 = bi < 0 ? 0 : BEATS[bi], b1 = bi + 1 < BEATS.length ? BEATS[bi + 1] : b0 + BEAT;
      var beatPhase = bi < 0 ? 0 : clamp((t - b0) / (b1 - b0), 0, 0.999);
      var rel = Math.max(0, bi - sec.beat), bar = Math.floor(Math.max(0, bi) / 4);
      var ki = lastIdx(KICKS, t), since = ki < 0 ? 99 : t - KICKS[ki], mi = lastIdx(MT, t);
      return {
        section: sec.name, bar: bar, barInSection: Math.floor(rel / 4), inBar: ((rel % 4) + beatPhase) / 4, beat: rel % 4, beatPhase: beatPhase,
        progress: clamp((t - sec.start) / (sec.end - sec.start), 0, 1), kick: ki < 0 ? 0 : KSTR[ki] * Math.exp(-since * 9), hard: !!hardSet[sec.name],
        energy: dec(DATA.env, t), count: 0, drop: !!dropSet[sec.name], sinceKick: since, lyric: lyric(t),
        note: mi < 0 ? null : { t: MELODY[mi][0], pc: MELODY[mi][1], v: MELODY[mi][2], since: t - MELODY[mi][0], i: mi }
      };
    }
    /** alle Melodietöne mit a ≤ Zeit < b als [Zeit, Tonklasse, Stärke, Index] */
    function notes(a, b) { var r = [], i = Math.max(0, lastIdx(MT, a)); for (; i < MELODY.length && MT[i] < b; i++) if (MT[i] >= a) r.push([MELODY[i][0], MELODY[i][1], MELODY[i][2], i]); return r; }
    function spec(t) { return DATA.spec.map(function (s) { return dec(s, t); }); }

    var data = null;
    function load() { if (!data) data = fetch(SRC).then(function (r) { if (!r.ok) throw new Error("Musik fehlt"); return r.arrayBuffer(); }); return data; }
    function decode(c, ab) { return new Promise(function (ok, fail) { var p = c.decodeAudioData(ab.slice(0), ok, fail); if (p && p.then) p.then(ok, fail); }); }
    var ctx = null, live = null, src = null, gain = null, playing = false, waiting = false, startTime = 0;
    function start(offset) {
      offset = offset || 0;
      ctx = global.Musik ? global.Musik.getContext() : new (global.AudioContext || global.webkitAudioContext)();
      if (!ctx || playing) return;
      if (ctx.state !== "running") ctx.resume();
      playing = true; waiting = true;
      var go = function (buf) {
        if (!playing) return; live = buf; waiting = false; startTime = ctx.currentTime + 0.1 - offset;
        gain = ctx.createGain(); gain.connect(ctx.destination); src = ctx.createBufferSource(); src.buffer = buf; src.connect(gain); src.start(ctx.currentTime + 0.1, offset);
      };
      if (live) go(live); else load().then(function (ab) { return decode(ctx, ab); }).then(go).catch(function () { waiting = false; playing = false; });
    }
    function stop() {
      if (!playing) return; playing = false; waiting = false;
      if (src) { var g = gain.gain, now = ctx.currentTime, s = src; g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0, now + 0.2); setTimeout(function () { try { s.stop(); } catch (e) { /* schon aus */ } }, 300); }
      src = null;
    }
    /** Zeit im Track; 0 solange er noch lädt, null ohne Ton */
    function time() { return playing ? (waiting ? 0 : Math.max(0, ctx.currentTime - startTime)) : null; }
    function render(seconds, sampleRate, from) {
      var OAC = global.OfflineAudioContext || global.webkitOfflineAudioContext, sr = sampleRate || 44100;
      var off = new OAC(2, Math.ceil(sr * seconds), sr);
      return load().then(function (ab) { return decode(off, ab); }).then(function (buf) {
        var s = off.createBufferSource(); s.buffer = buf; s.connect(off.destination); s.start(0, from || 0); return off.startRendering();
      });
    }
    if (typeof fetch === "function" && typeof location !== "undefined" && location.protocol !== "file:") load().catch(function () {});

    return {
      LYRICS: LYRICS, lyric: lyric, MELODY: MELODY, notes: notes, BPM: BPM, BEAT: BEAT, BAR: BAR, T0: 0, SECTIONS: SECTIONS, DURATION: DURATION, BEATS: BEATS, KICKS: KICKS,
      at: at, spec: spec, sectionStart: sectionStart, start: start, stop: stop, time: time, render: render,
      get playing() { return playing; }, get loading() { return waiting; }, get ready() { return !!live; }
    };
  }

  global.LyriaTrack = { create: create, define: function (name, o) { return (global[name] = create(o)); } };
})(typeof window !== "undefined" ? window : globalThis);
