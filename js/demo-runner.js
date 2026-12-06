/**
 * DemoRunner – gemeinsamer Ablauf für Demos zu einem fertigen Musikstück:
 * Start mit/ohne Ton, Bildschleife im Takt der Musik, Ende mit „Nochmal“,
 * Vollbild, Anzeige des aktuellen Teils und die Test-/Video-Schnittstelle.
 *
 *   DemoRunner.run("orbit", {
 *     music: OrbitMusik,                 // LyriaTrack-Modul
 *     render: renderAt,                  // renderAt(t): reine Funktion der Zeit
 *     state: function () { return current; },
 *     parts: { intro: "Orbit", … },      // Anzeige je Abschnitt
 *     bpm: true,                         // „Teil · 150 BPM“ anzeigen
 *     still: 42,                         // Standbild vor dem Start (Sekunden)
 *     fonts: ["700 24px Syncopate"],     // erst laden, dann Standbild neu zeichnen
 *     api: { get ok() { … } }            // weitere Eigenschaften für window.orbit
 *   });
 * Liefert window[name] mit renderAt, state, frames, running, setTime, duration.
 */
(function (global) {
  "use strict";

  function run(name, o) {
    var M = o.music, renderAt = o.render, doc = global.document;
    var running = false, withSound = false, clock = 0, last = null, offset = 0, frames = 0, startEl = doc.getElementById("start");
    function songTime() { var t = withSound ? M.time() : null; return t === null ? clock - offset : t; }
    function showPart() {
      var part = doc.getElementById("part"), sec = o.state().section, label = (o.parts || {})[sec];
      if (part) part.textContent = label ? label + (o.bpm ? " · " + M.BPM + " BPM" : "") : "";
    }
    function frame(now) {
      global.requestAnimationFrame(frame);
      if (!running) { last = now; return; }
      clock += last === null ? 0 : Math.min(0.1, (now - last) / 1000); last = now;
      var t = songTime();
      if (t > M.DURATION + 0.3) {
        running = false; if (M.playing) M.stop(); if (startEl) startEl.hidden = false;
        var p = doc.getElementById("play"); if (p) p.textContent = "▶ NOCHMAL"; return;
      }
      renderAt(t); frames++; showPart();
    }
    function begin(sound) { withSound = sound; if (M.playing) M.stop(); if (sound) M.start(); offset = clock; running = true; if (startEl) startEl.hidden = true; showPart(); }
    if (startEl) {
      var play = doc.getElementById("play");
      ["pointerdown", "touchend"].forEach(function (type) { play.addEventListener(type, function () { if (global.Musik) global.Musik.unlock(); }); });
      play.addEventListener("click", function () { begin(true); });
      doc.getElementById("play-silent").addEventListener("click", function () { begin(false); });
    }
    var full = doc.getElementById("btn-full");
    if (full) full.addEventListener("click", function () {
      var el = doc.getElementById("screen"), req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (doc.fullscreenElement || doc.webkitFullscreenElement) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
      else if (req) { try { var r = req.call(el); if (r && r.catch) r.catch(function () {}); } catch (e) { /* kein Vollbild */ } }
    });
    var still = o.still === undefined ? 0 : o.still;
    if (o.fonts && o.fonts.length && doc.fonts && doc.fonts.load)
      Promise.all(o.fonts.map(function (f) { return doc.fonts.load(f); })).then(function () { if (!running) renderAt(still); }).catch(function () {});
    renderAt(still);
    global.requestAnimationFrame(frame);

    var api = {
      renderAt: renderAt, get state() { return o.state(); }, get frames() { return frames; }, get running() { return running; },
      setTime: function (t) { withSound = false; if (M.playing) M.stop(); offset = clock - t; }, duration: function () { return M.DURATION; }
    };
    if (o.api) Object.defineProperties(api, Object.getOwnPropertyDescriptors(o.api));
    return (global[name] = api);
  }

  global.DemoRunner = { run: run };
})(window);
