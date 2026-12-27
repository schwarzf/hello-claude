/**
 * Alle Demos, die als Video im Release „videos“ erscheinen.
 * frame: Ausdruck mit t (Sekunden), der ein Bild zeichnet;
 * audio: Ausdruck mit DUR, der ein Promise<AudioBuffer> liefert;
 * pixel: 320×200-Demo, wird ohne Weichzeichnen auf 1280×800 vergrößert;
 * gl: WebGL-Canvas, wird auf 1280×800 gesetzt; tail: Ausblenden am Ende (s);
 * teile: so viele Jobs rendern die Demo parallel (für lange Shader-Demos);
 * size: Videogröße, falls nicht 1280×800 (z. B. 16:9).
 */
"use strict";
module.exports = {
  ignite:        { page: "ignite.html", canvas: "demo", size: [1280, 720], teile: 6, ready: "window.ignite && (window.ignite.ok || window.ignite.error)", dur: "IgniteMusik.DURATION", frame: "ignite.capture(t)", audio: "IgniteMusik.render(DUR, 44100, 0)" },
  aufbruch2027:  { page: "aufbruch2027.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "Aufbruch2027Musik.DURATION", frame: "aufbruch2027.renderAt(t)", audio: "Aufbruch2027Musik.render(DUR, 44100, 0)" },
  static:        { page: "static.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "StaticMusik.DURATION", frame: "static.renderAt(t)", audio: "StaticMusik.render(DUR, 44100, 0)" },
  awake:         { page: "awake.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "AwakeMusik.DURATION", frame: "awake.renderAt(t)", audio: "AwakeMusik.render(DUR, 44100, 0)" },
  latent:        { page: "latent.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "LatentMusik.DURATION", frame: "latent.renderAt(t)", audio: "LatentMusik.render(DUR, 44100, 0)" },
  fischfabrik:   { page: "fischfabrik.html", canvas: "demo", size: [1280, 720], teile: 2, dur: "FischfabrikMusik.DURATION", frame: "fischfabrik.renderAt(t)", audio: "FischfabrikMusik.render(DUR, 44100, 0)" },
  demo:          { page: "demo.html", canvas: "demo", pixel: true, dur: "demo.duration()", frame: "demo.renderVideo(t, 1 / 30)", audio: "DemoMusik.render(DUR + 2.5, 44100)", tail: 2.5 },
  katzendemo:    { page: "katzendemo.html", canvas: "demo", pixel: true, dur: "katzendemo.duration()", frame: "katzendemo.renderAt(t, true)", audio: "KatzenDemoMusik.render(DUR, 44100, true)" },
  katzenfrieden: { page: "katzenfrieden.html", canvas: "demo", pixel: true, dur: "frieden.duration()", frame: "frieden.renderAt(t, true)", audio: "FriedenMusik.render(DUR, 44100, true)" },
  zweikatzen:    { page: "zweikatzen.html", canvas: "demo", pixel: true, dur: "geschichte.duration()", frame: "geschichte.renderAt(t, true)", audio: "GeschichteMusik.render(DUR, 44100, true)" },
  andi:          { page: "andi.html", canvas: "demo", pixel: true, dur: "andi.duration()", frame: "andi.renderAt(t, true)", audio: "AndiMusik.render(DUR, 44100, true)" },
  miauai:        { page: "miauai.html", canvas: "demo", teile: 4, dur: "MiauAIMusik.DURATION", frame: "miauai.renderAt(t)", audio: "MiauAIMusik.render(DUR, 44100, 0)" },
  mondverkauf:   { page: "mondverkauf.html", canvas: "demo", size: [1280, 720], dur: "MondMusik.DURATION", frame: "mondverkauf.renderAt(t)", audio: "MondMusik.render(DUR, 44100, 0)" },
  jaeger:        { page: "jaeger.html", canvas: "demo", size: [1280, 720], ready: "window.jaeger && jaeger.ready", dur: "JaegerMusik.DURATION", frame: "jaeger.renderAt(t)", audio: "JaegerMusik.render(DUR, 44100, 0)" },
  herpes:        { page: "herpes.html", canvas: "demo", size: [1280, 720], ready: "window.herpes && herpes.ready", dur: "HerpesMusik.DURATION", frame: "herpes.renderAt(t)", audio: "HerpesMusik.render(DUR, 44100, 0)" },
  overdrive:     { page: "overdrive.html", canvas: "demo", size: [1280, 720], teile: 3, dur: "OverdriveMusik.DURATION", frame: "overdrive.renderAt(t)", audio: "OverdriveMusik.render(DUR, 44100, 0)" },
  lichtjahre:    { page: "lichtjahre.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "LichtjahreMusik.DURATION", frame: "lichtjahre.renderAt(t)", audio: "LichtjahreMusik.render(DUR, 44100, 0)" },
  synaesthesie:  { page: "synaesthesie.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "SynaesthesieMusik.DURATION", frame: "synaesthesie.renderAt(t)", audio: "SynaesthesieMusik.render(DUR, 44100, 0)" },
  kernschmelze:  { page: "kernschmelze.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "KernschmelzeMusik.DURATION", frame: "kernschmelze.renderAt(t)", audio: "KernschmelzeMusik.render(DUR, 44100, 0)" },
  fraktalsturm:  { page: "fraktalsturm.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "FraktalsturmMusik.DURATION", frame: "fraktalsturm.renderAt(t)", audio: "FraktalsturmMusik.render(DUR, 44100, 0)" },
  anker:         { page: "anker.html", canvas: "demo", size: [1280, 720], teile: 2, dur: "AnkerMusik.DURATION", frame: "anker.renderAt(t)", audio: "AnkerMusik.render(DUR, 44100, 0)" },
  orbit:         { page: "orbit.html", canvas: "demo", size: [1280, 720], teile: 6, dur: "OrbitMusik.DURATION", frame: "orbit.renderAt(t)", audio: "OrbitMusik.render(DUR, 44100, 0)" },
  morgenlicht:   { page: "morgenlicht.html", canvas: "demo", size: [1280, 720], dur: "MorgenlichtMusik.DURATION", frame: "morgenlicht.renderAt(t)", audio: "MorgenlichtMusik.render(DUR, 44100, 0)" },
  regenkatze:    { page: "regenkatze.html", canvas: "demo", dur: "RegenkatzeMusik.DURATION + 1", frame: "regenkatze.renderAt(t)", audio: "RegenkatzeMusik.render(DUR, 44100, 0)" },
  drachen:       { page: "drachen.html", canvas: "demo", pixel: true, dur: "DrachenMusik.DURATION + 1.5", frame: "drachen.renderAt(t)", audio: "DrachenMusik.render(DUR, 44100, 0)" },
  roadtrip:      { page: "roadtrip.html", canvas: "demo", pixel: true, dur: "RoadtripMusik.DURATION + 1.5", frame: "roadtrip.renderAt(t)", audio: "RoadtripMusik.render(DUR, 44100, 0)" },
  rave:          { page: "rave.html", canvas: "demo", pixel: true, dur: "RaveMusik.DURATION + 1.5", frame: "rave.renderAt(t)", audio: "RaveMusik.render(DUR, 44100, 0)" },
  habanera:      { page: "habanera.html", canvas: "demo", dur: "HabaneraMusik.DURATION + 1.5", frame: "habanera.renderAt(t)", audio: "HabaneraMusik.render(DUR, 44100, 0)" },
  neon:          { page: "neon.html", canvas: "gl", gl: true, dur: "neon.duration()", teile: 4, frame: "neon.renderAt(t, true, 1)", audio: "NeonMusik.render(DUR, 44100, true)" },
  singularity:   { page: "singularity.html", canvas: "gl", gl: true, dur: "singularity.duration() + 1.5", teile: 6, frame: "singularity.renderAt(t, 1)", audio: "SingularityMusik.render(DUR, 44100, 0)" }
};
