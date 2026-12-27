/**
 * Legt das Gerüst einer neuen Musik-Demo an und trägt sie überall ein.
 * Voraussetzung: audio/<name>.mp3 und js/<name>-musik.js (tools/audio/analyse.py).
 *
 *   node tools/neu-demo.js <name> --titel "ANKER" --emoji 🏴‍☠️ \
 *        --text "Kurzbeschreibung für Seite und Karte" [--warnung "…"] [--pixel] [--farbe "#ff8800"]
 *
 * Erzeugt: <name>.html, css/<name>.css, js/<name>.js (Szenen-Gerüst mit
 * DemoRunner; --pixel = echte 320×180 Pixel, scharf auf 1280×720 vergrößert)
 * und trägt ein: Karte „NEU: …“ in index.html (alte NEU-Karte verliert das NEU),
 * Kartenfarbe in css/style.css, tools/video/demos.js, test.html, zwei Tests in
 * js/tests.js (Musik + Oberfläche, inkl. Link- und Video-Listen) und README
 * (Abschnitt, Testzeile, Dateien-Zeile). Danach: Szenen in js/<name>.js
 * ausbauen, Tests schärfen, Cache-Stempel setzen (siehe CLAUDE.md).
 */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const rd = f => fs.readFileSync(path.join(ROOT, f), "utf8"), wr = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; };
