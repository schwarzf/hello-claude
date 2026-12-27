/**
 * Kontaktbogen: zeichnet eine Demo zu mehreren Zeitpunkten und legt die Bilder
 * beschriftet in ein Raster (ein PNG) – zum schnellen Prüfen ohne Video.
 *
 *   node tools/video/bilder.js <demo> <t1> <t2> … [-o bogen.png] [--breite 640] [--spalten 2]
 *   node tools/video/bilder.js <demo> --abschnitte     je ein Bild 2 s nach jedem Abschnittsbeginn
 *
 * Gibt zu jedem Bild den Zustand der Demo (window.<demo>.state) als eine Zeile aus.
 * Nutzt dieselben Einträge wie die Videos (tools/video/demos.js).
 */
"use strict";
const fs = require("fs"), path = require("path");
const { open, DEMOS } = require("./render.js");

(async () => {
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i < 0 ? d : a.splice(i, 2)[1]; };
  const out = path.resolve(opt("-o", "bogen.png")), breite = Number(opt("--breite", 640)), spalten = Number(opt("--spalten", 2));
  const abschnitte = a.indexOf("--abschnitte") >= 0 && a.splice(a.indexOf("--abschnitte"), 1);
  const name = a[0], C = DEMOS[name];
  if (!C) { console.error("Unbekannte Demo. Möglich: " + Object.keys(DEMOS).join(", ")); process.exit(2); }
  const b = await open(C);
  let zeiten = a.slice(1).map(Number);
  if (abschnitte) zeiten = await b.page.evaluate(n => { const M = Object.values(window).find(v => v && v.SECTIONS && v.sectionStart && window[n]); return M ? M.SECTIONS.map(s => +(s.start + 2).toFixed(2)) : []; }, name);
  if (!zeiten.length) { console.error("Keine Zeitpunkte angegeben"); process.exit(2); }
  const res = await b.page.evaluate(async ([zeiten, frame, canvas, name, breite, spalten]) => {
    const f = new Function("t", "return " + frame), src = document.getElementById(canvas);
    await f(zeiten[0]); const hoehe = Math.round(breite * src.height / src.width), rows = Math.ceil(zeiten.length / spalten);
    const sheet = document.createElement("canvas"); sheet.width = breite * Math.min(spalten, zeiten.length); sheet.height = hoehe * rows;
    const g = sheet.getContext("2d"), lines = [];
    for (let i = 0; i < zeiten.length; i++) {
      const t = zeiten[i]; await f(t);   // f darf ein Promise liefern (WebGPU liest das Bild zurück)
      const st = window[name] && window[name].state, x = (i % spalten) * breite, y = Math.floor(i / spalten) * hoehe;
      g.drawImage(src, x, y, breite, hoehe);
      const label = t.toFixed(1) + " s" + (st && st.section ? " · " + st.section : "");
      g.font = "bold 15px monospace"; g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(x, y, g.measureText(label).width + 12, 22);
      g.fillStyle = "#fff"; g.fillText(label, x + 6, y + 16);
      g.strokeStyle = "#000"; g.strokeRect(x + 0.5, y + 0.5, breite - 1, hoehe - 1);
      lines.push(t.toFixed(1) + "  " + (st ? JSON.stringify(st).slice(0, 220) : ""));
    }
    return { png: sheet.toDataURL("image/png").split(",")[1], lines };
  }, [zeiten, C.frame, C.canvas, name, breite, spalten]);
  fs.writeFileSync(out, Buffer.from(res.png, "base64"));
  res.lines.forEach(l => console.log(l));
  console.log("Kontaktbogen: " + out);
  if (b.errors.length) console.error("Fehler auf der Seite:", b.errors);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
