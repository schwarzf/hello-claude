#!/usr/bin/env node
/**
 * Führt test.html headless aus – auf mehrere Browser-Kontexte verteilt.
 *
 *   node tools/test/run.js                 alle Tests, 4 Pakete parallel
 *   node tools/test/run.js --teile 2       2 Pakete parallel
 *   node tools/test/run.js --nur orbit     nur Tests, deren Name „orbit“ enthält
 *
 * Jedes Paket läuft in einem eigenen Browser-Kontext (eigener localStorage),
 * die Seiten liefert ein eingebauter kleiner Webserver. Am Ende stehen die
 * Summe, alle Fehler und die langsamsten Tests. Exit-Code 1 bei Fehlern.
 * Braucht Playwright mit Chromium (wie tools/video/render.js).
 */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const args = process.argv.slice(2);
function opt(name, def) { const i = args.indexOf("--" + name); return i >= 0 && args[i + 1] ? args[i + 1] : def; }
const TEILE = Math.max(1, parseInt(opt("teile", "4"), 10) || 4), NUR = opt("nur", ""), LIMIT = parseInt(opt("zeit", "1800"), 10) * 1000;

function serve() {
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".json": "application/json", ".mp3": "audio/mpeg", ".wav": "audio/wav" };
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise(r => server.listen(0, "127.0.0.1", () => r(server)));
}

(async () => {
  const { chromium } = require("playwright");
  const server = await serve(), port = server.address().port, t0 = Date.now();
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--enable-unsafe-webgpu"] });
  const runs = [];
  for (let i = 1; i <= TEILE; i++) {
    runs.push((async () => {
      const ctx = await browser.newContext(), page = await ctx.newPage(), errors = [];
      page.on("pageerror", e => errors.push(e.message));
      const q = "?teil=" + i + "/" + TEILE + (NUR ? "&nur=" + encodeURIComponent(NUR) : "");
      await page.goto("http://127.0.0.1:" + port + "/test.html" + q);
      await page.waitForFunction(() => window.testResults, null, { timeout: LIMIT, polling: 500 });
      const res = await page.evaluate(() => window.testResults);
      const fails = await page.$$eval("li.fail", l => l.map(x => x.firstChild.textContent + " → " + (x.querySelector(".msg") || {}).textContent));
      await ctx.close();
      console.log("Teil " + i + "/" + TEILE + ": " + res.passed + " bestanden, " + res.failed + " fehlgeschlagen");
      return { res, fails, errors };
    })());
  }
  const all = await Promise.all(runs);
  await browser.close(); server.close();
  const passed = all.reduce((s, r) => s + r.res.passed, 0), failed = all.reduce((s, r) => s + r.res.failed, 0);
  const times = [].concat(...all.map(r => r.res.times)).sort((a, b) => b[1] - a[1]);
  console.log("\nLangsamste Tests:");
  times.slice(0, 10).forEach(t => console.log("  " + (t[1] / 1000).toFixed(1).padStart(6) + " s  " + t[0]));
  all.forEach(r => r.fails.forEach(f => console.log("FEHLER: " + f)));
  all.forEach(r => r.errors.forEach(e => console.log("Seitenfehler: " + e)));
  console.log("\n" + passed + " bestanden, " + failed + " fehlgeschlagen in " + Math.round((Date.now() - t0) / 1000) + " s (" + TEILE + " Teile)");
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