const flag = k => { const i = a.indexOf(k); return i >= 0 && !!a.splice(i, 1); };
const titel = opt("--titel"), emoji = opt("--emoji", "🎬"), text = opt("--text", ""), farbe = opt("--farbe", "#ff8800");
const warnung = opt("--warnung", "laute Musik und schnelle Lichtwechsel"), pixel = flag("--pixel"), name = a[0];
if (!name || !/^[a-z0-9]+$/.test(name) || !titel) { console.error("Aufruf: node tools/neu-demo.js <name> --titel TITEL [--emoji …] [--text …] [--pixel]"); process.exit(2); }
if (fs.existsSync(path.join(ROOT, name + ".html"))) { console.error(name + ".html gibt es schon"); process.exit(2); }
const musikFile = "js/" + name + "-musik.js";
if (!fs.existsSync(path.join(ROOT, musikFile))) { console.error(musikFile + " fehlt – erst tools/audio/analyse.py ausführen"); process.exit(2); }
const musik = rd(musikFile), MUSIK = /LyriaTrack\.define\("(\w+)"/.exec(musik)[1];
const SECTIONS = JSON.parse(/"sections":(\[\[.*?\]\])/.exec(musik)[1]).map(s => s[0]);
const lyrics = /var LYRICS =/.test(musik);
const v = (/\?v=(\d+)/.exec(rd("index.html")) || [, "1"])[1];
const prev = /<a class="card promo promo-(\w+)" href="\1\.html">\s*<span[^>]*>[^<]*<\/span>\s*<span class="promo-text">\s*<strong>NEU: ([^<]+)<\/strong>/.exec(rd("index.html"));
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

// ---------- Seite ----------
wr(name + ".html", `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(titel)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">
  <link rel="stylesheet" href="css/demo.css?v=${v}">
  <link rel="stylesheet" href="css/${name}.css?v=${v}">
</head>
<body>
  <main>
    <header>
      <h1>${esc(titel)}</h1>
      <p>${esc(text)} · <a href="https://github.com/schwarzf/hello-claude/releases/download/videos/${name}.mp4">🎬 Als Video ansehen</a> · <a href="index.html">Zu den Dino-Tasks</a></p>
    </header>

    <div class="screen" id="screen">
      <canvas id="demo" width="1280" height="720"></canvas>
      <div class="start" id="start">
        <p class="logo">${esc(titel)}</p>
        <button type="button" id="play">▶ STARTEN</button>
        <button type="button" id="play-silent" class="secondary">OHNE TON</button>
        <p class="hint">⚠️ Achtung: ${esc(warnung)}. Lautstärke vorher herunterdrehen.</p>
      </div>
    </div>

    <div class="bar">
      <button type="button" id="btn-full">⛶ VOLLBILD</button>
      <span id="part" aria-live="polite"></span>
    </div>
  </main>

  <script src="js/musik.js?v=${v}"></script>
  <script src="js/lyria-track.js?v=${v}"></script>
  <script src="js/${name}-musik.js?v=${v}"></script>
  <script src="js/demo-runner.js?v=${v}"></script>
  <script src="js/${name}.js?v=${v}"></script>
</body>
</html>
`);
wr("css/" + name + ".css", `/* ${titel} */
:root { --accent: ${farbe}; }
header h1, .start .logo { color: ${farbe}; }
.start button { background: ${farbe}; color: #000; }
.start button.secondary { background: transparent; color: #fff; border-color: ${farbe}; }
`);

// ---------- Demo-Gerüst ----------
const scenes = SECTIONS.map((s, i) => `${s}: ${i}`).join(", ");
const parts = SECTIONS.map(s => `${/^\w+$/.test(s) && s !== "break" ? s : JSON.stringify(s)}: "${s[0].toUpperCase() + s.slice(1)}"`).join(", ");
wr("js/" + name + ".js", `/**
 * ${titel} – ${text}
 * Musik: ${MUSIK} (${musikFile}). Jede Szene gehört zu einem Abschnitt;
 * jedes Bild ist eine reine Funktion der Zeit (renderAt(t)).${pixel ? "\n * Gezeichnet in echten 320×180 Pixeln, scharf auf 1280×720 vergrößert." : ""}
 */
(function () {
  "use strict";

  var M = window.${MUSIK};
  var out = document.getElementById("demo");
  if (!out || !M) return;
  var octx = out.getContext("2d"), W = out.width, H = out.height;
${pixel ? `  var LW = 320, LH = 180, lo = document.createElement("canvas"); lo.width = LW; lo.height = LH;
  var g = lo.getContext("2d");` : `  var LW = W, LH = H, g = octx;`}

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function hash(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  var SCENES = { ${scenes} };
  var current = { section: "${SECTIONS[0]}", scene: 0, lyric: "", word: "" };
  var dry = false;   // nur Zustand berechnen, nichts zeichnen (für schnelle Tests)

  function renderAt(t) {
    t = clamp(t, 0, M.DURATION);
    var a = M.at(t), sec = a.section, scene = SCENES[sec], T = t - M.sectionStart(sec);
    var st = { section: sec, scene: scene, lyric: a.lyric ? a.lyric.text : "", word: "", kick: a.kick };
    if (!dry) {
      // TODO: Szenen zeichnen – Platzhalter: Farbe je Abschnitt, Puls auf der Kick
      g.fillStyle = "hsl(" + Math.round(scene * 360 / ${SECTIONS.length}) + ",60%," + Math.round(12 + a.kick * 20) + "%)";
      g.fillRect(0, 0, LW, LH);
      g.fillStyle = "#fff"; g.font = "${pixel ? "8px" : "32px"} monospace"; g.textAlign = "center";
      g.fillText(sec.toUpperCase() + " " + T.toFixed(1), LW / 2, LH / 2);   // nur Platzhalter: fertige Demos zeigen keinen Text (CLAUDE.md)
${pixel ? `      octx.imageSmoothingEnabled = false; octx.drawImage(lo, 0, 0, W, H);
` : ""}      var fade = Math.min(ease(t / 0.8), ease((M.DURATION - t) / 2));
      if (fade < 1) { octx.fillStyle = "rgba(0,0,0," + (1 - fade).toFixed(3) + ")"; octx.fillRect(0, 0, W, H); }
    }
    current = st;
    return sec;
  }

  DemoRunner.run("${name}", {
    music: M, render: renderAt, state: function () { return current; }, bpm: false, still: M.sectionStart("${SECTIONS[Math.min(2, SECTIONS.length - 1)]}") + 4, fonts: [],
    parts: { ${parts} },
    api: { get dry() { return dry; }, set dry(v) { dry = !!v; } }
  });
})();
`);

// ---------- Eintragen ----------
let idx = rd("index.html");
const card = `    <a class="card promo promo-${name}" href="${name}.html">
      <span class="promo-emoji" aria-hidden="true">${emoji}</span>
      <span class="promo-text">
        <strong>NEU: ${esc(titel)}</strong>
        <span>${esc(text)}</span>
      </span>
      <span class="promo-arrow" aria-hidden="true">➜</span>
    </a>

`;
if (prev) { idx = idx.replace("<strong>NEU: " + prev[2] + "</strong>", "<strong>" + prev[2] + "</strong>"); idx = idx.replace(`    <a class="card promo promo-${prev[1]}"`, card + `    <a class="card promo promo-${prev[1]}"`); }
else idx = idx.replace(/(    <a class="card promo )/, card + "$1");
wr("index.html", idx);
let css = rd("css/style.css");
css = css.replace(/(a\.promo-\w+ \{ background)/, `a.promo-${name} { background: #000 linear-gradient(100deg, #000 50%, ${farbe} 140%); border: 1px solid ${farbe}; }
a.promo-${name} .promo-text strong { color: ${farbe}; }
a.promo-${name} .promo-text span { color: #ddd; }
$1`);
wr("css/style.css", css);
let demos = rd("tools/video/demos.js");
demos = demos.replace(/(module\.exports = \{\n)/, `$1  ${(name + ":").padEnd(14)} { page: "${name}.html", canvas: "demo", size: [1280, 720], teile: ${pixel ? 2 : 6}, dur: "${MUSIK}.DURATION", frame: "${name}.renderAt(t)", audio: "${MUSIK}.render(DUR, 44100, 0)" },\n`);
wr("tools/video/demos.js", demos);
let th = rd("test.html");
if (th.indexOf(musikFile) < 0) th = th.replace(/(  <script src="js\/lyria-track\.js[^"]*"><\/script>\n)/, `$1  <script src="${musikFile}?v=${v}"></script>\n`);
wr("test.html", th);

let tests = rd("js/tests.js");
const T = JSON.stringify(titel).slice(1, -1);
const musicTest = `    ["${T}: Musik mit Analyse – Abschnitte, Dauer, Kicks${lyrics ? ", Liedzeilen" : ""}, Ton", function () {
      var X = ${MUSIK};
      assertEqual(X.SECTIONS.map(function (s) { return s.name; }), ${JSON.stringify(SECTIONS).replace(/,/g, ", ")});
      assert(X.DURATION > 30, "Dauer: " + X.DURATION);
      assert(X.KICKS.length > 20, "Kicks erkannt: " + X.KICKS.length);${lyrics ? `
      X.LYRICS.forEach(function (l, i) { assert(l[1] > l[0] && (i === 0 || l[0] >= X.LYRICS[i - 1][1]), "Zeilen nacheinander: " + l[2]); });` : ""}
      return X.render(1, 22050, X.DURATION / 2).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.02, "Ton hörbar");
      });
    }],
`;
const uiTest = `    ["${T}: alle Szenen, startet ohne Ton, keine Technik-Namen im Bild", function () {
      return loadApp("${name}.html").then(function (w) {
        var doc = w.document, d = w.${name}, X = w.${MUSIK};
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && d.running, "Demo läuft");
        var names = ${JSON.stringify(SECTIONS).replace(/,/g, ", ")};
        assertEqual(names.map(function (n) { d.renderAt(X.sectionStart(n) + 1); return d.state.scene; }), names.map(function (n, i) { return i; }), "alle Szenen");
        d.dry = true;
        for (var t = 0; t < X.DURATION; t += 0.5) { d.renderAt(t); if (d.state.word) assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC/i.test(d.state.word), "keine Technik-Namen: " + d.state.word); }
        d.dry = false;
      });
    }],
`;
if (prev) {
  const mark = `    ["${prev[2]}: `, i1 = tests.indexOf(mark), i2 = tests.indexOf(mark, i1 + 1);
  if (i1 < 0 || i2 < 0) throw new Error("Tests der Vorgänger-Demo nicht gefunden: " + mark);
  tests = tests.slice(0, i1) + musicTest + tests.slice(i1, i2) + uiTest + tests.slice(i2);
}
tests = tests.replace(/(assert\(w\.document\.querySelector\('a\[href="[a-z0-9]+\.html"\]'\), "Link zu [^"]+ fehlt"\);\n)(?![\s\S]*Link zu [^"]+ fehlt)/, `$1        assert(w.document.querySelector('a[href="${name}.html"]'), "Link zu ${T} fehlt");\n`);
tests = tests.replace(/(var pages = \[[^\]]*)\];/, `$1, "${name}"];`);
wr("js/tests.js", tests);

let md = rd("README.md");
const section = `## ${titel} ${emoji}

\`${name}.html\` (von der Taskliste verlinkt, auch als Video im Release
„videos“): ${text}
Musik: \`audio/${name}.mp3\`, Analyse in \`${musikFile}\`.

Die Szenen (\`js/${name}.js\`):

${SECTIONS.map((s, i) => (i + 1) + ". **" + s + "** – TODO").join("\n")}

`;
if (prev) {
  const h = md.search(new RegExp("^## [^\\n]*\\n\\n`" + prev[1] + "\\.html`", "m"));
  md = h >= 0 ? md.slice(0, h) + section + md.slice(h) : md.replace(/(## Videos)/, section + "$1");
  md = md.replace(new RegExp("(- \\*\\*Unit-Tests\\*\\* für [^\\n]*`js/" + prev[1] + "-musik\\.js`)"), `- **Unit-Tests** für ${titel} (\`${musikFile}\`): Abschnitte, Dauer, Kicks, Ton; der UI-Test prüft alle Szenen und dass keine Technik-Namen im Bild stehen\n$1`);
  md = md.replace(new RegExp("(\\| `" + prev[1] + "\\.html` \\|)"), `| \`${name}.html\` | Demo ${titel} (\`js/${name}.js\`, \`${musikFile}\`, \`css/${name}.css\`, \`audio/${name}.mp3\`) |\n$1`);
}
wr("README.md", md);
console.log("angelegt: " + name + ".html, css/" + name + ".css, js/" + name + ".js; eingetragen in index.html, css/style.css, tools/video/demos.js, test.html, js/tests.js, README.md");
console.log("Abschnitte: " + SECTIONS.join(", ") + (lyrics ? " · mit Liedzeilen" : ""));
