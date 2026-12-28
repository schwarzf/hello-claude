/**
 * Kleines Test-Framework und Tests für die Taskverwaltung.
 * Läuft komplett im Browser (test.html).
 */
(function () {
  "use strict";

  function assert(cond, msg) {
    if (!cond) throw new Error(msg || "Assertion fehlgeschlagen");
  }
  function assertEqual(actual, expected, msg) {
    var a = JSON.stringify(actual), e = JSON.stringify(expected);
    if (a !== e) throw new Error((msg ? msg + ": " : "") + "erwartet " + e + ", erhalten " + a);
  }
  function assertThrows(fn, msg) {
    try { fn(); } catch (e) { return; }
    throw new Error(msg || "Exception erwartet");
  }
  function newStore() {
    return new TaskStore(TaskStore.createMemoryStorage(), "test");
  }
  function titles(tasks) {
    return tasks.map(function (t) { return t.title; });
  }

  var unitTests = [
    ["Neuer Store ist leer", function () {
      var s = newStore();
      assertEqual(s.list(), []);
      assertEqual(s.stats(), { total: 0, done: 0, open: 0 });
    }],
    ["Task hinzufügen mit Standardwerten", function () {
      var t = newStore().add("  Einkaufen  ");
      assertEqual(t.title, "Einkaufen", "Titel wird getrimmt");
      assertEqual(t.done, false);
      assertEqual(t.priority, "mittel");
      assertEqual(t.dueDate, null);
      assert(t.id, "ID vorhanden");
    }],
    ["Leerer Titel wird abgelehnt", function () {
      var s = newStore();
      assertThrows(function () { s.add(""); });
      assertThrows(function () { s.add("   "); });
      assertEqual(s.stats().total, 0);
    }],
    ["Ungültige Priorität und Datum werden abgelehnt", function () {
      var s = newStore();
      assertThrows(function () { s.add("x", { priority: "dringend" }); });
      assertThrows(function () { s.add("x", { dueDate: "morgen" }); });
    }],
    ["IDs sind eindeutig", function () {
      var s = newStore(), ids = {};
      for (var i = 0; i < 100; i++) ids[s.add("t" + i).id] = true;
      assertEqual(Object.keys(ids).length, 100);
    }],
    ["Task umschalten (toggle)", function () {
      var s = newStore(), t = s.add("A");
      assertEqual(s.toggle(t.id).done, true);
      assertEqual(s.toggle(t.id).done, false);
    }],
    ["Task bearbeiten (update)", function () {
      var s = newStore(), t = s.add("A");
      s.update(t.id, { title: "B", priority: "hoch", dueDate: "2030-01-31" });
      var u = s.get(t.id);
      assertEqual([u.title, u.priority, u.dueDate], ["B", "hoch", "2030-01-31"]);
      assertThrows(function () { s.update(t.id, { title: "" }); });
      assertThrows(function () { s.update("gibtsnicht", { title: "x" }); });
    }],
    ["Task löschen", function () {
      var s = newStore(), a = s.add("A");
      s.add("B");
      assertEqual(s.remove(a.id), true);
      assertEqual(s.remove(a.id), false);
      assertEqual(titles(s.list()), ["B"]);
    }],
    ["Erledigte löschen", function () {
      var s = newStore();
      s.toggle(s.add("A").id);
      s.add("B");
      s.toggle(s.add("C").id);
      assertEqual(s.clearCompleted(), 2);
      assertEqual(titles(s.list()), ["B"]);
    }],
    ["Filter offen / erledigt / alle", function () {
      var s = newStore();
      s.toggle(s.add("A").id);
      s.add("B");
      assertEqual(titles(s.list({ filter: "offen" })), ["B"]);
      assertEqual(titles(s.list({ filter: "erledigt" })), ["A"]);
      assertEqual(s.list({ filter: "alle" }).length, 2);
    }],
    ["Suche ist unabhängig von Groß-/Kleinschreibung", function () {
      var s = newStore();
      s.add("Milch kaufen");
      s.add("Auto waschen");
      assertEqual(titles(s.list({ search: "MILCH" })), ["Milch kaufen"]);
    }],
    ["Sortierung: offen, Priorität, Fälligkeit", function () {
      var s = newStore();
      s.add("niedrig", { priority: "niedrig" });
      s.add("hoch spät", { priority: "hoch", dueDate: "2030-12-01" });
      s.add("hoch früh", { priority: "hoch", dueDate: "2030-01-01" });
      s.toggle(s.add("erledigt hoch", { priority: "hoch" }).id);
      s.add("mittel");
      assertEqual(titles(s.list()), ["hoch früh", "hoch spät", "mittel", "niedrig", "erledigt hoch"]);
    }],
    ["list() liefert Kopien", function () {
      var s = newStore(), t = s.add("A");
      s.list()[0].title = "verändert";
      assertEqual(s.get(t.id).title, "A");
    }],
    ["Daten bleiben im Storage erhalten", function () {
      var storage = TaskStore.createMemoryStorage();
      var s1 = new TaskStore(storage, "k");
      s1.toggle(s1.add("Persistent", { priority: "hoch" }).id);
      var s2 = new TaskStore(storage, "k");
      assertEqual(s2.stats(), { total: 1, done: 1, open: 0 });
      assertEqual(s2.list()[0].title, "Persistent");
    }],
    ["Kaputte Daten im Storage führen zu leerem Store", function () {
      var storage = TaskStore.createMemoryStorage();
      storage.setItem("k", "{kein json");
      assertEqual(new TaskStore(storage, "k").stats().total, 0);
    }]
  ];

  // ---------- Unit-Tests Katzen-Morphing ----------

  function area(tri) {
    return Math.abs((tri[1].x - tri[0].x) * (tri[2].y - tri[0].y) - (tri[2].x - tri[0].x) * (tri[1].y - tri[0].y)) / 2;
  }
  function near(a, b, eps) { return Math.abs(a - b) < (eps || 1e-6); }
  function solidCanvas(color) {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var ctx = c.getContext("2d");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 64, 64);
    return c;
  }
  function pixel(ctx, x, y) { return Array.prototype.slice.call(ctx.getImageData(x, y, 1, 1).data); }

  var morphTests = [
    ["Quadrat wird in zwei Dreiecke zerlegt", function () {
      var tris = CatMorph.triangulate([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }]);
      assertEqual(tris.length, 2);
    }],
    ["Dreiecksnetz deckt das ganze Bild ab", function () {
      var pts = CatMorph.defaultPoints(512, 512).concat(CatMorph.borderPoints(512, 512));
      var tris = CatMorph.triangulate(pts);
      var sum = tris.reduce(function (acc, t) { return acc + area([pts[t[0]], pts[t[1]], pts[t[2]]]); }, 0);
      assert(near(sum, 512 * 512, 1e-3), "Fläche " + sum);
      assertEqual(tris.length, 2 * pts.length - 2 - 8, "Anzahl Dreiecke");
    }],
    ["Delaunay: kein Punkt liegt im Umkreis eines Dreiecks", function () {
      var pts = CatMorph.defaultPoints(512, 512).concat(CatMorph.borderPoints(512, 512));
      CatMorph.triangulate(pts).forEach(function (t) {
        var a = pts[t[0]], b = pts[t[1]], c = pts[t[2]];
        var d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
        var ux = ((a.x * a.x + a.y * a.y) * (b.y - c.y) + (b.x * b.x + b.y * b.y) * (c.y - a.y) + (c.x * c.x + c.y * c.y) * (a.y - b.y)) / d;
        var uy = ((a.x * a.x + a.y * a.y) * (c.x - b.x) + (b.x * b.x + b.y * b.y) * (a.x - c.x) + (c.x * c.x + c.y * c.y) * (b.x - a.x)) / d;
        var r2 = (a.x - ux) * (a.x - ux) + (a.y - uy) * (a.y - uy);
        pts.forEach(function (p, i) {
          if (t.indexOf(i) !== -1) return;
          assert((p.x - ux) * (p.x - ux) + (p.y - uy) * (p.y - uy) >= r2 - 1e-6, "Punkt " + i + " im Umkreis");
        });
      });
    }],
    ["Affine Abbildung trifft alle drei Eckpunkte", function () {
      var src = [{ x: 0, y: 0 }, { x: 100, y: 10 }, { x: 20, y: 80 }];
      var dst = [{ x: 50, y: 40 }, { x: 160, y: 30 }, { x: 70, y: 150 }];
      var m = CatMorph.affineFromTriangles(src, dst);
      src.forEach(function (p, i) {
        var q = CatMorph.applyAffine(m, p);
        assert(near(q.x, dst[i].x) && near(q.y, dst[i].y), "Ecke " + i);
      });
      assertEqual(CatMorph.affineFromTriangles([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }], dst), null, "entartetes Dreieck");
    }],
    ["Zwischenpunkte werden linear interpoliert", function () {
      var a = [{ x: 0, y: 0 }], b = [{ x: 10, y: 20 }];
      assertEqual(CatMorph.lerpPoints(a, b, 0), a);
      assertEqual(CatMorph.lerpPoints(a, b, 1), b);
      assertEqual(CatMorph.lerpPoints(a, b, 0.5), [{ x: 5, y: 10 }]);
    }],
    ["Dreiecke werden gegen Haarlinien leicht vergrößert", function () {
      var tri = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 10 }];
      assert(area(CatMorph.expandTriangle(tri, 1)) > area(tri));
    }],
    ["Morph: 0 % = Katze 1, 100 % = Katze 2, 50 % = Mischung", function () {
      var out = document.createElement("canvas");
      out.width = out.height = 64;
      var ctx = out.getContext("2d");
      var pts = CatMorph.defaultPoints(64, 64);
      var opts = {
        imageA: solidCanvas("#ff0000"), imageB: solidCanvas("#0000ff"),
        pointsA: pts, pointsB: pts,
        bufferA: document.createElement("canvas"), bufferB: document.createElement("canvas")
      };
      opts.t = 0; CatMorph.morph(ctx, opts);
      assertEqual(pixel(ctx, 32, 32), [255, 0, 0, 255]);
      opts.t = 1; CatMorph.morph(ctx, opts);
      assertEqual(pixel(ctx, 32, 32), [0, 0, 255, 255]);
      opts.t = 0.5; CatMorph.morph(ctx, opts);
      var p = pixel(ctx, 32, 32);
      assert(near(p[0], 127, 3) && near(p[2], 127, 3) && p[3] === 255, "erhalten " + p);
    }],
    ["Verzerrung verschiebt Bildinhalte mit den Punkten", function () {
      // Linke Hälfte rot: Wird der Mittelpunkt der Kante nach rechts gezogen, wandert die Kante mit.
      var a = document.createElement("canvas");
      a.width = a.height = 64;
      var actx = a.getContext("2d");
      actx.fillStyle = "#fff"; actx.fillRect(0, 0, 64, 64);
      actx.fillStyle = "#f00"; actx.fillRect(0, 0, 32, 64);
      var out = document.createElement("canvas");
      out.width = out.height = 64;
      var ctx = out.getContext("2d");
      var border = CatMorph.borderPoints(64, 64);
      var src = [{ x: 32, y: 32 }].concat(border), dst = [{ x: 48, y: 32 }].concat(border);
      CatMorph.warp(ctx, a, src, dst, CatMorph.triangulate(dst));
      assertEqual(pixel(ctx, 40, 32).slice(0, 3), [255, 0, 0], "Pixel bei x=40 jetzt rot");
      assertEqual(pixel(ctx, 56, 32).slice(0, 3), [255, 255, 255], "Pixel bei x=56 weiß");
    }]
  ];

  // ---------- Unit-Tests Gesichter ----------

  var faceTests = [
    ["54 Gesichtspunkte in fünf Gruppen, Vorlage passt dazu", function () {
      assertEqual(FaceMorph.INDICES.length, 54);
      assertEqual(FaceMorph.GROUPS.length, 5);
      assertEqual(FaceMorph.TEMPLATE.length, FaceMorph.INDICES.length);
      assertEqual(FaceMorph.POINT_GROUP.length, FaceMorph.INDICES.length);
      FaceMorph.INDICES.forEach(function (i) { assert(i >= 0 && i < 478, "Index " + i); });
      FaceMorph.TEMPLATE.forEach(function (p) { assert(p[0] > 0 && p[0] < 1 && p[1] > 0 && p[1] < 1, "Vorlage im Bild"); });
    }],
    ["Vorlage ist symmetrisch", function () {
      var xs = FaceMorph.TEMPLATE.map(function (p) { return p[0]; }).sort();
      var mirrored = FaceMorph.TEMPLATE.map(function (p) { return +(1 - p[0]).toFixed(3); }).sort();
      xs.forEach(function (x, i) { assert(near(x, mirrored[i], 0.002), x + " vs " + mirrored[i]); });
    }],
    ["Punkte werden aus den 478 Landmarks ausgewählt", function () {
      var lm = [];
      for (var i = 0; i < 478; i++) lm.push({ x: i, y: -i });
      var pts = FaceMorph.selectPoints(lm);
      assertEqual(pts.length, 54);
      assertEqual(pts[0], { x: FaceMorph.INDICES[0], y: -FaceMorph.INDICES[0] });
    }],
    ["Ausschnitt ist quadratisch und enthält das ganze Gesicht", function () {
      var pts = [{ x: 100, y: 200 }, { x: 300, y: 200 }, { x: 200, y: 50 }, { x: 200, y: 400 }];
      var crop = FaceMorph.cropAroundFace(pts);
      assert(near(crop.size, 350 * 1.7), "Größe " + crop.size);
      var inCrop = FaceMorph.toCrop(pts, crop, 512);
      inCrop.forEach(function (p) { assert(p.x > 0 && p.x < 512 && p.y > 0 && p.y < 512, "im Ausschnitt"); });
      assert(near(inCrop[0].x + inCrop[1].x, 512), "waagerecht zentriert");
    }],
    ["Bereiche außerhalb des Fotos werden aufgefüllt", function () {
      var img = solidCanvas("#ff0000");
      var out = document.createElement("canvas");
      out.width = out.height = 100;
      var ctx = out.getContext("2d");
      FaceMorph.drawCrop(ctx, img, { x: -32, y: 0, size: 64 }, 100, "#00ff00");
      assertEqual(pixel(ctx, 10, 50).slice(0, 3), [0, 255, 0], "links Füllfarbe");
      assertEqual(pixel(ctx, 90, 50).slice(0, 3), [255, 0, 0], "rechts Foto");
    }]
  ];

  // ---------- Unit-Tests Katzenspiel ----------

  var KS = window.KatzenSpiel;

  /** Einfacher Bot: hält rechts, springt vor Hindernissen, kriecht durch Tunnel, jagt Mäuse per Satz. */
  function botInput(g) {
    var c = g.cat, box = KS.catBox(c), v = Math.max(c.vx, 60);
    var next = g.level.obstacles.filter(function (o) { return o.x + o.w > box.left - 2; })[0];
    var input = { right: true, jump: false, jumpHeld: true, duck: false, pounce: false };
    if (next) {
      var dist = next.x - box.right;
      if (next.kind === "tunnel") input.duck = dist < 30;
      else input.jump = dist > 0 && dist < v * 0.16 + 4;
    }
    var mouse = g.level.mice.filter(function (m) { return !m.caught && m.x > c.x && m.x - c.x < 170; })[0];
    var clear = !next || next.x - box.right > 280 || next.x + next.w < box.left;
    if (mouse && clear && c.onGround && !input.duck) input.pounce = true;
    return input;
  }

  function simulate(g, policy, maxSeconds) {
    var events = [];
    for (var i = 0; i < maxSeconds * 120 && g.status === "running"; i++) {
      events = events.concat(KS.step(g, 1 / 120, policy(g)));
    }
    return events;
  }
  function count(events, name) { return events.filter(function (e) { return e === name; }).length; }
  function emptyLevel(g) { g.level.obstacles = []; g.level.mice = []; g.level.birds = []; return g; }

  var gameTests = [
    ["Fünf Level mit Ziel, Hindernissen, Vögeln und Mäusen", function () {
      assertEqual(KS.LEVELS.length, 5);
      KS.LEVELS.forEach(function (def, i) {
        var l = KS.buildLevel(i);
        assert(l.obstacles.length >= 8, "Level " + (i + 1) + " hat Hindernisse");
        assert(l.birds.length >= 5, "Level " + (i + 1) + " hat Vögel");
        assert(l.mice.length >= 3, "Level " + (i + 1) + " hat Mäuse");
        assert(l.obstacles[l.obstacles.length - 1].x + 200 < l.goalX, "Platz vor dem Ziel");
        l.mice.forEach(function (m) {
          l.obstacles.forEach(function (o) { assert(m.max < o.x || m.min > o.x + o.w, "Maus läuft nicht durch Hindernisse"); });
        });
      });
      assertEqual(KS.buildLevel(0).obstacles.some(function (o) { return o.kind === "tunnel"; }), false, "Level 1 ohne Tunnel");
      assert(KS.buildLevel(1).obstacles.some(function (o) { return o.kind === "tunnel"; }), "ab Level 2 Tunnel");
    }],
    ["Level sind bei jedem Laden gleich", function () {
      assertEqual(JSON.stringify(KS.buildLevel(3)), JSON.stringify(KS.buildLevel(3)));
    }],
    ["Katze bewegt sich nur, wenn man läuft", function () {
      var g = emptyLevel(KS.createGame(0)), x = g.cat.x;
      simulate(g, function () { return {}; }, 1);
      assertEqual(g.cat.x, x, "steht still");
      simulate(g, function () { return { right: true }; }, 1);
      assert(g.cat.x > x + 150, "läuft nach rechts");
      var right = g.cat.x;
      simulate(g, function () { return { left: true }; }, 1);
      assert(g.cat.x < right - 100, "läuft nach links");
      assertEqual(g.cat.facing, -1, "schaut nach links");
    }],
    ["Langes Halten macht schneller, geduckt geht es langsam", function () {
      var g = emptyLevel(KS.createGame(0));
      simulate(g, function () { return { right: true }; }, 0.5);
      assert(near(g.cat.vx, KS.WALK, 1), "normal " + g.cat.vx);
      simulate(g, function () { return { right: true }; }, 3);
      assert(near(g.cat.vx, KS.WALK * KS.SPRINT, 1), "Sprint " + g.cat.vx);
      simulate(g, function () { return { right: true, duck: true }; }, 1);
      assert(near(g.cat.vx, KS.CRAWL, 1), "kriechen " + g.cat.vx);
    }],
    ["Sprung ist hoch genug für jedes Hindernis, aber nicht über Tunnel", function () {
      var apex = KS.JUMP_SPEED * KS.JUMP_SPEED / (2 * KS.GRAVITY);
      Object.keys(KS.GROUND_TYPES).forEach(function (k) {
        assert(apex > KS.GROUND_TYPES[k].h + 40, k + " überspringbar");
      });
      assert(apex + KS.CAT.h < KS.TUNNEL_TOP, "Tunnel nicht überspringbar");
      assert(KS.CAT.duckH - KS.CAT.margin < KS.TUNNEL_GAP, "geduckt passt in den Tunnel");
      assert(KS.CAT.h - KS.CAT.margin > KS.TUNNEL_GAP, "stehend nicht");
    }],
    ["Gegen ein Hindernis laufen kostet ein Leben, danach kurz unverwundbar", function () {
      var g = KS.createGame(0);
      var ev = simulate(g, function () { return { right: true }; }, 3);
      assertEqual(count(ev, "hit"), 1);
      assertEqual(g.lives, 8);
    }],
    ["Im Tunnel: stehend Treffer, geduckt frei", function () {
      var g = KS.createGame(1), t = g.level.obstacles.filter(function (o) { return o.kind === "tunnel"; })[0];
      g.cat.x = t.x + 40;
      assertEqual(KS.step(g, 1 / 120, {}), ["hit"]);
      var g2 = KS.createGame(1);
      g2.cat.x = t.x + 40;
      assertEqual(KS.step(g2, 1 / 120, { duck: true }), []);
    }],
    ["Alle 5 Level sind ohne Treffer schaffbar, Mäuse sind fangbar", function () {
      var score = 0, lives = 9, mice = 0;
      for (var i = 0; i < 5; i++) {
        var g = KS.createGame(i, score, lives);
        var ev = simulate(g, botInput, 300);
        assertEqual(count(ev, "hit"), 0, "Treffer in Level " + (i + 1));
        assertEqual(g.status, i < 4 ? "level" : "won", "Level " + (i + 1));
        mice += count(ev, "mouse");
        score = g.score;
        lives = g.lives;
      }
      assertEqual(lives, 9);
      assert(mice >= 10, "Mäuse gefangen: " + mice);
    }],
    ["Mäuse flüchten und lassen sich nur mit einem Satz fangen", function () {
      var g = emptyLevel(KS.createGame(0));
      var m = { min: 300, max: 450, x: 330, dir: 1, fleeing: false, caught: false, wander: 0 };
      g.level.mice = [m];
      g.cat.x = 200;
      simulate(g, function () { return {}; }, 0.3);
      assert(m.fleeing && m.x > 330, "Maus flüchtet");
      // Maus in die Ecke treiben und einfach drüberlaufen: kein Fang
      var cornered = false;
      var ev = simulate(g, function () { cornered = cornered || m.cornered; return { right: true }; }, 2.5);
      assert(cornered, "Maus sitzt in der Ecke");
      assertEqual(count(ev, "mouse"), 0, "Laufen fängt keine Maus");
      // Mit einem Satz fangen
      m.x = m.max;
      g.cat.x = m.max - 120;
      g.cat.facing = 1;
      g.cat.vx = 0;
      ev = simulate(g, function (gg) { return { pounce: gg.cat.onGround && !gg.cat.pouncing }; }, 1);
      assertEqual(count(ev, "mouse"), 1, "Satz fängt die Maus");
      assert(g.score >= KS.POINTS.mouse, "Punkte für die Maus");
    }],
    ["Vogel fangen gibt Extrapunkte", function () {
      var g = KS.createGame(0), b = g.level.birds[0];
      g.level.obstacles.forEach(function (o) { o.done = true; }); // keine Punkte für übersprungene Hindernisse
      g.level.mice = [];
      b.baseY = 25;
      g.cat.x = b.x - 20;
      var ev = KS.step(g, 1 / 120, {});
      assertEqual(ev, ["bird"]);
      assertEqual(g.score, KS.POINTS.bird);
      assertEqual(KS.step(g, 1 / 120, {}), [], "nur einmal fangbar");
    }],
    ["Nach 9 Treffern ist das Spiel vorbei", function () {
      var g = KS.createGame(0), box = g.level.obstacles[0];
      g.cat.x = box.x + box.w / 2; // mitten in der Kiste stehen bleiben
      var ev = simulate(g, function () { return {}; }, 20);
      assertEqual(count(ev, "hit"), 9);
      assertEqual(g.status, "gameover");
    }]
  ];

  // ---------- Unit-Tests Musik ----------

  var musicTests = [
    ["Melodie bleibt in G-Dur", function () {
      var scale = [7, 9, 11, 0, 2, 4, 6]; // G A H C D E Fis
      Musik.MELODY.forEach(function (m) { assert(scale.indexOf(m[1] % 12) !== -1, "Ton " + m[1]); });
      Musik.MELODY.forEach(function (m) { assert(m[0] >= 0 && m[0] + m[2] <= 8 * 16, "innerhalb von 8 Takten"); });
    }],
    ["Songteile nutzen nur bekannte Akkorde", function () {
      Musik.SECTIONS.forEach(function (sec) {
        sec.chords.forEach(function (c) { assert(Musik.CHORDS[c], sec.name + ": " + c); });
        if (sec.melody) assertEqual(sec.chords.length, 8, sec.name + " passt zur Melodie");
      });
    }],
    ["Gezupfte Saite klingt ab und bleibt im Wertebereich", function () {
      var d = Musik.makePluck(44100, 196, 1.5, 1);
      var early = 0, late = 0;
      for (var i = 0; i < 4410; i++) early += Math.abs(d[i]);
      for (var j = d.length - 4410; j < d.length; j++) late += Math.abs(d[j]);
      assert(late < early * 0.5, "klingt ab");
      for (var k = 0; k < d.length; k++) assert(isFinite(d[k]) && Math.abs(d[k]) <= 1, "Wertebereich");
    }],
    ["Demo-Sound: Basslinie, Lead und Songteile sind stimmig", function () {
      assertEqual(DemoMusik.BASSLINE.length, 16, "16 Schritte pro Takt");
      var aMoll = [9, 11, 0, 2, 4, 5, 7]; // A H C D E F G
      DemoMusik.LEAD.forEach(function (m) {
        assert(aMoll.indexOf(m[1] % 12) !== -1, "Lead-Ton " + m[1] + " in a-Moll");
        assert(m[0] + m[2] <= 128, "Lead innerhalb von 8 Takten");
      });
      DemoMusik.SECTIONS.forEach(function (sec) {
        assert(sec.bars > 0 && sec.bars % 4 === 0, sec.name + ": ganze Akkordfolgen");
        if (sec.lead) assertEqual(sec.bars, 8, sec.name + " passt zur Lead-Melodie");
      });
      Object.keys(DemoMusik.ARPS).forEach(function (c) { assertEqual(DemoMusik.ARPS[c].length, 3, c); });
    }],
    ["Demo-Sound hat viel Bass und übersteuert nicht", function () {
      // Hauptteil (ab Takt 8) mit Kick, Bass und Arpeggio
      return DemoMusik.render(8 * DemoMusik.STEP * 16 + 4, 22050).then(function (buf) {
        var d = buf.getChannelData(0), from = Math.floor(8 * DemoMusik.STEP * 16 * 22050), peak = 0;
        var low = 0, all = 0, lp = 0;
        for (var i = from; i < d.length; i++) {
          peak = Math.max(peak, Math.abs(d[i]));
          lp += (d[i] - lp) * 0.04; // einfacher Tiefpass (~150 Hz)
          low += lp * lp;
          all += d[i] * d[i];
        }
        assert(peak < 0.95, "Spitze " + peak.toFixed(2));
        assert(Math.sqrt(all / (d.length - from)) > 0.05, "hörbar");
        assert(low / all > 0.3, "Bassanteil " + Math.round(low / all * 100) + " %");
      });
    }],
    ["Katzen-Demo: Song in F-Dur mit Miau-Melodie, Band-Ereignisse vorhanden", function () {
      var K = KatzenDemoMusik, fDur = [5, 7, 9, 10, 0, 2, 4]; // F G A B C D E
      K.LEAD.forEach(function (m) { assert(fDur.indexOf(m[1] % 12) !== -1, "Miau-Ton " + m[1] + " in F-Dur"); });
      assertEqual(K.SECTIONS.map(function (s) { return s.name; }), ["flug", "wolle", "band", "longcat", "finale"]);
      var counts = {};
      for (var st = 0; st < K.SONG_BARS * 16; st++) {
        var e = K.at(st, true).events;
        Object.keys(e).forEach(function (k) { counts[k] = (counts[k] || 0) + 1; });
      }
      ["kick", "snare", "hat", "bass", "purr", "arp", "lead", "crash"].forEach(function (k) { assert(counts[k] > 0, k + " kommt vor"); });
      assertEqual(K.at(K.SONG_BARS * 16, true).section, "ende", "Video endet");
      assertEqual(K.at(K.SONG_BARS * 16).section, "band", "live geht es mit der Band weiter");
    }],
    ["Katzen-Demo-Sound hat viel Bass und übersteuert nicht", function () {
      var K = KatzenDemoMusik, from = 16 * 16 * K.STEP; // Band-Teil
      return K.render(from + 4, 22050, true).then(function (buf) {
        var d = buf.getChannelData(0), i0 = Math.floor(from * 22050), peak = 0, low = 0, all = 0, lp = 0;
        for (var i = i0; i < d.length; i++) {
          peak = Math.max(peak, Math.abs(d[i]));
          lp += (d[i] - lp) * 0.04;
          low += lp * lp;
          all += d[i] * d[i];
        }
        assert(peak < 0.95, "Spitze " + peak.toFixed(2));
        assert(low / all > 0.25, "Bassanteil " + Math.round(low / all * 100) + " %");
      });
    }],
    ["Katzenfrieden: Songablauf, Tempo-Steigerung und Zeittabelle", function () {
      var F = FriedenMusik;
      assertEqual(F.SECTIONS.map(function (s) { return s.name; }), ["streit", "minze", "waelzen", "frieden", "tanz", "ende"]);
      var hidschas = [2, 3, 6, 7, 9, 10, 0]; // D Es Fis G A B C
      F.TANZ.forEach(function (m) { assert(hidschas.indexOf(m[1] % 12) !== -1, "Tanzton " + m[1]); });
      var tanz = 0;
      for (var i = 0; i < 4; i++) tanz += F.SECTIONS[i].bars * 16;
      var first = 60 / (F.stepLength(tanz) * 4), lastBpm = 60 / (F.stepLength(tanz + 16 * 16 - 1) * 4);
      assert(near(first, 100, 1), "Tanz beginnt mit 100 BPM: " + first);
      assert(lastBpm > 175, "Tanz endet schnell: " + lastBpm);
      for (var st = 0; st < F.STEPS; st += 37) {
        var p = F.stepAt(F.stepTime(st) + F.stepLength(st) / 2);
        assertEqual(p.step, st, "stepAt passt zu stepTime");
      }
      var counts = {};
      for (var k = 0; k < F.STEPS; k++) Object.keys(F.at(k).events).forEach(function (e) { counts[e] = (counts[e] || 0) + 1; });
      ["hiss", "fight", "drop", "burst", "pad", "lead", "clap", "opa", "kick", "bass", "purr"].forEach(function (e) { assert(counts[e] > 0, e + " kommt vor"); });
    }],
    ["Katzenfrieden-Sound hat viel Bass und übersteuert nicht", function () {
      var F = FriedenMusik, from = 28.8; // Wälzen und Frieden
      return F.render(from + 6, 22050, true).then(function (buf) {
        var d = buf.getChannelData(0), i0 = Math.floor(from * 22050), peak = 0, low = 0, all = 0, lp = 0;
        for (var i = i0; i < d.length; i++) {
          peak = Math.max(peak, Math.abs(d[i]));
          lp += (d[i] - lp) * 0.04;
          low += lp * lp;
          all += d[i] * d[i];
        }
        assert(peak < 0.95, "Spitze " + peak.toFixed(2));
        assert(low / all > 0.25, "Bassanteil " + Math.round(low / all * 100) + " %");
      });
    }],
    ["Zwei Katzen: vier Szenen, eigene Tempi, Knurren und Duell", function () {
      var G = GeschichteMusik;
      assertEqual(G.SECTIONS.map(function (s) { return s.name; }), ["szene1", "szene2", "szene3", "zoegern", "romantik", "ende"]);
      var cDur = [0, 2, 4, 5, 7, 9, 11];
      G.LIEBE.forEach(function (m) { assert(cDur.indexOf(m[1] % 12) !== -1, "Liebesmelodie in C-Dur: " + m[1]); });
      var bpm = function (name) { return 60 / (G.stepLength(Math.round(G.stepAt(G.sectionStart(name) + 0.01).step)) * 4); };
      assert(near(bpm("szene2"), 120, 0.5) && bpm("szene2") > bpm("szene1"), "Szene 2 ist schneller und spannender");
      assert(bpm("romantik") < bpm("szene1"), "Romantik ist ruhiger");
      var growls = { szene1: [0, 0], szene2: [0, 0], szene3: [0, 0], romantik: [0, 0] }, duel = 0;
      for (var st = 0; st < G.STEPS; st++) {
        var a = G.at(st);
        if (a.events.growl !== undefined && growls[a.section]) growls[a.section][a.events.growl]++;
        if (a.events.hit) duel++;
      }
      assert(growls.szene1[0] > 0 && growls.szene1[1] > 0, "in Szene 1 knurren beide");
      assert(growls.szene2[0] > 0 && growls.szene2[1] > 0, "in Szene 2 knurren beide");
      assertEqual(growls.szene3, [0, 0], "in Szene 3 knurrt niemand");
      assertEqual(growls.romantik, [0, 0], "beim Versöhnen knurrt niemand");
      assert(duel > 0, "Duell-Schläge in Szene 2");
    }],
    ["Zwei-Katzen-Musik übersteuert nicht", function () {
      var G = GeschichteMusik, from = G.sectionStart("szene2");
      return G.render(from + 8, 22050, true).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, sum = 0, i0 = Math.floor(from * 22050);
        for (var i = i0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; }
        assert(peak < 0.95, "Spitze " + peak.toFixed(2));
        assert(Math.sqrt(sum / (d.length - i0)) > 0.05, "hörbar");
      });
    }],
    ["HYPERFLUX: Songaufbau, Tonart und Ereignisse", function () {
      var N = NeonMusik, eMoll = [4, 6, 7, 9, 11, 0, 2];
      assertEqual(N.SECTIONS.map(function (s) { return s.name; }), ["boot", "terrain", "ocean", "acid", "morph", "final"]);
      N.LEAD.forEach(function (m) { assert(eMoll.indexOf(m[1] % 12) !== -1, "Lead-Ton " + m[1] + " in e-Moll"); });
      var per = {};
      for (var st = 0; st < N.SONG_STEPS; st++) {
        var a = N.at(st, true);
        per[a.section] = per[a.section] || {};
        Object.keys(a.events).forEach(function (k) { per[a.section][k] = true; });
        assert(a.acidCut >= 0 && a.acidCut <= 1, "Acid-Filter im Bereich");
      }
      assert(per.acid.acid && per.final.acid && !per.terrain.acid, "Acid-Linie nur in Acid und Finale");
      assert(per.ocean.wash && per.ocean.pad && !per.ocean.bass, "Ozean ist der ruhige Teil");
      assert(per.boot.riser && per.ocean.riser, "Riser vor den Drops");
      assertEqual(N.at(N.SONG_STEPS, true).section, "ende");
      assertEqual(N.at(N.SONG_STEPS).section, "terrain", "live geht es mit der Landschaft weiter");
    }],
    ["HYPERFLUX-Sound ist laut, basslastig und wird weich begrenzt", function () {
      var N = NeonMusik, from = 24 * 16 * N.STEP; // Acid-Teil
      return N.render(from + 4, 22050, true).then(function (buf) {
        var d = buf.getChannelData(0), i0 = Math.floor(from * 22050), peak = 0, low = 0, all = 0, lp = 0;
        for (var i = i0; i < d.length; i++) {
          peak = Math.max(peak, Math.abs(d[i]));
          lp += (d[i] - lp) * 0.04;
          low += lp * lp;
          all += d[i] * d[i];
        }
        assert(peak <= 0.92, "Begrenzer hält die Spitze: " + peak.toFixed(2));
        assert(Math.sqrt(all / (d.length - i0)) > 0.15, "laut");
        assert(low / all > 0.3, "Bassanteil " + Math.round(low / all * 100) + " %");
      });
    }],
    ["Andi-Demo: Songablauf mit Solo-Flug, Jagd und Party", function () {
      var A = AndiMusik;
      assertEqual(A.SECTIONS.map(function (s) { return s.name; }), ["flug1", "flug2", "wolle1", "wolle2", "band", "longcat", "finale"]);
      var has = {};
      for (var st = 0; st < A.SONG_BARS * 16; st++) {
        var a = A.at(st, true);
        has[a.section] = has[a.section] || {};
        Object.keys(a.events).forEach(function (k) { has[a.section][k] = true; });
      }
      assert(!has.flug1.bass && !has.flug1.lead, "Solo-Flug ist ruhig");
      assert(has.flug2.bass && has.flug2.kick, "mit Regenbogen kommt der Beat");
      assert(has.wolle1.lead && has.wolle2.lead && has.band.lead, "Miau-Melodie bei Jagd und Party");
      assertEqual(A.at(A.SONG_BARS * 16).section, "band", "live geht die Party weiter");
    }],
    ["SINGULARITY: Ablauf, Tempo-Rampe, Chaos-Regler und Motiv", function () {
      var S = SingularityMusik;
      assertEqual(S.SECTIONS.map(function (s) { return s.name; }), ["punkt", "gitter", "lorenz", "bruch", "fraktal", "pause", "horizont", "morph", "tunnel", "stille", "licht", "weiss"]);
      assert(S.DURATION > 115 && S.DURATION < 145, "rund zwei Minuten: " + S.DURATION.toFixed(1));
      var first = {}, lastStep = {};
      for (var st = 0; st < S.STEPS; st++) { var a = S.at(st); if (first[a.section] === undefined) first[a.section] = st; lastStep[a.section] = st; }
      assert(S.stepLength(lastStep.tunnel) < S.stepLength(first.gitter) * 0.5, "der Tunnel ist am Ende mehr als doppelt so schnell wie das Gitter");
      assert(S.at(first.punkt).chaos === 0 && S.at(lastStep.tunnel).chaos > 0.99, "Chaos-Regler läuft von 0 bis 1");
      assert(S.at(first.fraktal).chaos > S.at(first.bruch).chaos && S.at(first.bruch).chaos > S.at(first.lorenz).chaos, "Chaos steigt von Szene zu Szene");
      assertEqual(Object.keys(S.at(first.stille).events), ["mute"], "Stille vor dem Finale");
      assert(S.at(first.stille + 16).events.heart && S.at(first.stille + 16).events.unmute, "ein Herzschlag vor der Explosion");
      assert(S.at(first.licht).events.impact && S.at(first.licht).events.wall && S.at(first.licht).events.kick, "die Explosion setzt mit voller Wucht ein");
      assertEqual(Object.keys(S.at(first.weiss).events), ["hit"], "ein einziger Schlussschlag");
      assert(S.at(first.tunnel + 3).events.acid && !S.at(first.morph + 3).events.acid, "Acid-Linie im Tunnel");
      assert(S.at(first.morph).chaos < S.at(lastStep.fraktal).chaos, "der Morph-Teil ist freundlicher als das Fraktal");
      assertEqual(S.MO_MIN.map(function (m, i) { return S.MO_MAJ[i] - m; }), [0, 0, 1, 0], "aus Moll wird Dur: nur die Terz ändert sich");
      for (var k = 0; k < S.STEPS; k += 53) assertEqual(S.stepAt(S.stepTime(k) + S.stepLength(k) / 2).step, k, "Zeittabelle stimmig");
      assertEqual(S.at(S.STEPS + 5).section, "ende");
    }],
    ["SINGULARITY: Tunnel ist laut und begrenzt, danach herrscht Stille", function () {
      var S = SingularityMusik, stille = S.sectionStart("stille"), from = stille - 2.5;
      return S.render(3.9, 22050, from).then(function (buf) {
        var d = buf.getChannelData(0), sr = 22050, peak = 0, loud = 0, quiet = 0, n1 = Math.floor(2.4 * sr), n0 = Math.floor(2.9 * sr);
        for (var i = 0; i < n1; i++) { peak = Math.max(peak, Math.abs(d[i])); loud += d[i] * d[i]; }
        for (var j = n0; j < d.length; j++) quiet += d[j] * d[j];
        assert(peak <= 0.92, "Begrenzer hält die Spitze: " + peak.toFixed(2));
        assert(Math.sqrt(loud / n1) > 0.12, "Tunnel ist laut: " + Math.sqrt(loud / n1).toFixed(3));
        assert(Math.sqrt(quiet / (d.length - n0)) < 0.02, "Stille: " + Math.sqrt(quiet / (d.length - n0)).toFixed(4));
      });
    }],
    ["Katzen-Habanera: Bizets Melodie, Aufbau und wer wann singt", function () {
      var H = HabaneraMusik, v = H.song.vocals;
      assertEqual(H.SECTIONS.map(function (s) { return s.name; }), ["intro", "strophe", "rap", "aufbau", "refrain", "rap2", "refrain2", "outro"]);
      assert(H.DURATION > 50 && H.DURATION < 65, "knapp eine Minute: " + H.DURATION.toFixed(1));
      // die berühmte chromatische Linie abwärts: d'' cis'' c'' c'' c'' h' b' a' a'
      assertEqual(H.P1.map(function (n) { return n[2]; }), [74, 73, 72, 72, 72, 71, 70, 69, 69]);
      assertEqual(H.at(0).section, "intro");
      var st = H.SECTIONS[1].start * H.BAR, first = v.filter(function (e) { return e.type === "sing" && e.t >= st; })[0];
      assertEqual([first.cat, first.midi], [0, 74], "die Diva beginnt die Strophe auf d''");
      function who(name, type) {
        var s = H.SECTIONS.filter(function (x) { return x.name === name; })[0], cats = {};
        v.forEach(function (e) { if (e.type === type && e.t >= s.start * H.BAR && e.t < (s.start + s.bars) * H.BAR) cats[e.cat] = true; });
        return Object.keys(cats).join("");
      }
      assertEqual(who("rap", "rap"), "1", "im Rap rappt nur der Kater");
      assertEqual(who("rap", "sing"), "", "im Rap wird nicht gesungen");
      assertEqual(who("refrain", "sing"), "01", "im Refrain singen beide");
      assertEqual(who("rap2", "rap"), "01", "im Battle rappen beide");
      var ref = H.SECTIONS[4].start * H.BAR, duo = v.filter(function (e) { return e.type === "sing" && e.t === ref; });
      assertEqual(duo.map(function (e) { return e.midi; }).sort(), [62, 74], "Refrain in Oktaven");
      assert(H.song.guitar.some(function (g) { return g.dist; }) && !H.song.guitar.some(function (g) { return g.dist && g.t < H.SECTIONS[3].start * H.BAR; }), "die Rock-Gitarre kommt erst zum Aufbau");
      assertEqual(H.song.sfx.map(function (e) { return e.type; }), ["whoosh", "thud"], "am Ende fliegt ein Stiefel");
      assertEqual(H.at(H.DURATION - 0.5).section, "ende");
    }],
    ["Katzen-Habanera: Refrain ist lauter als die Strophe und übersteuert nicht", function () {
      var H = HabaneraMusik;
      function rms(d) { var s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); }
      return H.render(3, 22050, 6).then(function (a) {
        return H.render(3, 22050, 28).then(function (b) {
          var d = b.getChannelData(0), peak = 0, ra = rms(a.getChannelData(0)), rb = rms(d);
          for (var i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
          assert(ra > 0.04, "Strophe hörbar: " + ra.toFixed(3));
          assert(rb > ra * 1.2, "Refrain lauter: " + rb.toFixed(3) + " gegen " + ra.toFixed(3));
          assert(peak <= 0.92, "Begrenzer hält die Spitze: " + peak.toFixed(2));
        });
      });
    }],
    ["Miau-Rave: knapp drei Minuten, Geschichte im Song, Rückung im Finale", function () {
      var R = RaveMusik, S = R.song;
      assertEqual(R.SECTIONS.map(function (s) { return s.name; }), ["abfahrt", "zelten", "party", "verloren", "wiederfinden", "finale", "morgen"]);
      assert(R.DURATION > 160 && R.DURATION < 180, "knapp drei Minuten: " + R.DURATION.toFixed(1));
      function inSec(list, name, pred) {
        var s = R.SECTIONS.filter(function (x) { return x.name === name; })[0], a = s.start * R.BAR, b = (s.start + s.bars) * R.BAR;
        return list.filter(function (e) { return e.t >= a && e.t < b && (!pred || pred(e)); });
      }
      assert(inSec(S.drums, "party", function (e) { return e.type === "k"; }).length > 100, "Party mit durchgehender Bassdrum");
      assertEqual(inSec(S.drums, "verloren", function (e) { return e.type !== "hb"; }).length, 0, "Verloren: nur der Herzschlag, keine Drums");
      assert(inSec(S.vocals, "verloren", function (e) { return e.cat === 3 && e.word === "Miau?"; }).length === 3, "Mini ruft dreimal „Miau?“");
      // der Gruppen-Ruf „Mi-a-u!“ verbindet Zelten, Wiederfinden und Finale
      ["zelten", "wiederfinden", "finale"].forEach(function (n) {
        assert(inSec(S.vocals, n, function (e) { return e.cat === 3 && e.type === "sing"; }).length >= 3, "Gruppen-Ruf im Abschnitt " + n);
      });
      assert(inSec(S.vocals, "wiederfinden", function (e) { return e.type === "sing"; }).map(function (e) { return e.cat; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).length === 4, "beim Wiederfinden rufen alle vier");
      var p = inSec(S.lead, "party"), f = inSec(S.lead, "finale");
      assertEqual(f[0].midi - p[0].midi, 2, "Finale zwei Halbtöne höher");
      assert(inSec(S.chip, "abfahrt").length > 100 && inSec(S.gtr, "zelten").length > 30, "Chip-Arpeggios bei der Abfahrt, Gitarre beim Zelten");
      assertEqual(R.at(R.DURATION - 0.5).section, "ende");
    }],
    ["Miau-Rave: Party ist laut und begrenzt, Verloren leise", function () {
      var R = RaveMusik;
      function rms(d) { var s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); }
      return R.render(2.5, 22050, R.sectionStart("party") + 25).then(function (a) {
        return R.render(2.5, 22050, R.sectionStart("verloren") + 3).then(function (b) {
          var d = a.getChannelData(0), peak = 0, ra = rms(d), rb = rms(b.getChannelData(0));
          for (var i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
          assert(ra > 0.12, "Party laut: " + ra.toFixed(3));
          assert(rb < ra * 0.5 && rb > 0.01, "Verloren leise, aber hörbar: " + rb.toFixed(3));
          assert(peak <= 0.92, "Begrenzer hält die Spitze: " + peak.toFixed(2));
        });
      });
    }],
    ["Regenbogen-Roadtrip: Stationen, Farben kehren zurück, Instrumente kommen dazu", function () {
      var R = RoadtripMusik, S = R.song;
      assertEqual(R.SECTIONS.map(function (s) { return s.name; }), ["prolog", "aufbruch", "wueste", "blumen", "faehre", "sturm", "bruecke", "abspann"]);
      assert(R.DURATION > 175 && R.DURATION < 200, "etwa drei Minuten: " + R.DURATION.toFixed(1));
      function startOf(name) { return R.SECTIONS.filter(function (x) { return x.name === name; })[0].start * R.BAR; }
      // Farben: erst alle, nach dem Raub keine, dann 2 → 4 → 5 → 6
      assertEqual(R.colorsAt(0), 6);
      assertEqual(R.colorsAt(startOf("aufbruch")), 0, "nach dem Farbraub grau");
      assertEqual([R.colorsAt(startOf("blumen")), R.colorsAt(startOf("faehre")), R.colorsAt(startOf("sturm")), R.colorsAt(startOf("bruecke"))], [2, 4, 5, 6]);
      // mit jeder Farbe ein Instrument: Bass ab Rot/Orange, Arpeggio ab Gelb/Grün, zweite Stimme ab Blau, Akkorde ab Violett
      function first(list) { return list.filter(function (e) { return e.t >= startOf("aufbruch"); })[0].t; }
      var back = {}; R.COLORS.forEach(function (c) { if (!c.drain) back[c.n] = c.t; });
      assertEqual(first(S.bass), back[2], "Bass kommt mit Rot und Orange");
      assertEqual(first(S.arp), back[4], "Arpeggio kommt mit Gelb und Grün");
      assertEqual(S.lead2[0].t, back[5], "zweite Stimme kommt mit Blau");
      assertEqual(S.chords[0].t, back[6], "Akkorde kommen mit Violett");
      // nach dem Raub spielt das Motiv nur einen Ton
      var lonely = S.lead.filter(function (e) { return e.t >= startOf("prolog") + 32 && e.t < startOf("aufbruch"); });
      assert(lonely.length > 3 && lonely.every(function (e) { return e.midi === 64; }), "einsames Motiv auf einem Ton");
      assert(S.vocals.some(function (e) { return e.cat === 3 && /grau/.test(e.word); }), "Nebelbart ist einsam");
      assertEqual(R.at(R.DURATION - 0.5).section, "ende");
    }],
    ["Regenbogen-Roadtrip: Finale lauter als der Prolog und begrenzt", function () {
      var R = RoadtripMusik;
      function rms(d) { var s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); }
      return R.render(2.5, 22050, R.sectionStart("bruecke") + 10).then(function (a) {
        return R.render(2.5, 22050, R.sectionStart("prolog") + 17).then(function (b) {
          var d = a.getChannelData(0), peak = 0, ra = rms(d), rb = rms(b.getChannelData(0));
          for (var i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
          assert(ra > 0.1, "Finale hörbar laut: " + ra.toFixed(3));
          assert(rb < ra && rb > 0.01, "Prolog nach dem Raub leiser: " + rb.toFixed(3));
          assert(peak <= 0.92, "Begrenzer hält die Spitze: " + peak.toFixed(2));
        });
      });
    }],
    ["Drachenfeuer: Ablauf, Heldenthema in Moll und Dur, Kampf mit Feuer, Schild und Blitz", function () {
      var D = DrachenMusik, S = D.song;
      assertEqual(D.SECTIONS.map(function (s) { return s.name; }), ["titel", "zauberer", "drache", "helden", "kampf", "wende", "finale"]);
      assert(D.DURATION > 150 && D.DURATION < 175, "gut zweieinhalb Minuten: " + D.DURATION.toFixed(1));
      function startOf(n) { return D.SECTIONS.filter(function (x) { return x.name === n; })[0].start * D.BAR; }
      function inSec(list, n) { var s = D.SECTIONS.filter(function (x) { return x.name === n; })[0]; return list.filter(function (e) { return e.t >= s.start * D.BAR && e.t < (s.start + s.bars) * D.BAR; }); }
      // das Heldenthema: in den Helden-Takten in d-Moll (mit f), im Finale in D-Dur (mit fis)
      var held = inSec(S.brass, "helden").map(function (e) { return e.midi % 12; }), fin = inSec(S.brass, "finale").map(function (e) { return e.midi % 12; });
      assert(held.indexOf(5) >= 0 && held.indexOf(6) < 0, "Helden in Moll");
      assert(fin.indexOf(6) >= 0 && fin.indexOf(5) < 0, "Finale in Dur");
      assertEqual(D.THEME.map(function (bar) { return bar[0][2]; }), [62, 70, 65, 69]);
      var fx = inSec(S.sfx, "kampf").map(function (e) { return e.type; });
      ["feuer", "schild", "blitz", "klirr", "bann"].forEach(function (k) { assert(fx.indexOf(k) >= 0, "im Kampf: " + k); });
      assert(fx.indexOf("schild") > fx.indexOf("feuer"), "der Schild hebt sich gegen das Feuer");
      assert(inSec(S.drums, "kampf").length > inSec(S.drums, "helden").length, "der Kampf trommelt mehr als der Marsch");
      assertEqual(inSec(S.drums, "wende").length, 0, "die Wende ist ruhig");
      assertEqual(D.at(D.DURATION - 0.5).section, "ende");
    }],
    ["Drachenfeuer: Kampf laut und begrenzt, Wende leise", function () {
      var D = DrachenMusik;
      function rms(d) { var s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); }
      return D.render(2.5, 22050, D.sectionStart("kampf") + 12).then(function (a) {
        return D.render(2.5, 22050, D.sectionStart("wende") + 3).then(function (b) {
          var d = a.getChannelData(0), peak = 0, ra = rms(d), rb = rms(b.getChannelData(0));
          for (var i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
          assert(ra > 0.12, "Kampf laut: " + ra.toFixed(3));
          assert(rb < ra * 0.7 && rb > 0.02, "Wende leiser, aber hörbar: " + rb.toFixed(3));
          assert(peak <= 0.92, "Begrenzer hält die Spitze: " + peak.toFixed(2));
        });
      });
    }],
    ["Toon: Zeitleiste, IK und Gelenk-Gerüst rechnen richtig", function () {
      var tr = Toon.track([[0, 0], [2, 10, "linear"], [4, [0, 0], "linear"]]);
      assertEqual(tr(-1), 0); assertEqual(tr(1), 5); assertEqual(tr(2), 10);
      // IK: Hand landet genau auf dem Ziel
      var a = Toon.ik(10, 10, 6, 12, false), ex = Math.sin(a[0]) * 10 + Math.sin(a[0] + a[1]) * 10, ey = Math.cos(a[0]) * 10 + Math.cos(a[0] + a[1]) * 10;
      assert(Math.abs(ex - 6) < 1e-6 && Math.abs(ey - 12) < 1e-6, "IK trifft das Ziel: " + ex.toFixed(3) + "/" + ey.toFixed(3));
      // ein ausgestreckter Arm nach vorn (90°) zeigt nach rechts
      var man = Toon.human({}), p = Toon.stand({ upperF: Math.PI / 2, lowerF: 0 }), sh = man.point("upperF", 0, 0, 1, p, 1, 0), hand = man.point("lowerF", 0, 0, 1, p, 1);
      assert(hand[0] > sh[0] + 30 && Math.abs(hand[1] - sh[1]) < 1, "Arm waagerecht nach vorn");
      var walkA = Toon.walk(0.3), walkB = Toon.walk(0.3 + Math.PI);
      assert(Math.abs(walkA.thighF - walkB.thighB) < 1e-9, "Lauf-Zyklus: Beine gegengleich");
    }],
    ["Toon: Comic-Filter kennt nur Papier, Tusche und die Akzentfarbe", function () {
      var c = document.createElement("canvas"); c.width = 120; c.height = 40;
      var g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 120, 0);
      grad.addColorStop(0, "#000"); grad.addColorStop(1, "#fff"); g.fillStyle = grad; g.fillRect(0, 0, 120, 40); g.fillStyle = "#e02020"; g.fillRect(50, 10, 20, 20);
      Toon.filters.comic(g, { accent: [208, 32, 32], accentHue: 0 });
      var d = g.getImageData(0, 0, 120, 40).data, seen = {};
      for (var i = 0; i < d.length; i += 4) seen[d[i] + "," + d[i + 1] + "," + d[i + 2]] = true;
      var keys = Object.keys(seen);
      assert(keys.every(function (k) { return ["244,236,220", "16,12,12", "208,32,32", "146,22,22"].indexOf(k) >= 0; }), "Farben: " + keys.join(" | "));
      assert(seen["208,32,32"], "Rot bleibt als Akzent stehen");
      // Verlaufs-Palette: dunkel → erste Farbe, hell → letzte
      var c2 = document.createElement("canvas"); c2.width = 2; c2.height = 1; var g2 = c2.getContext("2d");
      g2.fillStyle = "#000"; g2.fillRect(0, 0, 1, 1); g2.fillStyle = "#fff"; g2.fillRect(1, 0, 1, 1);
      Toon.filters.gradientMap(g2, ["#102030", "#f0e0d0"]);
      var px = g2.getImageData(0, 0, 2, 1).data;
      assertEqual([px[0], px[1], px[2], px[4], px[5], px[6]], [16, 32, 48, 240, 224, 208]);
    }],
    ["Morgenlicht: melancholischer Anfang, Morgen in Dur und lauter", function () {
      var L = MorgenlichtMusik;
      assertEqual(L.SECTIONS.map(function (s) { return s.name; }), ["erwachen", "stadt", "meer", "erinnerung", "morgen"]);
      assert(L.DURATION > 110 && L.DURATION < 135, "gut zwei Minuten: " + L.DURATION.toFixed(1));
      assertEqual(L.SAD.slice(0, 3).map(function (n) { return n[2]; }), [76, 72, 69], "Motiv beginnt in a-Moll (e – c – a)");
      assert(L.HOPE[L.HOPE.length - 1][2] > L.SAD[L.SAD.length - 1][2], "das Dur-Motiv endet höher");
      function startOf(n) { return L.SECTIONS.filter(function (x) { return x.name === n; })[0].start * L.BAR; }
      var kicks = function (a, b) { return L.song.drums.filter(function (e) { return e.type === "k" && e.t >= a && e.t < b; }).length; };
      assertEqual(kicks(startOf("meer"), startOf("morgen")), 0, "am Meer und in der Erinnerung kein Beat");
      assert(kicks(startOf("morgen"), 999) > 20, "der Morgen hat einen sanften Beat");
      return L.render(2.5, 22050, L.sectionStart("morgen") + 12).then(function (a) {
        return L.render(2.5, 22050, L.sectionStart("meer") + 8).then(function (b) {
          function rms(d) { var s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i]; return Math.sqrt(s / d.length); }
          var ra = rms(a.getChannelData(0)), rb = rms(b.getChannelData(0));
          assert(ra > rb && rb > 0.02, "Morgen lauter als das Meer: " + ra.toFixed(3) + " / " + rb.toFixed(3));
        });
      });
    }],
    ["Die Katze im Regen: sechs Seiten, Swing, Verfolgung schneller, Epilog in Dur", function () {
      var K = RegenkatzeMusik;
      assertEqual(K.SECTIONS.length, 6);
      function startOf(n) { return K.SECTIONS.filter(function (x) { return x.name === n; })[0].start * K.BAR; }
      var rides = K.song.drums.filter(function (e) { return e.type === "ride" && e.t >= startOf("titel") && e.t < startOf("titel") + 4; }).map(function (e) { return +(e.t % 1).toFixed(2); });
      assert(rides.indexOf(0.66) >= 0, "Swing-Achtel auf 2/3 des Schlags");
      var bassIn = function (n) { return K.song.bass.filter(function (e) { return e.t >= startOf(n) && e.t < startOf(n) + 32; }).length; };
      assert(bassIn("jagd") >= bassIn("fall") * 2, "bei der Verfolgung doppelt so viele Basstöne");
      var epi = K.song.horn.filter(function (e) { return e.t >= startOf("epilog"); }).map(function (e) { return e.midi % 12; });
      assert(epi.indexOf(6) >= 0 && epi.indexOf(5) < 0, "Epilog in D-Dur (fis statt f)");
      assert(K.song.sfx.some(function (e) { return e.type === "miau" && e.t >= startOf("enthuellung"); }), "die Täterin miaut");
    }],
    ["LyriaTrack: Abschnitte, Schläge, Kick-Puls, Drop/Hart und Liedzeilen aus den Analysedaten", function () {
      var beats = []; for (var b = 0; b < 40; b++) beats.push(b * 0.5);
      var L = LyriaTrack.create({ src: "audio/anker.mp3", drop: ["b"], hard: ["c"], lyrics: [[1, 2, "eins"], [3, 4.5, "zwei"]],
        data: { dur: 20, beats: beats, kicks: [[5, 1], [5.5, 0.5]], sections: [["a", 0], ["b", 5], ["c", 10]], melody: [[6, 9, 0.8]], env: new Array(402).join("z"), spec: [new Array(402).join("0")] } });
      assertEqual(L.BPM, 120); assertEqual(L.sectionStart("c"), 10);
      var x = L.at(5.25);
      assert(x.section === "b" && x.drop && x.hard && Math.abs(x.beatPhase - 0.5) < 1e-6, "Abschnitt b, Drop, halber Schlag");
      assert(x.kick > 0.05 && x.kick < 1 && L.at(5.01).kick > 0.9, "Kick-Puls klingt ab");
      assert(!L.at(12).drop && L.at(12).hard && !L.at(1).hard, "hard ohne drop");
      assertEqual(L.at(3.5).lyric.text, "zwei"); assert(L.at(2.5).lyric === null, "Pause zwischen den Zeilen");
      assertEqual(L.notes(0, 10).length, 1); assert(Math.abs(L.at(7).energy - 1) < 1e-6, "Energie aus env");
    }],
    ["IGNITE: Musik mit Analyse – Abschnitte, Dauer, Kicks, Liedzeilen, Ton", function () {
      var X = IgniteMusik;
      assertEqual(X.SECTIONS.map(function (s) { return s.name; }), ["intro", "strophe1", "zuendung", "drop1", "hook1", "strophe2", "stille", "countdown", "drop2", "hook2", "outro"]);
      assert(X.DURATION > 30, "Dauer: " + X.DURATION);
      assert(X.KICKS.length > 20, "Kicks erkannt: " + X.KICKS.length);
      X.LYRICS.forEach(function (l, i) { assert(l[1] > l[0] && (i === 0 || l[0] >= X.LYRICS[i - 1][1]), "Zeilen nacheinander: " + l[2]); });
      return X.render(1, 22050, X.DURATION / 2).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.02, "Ton hörbar");
      });
    }],
    ["2027: Musik mit Analyse – Abschnitte, Dauer, Kicks, Liedzeilen, Ton", function () {
      var X = Aufbruch2027Musik;
      assertEqual(X.SECTIONS.map(function (s) { return s.name; }), ["intro", "refrain1", "feier", "strophe1", "pre1", "refrain2", "lauf", "strophe2", "pre2", "bridge", "aufbau", "finale", "outro"]);
      assert(X.DURATION > 30, "Dauer: " + X.DURATION);
      assert(X.KICKS.length > 20, "Kicks erkannt: " + X.KICKS.length);
      X.LYRICS.forEach(function (l, i) { assert(l[1] > l[0] && (i === 0 || l[0] >= X.LYRICS[i - 1][1]), "Zeilen nacheinander: " + l[2]); });
      return X.render(1, 22050, X.DURATION / 2).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.02, "Ton hörbar");
      });
    }],
    ["STATIC: Musik mit Analyse – Abschnitte, Dauer, Kicks, Ton", function () {
      var X = StaticMusik;
      assertEqual(X.SECTIONS.map(function (s) { return s.name; }), ["noise", "signal", "hidden", "watching", "learning", "mirror", "awake", "consume", "everything", "end"]);
      assert(X.DURATION > 30, "Dauer: " + X.DURATION);
      assert(X.KICKS.length > 20, "Kicks erkannt: " + X.KICKS.length);
      return X.render(1, 22050, X.DURATION / 2).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.02, "Ton hörbar");
      });
    }],
    ["AWAKE: Musik mit Analyse – Abschnitte, Dauer, Kicks, Ton", function () {
      var X = AwakeMusik;
      assertEqual(X.SECTIONS.map(function (s) { return s.name; }), ["noise", "signal", "hidden", "watching", "learning", "mirror", "awake", "consume", "everything", "end"]);
      assert(X.DURATION > 30, "Dauer: " + X.DURATION);
      assert(X.KICKS.length > 20, "Kicks erkannt: " + X.KICKS.length);
      return X.render(1, 22050, X.DURATION / 2).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.02, "Ton hörbar");
      });
    }],
    ["LATENT: Musik mit Analyse – Abschnitte, Dauer, Kicks, Ton", function () {
      var X = LatentMusik;
      assertEqual(X.SECTIONS.map(function (s) { return s.name; }), ["noise", "signal", "hidden", "watching", "learning", "mirror", "awake", "consume", "everything", "end"]);
      assert(X.DURATION > 30, "Dauer: " + X.DURATION);
      assert(X.KICKS.length > 20, "Kicks erkannt: " + X.KICKS.length);
      return X.render(1, 22050, X.DURATION / 2).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.02, "Ton hörbar");
      });
    }],
    ["FISCHFABRIK: Musik mit Analyse – Abschnitte, Dauer, Kicks, Liedzeilen, Ton", function () {
      var X = FischfabrikMusik;
      assertEqual(X.SECTIONS.map(function (s) { return s.name; }), ["intro", "einbruch", "strophe1", "refrain1", "zwischen", "strophe2", "refrain2", "bridge", "aufbau", "finale", "outro"]);
      assert(X.DURATION > 30, "Dauer: " + X.DURATION);
      assert(X.KICKS.length > 20, "Kicks erkannt: " + X.KICKS.length);
      X.LYRICS.forEach(function (l, i) { assert(l[1] > l[0] && (i === 0 || l[0] >= X.LYRICS[i - 1][1]), "Zeilen nacheinander: " + l[2]); });
      return X.render(1, 22050, X.DURATION / 2).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.02, "Ton hörbar");
      });
    }],
    ["ANKER: Lyria-Song „Cut the Rope“ mit Analyse – Tempo, Abschnitte, Liedzeilen, leise Bridge, Ton", function () {
      var A = AnkerMusik;
      assert(A.BPM >= 100 && A.BPM <= 120, "Skacore im halben Tempo: " + A.BPM);
      assertEqual(A.SECTIONS.map(function (s) { return s.name; }), ["intro", "strophe1", "refrain1", "blaeser", "strophe2", "rufe", "refrain2", "bridge", "aufbau", "finale", "outro"]);
      assert(A.DURATION > 160 && A.DURATION < 180, "knapp 3 Minuten: " + A.DURATION);
      assert(Math.abs(A.sectionStart("refrain1") - 28.3) < 0.5 && Math.abs(A.sectionStart("finale") - 125.3) < 0.5, "Refrain und Finale an der richtigen Stelle");
      assertEqual(A.LYRICS.length, 19, "alle gesungenen Zeilen");
      A.LYRICS.forEach(function (l, i) { assert(l[1] > l[0] && (i === 0 || l[0] >= A.LYRICS[i - 1][1]), "Zeilen nacheinander: " + l[2]); });
      assertEqual(A.at(29).lyric.text, "Cut the rope! Let the ocean have its way!");
      assert(A.at(50).lyric === null, "Bläser-Zwischenspiel ohne Gesang");
      assert(A.at(30).drop && A.at(66).hard && !A.at(100).hard, "Refrain laut, Bridge ruhig");
      var e0 = 0, e1 = 0; for (var t = 0; t < 20; t += 0.5) { e0 += A.at(A.sectionStart("bridge") + 4 + t).energy; e1 += A.at(A.sectionStart("refrain2") + t).energy; }
      assert(e1 > e0 * 1.5, "die Bridge ist leise: " + (e0 / 40).toFixed(2) + " / " + (e1 / 40).toFixed(2));
      return A.render(1.6, 22050, A.sectionStart("finale") + 4).then(function (buf) {
        var d = buf.getChannelData(0), s = 0; for (var i = 0; i < d.length; i++) s += d[i] * d[i];
        assert(Math.sqrt(s / d.length) > 0.08, "Finale laut: " + Math.sqrt(s / d.length).toFixed(3));
      });
    }],
    ["ORBIT: Lyria-Track kippt nach knapp einer Minute – Abschnitte, ruhiger Anfang, Kicks im Drop, Ton", function () {
      var O = OrbitMusik;
      assert(O.BPM >= 145 && O.BPM <= 156, "Hardstyle-Tempo: " + O.BPM);
      assertEqual(O.SECTIONS.map(function (s) { return s.name; }), ["intro", "gravitation", "horizont", "drop1", "break", "aufbau", "finale", "outro"]);
      assert(O.DURATION > 165 && O.DURATION < 200, "knapp 3 Minuten: " + O.DURATION);
      assert(O.sectionStart("drop1") > 50 && O.sectionStart("drop1") < 70, "Stil kippt nach gut einer Minute: " + O.sectionStart("drop1"));
      function inSec(arr, n) { var s = O.SECTIONS.filter(function (x) { return x.name === n; })[0]; return arr.filter(function (k) { return k >= s.start && k < s.end; }).length; }
      assert(inSec(O.KICKS, "drop1") >= 60 && inSec(O.KICKS, "finale") >= 35, "Kicks im Drop und Finale");
      assert(!O.at(10).hard && O.at(O.sectionStart("drop1") + 1).drop && !O.at(O.sectionStart("outro") + 1).hard, "nur der Mittelteil ist hart");
      var e0 = 0, e1 = 0; for (var t = 2; t < 22; t += 0.5) e0 += O.at(t).energy; for (t = O.sectionStart("drop1") + 2; t < O.sectionStart("drop1") + 22; t += 0.5) e1 += O.at(t).energy;
      assert(e1 > e0 * 2, "der Anfang ist leise, der Drop laut: " + (e0 / 40).toFixed(2) + " / " + (e1 / 40).toFixed(2));
      return O.render(1.6, 22050, O.sectionStart("finale") + 6).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        assert(Math.sqrt(s / d.length) > 0.1 && peak <= 1.1, "Finale laut: " + Math.sqrt(s / d.length).toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["FRAKTALSTURM: Hardstyle-Punk-Track von Lyria mit Analyse – Tempo, Abschnitte, Kicks, Melodietöne, Ton", function () {
      var F = FraktalsturmMusik;
      assert(F.BPM >= 145 && F.BPM <= 160, "Hardstyle-Tempo: " + F.BPM);
      assertEqual(F.SECTIONS.map(function (s) { return s.name; }), ["intro", "aufbau", "drop1", "break", "drop2", "anti", "finale", "outro"]);
      assert(F.DURATION > 165 && F.DURATION < 200, "3 Minuten: " + F.DURATION);
      function inSec(arr, n) { var s = F.SECTIONS.filter(function (x) { return x.name === n; })[0]; return arr.filter(function (k) { return k >= s.start && k < s.end; }).length; }
      assert(inSec(F.KICKS, "drop1") >= 30 && inSec(F.KICKS, "drop2") >= 20 && inSec(F.KICKS, "finale") >= 70, "viele Kicks in den Drops");
      assert(inSec(F.KICKS, "break") <= 8 && inSec(F.KICKS, "outro") <= 2, "Break und Outro fast ohne Kick");
      assert(F.at(F.sectionStart("finale") + 1).drop && F.at(F.sectionStart("anti") + 1).hard && !F.at(F.sectionStart("break") + 1).hard, "drop/hard je Abschnitt");
      assert(F.MELODY.length > 250, "Melodietöne erkannt: " + F.MELODY.length);
      return F.render(1.6, 22050, F.sectionStart("finale") + 6).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        assert(Math.sqrt(s / d.length) > 0.1 && peak <= 1.1, "Finale laut: " + Math.sqrt(s / d.length).toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["KERNSCHMELZE: Hardcore-Track von Lyria mit Analyse – Tempo, Abschnitte, Kicks, Melodietöne, Ton", function () {
      var K = KernschmelzeMusik;
      assert(K.BPM >= 165 && K.BPM <= 180, "Hardcore-Tempo: " + K.BPM);
      assertEqual(K.SECTIONS.map(function (s) { return s.name; }), ["intro", "aufbau", "drop1", "rollen", "break", "drop2", "glitch", "finale", "outro"]);
      assert(K.DURATION > 170 && K.DURATION < 200, "3 Minuten: " + K.DURATION);
      function inSec(arr, n) { var s = K.SECTIONS.filter(function (x) { return x.name === n; })[0]; return arr.filter(function (k) { return k >= s.start && k < s.end; }).length; }
      assert(inSec(K.KICKS, "drop1") >= 40 && inSec(K.KICKS, "drop2") >= 40 && inSec(K.KICKS, "finale") >= 60, "Kick auf fast jedem Schlag in den Drops");
      assert(inSec(K.KICKS, "break") <= 8 && inSec(K.KICKS, "outro") <= 2, "Break und Outro fast ohne Kick");
      assert(K.at(K.sectionStart("finale") + 1).drop && K.at(K.sectionStart("glitch") + 1).hard && !K.at(5).hard, "drop/hard je Abschnitt");
      assert(K.MELODY.length > 300, "Melodietöne erkannt: " + K.MELODY.length);
      return K.render(1.6, 22050, K.sectionStart("finale") + 6).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        assert(Math.sqrt(s / d.length) > 0.1 && peak <= 1.1, "Finale laut: " + Math.sqrt(s / d.length).toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["SYNÄSTHESIE: Lyria-Track mit Analyse – Abschnitte, Kicks, Melodietöne, Ton", function () {
      var S = SynaesthesieMusik;
      assert(S.BPM >= 148 && S.BPM <= 158, "Hardstyle-Tempo: " + S.BPM);
      assertEqual(S.SECTIONS.map(function (s) { return s.name; }), ["intro", "aufbau", "drop1", "break", "aufbau2", "drop2", "outro"]);
      assert(S.DURATION > 120 && S.DURATION < 150, "gut zwei Minuten: " + S.DURATION);
      function inSec(arr, n) { var s = S.SECTIONS.filter(function (x) { return x.name === n; })[0]; return arr.filter(function (k) { return k >= s.start && k < s.end; }).length; }
      assert(inSec(S.KICKS, "drop1") >= 30 && inSec(S.KICKS, "drop2") >= 30, "viele harte Kicks in den Drops");
      assert(inSec(S.KICKS, "break") <= 3 && inSec(S.KICKS, "intro") <= 2, "Intro und Break fast ohne Kick");
      assert(S.MELODY.length > 150, "Melodietöne erkannt: " + S.MELODY.length);
      return S.render(1.6, 22050, S.sectionStart("drop1") + 4).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        assert(Math.sqrt(s / d.length) > 0.1 && peak <= 1.1, "Drop laut: " + Math.sqrt(s / d.length).toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["LICHTJAHRE: Lyria-Track mit Analyse – Abschnitte, Kicks, Melodietöne, Ton", function () {
      var L = LichtjahreMusik;
      assert(L.BPM >= 148 && L.BPM <= 154, "Hardstyle-Tempo: " + L.BPM);
      assertEqual(L.SECTIONS.map(function (s) { return s.name; }), ["intro", "aufbau", "drop1", "break", "aufbau2", "drop2", "outro"]);
      assert(L.DURATION > 170 && L.DURATION < 200, "gut drei Minuten: " + L.DURATION);
      function inSec(arr, n) { var s = L.SECTIONS.filter(function (x) { return x.name === n; })[0]; return arr.filter(function (k) { return k >= s.start && k < s.end; }).length; }
      assert(inSec(L.KICKS, "drop1") >= 20 && inSec(L.KICKS, "drop2") >= 20, "Kicks in den Drops");
      assert(inSec(L.KICKS, "break") <= 5 && inSec(L.KICKS, "intro") === 0, "Intro und Breakdown ohne Kick");
      var mt = L.MELODY.map(function (m) { return m[0]; });
      assert(L.MELODY.length > 200 && inSec(mt, "intro") > 10 && inSec(mt, "break") > 20, "Melodietöne überall erkannt: " + L.MELODY.length);
      L.MELODY.forEach(function (m) { assert(m[1] >= 0 && m[1] < 12 && m[2] > 0 && m[2] <= 1, "Melodieton gültig"); });
      var n = L.notes(60, 62); assert(n.length > 0 && n.every(function (x) { return x[0] >= 60 && x[0] < 62; }), "notes(a, b)");
      var a = L.at(L.sectionStart("drop1") + 3); assert(a.drop && a.note && a.note.since >= 0, "Zustand mit letztem Melodieton");
      return L.render(1.6, 22050, L.sectionStart("drop2") + 4).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        assert(Math.sqrt(s / d.length) > 0.08 && peak <= 1.1, "Drop hörbar, nicht übersteuert: " + Math.sqrt(s / d.length).toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["OVERDRIVE: Lyria-Track mit Analyse – Abschnitte, Schläge, Kicks in den Drops, Ton", function () {
      var O = OverdriveMusik;
      assert(O.BPM >= 148 && O.BPM <= 154, "Hardstyle-Tempo: " + O.BPM);
      assertEqual(O.SECTIONS.map(function (s) { return s.name; }), ["intro", "aufbau", "drop1", "break", "aufbau2", "drop2", "outro"]);
      assert(O.DURATION > 110 && O.DURATION < 130, "gut zwei Minuten: " + O.DURATION);
      O.BEATS.forEach(function (b, i) { if (i) assert(b > O.BEATS[i - 1] && b - O.BEATS[i - 1] < 0.6, "Schläge aufsteigend und dicht: " + i); });
      function kicksIn(n) { var s = O.SECTIONS.filter(function (x) { return x.name === n; })[0]; return O.KICKS.filter(function (k) { return k >= s.start && k < s.end; }).length; }
      assert(kicksIn("drop1") >= 25 && kicksIn("drop2") >= 25, "viele Kicks in den Drops: " + kicksIn("drop1") + " / " + kicksIn("drop2"));
      assert(kicksIn("break") <= 3, "Break fast ohne Kick");
      var d1 = O.sectionStart("drop1"), mid = O.sectionStart("break") + 5;
      assert(O.at(d1 + 2).energy > O.at(mid).energy, "im Drop lauter als im Break");
      assert(O.at(d1 + 0.01).drop && !O.at(mid).drop, "Drop erkannt");
      assertEqual(O.spec(d1 + 1).length, 16, "Spektrum mit 16 Bändern");
      return O.render(1.6, 22050, d1).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        var rms = Math.sqrt(s / d.length);
        assert(rms > 0.1 && peak <= 1.0, "Drop laut: " + rms.toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["Herpes erklärt: dreizehn Sätze, Kapitel, Musik unter der Stimme leiser", function () {
      var A = HerpesMusik;
      assert(A.DURATION > 90 && A.DURATION <= 120, "höchstens zwei Minuten: " + A.DURATION);
      var kap = []; A.LINES.forEach(function (L) { if (kap[kap.length - 1] !== L.kap) kap.push(L.kap); });
      assertEqual(kap, ["Was ist Herpes?", "Der Erreger", "Aufbau des Virus", "Ansteckung", "Im Körper", "Ausbruch", "Gefahr für Babys", "Was hilft?", "Genitalherpes", "Das Wichtigste"]);
      // das Fazit sind drei einzelne Sätze mit deutlicher Pause dazwischen
      [10, 11].forEach(function (i) { assert(A.LINES[i + 1].t - (A.LINES[i].t + A.LINES[i].d) >= 0.8, "Pause nach Satz " + i); });
      assert(A.LINES[7].text.indexOf("tödlich") >= 0 && A.LINES[2].text.indexOf("Eiweißkapsel") >= 0, "Gefahr für Babys und Aufbau des Virus sind drin");
      A.LINES.forEach(function (L, i) { if (i) assert(L.t >= A.LINES[i - 1].t + A.LINES[i - 1].d, "Sätze überlappen nicht: " + i); });
      assert(A.LINES[12].t + A.LINES[12].d < A.DURATION, "der letzte Satz endet vor dem Schluss");
      assertEqual([A.duckAt(3), A.duckAt(6.16)], [0.35, 1], "Musik unter der Stimme leiser");
      assert(A.LINES.some(function (L) { return L.text.indexOf("Kondome") >= 0; }) && A.LINES[12].text.indexOf("schämen") >= 0, "Schutz und Botschaft sind drin");
      return A.render(2, 22050, 1).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        assert(Math.sqrt(s / d.length) > 0.02 && peak <= 0.95, "Ton hörbar und begrenzt: " + Math.sqrt(s / d.length).toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["Der Jäger und seine Beute: Sprecher-Timing, Stille vor der Gurke, Schreck", function () {
      var A = JaegerMusik;
      assert(A.DURATION > 18 && A.DURATION < 25, "gut 20 Sekunden: " + A.DURATION);
      assertEqual(A.LINES.length, 5, "fünf Sätze des Erzählers");
      A.LINES.forEach(function (L, i) { if (i) assert(L.t >= A.LINES[i - 1].t + A.LINES[i - 1].d, "Sätze überlappen nicht: " + i); });
      assert(A.LINES[A.LINES.length - 1].t + A.LINES[A.LINES.length - 1].d < A.DURATION, "der letzte Satz endet vor dem Schluss");
      assertEqual([A.duckAt(2), A.duckAt(10.6)], [0.5, 1], "Musik unter der Stimme leiser");
      assert(A.GURKE < A.SPRUNG && A.SPRUNG < A.LINES[2].t, "erst bewegt sich die Gurke, dann springt die Katze, dann der Satz");
      assert(A.SFX.some(function (e) { return e[1] === "schreck" && e[0] === A.SPRUNG; }), "Schreck-Akzent beim Sprung");
      return A.render(1.4, 22050, A.SPRUNG - 0.4).then(function (buf) {
        var d = buf.getChannelData(0), sr = buf.sampleRate, rms = function (a, b) { var s = 0; for (var i = Math.floor(a * sr); i < Math.floor(b * sr); i++) s += d[i] * d[i]; return Math.sqrt(s / ((b - a) * sr)); }, peak = 0;
        for (var i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
        assert(rms(0.5, 0.9) > rms(0.05, 0.3) * 3, "der Schreck ist deutlich lauter als die Stille davor: " + rms(0.05, 0.3).toFixed(4) + " / " + rms(0.5, 0.9).toFixed(4));
        assert(peak <= 0.95, "begrenzt: " + peak.toFixed(2));
      });
    }],
    ["MIAU.AI: die Musik lernt mit – Piepser, Tracker, modern", function () {
      var A = MiauAIMusik, S = A.song;
      assertEqual(A.SECTIONS.map(function (s) { return s.name; }), ["boot", "training", "entrauschen", "latent", "upscaling", "finale"]);
      assert(A.DURATION > 130 && A.DURATION < 150, "knapp zweieinhalb Minuten: " + A.DURATION.toFixed(1));
      function startOf(n) { return A.SECTIONS.filter(function (x) { return x.name === n; })[0].start * A.BAR; }
      function eras(a, b) { var e = {}; S.lead.forEach(function (n) { if (n.t >= a && n.t < b) e[n.era] = true; }); return Object.keys(e).map(Number).sort(); }
      assertEqual(eras(0, startOf("training")), [0], "Boot: nur Piepser");
      assertEqual(eras(startOf("training"), startOf("entrauschen")), [1], "Training: Tracker");
      assertEqual(eras(startOf("upscaling") + 32, startOf("finale")), [2], "nach dem Drop: modern");
      assert(S.lead.some(function (n) { return n.era === 0 && n.t >= startOf("finale"); }), "ganz zum Schluss noch einmal ein Piepser – wie am Anfang");
      assertEqual(A.MOTIF.slice(0, 3).map(function (n) { return n[2]; }), [72, 76, 79], "das Miau-Motiv");
      var kicks = function (a, b, type) { return S.drums.filter(function (e) { return e.type === type && e.t >= a && e.t < b; }).length; };
      assert(kicks(startOf("training"), startOf("entrauschen"), "k8") > 20 && kicks(startOf("finale"), startOf("finale") + 32, "k") >= 32, "erst 8-Bit-Drums, dann Four-to-the-floor");
      return A.render(2, 22050, A.sectionStart("upscaling") + 17).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, s = 0; for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); s += d[i] * d[i]; }
        assert(Math.sqrt(s / d.length) > 0.1 && peak <= 0.92, "Drop laut und begrenzt: " + Math.sqrt(s / d.length).toFixed(3) + " / " + peak.toFixed(2));
      });
    }],
    ["Musik ist hörbar, aber nicht übersteuert", function () {
      return Musik.render(6, 22050).then(function (buf) {
        var d = buf.getChannelData(0), peak = 0, sum = 0;
        for (var i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); sum += d[i] * d[i]; }
        var rms = Math.sqrt(sum / d.length);
        assert(rms > 0.01, "hörbar (RMS " + rms.toFixed(3) + ")");
        assert(peak < 0.95, "nicht übersteuert (Spitze " + peak.toFixed(2) + ")");
      });
    }]
  ];

  // ---------- UI-Tests ----------

  var frame = document.getElementById("app-frame");
  var TEST_KEY = "hello-claude.tasks";
  var savedTasks = null;

  function loadApp(page) {
    return new Promise(function (resolve) {
      frame.onload = function () { resolve(frame.contentWindow); };
      frame.src = (page || "index.html") + "?t=" + Date.now() + "&test=1";   // Demos rendern dann klein
    });
  }

  function waitFor(cond, ms) {
    var until = Date.now() + (ms || 3000);
    return new Promise(function (resolve, reject) {
      (function check() {
        var v;
        try { v = cond(); } catch (e) { v = false; }
        if (v) return resolve(v);
        if (Date.now() > until) return reject(new Error("Zeitüberschreitung"));
        setTimeout(check, 50);
      })();
    });
  }

  function setInput(win, input, value) {
    input.value = value;
    input.dispatchEvent(new win.Event("input", { bubbles: true }));
  }

  function addViaForm(win, title, priority) {
    var doc = win.document, form = doc.getElementById("new-task-form");
    form.elements.title.value = title;
    if (priority) form.elements.priority.value = priority;
    form.querySelector("button[type=submit]").click();
  }

  function visibleTitles(doc) {
    return Array.prototype.map.call(doc.querySelectorAll("#task-list li.task .title"), function (n) {
      return n.textContent;
    });
  }

  var uiTests = [
    ["Leere Liste zeigt Hinweis", function (win) {
      var doc = win.document;
      assert(doc.querySelector("#task-list .empty"), "Hinweis fehlt");
      assertEqual(doc.getElementById("stats").textContent, "0 offen · 0 erledigt · 0 gesamt");
    }],
    ["Task über Formular hinzufügen", function (win) {
      addViaForm(win, "Erster Task", "hoch");
      var doc = win.document;
      assertEqual(visibleTitles(doc), ["Erster Task"]);
      assertEqual(doc.querySelector("li.task .badge").textContent, "hoch");
      assertEqual(doc.getElementById("new-task-form").elements.title.value, "", "Formular zurückgesetzt");
    }],
    ["Leerer Titel zeigt Fehlermeldung", function (win) {
      addViaForm(win, "   ");
      var doc = win.document;
      assert(doc.getElementById("form-error").textContent.length > 0, "Fehlermeldung fehlt");
      assertEqual(visibleTitles(doc).length, 1);
    }],
    ["Task abhaken und filtern", function (win) {
      addViaForm(win, "Zweiter Task");
      var doc = win.document;
      var cb = doc.querySelector("li.task input[type=checkbox]");
      cb.click();
      assertEqual(doc.getElementById("stats").textContent, "1 offen · 1 erledigt · 2 gesamt");
      doc.querySelector("[data-filter=offen]").click();
      assertEqual(visibleTitles(doc), ["Zweiter Task"]);
      doc.querySelector("[data-filter=erledigt]").click();
      assertEqual(visibleTitles(doc), ["Erster Task"]);
      doc.querySelector("[data-filter=alle]").click();
      assertEqual(visibleTitles(doc).length, 2);
    }],
    ["Suche filtert die Liste", function (win) {
      var doc = win.document, s = doc.getElementById("search");
      setInput(win, s, "zweit");
      assertEqual(visibleTitles(doc), ["Zweiter Task"]);
      setInput(win, s, "");
      assertEqual(visibleTitles(doc).length, 2);
    }],
    ["Titel per Doppelklick bearbeiten", function (win) {
      var doc = win.document;
      var title = doc.querySelector("li.task .title");
      title.dispatchEvent(new win.MouseEvent("dblclick", { bubbles: true }));
      var input = doc.querySelector("li.task input.title");
      assert(input, "Eingabefeld erscheint");
      input.value = "Umbenannt";
      input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      assert(visibleTitles(doc).indexOf("Umbenannt") !== -1, "Neuer Titel angezeigt");
    }],
    ["Erledigte löschen und einzelnen Task löschen", function (win) {
      var doc = win.document;
      doc.getElementById("clear-completed").click();
      assertEqual(visibleTitles(doc).length, 1);
      doc.querySelector("li.task button.link").click();
      assert(doc.querySelector("#task-list .empty"), "Liste wieder leer");
    }],
    ["Tasks überstehen ein Neuladen", function () {
      var win = frame.contentWindow;
      addViaForm(win, "Bleibt erhalten");
      return loadApp().then(function (w) {
        assertEqual(visibleTitles(w.document), ["Bleibt erhalten"]);
        assert(w.document.querySelector('a[href="katzen.html"]'), "Link zur Katzenseite fehlt");
        assert(w.document.querySelector('a[href="gesichter.html"]'), "Link zur Gesichterseite fehlt");
        assert(w.document.querySelector('a[href="katzenspiel.html"]'), "Link zum Katzenspiel fehlt");
        assert(w.document.querySelector('a[href="demo.html"]'), "Link zur Amiga-Demo fehlt");
        assert(w.document.querySelector('a[href="katzendemo.html"]'), "Link zur Katzen-Demo fehlt");
        assert(w.document.querySelector('a[href="katzenfrieden.html"]'), "Link zu Katzenfrieden fehlt");
        assert(w.document.querySelector('a[href="zweikatzen.html"]'), "Link zu Zwei Katzen fehlt");
        assert(w.document.querySelector('a[href="neon.html"]'), "Link zu HYPERFLUX fehlt");
        assert(w.document.querySelector('a[href="gluehwuermchen.html"]'), "Link zu den Glühwürmchen fehlt");
        assert(w.document.querySelector('a[href="andi.html"]'), "Link zur Andi-Demo fehlt");
        assert(w.document.querySelector('a[href="singularity.html"]'), "Link zu SINGULARITY fehlt");
        assert(w.document.querySelector('a[href="habanera.html"]'), "Link zur Katzen-Habanera fehlt");
        assert(w.document.querySelector('a[href="rave.html"]'), "Link zum Miau-Rave fehlt");
        assert(w.document.querySelector('a[href="roadtrip.html"]'), "Link zum Regenbogen-Roadtrip fehlt");
        assert(w.document.querySelector('a[href="drachen.html"]'), "Link zu Drachenfeuer fehlt");
        assert(w.document.querySelector('a[href="morgenlicht.html"]'), "Link zu Morgenlicht fehlt");
        assert(w.document.querySelector('a[href="regenkatze.html"]'), "Link zu Die Katze im Regen fehlt");
        assert(w.document.querySelector('a[href="miauai.html"]'), "Link zu MIAU.AI fehlt");
        assert(w.document.querySelector('a[href="jaeger.html"]'), "Link zu Der Jäger und seine Beute fehlt");
        assert(w.document.querySelector('a[href="herpes.html"]'), "Link zu Herpes – einfach erklärt fehlt");
        assert(w.document.querySelector('a[href="overdrive.html"]'), "Link zu OVERDRIVE fehlt");
        assert(w.document.querySelector('a[href="lichtjahre.html"]'), "Link zu LICHTJAHRE fehlt");
        assert(w.document.querySelector('a[href="synaesthesie.html"]'), "Link zu SYNÄSTHESIE fehlt");
        assert(w.document.querySelector('a[href="kernschmelze.html"]'), "Link zu KERNSCHMELZE fehlt");
        assert(w.document.querySelector('a[href="fraktalsturm.html"]'), "Link zu FRAKTALSTURM fehlt");
        assert(w.document.querySelector('a[href="orbit.html"]'), "Link zu ORBIT fehlt");
        assert(w.document.querySelector('a[href="anker.html"]'), "Link zu ANKER fehlt");
        assert(w.document.querySelector('a[href="fischfabrik.html"]'), "Link zu FISCHFABRIK fehlt");
        var llw = w.document.querySelector('a[href="https://livelongwise.com"]');
        assert(llw && llw.target === "_blank" && /noopener/.test(llw.rel), "Link zu Livelongwise (neuer Tab) fehlt");
        var hund = w.document.querySelector('a[href="https://schwarzf.github.io/was-kostet-ein-hund/"]');
        assert(hund && hund.target === "_blank" && /noopener/.test(hund.rel), "Link zum Hunderechner (neuer Tab) fehlt");
        var tarot = w.document.querySelector('a[href="https://schwarzf.github.io/katzentarot/"]');
        assert(tarot && tarot.target === "_blank" && /noopener/.test(tarot.rel), "Link zum Katzentarot (neuer Tab) fehlt");
        assert(w.document.querySelector('a[href="latent.html"]'), "Link zu LATENT fehlt");
        assert(w.document.querySelector('a[href="awake.html"]'), "Link zu AWAKE fehlt");
        assert(w.document.querySelector('a[href="static.html"]'), "Link zu STATIC fehlt");
        assert(w.document.querySelector('a[href="aufbruch2027.html"]'), "Link zu 2027 fehlt");
        assert(w.document.querySelector('a[href="ignite.html"]'), "Link zu IGNITE fehlt");
      });
    }],
    ["Jede Demo mit festem Ablauf verlinkt ihr Video im Release", function () {
      var pages = ["demo", "katzendemo", "katzenfrieden", "zweikatzen", "andi", "neon", "singularity", "habanera", "rave", "roadtrip", "drachen", "morgenlicht", "regenkatze", "miauai", "jaeger", "herpes", "overdrive", "lichtjahre", "synaesthesie", "kernschmelze", "fraktalsturm", "orbit", "anker", "fischfabrik", "latent", "awake", "static", "aufbruch2027", "ignite"];
      return Promise.all(pages.map(function (p) {
        return fetch(p + ".html").then(function (r) { return r.text(); }).then(function (html) {
          assert(html.indexOf('href="https://github.com/schwarzf/hello-claude/releases/download/videos/' + p + '.mp4"') >= 0, p + ".html verlinkt sein Video nicht");
        });
      }));
    }],
    ["Katzenseite: Beispielkatzen laden und mischen", function () {
      return loadApp("katzen.html").then(function (w) {
        var doc = w.document;
        assert(doc.getElementById("download").disabled, "Speichern ohne Fotos deaktiviert");
        doc.getElementById("load-demo").click();
        return waitFor(function () { return !doc.getElementById("download").disabled; }).then(function () {
          assertEqual(doc.querySelectorAll(".slot.has-image").length, 2);
          assertEqual(doc.querySelectorAll(".slot .marker").length, 20, "10 Punkte je Katze");
          var mix = doc.getElementById("mix");
          mix.value = "0";
          mix.dispatchEvent(new w.Event("input", { bubbles: true }));
          return waitFor(function () { return doc.getElementById("mix-value").textContent.indexOf("100 % Katze 1") === 0; });
        }).then(function () {
          // Hintergrundfarbe der roten Beispielkatze (oben links) muss im Ergebnis stehen
          var p = pixel(doc.getElementById("result").getContext("2d"), 5, 5);
          assertEqual(p.slice(0, 3), [191, 230, 245], "Pixel oben links");
        });
      });
    }],
    ["Gesichterseite: Beispielgesichter laden und mischen", function () {
      return loadApp("gesichter.html").then(function (w) {
        var doc = w.document;
        assert(doc.getElementById("download").disabled, "Speichern ohne Fotos deaktiviert");
        doc.getElementById("load-demo").click();
        return waitFor(function () { return !doc.getElementById("download").disabled; }).then(function () {
          assertEqual(doc.querySelectorAll(".slot.has-image").length, 2);
          assertEqual(doc.querySelectorAll(".slot .marker").length, 108, "54 Punkte je Gesicht");
          var mix = doc.getElementById("mix");
          mix.value = "100";
          mix.dispatchEvent(new w.Event("input", { bubbles: true }));
          return waitFor(function () { return doc.getElementById("mix-value").textContent.indexOf("0 % Gesicht 1") === 0; });
        }).then(function () {
          // Hintergrund von Beispielgesicht B (#ffb3d1) oben links im Ergebnis
          var p = pixel(doc.getElementById("result").getContext("2d"), 3, 3);
          assert(near(p[0], 255, 2) && near(p[1], 179, 2) && near(p[2], 209, 2), "Pixel oben links: " + p);
        });
      });
    }],
    ["Amiga-Demo: startet, zeichnet und wechselt die Szenen", function () {
      return loadApp("demo.html").then(function (w) {
        var doc = w.document;
        assert(!doc.getElementById("start").hidden, "Startbildschirm");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden, "Demo läuft");
        return waitFor(function () { return w.demo.frames > 5; }, 3000).then(function () {
          assertEqual(w.demo.scene, "intro");
          w.demo.setScene("melodie");
          return waitFor(function () { return w.demo.scene === "melodie"; }, 1000);
        }).then(function () {
          return new Promise(function (r) { setTimeout(r, 150); });
        }).then(function () {
          // Boing-Szene: grauer Hintergrund mit lila Gitter
          var p = pixel(doc.getElementById("demo").getContext("2d"), 5, 100);
          assert(p[0] > 120 && p[1] > 120 && p[2] > 120 || (p[2] > p[1]), "Boing-Hintergrund: " + p);
        });
      });
    }],
    ["Katzen-Demo: startet und zeigt alle Szenen", function () {
      return loadApp("katzendemo.html").then(function (w) {
        var doc = w.document, kd = w.katzendemo, bar = 60 / 130 * 4;
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden, "Demo läuft");
        return waitFor(function () { return kd.frames > 5; }, 3000).then(function () {
          assertEqual(kd.scene, "flug");
          // jede Szene lässt sich zeichnen, das Video endet mit „ende“
          [["flug", 1], ["wolle", 10], ["band", 18], ["longcat", 27], ["finale", 33], ["ende", 36.5]].forEach(function (s) {
            assertEqual(kd.renderAt(s[1] * bar, true), s[0], "Szene bei Takt " + s[1]);
          });
          kd.setTime(18 * bar);
          return waitFor(function () { return kd.scene === "band"; }, 1000);
        });
      });
    }],
    ["Katzenfrieden: startet und zeigt alle Szenen", function () {
      return loadApp("katzenfrieden.html").then(function (w) {
        var doc = w.document, fr = w.frieden;
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden, "Demo läuft");
        return waitFor(function () { return fr.frames > 5; }, 3000).then(function () {
          assertEqual(fr.scene, "streit");
          [["streit", 5], ["minze", 22], ["waelzen", 35], ["frieden", 50], ["tanz", 70], ["ende", 87]].forEach(function (s) {
            assertEqual(fr.renderAt(s[1], true), s[0], "Szene bei " + s[1] + " s");
          });
          fr.setTime(70);
          return waitFor(function () { return fr.scene === "tanz"; }, 1000);
        });
      });
    }],
    ["Zwei Katzen: startet und zeigt alle Szenen", function () {
      return loadApp("zweikatzen.html").then(function (w) {
        var doc = w.document, ge = w.geschichte;
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden, "Demo läuft");
        return waitFor(function () { return ge.frames > 5; }, 3000).then(function () {
          assertEqual(ge.scene, "szene1");
          [["szene1", 5], ["szene2", 30], ["szene3", 45], ["zoegern", 58], ["romantik", 80], ["ende", 100]].forEach(function (s) {
            assertEqual(ge.renderAt(s[1], true), s[0], "Szene bei " + s[1] + " s");
          });
          ge.setTime(45);
          return waitFor(function () { return ge.scene === "szene3"; }, 1000);
        });
      });
    }],
    ["HYPERFLUX: Shader laufen und alle Szenen zeichnen ein Bild", function () {
      return loadApp("neon.html").then(function (w) {
        var doc = w.document, ne = w.neon, bar = 60 / 145 * 4;
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden, "Demo läuft");
        if (!ne.ok) {
          // ohne WebGL2 muss ein Hinweis erscheinen
          assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2");
          return;
        }
        [["boot", 5], ["terrain", 11], ["ocean", 19], ["acid", 27], ["morph", 35], ["final", 43]].forEach(function (s) {
          assertEqual(ne.renderAt(s[1] * bar, true, 0.25), s[0], "Szene bei Takt " + s[1]);
          assert(ne.brightness() > 8, s[0] + " zeichnet ein Bild");
        });
        assertEqual(ne.renderAt(49.5 * bar, true, 0.25), "ende");
        return waitFor(function () { return ne.frames > 1; }, 8000);
      });
    }],
    ["Glühwürmchen: schweben und sammeln sich am Finger", function () {
      return loadApp("gluehwuermchen.html").then(function (w) {
        var g = w.gluehwuermchen, size = g.size(), tx = size.w / 2, ty = size.h / 2;
        assert(g.flies.length >= 60, "genug Glühwürmchen");
        function avgDist() {
          return g.flies.reduce(function (sum, f) { return sum + Math.sqrt((f.x - tx) * (f.x - tx) + (f.y - ty) * (f.y - ty)); }, 0) / g.flies.length;
        }
        var before = avgDist();
        g.setTarget(tx, ty);
        for (var i = 0; i < 240; i++) g.update(1 / 60);
        g.draw();
        assert(avgDist() < before * 0.6, "sammeln sich: " + Math.round(before) + " → " + Math.round(avgDist()));
        g.flies.forEach(function (f) { assert(isFinite(f.x) && isFinite(f.y), "Positionen gültig"); });
      });
    }],
    ["Andi-Demo: startet und zeigt alle Szenen", function () {
      return loadApp("andi.html").then(function (w) {
        var doc = w.document, an = w.andi, bar = 60 / 130 * 4;
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden, "Demo läuft");
        return waitFor(function () { return an.frames > 5; }, 3000).then(function () {
          assertEqual(an.scene, "flug1");
          [["flug1", 2], ["flug2", 10], ["wolle1", 17], ["wolle2", 21], ["band", 26], ["longcat", 34], ["finale", 41], ["ende", 44.5]].forEach(function (s) {
            assertEqual(an.renderAt(s[1] * bar, true), s[0], "Szene bei Takt " + s[1]);
          });
        });
      });
    }],
    ["Katzen-Habanera: Comic startet, Katzen singen, die Linien leben", function () {
      return loadApp("habanera.html").then(function (w) {
        var doc = w.document, ha = w.habanera, H = w.HabaneraMusik, cv = doc.getElementById("demo"), c = cv.getContext("2d");
        assertEqual([cv.width, cv.height], [1280, 800], "volle Auflösung statt Pixel-Look");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && ha.running, "Demo läuft");
        function secStart(name) { return H.SECTIONS.filter(function (s) { return s.name === name; })[0].start * H.BAR * H.BEAT; }
        H.SECTIONS.forEach(function (s) { assertEqual(ha.renderAt(secStart(s.name) + 1.3), s.name, "Szene " + s.name); });
        // Strophe: die Diva singt mit offenem Mund, der Kater schweigt; unten steht Bizets Zeile
        ha.renderAt(secStart("strophe") + 0.3);
        assert(ha.state.open[0] > 0.5 && ha.state.open[1] === 0, "nur die Diva singt: " + ha.state.open.join(" / "));
        assertEqual(ha.state.line, H.LINES[0]);
        assert(/^Miau/.test(ha.state.bubble), "Sprechblase: " + ha.state.bubble);
        // Rap: der Kater ist dran
        ha.renderAt(secStart("rap") + 0.05);
        assert(ha.state.open[1] > 0.5, "der Kater rappt");
        ha.renderAt(secStart("refrain") + 0.3);
        assert(ha.state.open[0] > 0.5 && ha.state.open[1] > 0.5, "im Refrain singen beide");
        // „Line Boil“: dasselbe Motiv wird neu gezeichnet, die Tuschelinie wackelt
        function ink(boil) { ha.renderAt(2, boil); var d = c.getImageData(300, 200, 400, 300).data, n = 0; for (var i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 200) n += i % 977; return n; }
        var a = ink(0), b = ink(0.05), d2 = ink(0.5);
        assert(a > 0, "es gibt Tuschelinien");
        assertEqual(a, b, "innerhalb eines Zeichentrick-Bildes steht die Linie");
        assert(a !== d2, "im nächsten Bild ist sie neu gezeichnet");
        // Papier statt Schwarz: der Bildrand ist hell
        ha.renderAt(2);
        assert(pixel(c, 5, 400)[0] > 200, "heller Papierrand");
        assertEqual(ha.renderAt(H.DURATION - 0.3), "ende");
      });
    }],
    ["Miau-Rave: alle Kapitel, Amiga-Farben, Mini verloren und wiedergefunden", function () {
      return loadApp("rave.html").then(function (w) {
        var doc = w.document, ra = w.rave, R = w.RaveMusik, cv = doc.getElementById("demo"), c = cv.getContext("2d");
        assertEqual([cv.width, cv.height], [640, 400]);
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && ra.running, "Demo läuft");
        R.SECTIONS.forEach(function (s) { assertEqual(ra.renderAt(R.sectionStart(s.name) + 1), s.name, "Kapitel " + s.name); });
        // Amiga-Look: jede Farbe besteht nur aus 6 Stufen je Kanal
        ra.renderAt(R.sectionStart("party") + 30);
        var d = c.getImageData(0, 0, 640, 400).data, ok = true;
        for (var i = 0; i < d.length; i += 4 * 97) if ([0, 51, 102, 153, 204, 255].indexOf(d[i]) < 0 || [0, 51, 102, 153, 204, 255].indexOf(d[i + 2]) < 0) ok = false;
        assert(ok, "nur Palettenfarben nach dem Dithering");
        // auf der Party sind alle da, im Verloren-Kapitel sucht Mini allein bzw. die Freunde ohne Mini
        assertEqual(ra.state.heads, [0, 1, 2, 3, 4]);
        ra.renderAt(R.sectionStart("verloren") + 1);
        assertEqual(ra.state.heads, [3], "Mini allein");
        ra.renderAt(R.sectionStart("verloren") + 2 * R.BAR * R.BEAT + 1);
        assertEqual(ra.state.heads, [0, 1, 2], "die Freunde suchen");
        ra.renderAt(R.sectionStart("wiederfinden") + 6 * R.BAR * R.BEAT + 3.3 * R.BEAT);
        assertEqual(ra.state.heads, [0, 1, 2, 3], "wieder vereint");
        assertEqual(ra.state.bubble, "Mi-a-u!", "der Gruppen-Ruf");
        ra.renderAt(R.sectionStart("party") + 0.1);
        assertEqual(ra.state.bubble, "Pfoten hoch!");
        assertEqual(ra.renderAt(R.DURATION - 0.3), "ende");
      });
    }],
    ["Regenbogen-Roadtrip: alle Kapitel, die Farbleiste füllt sich, Dialoge", function () {
      return loadApp("roadtrip.html").then(function (w) {
        var doc = w.document, rt = w.roadtrip, R = w.RoadtripMusik, cv = doc.getElementById("demo"), c = cv.getContext("2d");
        assertEqual([cv.width, cv.height], [320, 200], "echte Amiga-Auflösung");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && rt.running, "Demo läuft");
        R.SECTIONS.forEach(function (s) { assertEqual(rt.renderAt(R.sectionStart(s.name) + 1), s.name, "Kapitel " + s.name); });
        // Farbleiste unten rechts: sechs Felder, so viele bunt wie Farben zurück sind
        function slots() { var n = 0; for (var i = 0; i < 6; i++) { var p = pixel(c, 320 - 61 + i * 10 + 4, 200 - 7); if (!(p[0] === 0x3a && p[1] === 0x3a && p[2] === 0x44)) n++; } return n; }
        rt.renderAt(R.sectionStart("aufbruch") + 15); assertEqual(slots(), 0, "nach dem Farbraub leer");
        rt.renderAt(R.sectionStart("faehre") + 2); assertEqual(slots(), 4, "vor der Fähre vier Farben");
        rt.renderAt(R.sectionStart("bruecke") + 2); assertEqual(slots(), 6, "auf der Brücke alle sechs");
        // die Stadt ist nach dem Raub grau und am Ende wieder bunt
        function sat(x, y) { var p = pixel(c, x, y); return Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]); }
        rt.renderAt(R.sectionStart("prolog") + 9 * R.BAR * R.BEAT); assert(sat(20, 140) < 12, "graue Stadt");
        rt.renderAt(R.sectionStart("bruecke") + 14 * R.BAR * R.BEAT); assert(sat(20, 140) > 60, "bunte Stadt");
        rt.renderAt(R.sectionStart("sturm") + 8 * R.BAR * R.BEAT + 1);
        assertEqual(rt.state.said, "Bei mir ist alles grau …");
        assertEqual(rt.renderAt(R.DURATION - 0.3), "ende");
      });
    }],
    ["Drachenfeuer: alle Szenen, Amiga-Farben, Erzähler und Rufe", function () {
      return loadApp("drachen.html").then(function (w) {
        var doc = w.document, dr = w.drachen, D = w.DrachenMusik, cv = doc.getElementById("demo"), c = cv.getContext("2d");
        assertEqual([cv.width, cv.height], [320, 200]);
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && dr.running, "Demo läuft");
        D.SECTIONS.forEach(function (s) { assertEqual(dr.renderAt(D.sectionStart(s.name) + 1.5), s.name, "Szene " + s.name); });
        // 12-Bit-Amiga-Farben: jeder Kanal ist ein Vielfaches von 17
        dr.renderAt(D.sectionStart("helden") + 3);
        var d = c.getImageData(0, 0, 320, 200).data, ok = true;
        for (var i = 0; i < d.length; i += 4 * 53) if (d[i] % 17 || d[i + 1] % 17 || d[i + 2] % 17) ok = false;
        assert(ok, "nur 12-Bit-Farben");
        // der Himmel hinter den Helden glüht warm
        var p = pixel(c, 160, 20); assert(p[0] > p[2], "warmer Himmel: " + p.join(","));
        dr.renderAt(D.sectionStart("zauberer") + 2 * D.BEAT);
        assert(/Merowin/.test(dr.state.said), "der Erzähler: " + dr.state.said);
        dr.renderAt(D.sectionStart("kampf") + 6 * D.BAR * D.BEAT + 0.5);
        assertEqual(dr.state.said, "THORGAR: „HAAAA!“");
        assertEqual(dr.renderAt(D.DURATION - 0.3), "ende");
      });
    }],
    ["Morgenlicht: alle Szenen, Untertitel, Nacht kühl und Morgen warm", function () {
      return loadApp("morgenlicht.html").then(function (w) {
        var doc = w.document, ml = w.morgenlicht, L = w.MorgenlichtMusik, c = doc.getElementById("demo").getContext("2d");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && ml.running, "Film läuft");
        L.SECTIONS.forEach(function (s) { assertEqual(ml.renderAt(L.sectionStart(s.name) + 3), s.name, "Szene " + s.name); });
        ml.renderAt(L.sectionStart("stadt") + 6); assertEqual(ml.state.said, "Ich lief durch die leere Stadt.");
        function avg(y0, y1) { var d = c.getImageData(0, y0, 640, y1 - y0).data, s = [0, 0, 0]; for (var i = 0; i < d.length; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; } var n = d.length / 4; return s.map(function (v) { return v / n; }); }
        ml.renderAt(L.sectionStart("meer") + 6); var night = avg(20, 160);
        ml.renderAt(L.sectionStart("morgen") + 20); var morning = avg(20, 160);
        assert(night[2] >= night[0], "Nachthimmel kühl: " + night.map(Math.round).join(","));
        assert(morning[0] > morning[2] + 30 && morning[0] > night[0] + 60, "Morgenhimmel warm und hell: " + morning.map(Math.round).join(","));
        assertEqual(ml.renderAt(L.DURATION - 0.5), "ende");
      });
    }],
    ["Die Katze im Regen: Seiten bauen sich Panel für Panel auf, Comic-Tusche mit Rot", function () {
      return loadApp("regenkatze.html").then(function (w) {
        var doc = w.document, rk = w.regenkatze, K = w.RegenkatzeMusik, c = doc.getElementById("demo").getContext("2d");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && rk.running, "Comic läuft");
        var bar = K.BAR * K.BEAT;
        rk.renderAt(K.sectionStart("jagd") + 0.5); assertEqual([rk.scene, rk.state.panels], ["jagd", 1]);
        rk.renderAt(K.sectionStart("jagd") + 4.5 * bar); assertEqual(rk.state.panels, 3);
        rk.renderAt(K.sectionStart("jagd") + 7 * bar); assertEqual(rk.state.panels, 4);
        rk.renderAt(K.sectionStart("titel") + 5);
        var d = c.getImageData(0, 0, 640, 400).data, red = 0;
        for (var i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] < 60 && d[i + 2] < 60) red++;
        assert(red > 100, "die rote Neonschrift bleibt farbig: " + red);
        assertEqual(rk.renderAt(K.DURATION - 0.5), "ende");
      });
    }],
    ["MIAU.AI: Pixel, Entrauschen in drei Epochen, Punktwolke, Voxel → glatt, Botschaft", function () {
      return loadApp("miauai.html").then(function (w) {
        var doc = w.document, ai = w.miauai, A = w.MiauAIMusik, c = doc.getElementById("demo").getContext("2d"), bar = A.BAR * A.BEAT;
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && ai.running, "Demo läuft");
        A.SECTIONS.forEach(function (s) { assertEqual(ai.renderAt(A.sectionStart(s.name) + 1), s.name, "Teil " + s.name); });
        // Entrauschen: 16 Farben, dann 4096, dann Echtfarbe – und die Schritte zählen hoch
        ai.renderAt(A.sectionStart("entrauschen") + 2); assertEqual([ai.state.extra.era, ai.state.extra.step < 10], [0, true]);
        ai.renderAt(A.sectionStart("entrauschen") + 5 * bar); assertEqual(ai.state.extra.era, 1);
        ai.renderAt(A.sectionStart("entrauschen") + 11.5 * bar); assert(ai.state.extra.era === 2 && ai.state.extra.step >= 45, "am Ende fast rauschfrei");
        if (!ai.ok) return;
        ["pixel", "voxel", "glatt"].forEach(function (st, i) { ai.renderAt(A.sectionStart("upscaling") + (i * 4 + 2) * bar); assertEqual(ai.state.extra.stage, st); });
        // die Punktwolke leuchtet
        ai.renderAt(A.sectionStart("latent") + 6); var d = c.getImageData(0, 0, 640, 400).data, bright = 0;
        for (var i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 500) bright++;
        assert(bright > 200, "leuchtende Punkte im latenten Raum: " + bright);
        // die glatte 3D-Katze steht in der Bildmitte (orangefarbenes Fell)
        ai.renderAt(A.sectionStart("upscaling") + 10 * bar); var orange = 0; d = c.getImageData(240, 100, 160, 200).data;
        for (i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i + 1] > 60 && d[i + 1] < 170 && d[i + 2] < 100) orange++;
        assert(orange > 600, "orangefarbene 3D-Katze: " + orange);
        assertEqual(ai.renderAt(A.DURATION - 0.5), "ende");
      });
    }],
    ["Der Jäger und seine Beute: sechs Bilder, Einstellungen, Untertitel, Abspann", function () {
      return loadApp("jaeger.html").then(function (w) {
        var doc = w.document, j = w.jaeger, A = w.JaegerMusik, c = doc.getElementById("demo").getContext("2d");
        return new Promise(function (ok) { var n = 0; (function wait() { if (j.ready || n++ > 100) ok(); else setTimeout(wait, 100); })(); }).then(function () {
          assert(j.ready, "alle sechs KI-Bilder geladen");
          doc.getElementById("play-silent").click();
          assert(doc.getElementById("start").hidden && j.running, "Film läuft");
          assertEqual([2, 7, 10.6, 12, 15.5, 18.5].map(function (t) { return j.renderAt(t); }), [0, 1, 2, 3, 4, 5], "die sechs Einstellungen");
          j.renderAt(12.5); assertEqual(j.state.said, "Die Gurke bewegt sich.");
          j.renderAt(18.5); assertEqual(j.state.said, "Er wartet auf den Tod.");
          // Kinobalken oben schwarz, das Bild in der Mitte warm und hell
          j.renderAt(7); var top = c.getImageData(0, 5, 1280, 4).data, mid = c.getImageData(400, 300, 480, 100).data, dark = 0, warm = 0;
          for (var i = 0; i < top.length; i += 4) if (top[i] + top[i + 1] + top[i + 2] < 20) dark++;
          for (i = 0; i < mid.length; i += 4) if (mid[i] > mid[i + 2] + 20 && mid[i] > 90) warm++;
          assert(dark > 1200 && warm > 4000, "Kinobalken und warmes Bild: " + dark + " / " + warm);
          j.renderAt(A.DURATION - 0.2); var e = c.getImageData(0, 0, 1280, 720).data, bright = 0;
          for (i = 0; i < e.length; i += 16) if (e[i] > 200 && e[i + 1] > 190) bright++;
          assert(bright > 300, "Abspann-Titel sichtbar: " + bright);
        });
      });
    }],
    ["Herpes erklärt: vierzehn Bilder, alle Einstellungen, Titel, Beschriftungen zum gesprochenen Wort", function () {
      return loadApp("herpes.html").then(function (w) {
        var doc = w.document, h = w.herpes, A = w.HerpesMusik, c = doc.getElementById("demo").getContext("2d");
        return new Promise(function (ok) { var n = 0; (function wait() { if (h.ready || n++ > 100) ok(); else setTimeout(wait, 100); })(); }).then(function () {
          assert(h.ready, "alle vierzehn KI-Bilder geladen");
          doc.getElementById("play-silent").click();
          assert(doc.getElementById("start").hidden && h.running, "Video läuft");
          var e = h.EV;
          assertEqual(h.SHOTS.map(function (s, i) { return h.renderAt((s[0] + s[1]) / 2) === i; }).filter(Boolean).length, h.SHOTS.length, "alle Einstellungen");
          assertEqual(h.SHOTS.map(function (s) { return s[5]; }), ["titel", "erreger", "aufbau", "vermehrung", "ansteckung", "ruhe", "ausbruch", "heilung", "babys", "tipps", "typen", "arzt", "fazit"]);
          assert(e.klein < e.dna && e.dna < e.kapsel && e.kapsel < e.huelle && e.dock < e.vermehr, "Aufbau in der gesprochenen Reihenfolge");
          assertEqual([h.shotName(e.dna + 1), h.shotName(e.gefahr + 0.5)], ["aufbau", "babys"]);
          // Beschriftungen kommen in der Reihenfolge, in der sie gesagt werden
          assert(e.kuss < e.glas && e.glas < e.stift && e.stress < e.fieber && e.fieber < e.sonne && e.typ1 < e.typ2, "Reihenfolge der Beschriftungen");
          assert(A.CLICKS.length >= 20, "Klicks für die Beschriftungen: " + A.CLICKS.length);
          // Untertitel: lückenlos innerhalb eines Satzes, keine zu kurzen Stücke
          h.SUBS.forEach(function (x) { assert(x[2].length >= 14 && x[1] > x[0], "Untertitel: " + x[2]); });
          h.renderAt(e.zurueck + 0.5); assertEqual(h.state.kapitel, "Ausbruch");
          h.renderAt(at3()); function at3() { return A.LINES[5].t + 1; } assertEqual(h.state.kapitel, "Im Körper");
          // das Virus leuchtet rot auf dem Nerv
          h.renderAt(e.ruhe); var d = c.getImageData(0, 0, 1280, 720).data, red = 0;
          for (var i = 0; i < d.length; i += 4) if (d[i] > 190 && d[i + 1] < 110 && d[i + 2] < 110) red++;
          assert(red > 80, "roter Virus-Punkt sichtbar: " + red);
          assertEqual(h.renderAt(A.DURATION - 0.2), h.SHOTS.length - 1);
          // Titel mit Autorin auf der ersten Einblendung
          return fetch("js/herpes.js").then(function (r) { return r.text(); }).then(function (js) { assert(js.indexOf("von Helena Schwarz · Präsentation Biologie") >= 0, "Autorin auf der Titeleinblendung"); });
        });
      });
    }],
    ["IGNITE: WebGPU läuft, alle Szenen, Partikel-Formen und Hintergründe wechseln, Bild nicht schwarz, weder Wörter noch Liedzeilen im Bild", function () {
      return loadApp("ignite.html").then(function (w) {
        var doc = w.document, d = w.ignite, X = w.IgniteMusik;
        assert(doc.getElementById("start").textContent.indexOf("Lichtblitze") >= 0, "Warnhinweis");
        ["play", "play-silent"].forEach(function (id) {   // nichts darf über den Start-Knöpfen liegen
          var r = doc.getElementById(id).getBoundingClientRect(), top = doc.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          assert(top && (top.id === id || top.closest("#" + id)), "Knopf " + id + " antippbar, darüber liegt: " + (top && (top.id || top.tagName)));
        });
        return waitFor(function () { return d.ok || d.error; }, 20000).then(function () {
          if (!w.navigator.gpu) return;   // Browser ohne WebGPU: die Seite zeigt den Hinweis aufs Video
          assert(d.ok, "WebGPU bereit: " + d.error);
          var names = ["intro", "strophe1", "zuendung", "drop1", "hook1", "strophe2", "stille", "countdown", "drop2", "hook2", "outro"];
          d.dry = true;
          assertEqual(names.map(function (n) { d.renderAt(X.sectionStart(n) + 1); return d.state.scene; }), names.map(function (n, i) { return i; }), "alle Szenen");
          var forms = {}, bgs = {};
          for (var t = 0; t < X.DURATION; t += 0.25) { d.renderAt(t); forms[d.state.formA] = forms[d.state.formB] = 1; bgs[d.state.bg] = 1; assertEqual(d.state.word, "", "keine eingeblendeten Wörter bei " + t.toFixed(2)); }
          assert(Object.keys(forms).length >= 8, "mindestens 8 Partikel-Formen: " + Object.keys(forms));
          assert(Object.keys(bgs).length >= 9, "mindestens 9 Hintergründe: " + Object.keys(bgs));
          d.renderAt(X.sectionStart("drop1") + 0.1); assert(d.state.flash > 0.5, "Blitz beim ersten Drop");
          d.renderAt(X.sectionStart("stille") + 3); assert(d.state.energy < 0.1, "Stille ist ruhig");
          d.dry = false;
          return d.capture(X.sectionStart("drop1") + 6).then(function () {
            var px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, sum = 0;
            for (var i = 0; i < px.length; i += 4 * 97) sum += px[i] + px[i + 1] + px[i + 2];
            assert(sum / (px.length / (4 * 97)) > 30, "Bild beim Drop nicht schwarz");
            return fetch("js/ignite.js").then(function (r) { return r.text(); }).then(function (js) {
              var calls = js.match(/\btext\(/g) || [];
              assertEqual(calls.length, 3, "Text nur im Hinweis ohne WebGPU (Definition + 2 Aufrufe)");
            });
          });
        });
      });
    }],
    ["2027: Countdown, Funken formen 2027, Sonnenaufgang, RUN · BREATHE · LAUGH · LOVE, Aufstehen im Regen, zwölf Monate, Gipfel, keine Technik-Namen", function () {
      return loadApp("aufbruch2027.html").then(function (w) {
        var doc = w.document, d = w.aufbruch2027, X = w.Aufbruch2027Musik;
        assert(doc.getElementById("start").textContent.indexOf("Feuerwerk") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && d.running, "Demo läuft");
        var names = ["intro", "refrain1", "feier", "strophe1", "pre1", "refrain2", "lauf", "strophe2", "pre2", "bridge", "aufbau", "finale", "outro"];
        assertEqual(names.map(function (n) { d.renderAt(X.sectionStart(n) + 1); return d.state.section; }), names, "alle Abschnitte");
        d.dry = true;
        var seen = {}, words = {}, months = {};
        for (var t = 0; t < X.DURATION; t += 0.1) { d.renderAt(t); if (d.state.countdown) seen[d.state.countdown] = 1; if (d.state.word) words[d.state.word] = 1; if (d.state.month) months[d.state.month] = 1; }
        assertEqual(Object.keys(seen).sort().join(""), "123", "Countdown 3 · 2 · 1");
        ["RISE UP", "RUN", "BREATHE", "LAUGH", "LOVE"].forEach(function (wd) { assert(words[wd], "Wort im Bild: " + wd); });
        assertEqual(Object.keys(months).length, 12, "zwölf Stufen, Januar bis Dezember");
        d.renderAt(X.sectionStart("refrain1") + 4); assert(d.state.year > 0.9 && d.state.fireworks > 0, "Mitternacht: 2027 aus Funken, Feuerwerk");
        d.renderAt(X.sectionStart("refrain2") + 9); assert(d.state.sunrise > 0.9, "die Sonne ist aufgegangen");
        d.renderAt(X.sectionStart("lauf") + 6); assertEqual(d.state.runners, 3, "drei laufen zusammen");
        d.renderAt(X.sectionStart("bridge") + 0.5); assert(d.state.rain > 0.9 && d.state.standing < 0.2, "Regen, am Boden");
        d.renderAt(X.sectionStart("aufbau") - 0.5); assert(d.state.standing > 0.9 && d.state.steps > 5, "wieder aufgestanden, kleine Schritte");
        d.renderAt(X.sectionStart("finale") + 3); assert(d.state.flag, "Fahne auf dem Gipfel");
        d.renderAt(X.LYRICS[3][0] + 1); assertEqual(d.state.lyric, X.LYRICS[3][2], "Liedzeile eingeblendet");
        d.dry = false;
        return fetch("js/aufbruch2027.js").then(function (r) { return r.text(); }).then(function (js) {
          (js.match(/(bigText|smallText)\("[^"]*"/g) || []).forEach(function (x) { assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC/i.test(x), "keine Technik-Namen: " + x); });
        });
      });
    }],
    ["STATIC: Shader läuft, alle zehn Szenen, die KI wird sichtbar, Farbe erst ab AWAKE, letztes Wort „SIGNAL LOST“, keine Technik-Namen", function () {
      return loadApp("static.html").then(function (w) {
        var doc = w.document, d = w.static, X = w.StaticMusik;
        assert(d.ok, "WebGL2-Shader kompiliert: " + d.error);
        assert(doc.getElementById("start").textContent.indexOf("Bildstörungen") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && d.running, "Demo läuft");
        var names = ["noise", "signal", "hidden", "watching", "learning", "mirror", "awake", "consume", "everything", "end"];
        assertEqual(names.map(function (n) { d.renderAt(X.sectionStart(n) + 1); return d.state.scene; }), names.map(function (n, i) { return i; }), "alle Szenen");
        var px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, lit = 0;
        d.renderAt(X.sectionStart("awake") + 6); px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data;
        for (var i = 0; i < px.length; i += 4 * 997) lit += px[i] + px[i + 1] + px[i + 2] > 60 ? 1 : 0;
        assert(lit > 20, "AWAKE zeigt ein Bild (" + lit + ")");
        d.dry = true;
        d.renderAt(X.sectionStart("noise") + 5); assertEqual(d.state.color, 0, "am Anfang schwarz-weiß");
        d.renderAt(X.sectionStart("consume") + 2); assertEqual(d.state.color, 1, "ab AWAKE volle Farbe");
        d.renderAt(X.sectionStart("watching") + 0.5); var g0 = d.state.grow; d.renderAt(X.sectionEnd ? X.sectionStart("learning") - 0.5 : X.sectionStart("learning") - 0.5); assert(d.state.grow > g0, "immer mehr Augen");
        d.renderAt(X.sectionStart("mirror") + 0.5); var r0 = d.state.reveal; d.renderAt(X.sectionStart("awake") - 0.5); assert(d.state.reveal > r0, "die Form taucht auf");
        assert(d.state.glitch < 0.2, "ruhige Atempause");
        d.renderAt(X.sectionStart("consume") + 4); assert(d.state.glitch > 0.2 && d.state.glitch < 0.6, "Bildstörungen im Sog, aber dezent");
        d.renderAt(X.sectionStart("noise") + 8); assert(d.state.reveal <= 0.6, "die Form ist am Anfang nur angedeutet");
        var bursts = 0, n = 0; for (var tb = 0; tb < X.DURATION; tb += 0.25) { d.renderAt(tb); n++; bursts += d.state.burst; } assert(bursts / n < 0.2, "Bildstörungen selten: " + bursts + "/" + n);
        d.renderAt(X.sectionStart("end") + 0.5); assertEqual(d.state.fade, 0, "harte Stille");
        var seen = {};
        for (var t = 0; t < X.DURATION; t += 0.25) { d.renderAt(t); if (d.state.word) seen[d.state.word] = 1; }
        ["STATIC", "NOISE", "SIGNAL", "HIDDEN", "WATCHING", "LEARNING", "MIRROR", "AWAKE", "CONSUME", "EVERYTHING", "SIGNAL LOST"].forEach(function (wd) { assert(seen[wd], "Wort im Bild: " + wd); });
        d.words.concat(Object.keys(seen)).forEach(function (wd) { assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC|OPENAI|\bKI\b|\bAI\b/i.test(wd), "keine Technik-Namen: " + wd); });
        d.dry = false;
      });
    }],
    ["AWAKE: Shader läuft, alle zehn Szenen, die KI wird sichtbar, Farbe erst ab AWAKE, letztes Wort „ONE LEFT“, keine Technik-Namen", function () {
      return loadApp("awake.html").then(function (w) {
        var doc = w.document, d = w.awake, X = w.AwakeMusik;
        assert(d.ok, "WebGL2-Shader kompiliert: " + d.error);
        assert(doc.getElementById("start").textContent.indexOf("Bildstörungen") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && d.running, "Demo läuft");
        var names = ["noise", "signal", "hidden", "watching", "learning", "mirror", "awake", "consume", "everything", "end"];
        assertEqual(names.map(function (n) { d.renderAt(X.sectionStart(n) + 1); return d.state.scene; }), names.map(function (n, i) { return i; }), "alle Szenen");
        var px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, lit = 0;
        d.renderAt(X.sectionStart("awake") + 6); px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data;
        for (var i = 0; i < px.length; i += 4 * 997) lit += px[i] + px[i + 1] + px[i + 2] > 60 ? 1 : 0;
        assert(lit > 20, "AWAKE zeigt ein Bild (" + lit + ")");
        d.dry = true;
        d.renderAt(X.sectionStart("noise") + 5); assertEqual(d.state.color, 0, "am Anfang schwarz-weiß");
        d.renderAt(X.sectionStart("consume") + 2); assertEqual(d.state.color, 1, "ab AWAKE volle Farbe");
        d.renderAt(X.sectionStart("watching") + 0.5); var g0 = d.state.grow; d.renderAt(X.sectionEnd ? X.sectionStart("learning") - 0.5 : X.sectionStart("learning") - 0.5); assert(d.state.grow > g0, "immer mehr Augen");
        d.renderAt(X.sectionStart("mirror") + 0.5); var r0 = d.state.reveal; d.renderAt(X.sectionStart("awake") - 0.5); assert(d.state.reveal > r0, "die Form taucht auf");
        assert(d.state.glitch < 0.2, "ruhige Atempause");
        d.renderAt(X.sectionStart("consume") + 4); assert(d.state.glitch > 0.2 && d.state.glitch < 0.6, "Bildstörungen im Sog, aber dezent");
        d.renderAt(X.sectionStart("noise") + 8); assert(d.state.reveal <= 0.6, "die Form ist am Anfang nur angedeutet");
        var bursts = 0, n = 0; for (var tb = 0; tb < X.DURATION; tb += 0.25) { d.renderAt(tb); n++; bursts += d.state.burst; } assert(bursts / n < 0.2, "Bildstörungen selten: " + bursts + "/" + n);
        d.renderAt(X.sectionStart("end") + 0.5); assertEqual(d.state.fade, 0, "harte Stille");
        var seen = {};
        for (var t = 0; t < X.DURATION; t += 0.25) { d.renderAt(t); if (d.state.word) seen[d.state.word] = 1; }
        ["AWAKE", "NOISE", "SIGNAL", "HIDDEN", "WATCHING", "LEARNING", "MIRROR", "AWAKE", "CONSUME", "EVERYTHING", "ONE LEFT"].forEach(function (wd) { assert(seen[wd], "Wort im Bild: " + wd); });
        d.words.concat(Object.keys(seen)).forEach(function (wd) { assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC|OPENAI|\bKI\b|\bAI\b/i.test(wd), "keine Technik-Namen: " + wd); });
        d.dry = false;
      });
    }],
    ["LATENT: Shader läuft, alle zehn Szenen, die KI wird sichtbar, Farbe erst ab AWAKE, letztes Wort „ALMOST“, keine Technik-Namen", function () {
      return loadApp("latent.html").then(function (w) {
        var doc = w.document, d = w.latent, X = w.LatentMusik;
        assert(d.ok, "WebGL2-Shader kompiliert: " + d.error);
        assert(doc.getElementById("start").textContent.indexOf("Bildstörungen") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && d.running, "Demo läuft");
        var names = ["noise", "signal", "hidden", "watching", "learning", "mirror", "awake", "consume", "everything", "end"];
        assertEqual(names.map(function (n) { d.renderAt(X.sectionStart(n) + 1); return d.state.scene; }), names.map(function (n, i) { return i; }), "alle Szenen");
        var px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, lit = 0;
        d.renderAt(X.sectionStart("awake") + 6); px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data;
        for (var i = 0; i < px.length; i += 4 * 997) lit += px[i] + px[i + 1] + px[i + 2] > 60 ? 1 : 0;
        assert(lit > 20, "AWAKE zeigt ein Bild (" + lit + ")");
        d.dry = true;
        d.renderAt(X.sectionStart("noise") + 5); assertEqual(d.state.color, 0, "am Anfang schwarz-weiß");
        d.renderAt(X.sectionStart("consume") + 2); assertEqual(d.state.color, 1, "ab AWAKE volle Farbe");
        d.renderAt(X.sectionStart("watching") + 0.5); var g0 = d.state.grow; d.renderAt(X.sectionEnd ? X.sectionStart("learning") - 0.5 : X.sectionStart("learning") - 0.5); assert(d.state.grow > g0, "immer mehr Augen");
        d.renderAt(X.sectionStart("mirror") + 0.5); var r0 = d.state.reveal; d.renderAt(X.sectionStart("awake") - 0.5); assert(d.state.reveal > r0, "die Form taucht auf");
        assert(d.state.glitch < 0.2, "ruhige Atempause");
        d.renderAt(X.sectionStart("consume") + 4); assert(d.state.glitch > 0.2 && d.state.glitch < 0.6, "Bildstörungen im Sog, aber dezent");
        d.renderAt(X.sectionStart("noise") + 8); assert(d.state.reveal <= 0.6, "die Form ist am Anfang nur angedeutet");
        var bursts = 0, n = 0; for (var tb = 0; tb < X.DURATION; tb += 0.25) { d.renderAt(tb); n++; bursts += d.state.burst; } assert(bursts / n < 0.2, "Bildstörungen selten: " + bursts + "/" + n);
        d.renderAt(X.sectionStart("end") + 0.5); assertEqual(d.state.fade, 0, "harte Stille");
        var seen = {};
        for (var t = 0; t < X.DURATION; t += 0.25) { d.renderAt(t); if (d.state.word) seen[d.state.word] = 1; }
        ["LATENT", "NOISE", "SIGNAL", "HIDDEN", "WATCHING", "LEARNING", "MIRROR", "AWAKE", "CONSUME", "EVERYTHING", "ALMOST"].forEach(function (wd) { assert(seen[wd], "Wort im Bild: " + wd); });
        d.words.concat(Object.keys(seen)).forEach(function (wd) { assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC|OPENAI|\bKI\b|\bAI\b/i.test(wd), "keine Technik-Namen: " + wd); });
        d.dry = false;
      });
    }],
    ["FISCHFABRIK: Amiga-Pixel in 12 Bit, Katzenbande, Schloss und Alarm, Wachhund, Fischregen, „THE MIAUS“, keine Technik-Namen", function () {
      return loadApp("fischfabrik.html").then(function (w) {
        var doc = w.document, d = w.fischfabrik, X = w.FischfabrikMusik;
        assert(doc.getElementById("start").textContent.indexOf("Sirenenlicht") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && d.running, "Demo läuft");
        var names = ["intro", "einbruch", "strophe1", "refrain1", "zwischen", "strophe2", "refrain2", "bridge", "aufbau", "finale", "outro"];
        assertEqual(names.map(function (n) { d.renderAt(X.sectionStart(n) + 1); return d.state.scene; }), names.map(function (n, i) { return i; }), "alle Szenen");
        // echte Amiga-Pixel: 4×4-Blöcke, nur Farben aus der 4096er-Palette
        d.renderAt(X.sectionStart("refrain1") + 8);
        var big = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data;
        for (var by = 0; by < 180; by += 7) for (var bx = 0; bx < 320; bx += 11) {
          var o = ((by * 4) * 1280 + bx * 4) * 4, o2 = ((by * 4 + 2) * 1280 + bx * 4 + 3) * 4;
          assert(big[o] === big[o2] && big[o + 1] === big[o2 + 1] && big[o + 2] === big[o2 + 2], "Pixelblock " + bx + "/" + by);
        }
        [5, 14, 30, 50, 67, 75, 95, 125, 148, 160, 175].forEach(function (t) {
          d.renderAt(t); var px = d.lores.getContext("2d").getImageData(0, 0, 320, 180).data;
          for (var i = 0; i < px.length; i += 4 * 13) assert(px[i] % 17 === 0 && px[i + 1] % 17 === 0 && px[i + 2] % 17 === 0, "nur 12-Bit-Farben bei " + t + " s");
        });
        Object.keys(d.glyphs).forEach(function (k) { assertEqual(d.glyphs[k].length, 35, "Glyphe " + k + " ist 5×7"); });
        Object.keys(d.sprites).forEach(function (k) { var s = d.sprites[k]; s.forEach(function (r) { assertEqual(r.length, s[0].length, "Sprite " + k + " ist rechteckig"); }); });
        var lock = X.sectionStart("refrain1");
        d.renderAt(lock - 1); assert(d.state.lock === "closed" && !d.state.alarm && d.state.cats === 4, "vor dem Refrain: Schloss zu, kein Alarm, vier Katzen");
        d.renderAt(lock + 2); assert(d.state.lock === "broken" && d.state.alarm, "„Break the lock!“: Schloss auf, Alarm");
        d.renderAt(lock + 10); assertEqual(d.state.fish, 4, "Flucht: jede Katze hat einen Fisch");
        d.renderAt(X.sectionStart("strophe2") + 3); assertEqual(d.state.dog, "sleep", "der Wachhund schläft");
        d.renderAt(X.sectionStart("refrain2") + 5); assertEqual(d.state.dog, "awake", "der Wachhund jagt");
        d.renderAt(X.sectionStart("einbruch") + 2); assert(d.state.face, "großes Katzengesicht");
        d.renderAt(X.sectionStart("aufbau") + 4); assert(d.state.gate > 0.5, "„Open the gates!“: das Tor ist offen");
        d.renderAt(X.sectionStart("finale") + 4); assert(d.state.fishRain > 0 && d.state.miaus, "Fischregen und Logo");
        var k = X.KICKS.filter(function (x) { return x > X.sectionStart("finale") + 2; })[0];
        d.renderAt(k + 0.2); assert(d.state.fireworks > 0, "Feuerwerk auf der Kick");
        d.renderAt(X.LYRICS[4][0] + 1); assertEqual(d.state.lyric, X.LYRICS[4][2], "Liedzeile eingeblendet");
        d.renderAt(X.DURATION - 0.5); assert(d.state.guru, "Guru Meditation zum Schluss");
        // der Bandname soll sich einprägen: in Titel, Einbruch, Demo-Screen, Bridge, Finale und Abspann
        ["intro", "einbruch", "zwischen", "bridge", "finale", "outro"].forEach(function (n) { d.renderAt(X.sectionStart(n) + 4); assert(d.state.miaus, "„THE MIAUS“ im Bild: " + n); });
        assert(d.credits.indexOf("THE MIAUS") >= 0 && d.scroller.indexOf("THE MIAUS") >= 0, "Bandname in Abspann und Scroller");
        var shown = d.credits.join(" ") + " " + d.scroller + " " + doc.body.textContent;
        assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC|\bKI\b|\bAI\b/i.test(d.credits.join(" ") + " " + d.scroller), "keine Technik-Namen im Bild");
        return fetch("js/fischfabrik.js").then(function (r) { return r.text(); }).then(function (js) {
          var strs = (js.split("/**")[1] ? js.slice(js.indexOf("(function")) : js).match(/text(C)?\("[^"]*"/g) || [];
          strs.forEach(function (x) { assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC/i.test(x), "keine Technik-Namen: " + x); });
          assert(shown.length > 0);
        });
      });
    }],
    ["ANKER: Amiga-Pixel in 12 Bit, Tau gekappt, Segel, Sturm mit Blitzen, Krake unter Beschuss, Liedzeilen, Guru Meditation", function () {
      return loadApp("anker.html").then(function (w) {
        var doc = w.document, an = w.anker, A = w.AnkerMusik;
        assert(doc.getElementById("start").textContent.indexOf("Blitze") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && an.running, "Demo läuft");
        var names = ["intro", "strophe1", "refrain1", "blaeser", "strophe2", "rufe", "refrain2", "bridge", "aufbau", "finale", "outro"];
        assertEqual(names.map(function (n) { an.renderAt(A.sectionStart(n) + 2); return an.state.scene; }), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], "alle Szenen");
        // echte Amiga-Pixel: 4×4-Blöcke, nur Farben aus der 4096er-Palette
        an.renderAt(A.sectionStart("refrain2") + 6);
        var big = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data;
        for (var by = 0; by < 180; by += 7) for (var bx = 0; bx < 320; bx += 11) {
          var o = ((by * 4) * 1280 + bx * 4) * 4, o2 = ((by * 4 + 2) * 1280 + bx * 4 + 3) * 4;
          assert(big[o] === big[o2] && big[o + 1] === big[o2 + 1] && big[o + 2] === big[o2 + 2], "Pixelblock " + bx + "/" + by);
        }
        [5, 20, 50, 80, 105, 132, 150].forEach(function (t) {
          an.renderAt(t); var d = an.lores.getContext("2d").getImageData(0, 0, 320, 180).data;
          for (var i = 0; i < d.length; i += 4 * 13) assert(d[i] % 17 === 0 && d[i + 1] % 17 === 0 && d[i + 2] % 17 === 0, "nur 12-Bit-Farben bei " + t + " s");
        });
        Object.keys(an.glyphs).forEach(function (k) { assertEqual(an.glyphs[k].length, 35, "Glyphe " + k + " ist 5×7"); });
        var cut = A.sectionStart("refrain1");
        an.renderAt(cut - 0.5); assert(!an.state.cut && an.state.sails === 0, "im Hafen: Tau fest, Segel eingeholt");
        an.renderAt(cut + 3); assert(an.state.cut && an.state.sails === 1, "Tau gekappt, Segel voll");
        an.renderAt(A.sectionStart("bridge") + 8); assert(an.state.sails === 0, "in der Flaute eingeholt");
        an.renderAt(A.sectionStart("finale") + 1); assert(an.state.sails > 0.95, "„Raise the sails!“");
        an.renderAt(A.sectionStart("refrain2") + 8); assert(an.state.kraken === 1, "der Krake ist da");
        var k = A.KICKS.filter(function (x) { return x > A.sectionStart("refrain2") + 4; })[0];
        an.renderAt(k + 0.2); assert(an.state.shots > 0, "die Kanonen feuern auf der Kick");
        an.renderAt(A.LYRICS[4][0] + 1); assertEqual(an.state.lyric, A.LYRICS[4][2], "Liedzeile eingeblendet");
        an.dry = true;   // nur Zustand prüfen, nicht zeichnen
        var fish = 0, fw = 0, light = 0;
        for (var t = 0; t < A.DURATION; t += 0.25) {
          an.renderAt(t); var st = an.state;
          if (st.kraken > 0) assert(st.section === "rufe" || st.section === "refrain2", "Krake nur im Sturm: " + t);
          if (st.flash === 1) assert(st.section === "rufe" || st.section === "outro", "Blitz nur im Sturm und beim Schluss: " + t);
          if (st.section === "rufe" && st.flash === 1) light++;
          if (st.section === "blaeser") assertEqual(st.lyric, "", "Bläser ohne Text");
          fish += st.fish; fw += st.fireworks;
        }
        an.dry = false;
        assert(light >= 4 && fish > 0 && fw > 0, "Blitze, Fische und Feuerwerk: " + [light, fish, fw]);
        an.renderAt(A.sectionStart("outro") + 5); assert(an.state.credits, "Abspann");
        an.credits.concat([an.scroller, "A MIAUS PRODUCTION ON THE SEVEN SEAS"]).forEach(function (l) { assert(!/LYRIA|GOOGLE|GEMINI|CLAUDE|ANTHROPIC|KI\b|\bAI\b/i.test(l), "keine Technik- oder Herstellernamen im Video: " + l); });
        an.renderAt(A.DURATION - 1); assert(an.state.guru, "Guru Meditation am Schluss");
      });
    }],
    ["ORBIT: minimalistische Linien, Begleiter tickt mit, Tesserakt beschleunigt, Bernstein erst im Finale, dezente Texte", function () {
      return loadApp("orbit.html").then(function (w) {
        var doc = w.document, ob = w.orbit, O = w.OrbitMusik;
        assert(doc.getElementById("start").textContent.indexOf("laute Bässe") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && ob.running, "Demo läuft");
        if (!ob.ok) { assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2"); return; }
        var names = ["intro", "gravitation", "horizont", "drop1", "break", "aufbau", "finale", "outro"];
        assertEqual(names.map(function (n) { ob.renderAt(O.sectionStart(n) + 2); return ob.state.scene; }), [0, 1, 2, 3, 0, 5, 6, 0], "alle Szenen");
        var b = O.BEATS.filter(function (x) { return x > 8; })[0];
        ob.renderAt(b - 0.05); var o0 = ob.state.orb; ob.renderAt(b + 0.3); assert(Math.abs(ob.state.orb - o0 - 2 * Math.PI / 24) < 0.03, "der Begleiter springt mit dem Schlag einen Schritt weiter");
        ob.renderAt(O.sectionStart("drop1") + 3); assert(ob.state.sel === 0, "erst Mandelbrot"); ob.renderAt(O.sectionStart("break") - 3); assert(ob.state.sel === 1, "dann Sierpinski");
        ob.renderAt(O.sectionStart("break") + 9); assert(ob.state.rings >= 3, "mehrere Umlaufbahnen im Break");
        var a = O.sectionStart("aufbau"), f = O.sectionStart("finale");
        ob.renderAt(a + 1); var s0 = ob.state.tess; ob.renderAt(a + 2); var s1 = ob.state.tess; ob.renderAt(f - 2); var s2 = ob.state.tess; ob.renderAt(f - 1);
        assert(ob.state.tess - s2 > (s1 - s0) * 3, "der Tesserakt dreht sich immer schneller");
        ob.dry = true;   // nur Zustand prüfen, nicht zeichnen
        for (var t = 0; t < O.DURATION; t += 0.5) {
          ob.renderAt(t); var st = ob.state;
          if (st.section !== "finale") assert(st.amber === 0, "Bernstein nur im Finale");
          if (st.flash > 0.01) assert(st.section === "drop1", "Blitz nur beim Drop");
          if (st.word) assert(/^[A-Z ]+$/.test(st.word), "nur englische Großbuchstaben: " + st.word);
        }
        ob.dry = false;
        ob.renderAt(O.sectionStart("finale") + 10); assert(ob.state.amber > 0.9, "Bernstein im Finale");
        ob.renderAt(10); assert(ob.state.word === "ORBIT", "Titel im Intro");
        ob.renderAt(O.sectionStart("drop1") - 0.3); var px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, sum = 0;
        for (var i = 0; i < px.length; i += 4 * 97) sum += px[i] + px[i + 1] + px[i + 2];
        assert(sum / (px.length / (4 * 97)) < 30, "Stille vor dem Drop ist schwarz");
      });
    }],
    ["FRAKTALSTURM: sieben Fraktale, Tauchfahrt, Julia zur Melodie, Mandelbulb pumpt, Faltung auf der Kick, Kopierer-Look, nur das Logo", function () {
      return loadApp("fraktalsturm.html").then(function (w) {
        var doc = w.document, fs = w.fraktalsturm, F = w.FraktalsturmMusik;
        assert(doc.getElementById("start").textContent.indexOf("Farbwechsel") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && fs.running, "Demo läuft");
        if (!fs.ok) { assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2"); return; }
        var names = ["intro", "aufbau", "drop1", "break", "drop2", "anti", "finale", "outro"];
        assertEqual(names.map(function (n) { fs.renderAt(F.sectionStart(n) + 2); return fs.state.scene; }), [0, 1, 2, 3, 4, 5, 6, 7], "alle Szenen");
        fs.renderAt(3); var z0 = fs.state.zoom; fs.renderAt(F.sectionStart("aufbau") - 1); assert(fs.state.zoom < z0 / 100, "Tauchfahrt in die Mandelbrot-Menge");
        fs.renderAt(F.DURATION - 1); assert(fs.state.zoom > 0.5, "und wieder heraus");
        var n = F.notes(F.sectionStart("aufbau") + 1, F.sectionStart("drop1"))[0];
        fs.renderAt(n[0] - 0.01); var j0 = fs.state.julia; fs.renderAt(n[0] + 0.3); var j1 = fs.state.julia;
        assert(Math.hypot(j1[0] - j0[0], j1[1] - j0[1]) > 0.02, "Julia-Menge verwandelt sich mit dem Melodieton");
        var k = F.KICKS.filter(function (x, i) { return x > F.sectionStart("drop1") + 2 && F.KICKS[i + 1] - x > 0.3; })[0];
        fs.renderAt(k + 0.01); var p1 = fs.state.pow; fs.renderAt(k + 0.28); assert(p1 > fs.state.pow + 0.3, "Mandelbulb pumpt auf der Kick");
        k = F.KICKS.filter(function (x) { return x > F.sectionStart("drop2") + 2; })[0];
        fs.renderAt(k - 0.01); var f0 = fs.state.folds; fs.renderAt(k + 0.15); var f1 = fs.state.folds;
        assert(Math.abs(f1[0] - f0[0]) + Math.abs(f1[1] - f0[1]) > 0.02, "Sierpinski faltet sich auf der Kick neu");
        var a = F.sectionStart("anti"), xb = 0; for (var t = a; t < a + 8; t += 0.4) { fs.renderAt(t); xb += fs.state.xerox; }
        assert(xb > 3 && xb < 18, "Kopierer-Look taktweise im Anti-Climax: " + xb);
        fs.dry = true;   // nur Zustand prüfen, nicht zeichnen
        for (t = 0; t < F.DURATION; t += 0.5) { fs.renderAt(t); assert(fs.state.word === "" || fs.state.word === "FRAKTALSTURM", "nur das Logo: " + fs.state.word); if (fs.state.flash > 0.05) assert(F.at(t).drop, "Blitz nur im Drop"); }
        fs.dry = false;
        fs.renderAt(8); assert(fs.state.word === "FRAKTALSTURM", "Logo im Intro");
      });
    }],
    ["KERNSCHMELZE: acht Szenen, Blitze zur Melodie, Glitch, Farbumkehr selten, nur das Logo", function () {
      return loadApp("kernschmelze.html").then(function (w) {
        var doc = w.document, ks = w.kernschmelze, K = w.KernschmelzeMusik;
        assert(doc.getElementById("start").textContent.indexOf("Stroboskop") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && ks.running, "Demo läuft");
        if (!ks.ok) { assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2"); return; }
        var names = ["intro", "aufbau", "drop1", "rollen", "break", "drop2", "glitch", "finale", "outro"];
        var sc = names.map(function (n) { ks.renderAt(K.sectionStart(n) + 2); return ks.state.scene; });
        assertEqual(sc, [0, 0, 2, 3, 4, 5, 6, 7, 0], "alle Szenen");
        ks.renderAt(K.sectionStart("aufbau") + 1); var h1 = ks.state.heat; ks.renderAt(K.sectionStart("drop1") - 0.3); assert(ks.state.heat > h1 + 0.5, "der Kern überhitzt im Aufbau");
        var b = K.sectionStart("break"), most = 0; for (var t = b; t < b + 8; t += 0.25) { ks.renderAt(t); most = Math.max(most, ks.state.drops); }
        assert(most >= 2, "Blitze zu den Melodietönen: " + most);
        ks.renderAt(K.sectionStart("glitch") + 3); assert(ks.state.glitch >= 0.35, "Bildstörungen im Glitch-Teil");
        var k = K.KICKS.filter(function (x, i) { return x > K.sectionStart("finale") + 2 && K.KICKS[i + 1] - x > 0.3; })[0];
        ks.renderAt(k + 0.01); assert(ks.state.kal > 0.3, "Kaleidoskop auf der Kick im Finale"); ks.renderAt(k + 0.25); assert(ks.state.kal < 0.2, "und wieder weg");
        // Farbumkehr: nie in zwei aufeinanderfolgenden Takten; Blitze nur am Beginn der Drops
        var invBars = [], flashes = 0;
        ks.dry = true;   // nur Zustand prüfen, nicht zeichnen
        for (t = 0; t < K.DURATION; t += 0.05) {
          ks.renderAt(t); var a = K.at(t);
          if (ks.state.inv > 0 && invBars.indexOf(a.bar) < 0) invBars.push(a.bar);
          if (ks.state.flash > 0.05) { flashes++; assert(a.drop && t - K.sectionStart(a.section) < 1, "Blitz nur beim Drop-Einsatz: " + t.toFixed(2)); }
          assert(ks.state.word === "" || ks.state.word === "KERNSCHMELZE", "nur das Logo: " + ks.state.word);
        }
        ks.dry = false;
        assert(invBars.length >= 5 && flashes > 0, "Farbumkehr im Finale: " + invBars.length);
        for (var i = 1; i < invBars.length; i++) assert(invBars[i] - invBars[i - 1] >= 2, "Farbumkehr höchstens alle zwei Takte");
        ks.renderAt(K.sectionStart("intro") + 6); assert(ks.state.word === "KERNSCHMELZE", "Logo im Intro");
      });
    }],
    ["SYNÄSTHESIE: sechs Szenen, Farbtropfen zur Melodie, Gestaltwechsel, Kaleidoskop im Drop 2, nur das Logo", function () {
      return loadApp("synaesthesie.html").then(function (w) {
        var doc = w.document, sy = w.synaesthesie, S = w.SynaesthesieMusik;
        assert(doc.getElementById("start").textContent.indexOf("Lichtwechsel") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && sy.running, "Demo läuft");
        if (!sy.ok) { assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2"); return; }
        var sc = ["intro", "aufbau", "drop1", "break", "aufbau2", "drop2", "outro"].map(function (n) { sy.renderAt(S.sectionStart(n) + 2); return sy.state.scene; });
        assertEqual(sc, [0, 1, 2, 3, 4, 5, 0], "alle Szenen");
        sy.renderAt(10); assert(sy.state.drops >= 1, "Farbtropfen zur Melodie: " + sy.state.drops);
        var d1 = S.sectionStart("drop1"), shapes = {};
        for (var b = 0; b < 16; b++) { sy.renderAt(d1 + b * S.BAR + 0.2); shapes[sy.state.shape] = 1; }
        assert(Object.keys(shapes).length >= 4, "Superformen wechseln die Gestalt: " + Object.keys(shapes).length);
        var k = S.KICKS.filter(function (x) { return x > S.sectionStart("drop2") + 2; })[0];
        sy.renderAt(k + 0.01); assert(sy.state.kal > 0.5, "Kaleidoskop auf der Kick"); sy.renderAt(k + 0.3); assert(sy.state.kal < 0.2, "und wieder weg");
        sy.dry = true;   // nur Zustand prüfen, nicht zeichnen
        for (var t = 0; t < S.DURATION; t += 1) { sy.renderAt(t); assert(sy.state.word === "" || sy.state.word === "SYNÄSTHESIE", "nur das Logo: " + sy.state.word); }
        sy.dry = false;
        // bunt: im Drop 1 viele verschiedene Farbtöne
        sy.renderAt(d1 + 8); var px = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, hues = {};
        for (var i = 0; i < px.length; i += 4 * 211) { var r = px[i], g = px[i + 1], bb = px[i + 2], mx = Math.max(r, g, bb), mn = Math.min(r, g, bb); if (mx - mn > 40) hues[Math.round(Math.atan2(Math.sqrt(3) * (g - bb), 2 * r - g - bb) * 3)] = 1; }
        assert(Object.keys(hues).length >= 10, "viele Farbtöne: " + Object.keys(hues).length);
      });
    }],
    ["LICHTJAHRE: alle Szenen, Laternen zur Melodie, Feuervogel, keine Kristalle, nur das Logo als Text", function () {
      return loadApp("lichtjahre.html").then(function (w) {
        var doc = w.document, lj = w.lichtjahre, L = w.LichtjahreMusik;
        assert(doc.getElementById("start").textContent.indexOf("Lichtwechsel") >= 0, "Warnhinweis");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && lj.running, "Demo läuft");
        if (!lj.ok) { assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2"); return; }
        var sc = ["intro", "aufbau", "drop1", "break", "aufbau2", "drop2", "outro"].map(function (n) { lj.renderAt(L.sectionStart(n) + 4); return lj.state.scene; });
        assertEqual(sc, [0, 0, 1, 2, 2, 3, 1], "Meer, Wolken, Bergsee, Gold, Wolken");
        lj.renderAt(15); assert(lj.state.lights >= 3, "Laternen steigen zur Melodie auf: " + lj.state.lights);
        lj.renderAt(L.sectionStart("break") + 10); assert(lj.state.lights >= 1, "Glühwürmchen am See");
        lj.dry = true;   // nur Zustand prüfen, nicht zeichnen
        for (var t = 0; t < L.DURATION; t += 1) { lj.renderAt(t); assert(lj.state.word === "" || lj.state.word === "LICHTJAHRE", "nur das Logo: " + lj.state.word); }
        lj.dry = false;
        assert(lj.renderAt.toString().indexOf("bird(") >= 0, "Feuervogel vorhanden");
        // Feuervogel: im Drop 2 viele helle, warme Punkte in der oberen Bildhälfte
        lj.renderAt(L.sectionStart("drop2") + 6);
        var d = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data;
        var bright = 0, n = 0; for (var i = 0; i < 1280 * 360 * 4; i += 4 * 53) { if (d[i] > 200 && d[i + 2] < 200) bright++; n++; }
        assert(bright / n > 0.03, "warmes Licht im Himmel: " + (bright / n).toFixed(3));
        // Nacht am Meer ist dunkel, Drop 2 hell
        function mean(tt) { lj.renderAt(tt); var e = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, m = 0, k = 0; for (var j = 0; j < e.length; j += 4 * 97) { m += e[j] + e[j + 1] + e[j + 2]; k++; } return m / k / 3; }
        assert(mean(12) < 40 && mean(L.sectionStart("drop2") + 8) > 90, "dunkle Nacht, goldener Höhepunkt");
        assert(doc.getElementById("part").textContent.length > 0, "Szenenname wird angezeigt");
      });
    }],
    ["OVERDRIVE: Warnhinweis, alle Szenen, nur das Logo als Text, dunkler Neon-Look", function () {
      return loadApp("overdrive.html").then(function (w) {
        var doc = w.document, od = w.overdrive, O = w.OverdriveMusik;
        assert(doc.getElementById("start").textContent.indexOf("Lichtwechsel") >= 0, "Warnhinweis auf dem Startbildschirm");
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden && od.running, "Demo läuft");
        if (!od.ok) { assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2"); return; }
        var names = ["intro", "aufbau", "drop1", "break", "aufbau2", "drop2", "outro"];
        var scenes = names.map(function (n) { od.renderAt(O.sectionStart(n) + 3); return od.state.scene; });
        assertEqual(scenes, [0, 1, 2, 3, 4, 5, 6], "jede Phase hat ihre Szene");
        // keine Schlagwörter mehr – höchstens das Logo
        od.dry = true;   // nur Zustand prüfen, nicht zeichnen
        for (var t = 0; t < O.DURATION; t += 0.5) { od.renderAt(t); assert(od.state.word === "" || od.state.word === "OVERDRIVE", "Text bei " + t + ": " + od.state.word); }
        od.dry = false;
        return fetch("js/overdrive.js").then(function (r) { return r.text(); }).then(function (js) {
          ["BEREIT", "LAUTER", "HÄNDE", "SCHNELLER", "VOLLGAS"].forEach(function (x) { assert(js.indexOf(x) < 0, x + " ist raus"); });
          // der Tunnel ist dunkel mit leuchtenden Linien, nicht grau
          od.renderAt(O.sectionStart("drop1") + 4.3);
          var d = doc.getElementById("demo").getContext("2d").getImageData(0, 0, 1280, 720).data, dark = 0, bright = 0, n = 0;
          for (var i = 0; i < d.length; i += 4 * 97) { var l = (d[i] + d[i + 1] + d[i + 2]) / 3, mx = Math.max(d[i], d[i + 1], d[i + 2]); if (l < 60) dark++; if (mx > 150) bright++; n++; }
          assert(dark / n > 0.4 && bright / n > 0.02, "dunkler Hintergrund, helle Linien: " + (dark / n).toFixed(2) + " / " + (bright / n).toFixed(2));
          assert(doc.getElementById("part").textContent.length > 0, "Abschnitt wird angezeigt");
        });
      });
    }],
    ["SINGULARITY: Shader laufen, alle Szenen zeichnen, am Ende ist es weiß", function () {
      return loadApp("singularity.html").then(function (w) {
        var doc = w.document, si = w.singularity, S = w.SingularityMusik;
        doc.getElementById("play-silent").click();
        assert(doc.getElementById("start").hidden, "Demo läuft");
        if (!si.ok) {
          assert(!doc.getElementById("fail").hidden, "Hinweis ohne WebGL2");
          return;
        }
        ["punkt", "gitter", "lorenz", "bruch", "fraktal", "pause", "horizont", "morph", "tunnel", "licht"].forEach(function (name) {
          var t = S.sectionStart(name) + 2.5;
          assertEqual(si.renderAt(t, 0.2), name, "Szene " + name);
          assertEqual(si.renderAt(t + 0.03, 0.2), name);
        });
        assertEqual(si.renderAt(S.sectionStart("punkt") + 6, 0.2), "punkt");
        assertEqual(si.word, "SINGULARITY", "Titel am Anfang");
        assert(si.brightness() > 60, "der Lichtpunkt leuchtet in der Bildmitte");
        // beide Hälften von Bruch und Fraktal zeichnen ein eigenes Bild
        ["bruch", "fraktal"].forEach(function (name) {
          si.renderAt(S.sectionStart(name) + 9, 0.2);
          assert(si.brightness() > 3, name + ", zweite Hälfte");
        });
        assertEqual(si.renderAt(S.sectionStart("stille") + 0.7, 0.2), "stille");
        assert(si.brightness() < 3, "Stille ist schwarz");
        si.renderAt(S.sectionStart("stille") + 1.75, 0.2);
        assert(si.brightness() > 30, "beim Herzschlag leuchtet der Lichtpunkt auf");
        assertEqual(si.renderAt(S.sectionStart("weiss") + 3, 0.2), "weiss");
        assert(si.brightness() > 250, "am Ende ist alles weiß");
        assertEqual(si.renderAt(S.DURATION + 2, 0.2), "ende");
        return waitFor(function () { return si.frames > 1; }, 8000);
      });
    }],
    ["Katzenspiel: starten, laufen, springen und pausieren", function () {
      return loadApp("katzenspiel.html").then(function (w) {
        var doc = w.document, ks = w.katzenspiel;
        assert(!doc.getElementById("overlay").hidden, "Startbildschirm");
        doc.getElementById("overlay-button").click();
        assertEqual(doc.getElementById("overlay-title").textContent, "Level 1: Im Garten");
        doc.getElementById("overlay-button").click();
        assert(doc.getElementById("overlay").hidden, "Spiel läuft");
        assertEqual(doc.querySelectorAll("#hud-lives .lost").length, 0, "9 volle Herzen");
        var startX = ks.game.cat.x;
        var right = doc.getElementById("btn-right"), jump = doc.getElementById("btn-jump");
        return new Promise(function (r) { setTimeout(r, 300); }).then(function () {
          assertEqual(ks.game.cat.x, startX, "läuft nicht von allein");
          right.dispatchEvent(new w.PointerEvent("pointerdown", { bubbles: true, pointerId: 2 }));
          jump.dispatchEvent(new w.PointerEvent("pointerdown", { bubbles: true, pointerId: 1 }));
          return waitFor(function () { return ks.game.cat.y > 20 && ks.game.cat.x > startX + 20; }, 2000);
        }).then(function () {
          jump.dispatchEvent(new w.PointerEvent("pointerup", { bubbles: true, pointerId: 1 }));
          right.dispatchEvent(new w.PointerEvent("pointerup", { bubbles: true, pointerId: 2 }));
          doc.dispatchEvent(new w.KeyboardEvent("keydown", { key: "p", bubbles: true }));
          assertEqual(doc.getElementById("overlay-title").textContent, "Pause");
          var x = ks.game.cat.x;
          return new Promise(function (r) { setTimeout(r, 200); }).then(function () {
            assertEqual(ks.game.cat.x, x, "steht in der Pause");
            assert(w.Musik.playing, "Musik läuft");
            doc.getElementById("btn-music").click();
            assert(!w.Musik.playing, "Musik aus");
            assertEqual(doc.getElementById("btn-music").getAttribute("aria-pressed"), "false");
            doc.getElementById("btn-music").click(); // Einstellung wieder zurücksetzen
          });
        });
      });
    }]
  ];

  // ---------- Runner ----------

  function report(listEl, name, error, ms) {
    var li = document.createElement("li");
    li.className = error ? "fail" : "pass";
    li.textContent = name;
    if (ms >= 0) {
      var time = document.createElement("span");
      time.className = "ms";
      time.textContent = " · " + (ms < 1000 ? Math.round(ms) + " ms" : (ms / 1000).toFixed(1) + " s");
      li.appendChild(time);
    }
    if (error) {
      var msg = document.createElement("span");
      msg.className = "msg";
      msg.textContent = error.message;
      li.appendChild(msg);
    }
    listEl.appendChild(li);
  }

  function backupStorage() {
    savedTasks = localStorage.getItem(TEST_KEY);
    localStorage.removeItem(TEST_KEY);
  }

  function restoreStorage() {
    if (savedTasks === null) localStorage.removeItem(TEST_KEY);
    else localStorage.setItem(TEST_KEY, savedTasks);
  }

  /**
   * Auswahl über die Adresse:
   *   test.html?nur=orbit      – nur Tests, deren Name „orbit“ enthält (ä = ae usw.)
   *   test.html?teil=2/4       – zweites von vier Paketen (für parallele Läufe);
   *                              die schnellen Unit-Tests laufen nur im ersten Paket
   */
  var params = new URLSearchParams(location.search);
  function plain(s) { return s.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss"); }
  var only = params.get("nur") ? plain(params.get("nur")) : "";
  var part = (params.get("teil") || "1/1").split("/").map(Number);
  if (!(part[1] >= 1 && part[0] >= 1 && part[0] <= part[1])) part = [1, 1];
  function chosen(t) { return !only || plain(t[0]).indexOf(only) >= 0; }
  /** langsame Tests (Musik und Oberfläche) reihum auf die Pakete verteilen */
  function share(list, offset) { return list.filter(function (t, i) { return (i + offset) % part[1] === part[0] - 1; }); }

  function run() {
    var unitList = document.getElementById("unit-results");
    var morphList = document.getElementById("morph-results");
    var faceList = document.getElementById("face-results");
    var gameList = document.getElementById("game-results");
    var musicList = document.getElementById("music-results");
    var uiList = document.getElementById("ui-results");
    var summary = document.getElementById("summary");
    [unitList, morphList, faceList, gameList, musicList, uiList].forEach(function (l) { l.innerHTML = ""; });
    summary.className = "test-summary";
    summary.textContent = "Tests laufen …";
    var passed = 0, failed = 0, times = [], started = Date.now();
    function record(list, t, ms, e) { if (e) failed++; else passed++; times.push([t[0], Math.round(ms)]); report(list, t[0], e, ms); }

    var first = part[0] === 1;
    [[unitTests, unitList], [morphTests, morphList], [faceTests, faceList], [gameTests, gameList]].forEach(function (g) {
      if (!first) return;
      g[0].filter(chosen).forEach(function (t) {
        var t0 = performance.now();
        try { t[1](); record(g[1], t, performance.now() - t0); }
        catch (e) { record(g[1], t, performance.now() - t0, e); }
      });
    });
    // UI-Tests ohne eigenes loadApp bauen auf der Taskliste ihrer Vorgänger auf → bleiben zusammen im ersten Paket
    var uiAll = uiTests.filter(chosen), own = function (t) { return String(t[1]).indexOf("loadApp(") >= 0; };
    var musicAll = musicTests.filter(chosen), music = share(musicAll, 0);
    // Versatz aus der Gesamtzahl, nicht aus dem eigenen Teil – sonst landet bei --nur ein Test in keinem Teil
    var ui = (first ? uiAll.filter(function (t) { return !own(t); }) : []).concat(share(uiAll.filter(own), musicAll.length));
    ui.sort(function (x, y) { return uiAll.indexOf(x) - uiAll.indexOf(y); });
    function sequence(list, listEl, arg) {
      return list.reduce(function (p, t) {
        return p.then(function () {
          var t0 = performance.now();
          return Promise.resolve().then(function () { return t[1](arg ? arg() : undefined); })
            .then(function () { record(listEl, t, performance.now() - t0); },
                  function (e) { record(listEl, t, performance.now() - t0, e); });
        });
      }, Promise.resolve());
    }

    // UI-Tests nutzen den echten localStorage → vorher sichern, danach wiederherstellen.
    backupStorage();
    return sequence(music, musicList).then(function () {
      if (!ui.length) return;
      return loadApp().then(function (win) {
        try {
          win.document.getElementById("task-list");
        } catch (e) {
          // Chrome/Edge blockieren den Zugriff auf iframes bei file://-URLs.
          var li = document.createElement("li");
          li.className = "skip";
          li.textContent = "UI-Tests übersprungen: Der Browser erlaubt keinen Zugriff auf das iframe (file://). " +
            "Bitte die Seite über einen lokalen Webserver öffnen, z. B. „python3 -m http.server“ → http://localhost:8000/test.html";
          uiList.appendChild(li);
          return;
        }
        return sequence(ui, uiList, function () { return frame.contentWindow || win; });
      });
    }).then(function () {
      restoreStorage();
      var label = (only ? " · nur „" + params.get("nur") + "“" : "") + (part[1] > 1 ? " · Teil " + part[0] + "/" + part[1] : "");
      summary.className = "test-summary " + (failed ? "fail" : "pass");
      summary.textContent = passed + " bestanden, " + failed + " fehlgeschlagen" + label + " · " + Math.round((Date.now() - started) / 1000) + " s";
      window.testResults = { passed: passed, failed: failed, times: times };
    });
  }

  window.addEventListener("beforeunload", restoreStorage);
  document.getElementById("rerun").addEventListener("click", run);
  run();
})();
