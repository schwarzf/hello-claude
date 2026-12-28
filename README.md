# hello-claude – Dino-Taskverwaltung 🦖

Eine einfache Taskverwaltung im Browser, nur mit HTML, CSS und JavaScript –
ohne Datenbank, ohne Build-Schritt. Die Tasks werden im `localStorage` des
Browsers gespeichert und bleiben so auch nach einem Neuladen erhalten.

Das Design ist im Comic-Stil mit Dinosauriern gehalten (selbst gezeichnete
SVG-Grafiken, Schriften „Bangers“ und „Comic Neue“ von Google Fonts).

## Funktionen

- Tasks anlegen mit Titel, Priorität (niedrig / mittel / hoch) und optionalem Fälligkeitsdatum
- Tasks abhaken, per Doppelklick umbenennen und löschen
- Filter (Alle / Offen / Erledigt) und Suche
- Sortierung: offene vor erledigten, dann nach Priorität und Fälligkeit
- Überfällige Tasks werden rot markiert
- „Erledigte löschen“ räumt abgeschlossene Tasks auf
- Oben auf der Taskliste: Karten zu den Demos und Spielen sowie Links zu
  [Livelongwise](https://livelongwise.com) („Gesund lange leben: was Studien wirklich zeigen“), zum Rechner
  [Was kostet ein Hund?](https://schwarzf.github.io/was-kostet-ein-hund/) und zum
  [Katzentarot](https://schwarzf.github.io/katzentarot/) (öffnen in neuem Tab)

## Katzen-Morphing 🐱

Auf `katzen.html` (verlinkt von der Dino-Taskliste) lädt man zwei Katzenfotos
und mischt sie per Schieberegler:

1. Zwei Fotos wählen (oder „Beispielkatzen laden“). Die Fotos werden
   quadratisch zugeschnitten und verlassen das Gerät nicht.
2. Zehn nummerierte Merkmalspunkte (Ohrspitzen, Stirn, Augen, Nase, Maul,
   Kinn, Wangen) bei beiden Katzen auf dieselben Stellen ziehen.
3. Mischverhältnis einstellen, Animation abspielen oder das Ergebnis als PNG
   speichern. Optional lässt sich das Dreiecksnetz einblenden.

Technik: Aus den Punkten wird ein Delaunay-Dreiecksnetz berechnet. Jedes
Dreieck beider Fotos wird per affiner Abbildung auf die Zwischenposition
verzerrt, anschließend werden beide Bilder überblendet (`js/morph.js`).

## Gesichter-Morphing 🙂

`gesichter.html` (ebenfalls von der Taskliste verlinkt) funktioniert wie das
Katzen-Morphing, nur für Menschen:

1. Zwei Porträtfotos wählen (oder „Beispielgesichter laden“).
2. Die Gesichtspunkte werden automatisch erkannt – mit dem
   [MediaPipe Face Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker),
   der lokal im Browser läuft. Von den 478 erkannten Punkten werden 54 genutzt
   (Kontur, Augenbrauen, Augen mit Iris, Nase, Mund). Die Fotos werden
   automatisch um das Gesicht zugeschnitten, sodass beide Gesichter gleich groß sind.
3. Falsch sitzende Punkte lassen sich per Finger oder Maus verschieben.
4. Mischen, animieren, als PNG speichern.

Das Erkennungsmodell (ca. 13 MB, von jsDelivr und Google) wird beim ersten Foto
einmalig geladen; die Fotos selbst verlassen das Gerät nicht. Ohne Verbindung
werden Standardpunkte gesetzt, die man von Hand anpasst.

Die Beispielgesichter sind gezeichnete Comic-Figuren; ihre Punkte stehen in
`js/gesichter-demo.js`.

## Katzen-Jump'n'Run 🐈

`katzenspiel.html` (von der Taskliste verlinkt) ist ein kleines Jump-and-Run
mit einer roten Katze mit weißem Bauch:

- 5 Level (Garten, Hinterhof, Park, Dächer, Nacht), jedes endet am Futternapf
- die Katze läuft nur, wenn man ◀/▶ hält; wer lange in eine Richtung hält,
  wird bis zu 1,5-mal schneller (Sprint mit Staubwolken und Speed-Linien)
- über Kisten, Blumentöpfe und Heuballen **springen**, durch Kartons **ducken**
  und dabei langsam weiterkriechen
- **🐾 Satz**: flacher Sprung nach vorn – nur damit fängt man die flinken
  Mäuse (**+30 Punkte**), die zwischen den Hindernissen herumflitzen und flüchten
- Vögel kommen von oben – wer sie fängt, bekommt **+50 Punkte**
- **9 Leben**, nach einem Treffer kurz unverwundbar; sind alle weg, startet nur
  das aktuelle Level neu
- Steuerung auf dem iPad: links ◀ ▶, rechts 🐾 Satz, ⬇ Ducken, ⬆ Springen
  (mehrere Finger gleichzeitig). Tastatur: ←/→ laufen, Leertaste/↑ springen
  (länger drücken = höher), ↓ ducken, X Satz, P Pause
- Animationen: Trab und Galopp passend zur Geschwindigkeit, Stehen mit
  wedelndem Schwanz und Blinzeln, Satz-Pose, Stauchen bei der Landung, Sterne
  beim Fangen
- Rekord wird im Browser gespeichert; Geräusche (🔊) und Musik (🎵) lassen
  sich getrennt abschalten
- entspannte Akustik-Pop-Hintergrundmusik (`js/musik.js`): eigene Komposition
  in G-Dur mit 92 BPM – gezupfte bzw. geschlagene Akustikgitarre (Karplus-Strong),
  Bass, weicher Beat, Flächenklang und eine Refrain-Melodie. Sie wird live per
  Web Audio erzeugt, es gibt keine Audiodateien. In Safari auf iPad/iPhone wird
  die Wiedergabe als „Medienwiedergabe“ markiert (`navigator.audioSession`, bei
  älteren Versionen über ein stilles `<audio>`), damit sie wie in Chrome auch im
  Lautlos-Modus zu hören ist.

Die Spielregeln (`js/spiel.js`) sind vom Zeichnen (`js/katzenspiel.js`)
getrennt. Ein Test lässt einen Bot alle Level durchspielen und prüft so, dass
jedes Level ohne Treffer schaffbar ist.

## Amiga-Demo 🕹️

`demo.html` (von der Taskliste verlinkt) ist eine kleine Demo im Stil der
Amiga-Demoszene, gerechnet in echter Low-Res-Auflösung (320×200, pixelig
hochskaliert, optional mit Röhren-Scanlines und im Vollbild) – live oder als
Video (Release „videos“: `demo.mp4`, mit Ton):

- Szenen: Intro mit Sternenfeld und Copper-Bars, wellendes Chrom-Logo,
  Sinus-Scroller, Glenz-Vektor-Würfel, Boing-Ball auf lila Gitter, Plasma mit
  Greetings und ein Finale mit allem zusammen; Blitz und Wackeln im Takt
- synthetischer Sound (`js/demo-musik.js`): eigener Tracker-Song in a-Moll mit
  125 BPM – Sägezahn-Bass mit Filter-Sweeps und Sub-Bass, der beim Kick
  „pumpt“, Kick, Snare, Hi-Hats, Chip-Arpeggios und eine Lead-Stimme mit Echo.
  Alles live per Web Audio, keine Samples. Die Grafik folgt der Musik.
- „Ohne Ton“ startet die Demo mit eigener Uhr

## Katzen-Demo 🌈🐈

`katzendemo.html` (von der Taskliste verlinkt) ist eine zweite Demo im
Amiga-Stil, diesmal mit Katzen – live im Browser oder als fertiges Video
(Release „videos“: `katzendemo.mp4`, 70 Sekunden, 1280×800, mit Ton):

1. **Regenbogen-Flug:** die rote Katze fliegt mit großem Regenbogen-Schweif
   durchs Sternenfeld, begleitet von kleinen Regenbogen-Katzen
2. **Wollknäuel-Jagd:** ein Regenbogen-Wollknäuel hüpft im Takt über das
   Gitter, die Katzen jagen hinterher und springen auf der Snare
3. **Katzenband „The Miaus“:** Schlagzeug, Bass, Gesang („MIAU“), Gitarre und
   Keyboard spielen synchron zu ihrer Spur; davor tanzen Regenbogen-Katzen auf
   den Hinterbeinen
4. **Longcats:** zwei sehr lange Katzen wachsen über den Bildschirm hinaus
5. **Finale** mit Konfetti und Greetings, im Video danach „THE END“

Sound (`js/katzendemo-musik.js`): eigener Synth-Song in F-Dur, 130 BPM, im
Stil der Amiga-Demo – Sägezahn-Bass, „Schnurr“-Bass (Sub-Bass mit Flattern),
der beim Kick pumpt, Drums, Chip-Arpeggios und ein „Miau“-Synth als Lead.
Der Song ist als Daten beschrieben (`KatzenDemoMusik.at(schritt)`); Musik und
Grafik lesen daraus, deshalb passen Bild und Ton auch im Video exakt. Das Video
entsteht, indem `katzendemo.renderAt(t, true)` Bild für Bild gerendert und mit
dem offline erzeugten Ton per ffmpeg zusammengesetzt wird.

## Katzenfrieden 🌿💃

`katzenfrieden.html` (von der Taskliste verlinkt) ist die dritte Demo –
live oder als Video (Release „videos“: `katzenfrieden.mp4`, 88 Sekunden, 1280×800, mit Ton):

1. **Streit:** fünf verfeindete Katzen im nächtlichen Hinterhof machen einen
   Buckel, sträuben das Fell und fauchen sich an („FAUCH!“, „GRRR!“ …); zwei
   raufen sich in einer Comic-Staubwolke
2. **Katzenminze:** ein Beutel fällt vom Himmel und platzt, die Blätter regnen
   herab, die Katzen werden neugierig
3. **Wälzen:** alle rollen sich auf dem Rücken in der Minze – mit Herzchen
   und psychedelischem Himmel
4. **Frieden:** die Katzen stehen auf und werden Freunde
5. **Griechischer Tanz:** vor weißen Häusern mit blauen Kuppeln tanzen sie in
   der Seitenansicht in einer Reihe, Pfote auf dem Rücken des Vordermanns, und
   werfen die Beine hoch – mit zwei Longcats, „OPA!“ und zerbrechenden Tellern.
   Wie beim echten Volkstanz wird die Musik immer schneller (100 → 180 BPM).

Sound (`js/frieden-musik.js`): eigene Komposition im Stil der anderen Demos –
angespannter d-Moll-Teil mit tiefem Bass und Fauchen, magischer Übergang,
träumerischer Wälz-Teil mit Schnurr-Bass, dann ein Tanz in d-Hidschas mit
Bouzouki-artigem Tremolo, Oom-pah-Bass und Klatschen. Wegen des
Tempowechsels hat jeder Schritt eine feste Startzeit (`stepTime`/`stepAt`),
die Musik und Grafik gemeinsam nutzen.

## Zwei Katzen 🍀🌈

`zweikatzen.html` (von der Taskliste verlinkt) erzählt eine Geschichte in
vier Szenen, gesehen aus dem Zimmer heraus (Fenster mit Fensterbank, daneben
die Tür) – live oder als Video (Release „videos“: `zweikatzen.mp4`, 105 Sekunden, mit Ton):

1. Die **Glückskatze** (dreifarbig, mit Halsband und Glöckchen, winkt wie eine
   Winkekatze) sitzt drinnen am Fenster; die **Regenbogenkatze** spaziert
   draußen vorbei. Sie starren sich an und knurren („GRRR!“ – auch hörbar).
2. Umgekehrt: die Regenbogenkatze sitzt drinnen, die Glückskatze läuft vorbei.
   Spannende Musik, dunkler Himmel und ein Duell im Splitscreen.
3. Niemand sitzt drinnen. Draußen kommen beide von zwei Seiten und schauen
   sich an – diesmal ohne Knurren.
4. Die Tür geht auf. Beide zögern, dann Nasenstupser und Herz. Sie gehen
   gemeinsam hinein, springen auf die Fensterbank und sitzen zusammen am
   Fenster; ihre Schwänze formen ein Herz. Romantische Musik zum Sonnenuntergang.

Musik (`js/geschichte-musik.js`): eigene Komposition mit eigenem Tempo und
eigener Stimmung pro Szene – leicht (96 BPM), spannend (120 BPM), ruhig mit
Spieluhr, zögerlich mit Tür-Knarren, romantisch mit Harfe und Streichern.

## IGNITE ⚡

`ignite.html` (von der Taskliste verlinkt, auch als Video im Release „videos“) ist
eine motivierende Drum-and-Bass-Demo, gezeichnet mit **WebGPU**. Die Musik
(`audio/ignite.mp3`) ist „Ignite“, rollender, harter Drum and Bass mit 172 BPM
und MC-Gesang, erzeugt mit Lyria 3.5 (Prompt und eigener Text:
`tools/audio/prompts/ignite.txt`, ausdrücklich ohne Dubstep). Es werden keine
Wörter und keine Liedzeilen eingeblendet – nur Bild und Musik.

Technik (`js/ignite.js`):

- **Compute-Shader** berechnet in jedem Bild 65 536 Partikel als reine Funktion der Zeit
  und blendet zwischen zwei Formen über (ganzzahliger PCG-Hash, damit kein Partikel doppelt liegt)
- **Hintergrund-Shader**: Hexgitter, Neon-Tunnel, Kaleidoskop-Fraktal, Synthwave-Gitter mit Sonne,
  Gyroid-Raymarching, Schockwellen, Hyperraum
- **HDR-Bild** (rgba16float) mit Bloom in halber Auflösung, ACES-Tonemapping, Farbsäumen, Vignette, Korn
- Live zeichnet die GPU direkt in ihre Fläche unter der Textebene; für Video und Tests liest
  `ignite.capture(t)` das Bild von der Grafikkarte zurück (im automatisierten Browser ohne Bildschirm
  würde das Anzeigen der WebGPU-Fläche das Gerät zerstören)
- Ohne WebGPU (ältere Browser) zeigt die Seite einen Hinweis aufs Video

Die Szenen:

1. **Der Moment** – atmende Partikelkugel über einem pulsierenden Hexgitter
2. **Wände und Türen** – Strom durch einen Neon-Tunnel
3. **Zündung** – alles zieht sich zu einem Punkt, Strahlen
4. **Drop** – weißer Blitz, Explosion, Torusknoten vor einem Kaleidoskop-Fraktal
5. **Push harder** – Synthwave-Gitter und Sonne; die Partikel springen im Takt zwischen Knoten, Explosion und Kugel
6. **Blitz und Donner** – Interferenzwellen aus Partikeln, Gyroid-Höhle
7. **Stille** – ein ruhiger Ring, Wellenringe
8. **3 · 2 · 1** – Schockwellen, der Ring zieht sich zusammen
9. **Zweiter Drop** – Hyperraum-Tunnel mit Fraktal, Partikel-Galaxie
10. **Break through** – Sonne und Gitter in Gold, Galaxie, Explosion, Knoten
11. **Unstoppable** – der Ring zieht sich zu einem Lichtpunkt zusammen

## 2027 🌅

`aufbruch2027.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine motivierende Demo zum neuen Jahr (Canvas 2D, 1280×720).
Die Musik (`audio/aufbruch2027.mp3`) ist „Rise Up“, eine Neujahrshymne aus
Pop-Rock und Dance mit warmer Frauenstimme und Chor, erzeugt mit Lyria 3.5
(Prompt und eigener Text: `tools/audio/prompts/aufbruch2027.txt`). Analyse und
Liedzeilen stehen in `js/aufbruch2027-musik.js`; die Zeilen laufen dezent unten mit.

Die Szenen (`js/aufbruch2027.js`):

1. **Countdown** – Nacht über der Stadt, die Uhr läuft auf Mitternacht, „3 · 2 · 1“
2. **Mitternacht** – weißer Blitz, die Funken eines Feuerwerks formen „2027“, „HAPPY NEW YEAR“
3. **Feuerwerk** – Raketen auf jeder Kick, Konfetti
4. **Abschied von 2026** – die alte Jahreszahl zerfällt, Laternen tragen die Sorgen fort
5. **Morgengrauen** – „Can you feel it coming on?“: der Horizont glüht
6. **Sonnenaufgang** – über den Hügeln geht die Sonne auf, eine Läuferin startet: RISE UP · TOUCH THE SKY · ALIVE
7. **Lauf** – Freundinnen laufen mit, das Tempo steigt
8. **Run · Breathe · Laugh · Love** – vier Bilder zu den vier Zeilen der Strophe
9. **Licht** – alles wird hell
10. **Aufstehen** – Regen; wer fällt, steht wieder auf; kleine Schritte werden zum Weg ins Licht
11. **Zwölf Monate** – „Are you ready? Here we go!“: zwölf Stufen von JAN bis DEC
12. **Gipfel** – Fahne „2027“, Sonne, Feuerwerk, Konfetti, alle tanzen
13. **Happy New Year** – „2027“ aus Funken über dem Sonnenaufgang, „MAKE IT COUNT“

## STATIC 📺

`static.html` (von der Taskliste verlinkt, auch als Video im Release „videos“) ist
eine Shader-Demo (WebGL2) im Geist von SINGULARITY: Eine KI verbirgt sich
erst im Rauschen, wird immer deutlicher sichtbar und vereinnahmt am Ende fast
alles. LATENT, AWAKE und STATIC teilen dieselben zehn Szenen
(`js/latent-engine.js`), haben aber je einen eigenen instrumentalen Song
(erzeugt mit Lyria 3.5, Prompt `tools/audio/prompts/latent.txt`), einen eigenen
Ablauf, eigene Farben und ein eigenes letztes Wort.

Hier: die verrauschte Fassung (Variante 3): Rauschen von der ersten Sekunde, keine Stille vor dem Ende. Die verborgene Form ist eine kantige Maske, die Farben sind Phosphorgrün, Magenta und Weißblau, dazu Bildröhren-Zeilen, das letzte Wort ist „SIGNAL LOST“.

| Wort | Bild |
| --- | --- |
| NOISE | Bildrauschen, darin blitzt die Form auf den Kicks für Bruchteile auf |
| SIGNAL | Flug durch eine Punktwolke, die sich auf den Kicks kurz zum Gitter ordnet |
| HIDDEN | Bergketten aus Linien; bei jedem Lichtblitz sieht man die riesige Form dahinter |
| WATCHING | überall öffnen sich Augen mit gemusterter Iris, sie folgen einem Punkt und blinzeln im Takt |
| LEARNING | ein neuronales Netz wächst, Lichtimpulse laufen durch die Verbindungen |
| MIRROR | Atempause: eine Kugel aus flüssigem Chrom, auf ihrer Oberfläche drückt sich die Form durch |
| AWAKE | Lichtblitz, die Farbe bricht herein; Zoom hinaus auf eine riesige Netz-Kugel |
| CONSUME | die Welt zerfällt in Farbblöcke und wird in einen immer schnelleren Tunnel gesogen |
| EVERYTHING | ein Kaleidoskop-Fraktal füllt das ganze Bild |
| – | Stille; ein warmer Lichtpunkt bleibt, das Netz umkreist ihn, ohne ihn zu berühren |

Erst schwarz-weiß, ab AWAKE volle Farbe; Bildstörungen und Farbsäume wachsen
mit der Macht der KI. Jedes Bild ist eine reine Funktion der Zeit.

## AWAKE 🧠

`awake.html` (von der Taskliste verlinkt, auch als Video im Release „videos“) ist
eine Shader-Demo (WebGL2) im Geist von SINGULARITY: Eine KI verbirgt sich
erst im Rauschen, wird immer deutlicher sichtbar und vereinnahmt am Ende fast
alles. LATENT, AWAKE und STATIC teilen dieselben zehn Szenen
(`js/latent-engine.js`), haben aber je einen eigenen instrumentalen Song
(erzeugt mit Lyria 3.5, Prompt `tools/audio/prompts/latent.txt`), einen eigenen
Ablauf, eigene Farben und ein eigenes letztes Wort.

Hier: die schnelle Fassung (Variante 1): fast 25 s Stille, dann durchgehend Drum and Bass. Die verborgene Form ist ein Auge, die Farben sind Rot, Orange und Violett, alles 1,6-mal so schnell, das letzte Wort ist „ONE LEFT“.

| Wort | Bild |
| --- | --- |
| NOISE | Bildrauschen, darin blitzt die Form auf den Kicks für Bruchteile auf |
| SIGNAL | Flug durch eine Punktwolke, die sich auf den Kicks kurz zum Gitter ordnet |
| HIDDEN | Bergketten aus Linien; bei jedem Lichtblitz sieht man die riesige Form dahinter |
| WATCHING | überall öffnen sich Augen mit gemusterter Iris, sie folgen einem Punkt und blinzeln im Takt |
| LEARNING | ein neuronales Netz wächst, Lichtimpulse laufen durch die Verbindungen |
| MIRROR | Atempause: eine Kugel aus flüssigem Chrom, auf ihrer Oberfläche drückt sich die Form durch |
| AWAKE | Lichtblitz, die Farbe bricht herein; Zoom hinaus auf eine riesige Netz-Kugel |
| CONSUME | die Welt zerfällt in Farbblöcke und wird in einen immer schnelleren Tunnel gesogen |
| EVERYTHING | ein Kaleidoskop-Fraktal füllt das ganze Bild |
| – | Stille; ein warmer Lichtpunkt bleibt, das Netz umkreist ihn, ohne ihn zu berühren |

Erst schwarz-weiß, ab AWAKE volle Farbe; Bildstörungen und Farbsäume wachsen
mit der Macht der KI. Jedes Bild ist eine reine Funktion der Zeit.

## LATENT 👁️

`latent.html` (von der Taskliste verlinkt, auch als Video im Release „videos“) ist
eine Shader-Demo (WebGL2) im Geist von SINGULARITY: Eine KI verbirgt sich
erst im Rauschen, wird immer deutlicher sichtbar und vereinnahmt am Ende fast
alles. LATENT, AWAKE und STATIC teilen dieselben zehn Szenen
(`js/latent-engine.js`), haben aber je einen eigenen instrumentalen Song
(erzeugt mit Lyria 3.5, Prompt `tools/audio/prompts/latent.txt`), einen eigenen
Ablauf, eigene Farben und ein eigenes letztes Wort.

Hier: die ruhige Fassung (Variante 2) mit langer Atempause. Die verborgene Form ist ein Gesicht, die Farben sind Bernstein, Cyan und Violett, das letzte Wort ist „ALMOST“.

| Wort | Bild |
| --- | --- |
| NOISE | Bildrauschen, darin blitzt die Form auf den Kicks für Bruchteile auf |
| SIGNAL | Flug durch eine Punktwolke, die sich auf den Kicks kurz zum Gitter ordnet |
| HIDDEN | Bergketten aus Linien; bei jedem Lichtblitz sieht man die riesige Form dahinter |
| WATCHING | überall öffnen sich Augen mit gemusterter Iris, sie folgen einem Punkt und blinzeln im Takt |
| LEARNING | ein neuronales Netz wächst, Lichtimpulse laufen durch die Verbindungen |
| MIRROR | Atempause: eine Kugel aus flüssigem Chrom, auf ihrer Oberfläche drückt sich die Form durch |
| AWAKE | Lichtblitz, die Farbe bricht herein; Zoom hinaus auf eine riesige Netz-Kugel |
| CONSUME | die Welt zerfällt in Farbblöcke und wird in einen immer schnelleren Tunnel gesogen |
| EVERYTHING | ein Kaleidoskop-Fraktal füllt das ganze Bild |
| – | Stille; ein warmer Lichtpunkt bleibt, das Netz umkreist ihn, ohne ihn zu berühren |

Erst schwarz-weiß, ab AWAKE volle Farbe; Bildstörungen und Farbsäume wachsen
mit der Macht der KI. Jedes Bild ist eine reine Funktion der Zeit.

## FISCHFABRIK 🐟

`fischfabrik.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist die zweite Amiga-Demo der erfundenen Band The Miaus, knapp
3 Minuten lang: Die Katzenbande bricht nachts in die Fischfabrik ein. Wie bei
ANKER in echten 320×180 Pixeln, nur mit Farben aus der 4096er-Palette (12 Bit)
und eigener Bitmap-Schrift. Die Katzen sind groß und eindeutig Katzen: spitze
Ohren, Schnurrhaare, Gaunermaske, Ringelpulli, Schwanz und Fisch im Maul. Der
Bandname „THE MIAUS“ erscheint im Titel, beim Einbruch, im Scroller, als
Graffiti, im Finale und im Abspann.

Die Musik (`audio/fischfabrik.mp3`) ist „Break the Lock“, erzeugt mit Lyria 3.5
(Prompt: `tools/audio/prompts/fischfabrik.txt`), im Stil von „Cut the Rope“ mit
schleichendem Krimi-Intro. Analyse und Liedzeilen stehen in `js/fischfabrik-musik.js`.

Die Szenen (`js/fischfabrik.js`):

1. **Titel** – Stadt bei Nacht, gerasterte Suchscheinwerfer, leuchtende Katzenaugen, Chrom-Logo
2. **Einbruch** – die Band setzt ein: großes Katzengesicht mit Gaunermaske, „MIAU!“, es zwinkert
3. **Über die Dächer** – die Bande schleicht über die Dächer zur Fischfabrik mit Zaun und Vorhängeschloss
4. **Alarm** – „Break the lock!“: der Boss springt zum Tor, das Schloss zerspringt, Sirenen;
   dann Flucht mit Fischen über die Dächer, die Katzen springen über die Lücken
5. **Demo-Screen** – Schachbrett, Copper-Balken, Katzenköpfe als Bobs, Sinus-Scroller
6. **Fabrikhalle** – Fließband voller Fische, eine Katze fährt mit, der Wachhund schläft
7. **Wachhund** – „WUFF!“: der Hund wacht auf und jagt die Bande, am Ende tanzen
   die Katzen auf den Dächern
8. **Vollmond** – stille Nacht, Katzen-Silhouetten vor dem Mond, „THE MIAUS“ als Graffiti
9. **Tor auf** – „Open the gates!“: das große Fabriktor öffnet sich, goldenes Licht
10. **Fischregen** – Fische regnen über der Stadt, Feuerwerk auf jeder Kick, die Bande tanzt
11. **Abspann** – satte Katzen schlafen neben Gräten, Guru Meditation „TOO MUCH FISH“

## ANKER 🏴‍☠️

`anker.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine knapp 3 Minuten lange Demo im Stil des Amiga: Katzen als
Piraten auf großer Fahrt. Gezeichnet wird in echten 320×180 Pixeln, nur mit
Farben aus der 4096er-Palette des Amiga (12 Bit), mit eigener 5×7-Bitmap-Schrift;
jedes Pixel wird scharf auf 4×4 vergrößert, dazu feine Bildröhren-Zeilen. Das
Schiff schaukelt, indem seine Spalten gegeneinander verschoben werden – so
bleibt jedes Pixel scharf.

Die Musik (`audio/anker.mp3`) ist „Cut the Rope“ der erfundenen Band The Miaus,
erzeugt von Googles Musik-KI **Lyria 3.5**: schneller Skacore mit Bläsersatz
und rauer Frauenstimme, der Text ist von Claude. Die Analyse (Schläge, Kicks,
Melodie) steckt in `js/anker-musik.js`; die Zeiten der Liedzeilen hat ein
Gemini-Modell beim Anhören bestimmt. Die Zeilen erscheinen unten wie Untertitel.

Die Szenen (`js/anker.js`):

1. **Titel** – Sternenfeld, Copper-Balken, wehende Piratenflagge, Chrom-Logo
2. **Hafen** – Nacht, Leuchtturm mit gerastertem Lichtkegel, der Wärter schläft
3. **Leinen los** – „Cut the Rope!“: der Kapitän kappt das Tau, die Segel gehen auf
4. **Bläser** – klassischer Demo-Screen: Schachbrett-Meer, Katzen-Bobs mit
   Trompete, Saxophon und Posaune, Sinus-Scroller mit Grüßen
5. **Abendrot** – hohe Wellen, Möwen, Fische springen zu den Melodietönen
6. **Sturm** – Regen, Blitze auf jeder Kick, die ersten Fangarme
7. **Krake** – der Krake taucht auf, die Kanonen feuern im Takt
8. **Flaute** – stille Nacht, Mondspiegelung, eine Katze mit Laterne im Ausguck
9. **Segel hoch** – „Raise the sails!“, Copper-Balken steigen, es dämmert
10. **Sonnenaufgang** – Retro-Sonne, Feuerwerk, Goldmünzen, die Crew tanzt
11. **Schatzinsel** – Ankunft, Abspann, „THE END“ und eine Guru Meditation

## ORBIT 🪐

`orbit.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine knapp 3 Minuten lange, bewusst minimalistische Demo:
feine weiße Linien im Schwarz, erst im Finale eine einzige Akzentfarbe
(Bernstein). Die Musik (`audio/orbit.mp3`) von Googles Musik-KI **Lyria 3.5**
beginnt als stille, filmische Weltraum-Stimmung mit Orgel und leisem Ticken
und kippt nach gut einer Minute in euphorischen Hardstyle mit 150 BPM,
Punk-Gitarren und schnellen Drums – am Ende bleibt die Orgel allein. Die
Analyse steckt in `js/orbit-musik.js`.

Die Szenen (`js/orbit.js`):

1. **Orbit** – ein Lichtpunkt und eine Umlaufbahn; jeder Schlag schiebt den
   Begleiter einen Schritt weiter wie einen Sekundenzeiger
2. **Gravitation** – ein feines Gitter krümmt sich um eine wachsende Masse
3. **Horizont** – ein Schwarzes Loch als Linienzeichnung; vor dem Drop wird
   es in der Stille schwarz
4. **Fraktal** – die Konturen der Mandelbrot-Menge, dann ein endloser Zoom in
   ein Sierpinski-Dreieck
5. **Umlaufbahnen** – im Break kommen Bahnen dazu, die Planeten kreisen nach Kepler
6. **Tesserakt** – ein 4D-Würfel als Drahtmodell, der sich immer schneller dreht
7. **Julia** – Konturlinien einer Julia-Menge in Silber und Bernstein
8. **Orbit** – zurück zum einzelnen Lichtpunkt

Texte wie bei SINGULARITY: wenige englische Wörter, klein, weiß, weit
gesperrt, mit langsamer Blende (ORBIT, GRAVITY, EVENT HORIZON, TIME,
ESCAPE VELOCITY, RECURSION, DRIFT, DIMENSION, RETURN).

## FRAKTALSTURM 🌀

`fraktalsturm.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine 3 Minuten lange Demo, in der jede Szene ein animiertes
Fraktal ist. Die Musik (`audio/fraktalsturm.mp3`) ist euphorischer Hardstyle
mit 150 BPM von Googles Musik-KI **Lyria 3.5** – tonale Hardstyle-Kicks mit
Reverse-Bass, Supersaw-Leads und leichtem Hardcore-Punk-Einschlag:
verzerrte Power-Chord-Gitarren und schnelle Punk-Drums, kein Dubstep. Die
Analyse in `js/fraktalsturm-musik.js` liefert Schläge, Kicks, acht
Abschnitte, Lautstärke, Spektrum und alle Melodietöne.

Die Szenen (`js/fraktalsturm.js`):

1. **Mandelbrot-Tauchfahrt** – ein Zoom tief ins Seepferdchental
2. **Julia-Menge** – wandert am Rand der Hauptkardioide; jeder Melodieton
   schiebt sie ein Stück weiter
3. **Mandelbulb** – das 3D-Fraktal ändert bei jeder Kick seine Potenz und pumpt
4. **Kreispackung** – eine apollonische Kreispackung, die langsam atmet
5. **Sierpinski-Faltung** – ein 3D-Sierpinski-Fraktal, das sich bei jeder
   Kick neu faltet
6. **Burning Ship** – taktweise im Kopierer-Look wie ein Punk-Fanzine
   (Rasterpunkte, Tonerflecken, rote Druckfarbe)
7. **Newton-Fraktal** – fünf kreisende Wurzeln mit Kaleidoskop auf der Kick
8. **Auftauchen** – zurück aus der Tiefe der Mandelbrot-Menge, das Logo erscheint

Das Logo ist im Erpresserbrief-Stil gesetzt; anderen Text gibt es nicht.
Helle Blitze nur beim Einsetzen der Drops. Ein Warnhinweis steht vor dem Start.

## KERNSCHMELZE ☢️

`kernschmelze.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine 3 Minuten lange Industrial-Hardcore-Demo in Schwarz,
Glutrot und Acid-Grün. Die Musik (`audio/kernschmelze.mp3`) ist extrem harter
Hardcore mit 172 BPM von Googles Musik-KI **Lyria 3.5** – verzerrte
Gabber-Kicks, Screeches und eine hymnische Leadmelodie. Die Analyse in
`js/kernschmelze-musik.js` liefert Schläge, Kicks, neun Abschnitte,
Lautstärke, Spektrum und alle Melodietöne.

Die Szenen (`js/kernschmelze.js`):

1. **Reaktorkern** – ein Metallkern mit glühenden Rissen in drei rotierenden
   Haltringen; im **Aufbau** überhitzt er, die Ringe rasen
2. **Stampfwerk** – ein Feld aus Kolben, die mit dem Spektrum und jeder Kick
   hochschießen; die Kamera fliegt flach darüber
3. **Zahnräder** – springen bei jedem Schlag eine Raste weiter, mit Funken
4. **Hochspannung** – zu jedem Melodieton schlägt ein Blitz aus dem Kern
5. **Fraktal-Schmiede** – ein glühender Menger-Schwamm, der bei jeder Kick in
   seine 27 Würfel auseinanderfliegt
6. **Schaltkreis** – eine Platine, durch deren Leiterbahnen Strompulse rasen,
   mit starken Bildstörungen
7. **Kernschmelze** – Strahlen, Schockwellen zu jeder Kick, Kaleidoskop
8. **Abkühlen** – der Kern kühlt ab, das Logo erscheint

Text gibt es nur als Logo (mit Farbversatz und verrutschten Zeilen). Helle
Blitze nur beim Einsetzen der Drops; die Farbumkehr im Finale kommt höchstens
alle zwei Takte. Ein Warnhinweis steht vor dem Start.

## SYNÄSTHESIE 🌈

`synaesthesie.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine gut zwei Minuten lange psychedelische WebGL-Demo im Stil
der Plakate aus den späten 60ern – Musik, die man sieht. Die Musik
(`audio/synaesthesie.mp3`) ist rauer, fröhlicher Hardstyle von Googles
Musik-KI **Lyria 3.5**; die Analyse in `js/synaesthesie-musik.js` liefert
Schläge, Kicks, Abschnitte, Lautstärke, Spektrum und alle Melodietöne.

Die Szenen (`js/synaesthesie.js`), alles neue Formen:

1. **Flüssige Farben** – schillernde Farbschlieren wie Öl auf Wasser; jeder
   Melodieton wirft einen Farbtropfen, der Ringe zieht
2. **Gyroid** – ein durchscheinendes, schillerndes Gitter aus einer
   mathematischen Minimalfläche, das sich ständig verbiegt
3. **Superformen** – drei 3D-Wesen aus der Superformel (Gielis), neue Gestalt
   in jedem Takt; bei jedem Kick quetschen sie sich zusammen
4. **Endlos-Spirale** – ein Mandala, das sich als Spirale unendlich in sich
   selbst hineinzoomt (Droste-Effekt), mit Op-Art-Mustern
5. **Wachsende Muster** – Turing-Muster wachsen von der Mitte aus
6. **Fraktal-Kathedrale** – eine Mandelbox mit Regenbogenfarben, Farbschatten
   und Kaleidoskop bei jedem Kick
7. **Ausklang** – zurück in flüssige Farben, das Logo erscheint

Als Text gibt es nur das Logo (wackelnde Regenbogen-Buchstaben). Weiße Blitze
nur beim Einsetzen der Drops, Farbwechsel sind fließend; der Startbildschirm
warnt vor schnellen Farb- und Lichtwechseln.

## LICHTJAHRE 🌅

`lichtjahre.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine gut drei Minuten lange WebGL-Demo – eine Reise von der
Nacht in den Sonnenaufgang, ganz ohne Tunnel. Die Musik
(`audio/lichtjahre.mp3`) ist ein emotionaler Hardstyle-Track von Googles
Musik-KI **Lyria 3.5** mit Klavier-Intro, zwei Drops und langem Breakdown; nachträglich etwas
wärmer abgemischt (weniger Härte in den Höhen, natürlicher Hall), damit er
weniger synthetisch klingt.

Wie bei OVERDRIVE wurde der Track einmal analysiert (Python/librosa); in
`js/lichtjahre-musik.js` stecken Schläge, Kicks, Abschnitte, Lautstärke,
Spektrum und zusätzlich **jeder Melodieton** (Zeit, Tonklasse, Stärke).

Die Szenen (`js/lichtjahre.js`) sind echte 3D-Landschaften im Shader:

1. **Nacht am Meer** – spiegelndes Wasser, Sterne, ein Licht am Horizont;
   zu jedem Melodieton steigt eine Laterne aus dem Wasser
2. **Aufsteigen** – die Kamera steigt mit hunderten Laternen bis in die Wolken
3. **Über den Wolken** – ziehendes Wolkenmeer im Abendrot mit treibendem
   Dunst, Lichtsäulen aus dem Himmel pulsieren bei jedem Kick
4. **Polarlicht** – Bergsee mit Polarlicht, das zur Melodie aufleuchtet,
   Glühwürmchen auf jeden Ton
5. **Die Sonne kommt** – das Polarlicht verblasst, Sonnenstrahlen über den Bergen
6. **Feuervogel** – goldener Himmel; ein Vogel aus 900 Lichtpunkten fliegt
   kurz durchs Bild (ein Flügelschlag je zwei Schläge, Funken aus den
   Flügelspitzen auf jeden Melodieton) und steigt dann nach oben weg –
   danach regnen Lichtfunken zur Melodie
7. **Ausklang** – Sonnenuntergang über dem Wolkenmeer, das Logo erscheint

Als Text gibt es nur das Logo am Anfang und am Ende. Weiße Blitze nur beim
Einsetzen der Drops und höchstens alle zwei Takte; der Startbildschirm warnt
vor Lichtwechseln und lauten Bässen.

## OVERDRIVE 🔊

`overdrive.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine möglichst effekthascherische Hardstyle-Demo, gut zwei
Minuten lang. Die Musik (`audio/overdrive.mp3`) ist ein Hardstyle-Track mit
gut 150 BPM von Googles Musik-KI **Lyria 3.5**: Intro, Aufbau, Drop 1, Break,
Aufbau 2, Drop 2, Outro.

Damit die Grafik genau im Takt bleibt, wurde der Track einmal mit Python
(librosa) analysiert; das Ergebnis steckt in `js/overdrive-musik.js`: alle
Schläge, jede Bass-Kick mit Stärke, die Abschnitte, die Lautstärke und ein
Spektrum mit 16 Bändern (je 20 Werte pro Sekunde).

Die Grafik (`js/overdrive.js`) sind zwei WebGL2-Shader, eine Szene pro
Abschnitt (Warp-Streifen, Waben-Kaleidoskop, Neon-Tunnel, Aurora, Wirbel,
Kaleidoskop-Tunnel mit Laserfächer) und Effekte auf jede Kick: Farbsäume,
Glitch-Streifen, Wackeln, Zoom, Scanlines; im Drop dazu das echte Spektrum.
Als Text gibt es nur das Logo am Anfang und am Ende. Weiße Blitze höchstens
alle zwei Takte, und der Startbildschirm warnt vor schnellen Lichtwechseln
und lauten Bässen.

## Herpes – einfach erklärt 🦠

`herpes.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist ein sachliches Erklärvideo (gut 1½ Minuten) für die 8. Klasse
Realschule – eine Präsentation Biologie von Helena Schwarz – in zehn Kapiteln:

1. **Was ist Herpes?** – eine sehr häufige Virusinfektion, typisch sind
   juckende Bläschen an der Lippe
2. **Der Erreger** – das Herpes-simplex-Virus; die meisten Erwachsenen tragen
   es in sich
3. **Aufbau des Virus** – winzig (etwa 0,0002 mm); innen das Erbgut (DNA),
   darum eine Eiweißkapsel mit 20 Flächen, außen eine Hülle mit Stacheln; mit
   den Stacheln dockt es an Zellen an und lässt die Zelle neue Viren bauen
4. **Ansteckung** – Küssen, gemeinsame Gläser, Lippenpflegestifte; am
   ansteckendsten ist die Flüssigkeit in den Bläschen
5. **Im Körper** – das Virus wandert (als roter Punkt) den Nerv entlang in
   einen Nervenknoten und ruht dort lebenslang
6. **Ausbruch** – Stress, Fieber oder Sonne wecken es, es wandert zurück zur
   Lippe; Heilung in etwa 1 bis 2 Wochen
7. **Gefahr für Babys** – das Abwehrsystem ist noch schwach, eine Ansteckung
   kann lebensbedrohlich sein, im schlimmsten Fall tödlich
8. **Was hilft?** – Creme aus der Apotheke, nicht berühren, Hände waschen,
   nichts teilen, keine Babys küssen
9. **Genitalherpes** – meist Typ 2, Übertragung beim Sex, Kondome verringern
   das Risiko, bei Beschwerden zur Ärztin oder zum Arzt
10. **Das Wichtigste** – drei einzelne Sätze mit Pausen: häufig; nicht
    heilbar, aber gut behandelbar; kein Grund, sich zu schämen

Die Bilder sind Schulbuch-Illustrationen einer Bild-KI (Gemini, `img/herpes/`);
Beschriftungen, Zeigelinien, der wandernde Virus-Punkt, Symbole, Kapitelmarken
und Untertitel kommen per Code (`js/herpes.js`) und erscheinen genau dann,
wenn das Wort gesprochen wird. Sprecher: Gemini-Stimme „Puck“ in sachlichem
Erklärstil (`audio/herpes-sprecher.mp3`); dazu leise Hintergrundmusik
(`js/herpes-musik.js`), die unter der Stimme deutlich leiser wird.

## Der Jäger und seine Beute 🥒

`jaeger.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist ein gut 20 Sekunden kurzer Film als Tierdoku-Parodie: Der
„Löwe der Vorstadt“ – eine dicke Tigerkatze – pirscht sich seit drei Stunden
durchs Wohnzimmer an seine Beute heran. Die Gurke bewegt sich, die Katze
springt panisch zurück, sucht Schutz hinter einer viel zu kleinen Socke …
und wartet auf den Tod.

- **Bilder:** sechs Einstellungen, gemalt von einer Bild-KI (Gemini,
  `img/jaeger/`); die erste Katze dient als Vorlage für alle weiteren, damit sie
  gleich aussieht. Bewegt werden die Bilder per Code (`js/jaeger.js`):
  langsame Kamerafahrten wie im Naturfilm, Handkamera-Wippen beim Kriechen,
  eine kippelnde Gurke, Kamerastoß und Blitz beim Sprung, Zittern vor Angst,
  Kinobalken, Bauchbinde „Felis catus suburbanus“ und einzeilige Untertitel.
- **Stimme:** eine KI-Stimme (Gemini „Charon“) als ruhiger Tierfilm-Erzähler,
  vorab erzeugt als `audio/jaeger-sprecher.mp3`.
- **Musik und Geräusche** (`js/jaeger-musik.js`, eigene Komposition, live per
  Web Audio): getragene Streicher in d-Moll, Tremolo-Spannung beim
  Anschleichen, Stille vor der Gurke, Pauke und kreischende Geigen beim
  Sprung, ein feierliches Horn zur „neuen Strategie“; unter der Stimme wird die
  Musik leiser.

## MIAU.AI 🤖

`miauai.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist eine knapp zweieinhalbminütige Demo über eine KI, die lernt,
Katzen zu zeichnen – und dabei durch 35 Jahre Grafikgeschichte reist:

1. **Boot 1989** – Startbildschirm, die ersten Versuche haben zu viele Beine
   und verrutschte Augen, Copper-Bars und Sinus-Scroller
2. **Training** – ein neuronales Netz als Amiga-Vektorgrafik, Signale im Takt,
   eine Wand aus Pixelkatzen als Trainingsdaten, eine fallende Fehlerkurve;
   die gezeichnete Katze wird mit jeder Epoche besser
3. **Entrauschen** – wie bei Bild-KIs wird aus Rauschen Schritt für Schritt
   eine Katze, in drei Epochen: 40×25 mit 16 Farben, 80×50 mit 4096 Farben,
   320×200 in Echtfarbe
4. **Latenter Raum** (WebGL2) – eine leuchtende Punktwolke, jeder Haufen eine
   Katzenart; beim Durchfliegen wandelt sich die Katze im Fenster
5. **Upscaling** – die Pixelkatze wird zur Voxel-Katze und dann zur glatten,
   neonbeleuchteten 3D-Katze (Raymarching) auf einem Synthwave-Boden
6. **Finale** – alte Pixelkatze und neue 3D-Katze nebeneinander, und die KI
   schreibt: „Ich habe gelernt, Katzen zu zeichnen. Ihr habt mir gezeigt, warum.“

Die Musik (`js/miauai-musik.js`, eigene Komposition) lernt mit: erst
Computer-Piepser, dann ein 4-Kanal-Tracker-Modul mit 8-Bit-Körnung, später
moderne Flächen, ein Drop mit Supersaw und Sidechain und das Miau-Motiv als
Synthwave-Hymne – ganz am Ende erklingt es noch einmal als Piepser.

## Zeichentrick-Werkzeugkasten `js/toon/` 🎞️

`js/toon/toon.js` ist ein wiederverwendbarer Werkzeugkasten für Zeichentrick
und Comic im Browser:

- **Zeitleiste** (`Toon.track`): Keyframes mit Easing, für Zahlen und Listen
- **Kamera** (`Toon.camera`): Zoom, Drehung, Parallax-Ebenen mit eigener Tiefe
- **Gelenk-Gerüst** (`Toon.figure`, `Toon.ik`): Figuren aus Knochen mit Posen,
  Zwei-Knochen-IK (Hand oder Fuß an einen Zielpunkt); fertig sind
  `Toon.human` (Erwachsene, Kinder, Mantel, Hut) und `Toon.cat`, dazu
  Lauf-Zyklen (`Toon.walk`, `Toon.catWalk`) und `Toon.catSit`
- **Cel-Zeichnung** (`Toon.shaded`): flache Farbe, harter Schatten auf der
  lichtabgewandten Seite, Tuschekontur
- **Filter** (`Toon.filters`): Farbverlauf-Palette, Posterisierung,
  Tuschekanten, **Comic-Tusche** (Schwarz, Kreuz- und Einzelschraffur,
  Rasterpunkte, Papier, eine Akzentfarbe bleibt), Filmkorn, Vignette, Lichtfarbe
- **Comic-Text**: Sprech- und Denkblasen, Erzählkästen, Lautwörter

## Morgenlicht 🏮

`morgenlicht.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist ein gut zweiminütiger Zeichentrickfilm im Stil des animierten
Dokumentarfilms: dicke Konturen, flache Farben, harte Schatten,
Cutout-Figuren, Parallax-Kamera und eine stark gefärbte Palette (Nachtblau,
Orange, Gelb), dazu Filmkorn und Untertitel. Ein Mann kann nachts nicht
schlafen, geht durch die leere Stadt ans Meer und sitzt allein auf dem Steg,
während Laternen über dem Wasser aufsteigen. Am Strand trifft er einen Jungen
mit einer Laterne – sich selbst als Kind. Gemeinsam lassen sie die Laterne
fliegen, und der Morgen bricht an: „Manche Nächte sind lang. Aber der Morgen
kommt immer.“ Musik (`js/morgenlicht-musik.js`): Klavier und Flächen in
a-Moll, ein leiser Puls durch die Stadt, Meeresrauschen; zum Sonnenaufgang
ein aufsteigendes C-Dur mit sanftem Beat.

## Die Katze im Regen 🕵️

`regenkatze.html` (von der Taskliste verlinkt, auch als Video im Release
„videos“) ist ein animierter Comic-Roman im Noir-Stil auf sechs Seiten. Jede
Seite wird in Grautönen gezeichnet und Panel für Panel durch den Comic-Filter
geschickt; Rot bleibt als einzige Farbe (Kette, Neonschrift, Schleife).
Die Panels erscheinen nacheinander wie beim Lesen, die Kamera gleitet zum
neuesten Panel, Seiten wechseln mit einem Wisch. Eine Detektivin ermittelt
nachts im Regen beim Juwelier, findet Pfotenspuren, befragt einen
Verdächtigen, jagt einen Schatten über die Dächer – und findet auf dem
Dachboden eine Katzenmutter, die für ihre Jungen glänzende Dinge sammelt.
Der Juwelier bekommt seine Kette zurück, und die Katzen dürfen bleiben.
Musik (`js/regenkatze-musik.js`): Noir-Jazz im Swing – Kontrabass,
Besen und Ride-Becken, Klavier, gestopfte Trompete; bei der Verfolgung
doppelt so schnell, im Epilog in D-Dur.

## Drachenfeuer 🐉

`drachen.html` (von der Taskliste verlinkt, auch als Video im Release „videos“)
ist eine gut zweieinhalbminütige **Fantasy-Demo im Amiga-Stil** (320×200),
inspiriert von der Fantasy-Malerei der 70er/80er: dramatisches Gegenlicht,
dunkle Silhouetten vor glühenden Himmeln, heroische Posen, wehende Umhänge.
Alle Figuren sind eigene Entwürfe und familientauglich gekleidet.

Geschichte: Der Zauberer Merowin sieht in seiner Kristallkugel, wie ein
verfluchter Drache auf seinem Goldschatz erwacht und feuerspeiend über das Tal
fliegt. Thorgar der Barbar und Sira die Kriegerin stellen sich ihm, Merowin
schließt sich an. Auf dem Gipfel des Drachenbergs: Feuer gegen Schild,
Blitzzauber, Axtsprung, Sira springt auf den Rücken des Drachen – bis Merowin
mit einem Bannkreis aus Runen den Fluch bricht. Die Augen des Drachen werden
golden, er wird zum Freund, und alle fliegen auf ihm über den Mond in den
Morgen. Ein Erzähler begleitet die Szenen wie in alten Fantasy-Spielen.

Technik (`js/drachen.js`): Die Figuren haben ein Gelenk-Gerüst für Posen
(stehen, marschieren, Waffe heben, springen, Schild hochreißen) und bekommen
eine Gegenlicht-Kante; der Drache hat Fledermausflügel mit Fingerknochen,
Hals, Kiefer und Augen, die von Rot zu Gold wechseln. Jedes Bild wird auf
12-Bit-Amiga-Farben mit Bayer-Dithering reduziert.

Musik (`js/drachen-musik.js`): eigene Komposition, episch wie alte
Amiga-Spielmusik – Chor auf „Aah“ (Formant-Synthese), Blechbläser, Streicher,
Pauken und Harfe; ein Heldenthema in d-Moll, das im Finale in D-Dur erklingt.

## Regenbogen-Roadtrip 🌈

`roadtrip.html` (von der Taskliste verlinkt, auch als Video im Release „videos“)
ist eine gut dreiminütige Katzen-Demo im **Retro-Amiga-Stil** (320×200, große
Pixel). Nebelbart, ein grauer Wolkenkater, saugt der Regenbogenstadt und der
Regenbogenkatze alle Farben aus. Mit der Glückskatze und Käpt'n Schnurrbart
im klapprigen Campingbus „Die Schnurre“ geht es auf einen Roadtrip:

1. **Prolog** – bunte Stadt mit Copper-Bars, dann der Farbraub (alles wird grau)
2. **Aufbruch** – Pixel-Landkarte mit gestrichelter Route, der Bus hustet und knallt los, Chrom-Logo
3. **Wüstenstraße** – Rennspiel-Straße mit Synth-Sonne; die Rettung des Kaktus-Igels bringt Rot und Orange zurück
4. **Sonnenblumenmeer** – Parallax-Scrolling und Sinus-Bienen; Panne, die Glücksmünze repariert den Bus: Gelb und Grün
5. **Fähre** – Amiga-Wasser mit Spiegelung, ein springender Delfin-Fisch bringt Blau; am Horizont wächst die Wolke
6. **Sturm** – Gewitter mit Blitzen und Bildwackeln; die Wendung: Nebelbart ist nur einsam. Die Regenbogenkatze teilt, ein Pfotenschlag, Violett erscheint als Polarlicht
7. **Regenbogenbrücke** – der Bus fährt über den Regenbogen, die Stadt wird wieder bunt, Vektor-Bobs, Nebelbart mit buntem Hut
8. **Abspann** – Sternenfeld, Copper-Bars, Grüße im Sinus-Scroller

Dialoge erscheinen wie in alten Amiga-Adventures mit Porträt und
Schreibmaschinen-Text; eine Farbleiste unten rechts zeigt, welche Farben
schon zurück sind. Musik (`js/roadtrip-musik.js`): eigene Komposition wie ein
Tracker-Modul mit vier „Paula“-Kanälen (hart links/rechts, leicht 8-bittig,
Tracker-Arpeggios). Das Motiv der Regenbogenkatze klingt nach dem Farbraub nur
noch auf einem Ton; mit jeder Farbe kommt ein Instrument dazu.

## Miau-Rave 🪩

`rave.html` (von der Taskliste verlinkt, auch als Video im Release „videos“)
ist eine knapp dreiminütige Katzen-Demo im **Mischstil aus handgezeichnet und
Amiga**: Leo (mit Entdeckerhut), Kiki (Neon-Stirnband), Bruno (Rucksack) und
Mini (Kätzchen mit Ohrenschützern) fahren im Bus zur Rave-Party, bauen ihr
Zelt auf (es klappt zweimal über Bruno zusammen), vereinbaren den Mond-Ballon
als Treffpunkt, feiern vor der DJ-Katze, verlieren Mini in der Menge – und
finden sich am Ballon mit dem Gruppen-Ruf „Mi-a-u!“ wieder. Danach kommen
Finale mit Feuerwerk und ein Sonnenaufgang mit schlafenden Katzen. Für Kinder
und Erwachsene; die Botschaft: immer einen Treffpunkt ausmachen.

Grafik (`js/rave.js`, `css/rave.css` auf Basis von `css/demo.css`):
handgezeichnete Figuren mit wackelnder Tusche-Linie in 640×400, dazu
Copper-Bars, Chrom-Logo, Sinus-Scroller, Sternenfeld, Plasma auf der LED-Wand,
Schachbrett-Tanzboden, Laser und Pixel-Feuerwerk. Jedes Bild wird am Ende auf
6 Stufen je Farbkanal reduziert, mit 4×4-Bayer-Dithering wie auf dem Amiga.

Musik (`js/rave-musik.js`): eigene Komposition, Happy Rave mit 140 BPM –
Chip-Arpeggios im Bus, gezupfte Gitarre und Grillen am Zelt, Rave-Piano,
Offbeat-Bass mit Sidechain-Pumpen, Supersaw und Lead mit Echo auf der Party,
nur Spieluhr und Herzschlag beim Verlieren, Rückung nach D-Dur im Finale und
ein Spieluhr-Schlaflied am Morgen; die Katzen sprechen per Formant-Synthese.

## Katzen-Habanera 🎤

`habanera.html` (von der Taskliste verlinkt, auch als Video im Release „videos“)
ist ein knapp einminütiger
**gezeichneter Comic**: Eine Diva mit Schleife und ein Kater mit Kappe singen
nachts auf dem Dach die Habanera aus Bizets „Carmen“ (1875, gemeinfrei) – als
Pop-Rock-Rap. Ablauf: Vorspiel → Strophe (erst sie, dann er) → Katzen-Rap →
Aufbau → Rock-Refrain zu zweit → Miau-Battle → großer Refrain → ein Nachbar
ruft „RUHE!!!“ und wirft einen Stiefel.

Zeichenstil (`js/habanera.js`, `css/habanera.css`): kein Pixel-Look, sondern
Tusche und Aquarell auf Papier in 1280×800. Jede Form besteht aus wenigen
Stützpunkten, die sieben Mal pro Sekunde neu verwackelt und als weiche Kurve
doppelt nachgezogen werden („Line Boil“ wie im handgezeichneten Trickfilm).
Die Flächen laufen leicht über die Linie und haben einen dunkleren Rand;
darüber liegt eine Papierstruktur. Dazu Sprechblasen, in denen die gerade
gesungene Silbe aufleuchtet, Zackenblasen für den Rap, Erzählkästen,
Schlagwörter, Noten, Kamerafahrten und harte Schnitte wie zwischen
Comic-Panels. Münder, Gesten und Blasen lesen dieselben Song-Daten wie die
Musik.

Musik (`js/habanera-musik.js`): Bass und Gitarren sind gezupfte Saiten
(Karplus-Strong), die Rock-Gitarre läuft durch eine Verzerrung, die
Katzenstimmen sind Formant-Synthese („mi-a-u“ mit Vibrato, angeschliffenen
Tönen und Atem); dazu Hall und leicht ungenaues Timing wie bei echten
Spielern. Alles entsteht live im Browser, ohne Aufnahmen.

## SINGULARITY ⚫

`singularity.html` (von der Taskliste verlinkt, auch als Video
im Release „videos“) ist eine gut zweiminütige
Shader-Demo (WebGL2) als eine einzige Eskalation. Die ersten 80 Sekunden sind
fast monochrom mit einer Akzentfarbe, die bei jedem harten Schnitt wechselt;
danach bricht die Farbe herein. Der Lichtpunkt vom Anfang kehrt in der
Atempause, am Tunnelende und vor der Explosion wieder.

| Wort | Bild | Farbe |
| --- | --- | --- |
| SINGULARITY | ein Lichtpunkt, Herzschlag | – |
| ORDER | Flug durch ein sauberes Stabgitter | – |
| DETERMINISTIC | Gitterstäbe biegen sich zur Bahn des Lorenz-Attraktors; acht Bahnen laufen exakt übereinander | Cyan |
| UNPREDICTABLE | die Bahnen fächern zu einem Knäuel auf, das Gitter dahinter zerfällt | Cyan |
| ENTROPY | Würfel lösen sich aus dem Gitter, kippen und treiben auseinander | Orange |
| BREAK | alles zerspringt in Splitter, harte Schnitte | Orange |
| SELF-SIMILAR | stetiger Zoom in eine Fraktal-Kathedrale aus Kugelformen, die im Kleinen aussieht wie im Großen | Blau |
| INFINITE | Flug durch die Kathedrale, die sich bei jedem Schnitt umbaut | Violett |
| EVENT HORIZON | Atempause, dann ein schwarzes Loch mit gebogenen Lichtstrahlen; seine Scheibe zieht sich zusammen … | Violett |
| – | … und wird zu einem flüssig morphenden, schillernden Objekt | Acid |
| FASTER … NOW | runder Tunnel in Acid-Farben: erst Kacheln, die sich in fließende Muster auflösen, bis zum Ende immer schneller | Acid |
| – | Schwarz und Stille, ein Herzschlag – dann erfasst eine Lichtwelle Galaxie und Universum | Weiß |

Am Ende steht Schwarz auf Weiß „SINGULARITY“ und ein „Nochmal“-Knopf.

Technik (`js/singularity.js`): Ein Chaos-Regler (0…1) aus der Musik steuert
Tempo, Kamerawackeln, Farbsäume, Bildstörungen und Schlieren; die
Filterbewegung des Basses verformt die Geometrie. Pro Bild drei Durchgänge:
Szene per Raymarching in eine Textur (Auflösung passt sich an, Partikel additiv
darüber), Feedback (das vorige Bild wird gezoomt und gedreht untergemischt),
Nachbearbeitung (Bloom, Farbsäume, Glitch, Körnung, Kinobalken). Die Partikel
des Attraktors haben drei Positionen (Gitterstab, gemeinsame Bahn, eigene
Bahn), zwischen denen überblendet wird. Szenenwechsel blenden weich über, indem das
alte Bild als Schliere ausklingt; hart bleibt nur der Schnitt auf BREAK.

Sound (`js/singularity-musik.js`): eigene Komposition, Tempo 80 → 224 BPM mit
gemeinsamer Zeittabelle für Musik und Grafik. Herzschlag und Glocke, präzise
Arpeggios, die ihre Ordnung verlieren, Drum-and-Bass mit Reese-Bass, Halftime
am Ereignishorizont, ein heller, treibender Morph-Teil in Dur, im Tunnel eine
Acid-Linie und ein Shepard-Ton (scheint endlos zu steigen), dann Stille, ein
Herzschlag und eine Explosion mit hartem Schlussschlag. Das Motiv aus vier
Tönen bleibt, nur die Terz wechselt von Moll nach Dur.

## Happy Birthday Andi! 🎂🎸

`andi.html` (von der Taskliste verlinkt) ist eine Geburtstags-Demo für Andi,
aufgebaut auf der Katzen-Demo – live oder als Video (Release „videos“: `andi.mp4`, mit Ton).
Die Andi-Katze ist schwarz mit verspiegelter Sonnenbrille, Partyhut und
Regenbogen-Schimmer:

1. Andi fliegt allein auf einer E-Gitarre durch den Weltraum
2. Regenbogenschweif, kleine und große Begleiter, höheres Tempo
3. Wollknäuel-Jagd – erst mit zwei, dann mit vier kleinen Katzen
4. Mega-Geburtstagsparty von The Miaus mit Andi an der Gitarre, Torte,
   Luftballons, Wimpeln, tanzenden Katzen, Longcats und Konfetti:
   „HAPPY BIRTHDAY ANDI!“

Die Musik (`js/andi-musik.js`) ist der Song der Katzen-Demo, neu arrangiert.

## Glühwürmchen ✨

`gluehwuermchen.html` (von der Taskliste verlinkt) ist eine kleine, ruhige
Mini-Demo: Glühwürmchen schweben über einer nächtlichen Wiese. Wo man tippt
oder zieht, sammeln sie sich und kreisen um den Finger; dazu erklingen leise
Glockentöne in einer pentatonischen Tonleiter (oben hoch, unten tief).

## HYPERFLUX ⚡

`neon.html` (von der Taskliste verlinkt, auch als Video im Release „videos“) ist
eine moderne Echtzeit-Demo mit
GPU-Shadern (WebGL2) statt Pixel-Art. Sechs Szenen folgen der Musik:

1. **System Boot** – Flug durch einen Daten-Tunnel aus Leiterbahnen
2. **Terraform** – 3D-Landschaft mit Neon-Gitter, Polarlicht und Sonne
3. **Deep Blue** – Ozean mit Spiegelungen, Sonnenglitzern und leuchtenden Kämmen
4. **Acid** – Kaleidoskop aus Ringen und verzerrtem Farbrauschen
5. **Morph** – flüssiges, schillerndes Objekt: Kugel → Torus → Würfel → Oktaeder
6. **Overdrive** – Ozean, Morph-Objekt und Acid-Himmel zusammen

Technik (`js/neon.js`): Raymarching in eine kleinere Textur, deren Auflösung
sich an die Geschwindigkeit des Geräts anpasst; ein zweiter Durchgang legt
Bloom, Farbsäume, Glitch beim Szenenwechsel, Vignette und Körnung darüber.
Ohne WebGL2 erscheint ein Hinweis. „Weniger Blitze“ schwächt die schnellen
Lichtwechsel ab (bei „reduzierte Bewegung“ im System automatisch aktiv).

Sound (`js/neon-musik.js`): eigener Track in e-Moll, 145 BPM – harter Kick,
rollender Bass, verzerrte Acid-Linie, Supersaw-Lead und -Stabs, Riser und
Einschläge; ein weicher Begrenzer am Ausgang hält die Spitzen unter 0,9.

## Werkzeuge für neue Demos 🧰

Der Ablauf für eine neue Musik-Demo steht kurz in `CLAUDE.md`. Die Bausteine:

- `tools/audio/lyria.py` – erzeugt ein Musikstück mit Googles Musik-KI Lyria
  aus einer Prompt-Datei (`--seed` für Varianten)
- `tools/audio/analyse.py` – `--profil` zeigt Lautstärkeverlauf, Tempo und
  Vorschläge für Abschnittsgrenzen; sonst schreibt es das fertige Musikmodul
  `js/<name>-musik.js` (Schläge, Kicks, Melodie, Spektrum, Abschnitte, Liedzeilen)
- `tools/audio/liedzeilen.py` – lässt zwei Gemini-Modelle den Song anhören und
  liefert Aufbau und Zeitpunkte der Liedzeilen (gemittelt)
- `js/lyria-track.js` – gemeinsame Auswertung und Wiedergabe aller Lyria-Tracks
- `js/demo-runner.js` – gemeinsamer Ablauf: Start mit/ohne Ton, Bildschleife,
  Vollbild, Anzeige des Teils und die Schnittstelle für Tests und Videos
- `tools/neu-demo.js` – legt Seite, Stil, Szenen-Gerüst, Karte, Video-Eintrag,
  Tests und README-Einträge einer neuen Demo an
- `tools/video/bilder.js` – Kontaktbogen: mehrere Zeitpunkte als ein PNG mit
  Abschnitt und Zustand (`--abschnitte` = je ein Bild pro Abschnitt)
- `tools/video/render.js … --parallel 4 --vorschau` – lokal schnell rendern
  (Ton und Teile gleichzeitig) und eine kleine Vorschau-Datei erzeugen;
  alle Videos sind als BT.709 markiert, damit die Farben auf iPad/Safari stimmen
- `tools/stempel.sh` – neuer Cache-Stempel in allen Seiten

## Videos 🎬

Die Videos liegen **nicht im Repo**, sondern im GitHub-Release
[„videos“](https://github.com/schwarzf/hello-claude/releases/tag/videos); die
Demo-Seiten verlinken direkt darauf. Erzeugt werden sie vom Workflow
„Demo-Videos“ (`.github/workflows/videos.yml`), der nur von Hand läuft
(Actions → Demo-Videos → Run workflow):

- `fehlende` (Standard): nur Videos, die im Release noch fehlen
- `alle`: alles neu
- eine Liste wie `habanera,neon`: genau diese Demos neu, z. B. nach einer Änderung

`tools/video/render.js` zeichnet jede Demo Bild für Bild (30 fps) in
headless Chromium, schickt die Pixel roh (verlustfrei) an ffmpeg, berechnet den
Ton offline und baut ein MP4 (1280×800, H.264 CRF 18, visuell verlustfrei).
Die langen Shader-Demos (HYPERFLUX, SINGULARITY) werden in mehreren Jobs
parallel gerendert (Feld `teile`) und dann ohne Neukodieren zusammengesetzt. Lokal:
`node tools/video/render.js habanera habanera.mp4`. Eine neue Demo bekommt
ein Video durch einen Eintrag in `tools/video/demos.js`.

## Starten

`index.html` direkt im Browser öffnen – fertig.

Für die vollständigen Tests empfiehlt sich ein lokaler Webserver:

```bash
python3 -m http.server 8000
# dann im Browser: http://localhost:8000/index.html
```

## Testen

`test.html` öffnen (z. B. http://localhost:8000/test.html). Die Seite führt aus:

- **Video-Test**: jede Demo mit festem Ablauf verlinkt ihr Video im Release „videos“
- **Unit-Tests** für die Logik in `js/taskstore.js` (mit In-Memory-Speicher)
- **Unit-Tests** für das Morphing in `js/morph.js` (Dreiecksnetz, Verzerrung, Überblendung)
- **Unit-Tests** für die Gesichtspunkte in `js/face.js` (Auswahl, Zuschnitt, Vorlage)
- **Unit-Tests** für das Katzenspiel in `js/spiel.js` (Laufen, Sprint, Physik, Treffer, Mäuse, Vögel, Leben, Bot spielt alle Level)
- **Unit-Tests** für die Musik in `js/musik.js` (Tonart, Songaufbau, Saitenklang, Offline-Aufnahme)
- **Unit-Tests** für den Demo-Sound in `js/demo-musik.js` (Tonart, Songaufbau, Bassanteil, Pegel)
- **Unit-Tests** für den Katzen-Demo-Sound in `js/katzendemo-musik.js` (Tonart, Band-Ereignisse, Bassanteil, Pegel)
- **Unit-Tests** für den Katzenfrieden-Sound in `js/frieden-musik.js` (Ablauf, Tempo-Steigerung, Zeittabelle, Bassanteil, Pegel)
- **Unit-Tests** für SYNÄSTHESIE (`js/synaesthesie-musik.js`): Tempo, Abschnitte, Kicks in den Drops, Melodietöne, Ton; der UI-Test prüft alle Szenen, Farbtropfen zur Melodie, Gestaltwechsel der Superformen, das Kaleidoskop auf der Kick, viele Farbtöne und dass außer dem Logo kein Text erscheint
- **Unit-Tests** für KERNSCHMELZE (`js/kernschmelze-musik.js`): Hardcore-Tempo, neun Abschnitte, Kicks auf fast jedem Schlag in den Drops, Melodietöne, Ton; der UI-Test prüft alle Szenen, den überhitzenden Kern, Blitze zur Melodie, Glitch, Kaleidoskop, dass Blitze nur am Drop-Einsatz und die Farbumkehr höchstens alle zwei Takte kommt, und dass nur das Logo als Text erscheint
- **Unit-Tests** für FRAKTALSTURM (`js/fraktalsturm-musik.js`): Hardstyle-Tempo, acht Abschnitte, Kicks in den Drops, Melodietöne, Ton; der UI-Test prüft alle Szenen, die Tauchfahrt hinein und wieder heraus, die Julia-Menge zur Melodie, den pumpenden Mandelbulb, die Sierpinski-Faltung auf der Kick, den Kopierer-Look und dass nur das Logo als Text erscheint
- **Unit-Tests** für IGNITE (`js/ignite-musik.js`): Abschnitte, Dauer, Kicks, Liedzeilen, Ton; der UI-Test prüft, dass WebGPU läuft, alle Szenen, mindestens 8 Partikel-Formen und 9 Hintergründe, Blitz beim Drop, ruhige Stille, ein nicht schwarzes Bild (zurückgelesen von der Grafikkarte) und dass keine Wörter eingeblendet werden
- **Unit-Tests** für 2027 (`js/aufbruch2027-musik.js`): Abschnitte, Dauer, Kicks, Liedzeilen, Ton; der UI-Test prüft Countdown, die Wörter, zwölf Monate, Sonnenaufgang, Regen und Aufstehen, Gipfel und dass keine Technik-Namen im Bild stehen
- **Unit-Tests** für STATIC (`js/static-musik.js`): Abschnitte, Dauer, Kicks, Ton; der UI-Test prüft alle Szenen und dass keine Technik-Namen im Bild stehen
- **Unit-Tests** für AWAKE (`js/awake-musik.js`): Abschnitte, Dauer, Kicks, Ton; der UI-Test prüft alle Szenen und dass keine Technik-Namen im Bild stehen
- **Unit-Tests** für LATENT (`js/latent-musik.js`): Abschnitte, Dauer, Kicks, Ton; der UI-Test prüft alle Szenen und dass keine Technik-Namen im Bild stehen
- **Unit-Tests** für FISCHFABRIK (`js/fischfabrik-musik.js`): Abschnitte, Dauer, Kicks, Liedzeilen, Ton; der UI-Test prüft alle Szenen, 4×4-Pixel und 12-Bit-Farben, Schloss und Alarm, Hund, Fischregen, „THE MIAUS“ im Bild und dass keine Technik-Namen im Bild stehen
- **Unit-Tests** für ANKER (`js/anker-musik.js`): Tempo, Abschnitte, Liedzeilen in Reihenfolge, leise Bridge, Ton; der UI-Test prüft alle Szenen, echte 4×4-Pixelblöcke, nur 12-Bit-Farben, die 5×7-Schrift, das gekappte Tau, eingeholte und gesetzte Segel, Blitze nur im Sturm, den Kraken nur im Sturm, Kanonen auf der Kick, Fische, Feuerwerk, Liedzeilen, Abspann ohne Technik- oder Herstellernamen und Guru Meditation
- **Unit-Tests** für ORBIT (`js/orbit-musik.js`): Abschnitte, Stilwechsel nach gut einer Minute, leiser Anfang und lauter Drop, Kicks, Ton; der UI-Test prüft alle Szenen, den mit dem Schlag tickenden Begleiter, Mandelbrot dann Sierpinski, die Umlaufbahnen, den beschleunigenden Tesserakt, Bernstein nur im Finale, die schwarze Stille vor dem Drop und die englischen Texte
- **Unit-Tests** für LICHTJAHRE (`js/lichtjahre-musik.js`): Tempo, Abschnitte, Kicks nur in den Drops, Melodietöne, Ton des Lyria-Tracks; der UI-Test prüft alle Szenen, Laternen und Glühwürmchen zur Melodie, den Feuervogel, Helligkeit von Nacht und Höhepunkt und dass außer dem Logo kein Text erscheint
- **Unit-Tests** für OVERDRIVE (`js/overdrive-musik.js`): Tempo, Abschnitte, Schläge, Kicks in den Drops, Break ohne Kick, Spektrum, Ton des Lyria-Tracks; der UI-Test prüft Warnhinweis, alle Szenen, dass außer dem Logo kein Text erscheint, und den dunklen Neon-Look
- **Unit-Tests** für „Herpes – einfach erklärt“ (`js/herpes-musik.js`): zehn Kapitel, Pausen im Fazit, keine Überlappung, Ducking, Pegel; der UI-Test prüft die vierzehn Bilder, alle Einstellungen, den Aufbau in gesprochener Reihenfolge, die Untertitel, den roten Virus-Punkt und die Autorin auf dem Titel
- **Unit-Tests** für „Der Jäger und seine Beute“ (`js/jaeger-musik.js`): Sprecher-Timing, Ducking, Stille vor der Gurke und lauter Schreck; der UI-Test prüft die sechs KI-Bilder, alle Einstellungen, Untertitel, Kinobalken und Abspann
- **Unit-Tests** für MIAU.AI (`js/miauai-musik.js`): Musik-Epochen Piepser → Tracker → modern, Miau-Motiv, Drums, Pegel; der UI-Test prüft alle Teile, die drei Entrausch-Epochen, die leuchtende Punktwolke, Pixel → Voxel → glatt und die 3D-Katze
- **Unit-Tests** für den Werkzeugkasten `js/toon/toon.js` (Zeitleiste, IK, Gelenk-Gerüst, Lauf-Zyklus, Comic-Filter, Farbverlauf-Palette)
- **Unit-Tests** für Morgenlicht und Die Katze im Regen (Ablauf, Moll → Dur, Beat erst am Morgen, Swing, Verfolgung schneller, Pegel); die UI-Tests prüfen Szenen, Untertitel, kühle Nacht und warmen Morgen bzw. Panels, die nacheinander erscheinen, und die rote Akzentfarbe
- **Unit-Tests** für Drachenfeuer (`js/drachen-musik.js`): Ablauf, Heldenthema in Moll und Dur, Kampf-Effekte, ruhige Wende, Pegel; der UI-Test prüft alle Szenen, die 12-Bit-Farben, den warmen Himmel, Erzähler und Rufe
- **Unit-Tests** für den Regenbogen-Roadtrip (`js/roadtrip-musik.js`): Stationen, Rückkehr der Farben, ein Instrument pro Farbe, einsames Motiv, Pegel; der UI-Test prüft alle Kapitel, die Farbleiste, die graue und die wieder bunte Stadt und die Dialoge
- **Unit-Tests** für den Miau-Rave (`js/rave-musik.js`): Ablauf, Länge, Drums nur auf der Party, Herzschlag beim Verlieren, Gruppen-Ruf, Rückung, Pegel; der UI-Test prüft alle Kapitel, die Amiga-Palette, wer wann zu sehen ist und die Sprechblasen
- **Unit-Tests** für die Katzen-Habanera (`js/habanera-musik.js`): Bizets Melodie, Aufbau, wer wann singt oder rappt, Pegel; der UI-Test prüft alle Szenen, offene Münder, Sprechblasen und die wackelnde Tuschelinie
- **Unit-Tests** für SINGULARITY (`js/singularity-musik.js`): Ablauf, Tempo-Rampe, Chaos-Regler, Motiv, Lautstärke im Tunnel und die Stille danach; der UI-Test prüft Shader, alle Szenen, Schwarz in der Stille und Weiß am Ende
- **Unit-Tests** für den HYPERFLUX-Sound in `js/neon-musik.js` (Aufbau, Tonart, Begrenzer, Bassanteil); der UI-Test prüft, dass die Shader kompilieren und jede Szene ein Bild zeichnet
- **Unit-Tests** für die Zwei-Katzen-Musik in `js/geschichte-musik.js` (Szenen, Tempi, wer wann knurrt, Pegel)
- **UI-Tests**, die `index.html`, `katzen.html` und `gesichter.html` in einem iframe laden und bedienen (inkl. Katzenspiel)

Die automatische Gesichtserkennung selbst wird auf der Testseite nicht geprüft,
weil sie das Modell aus dem Netz braucht.

Deine eigenen Tasks werden während der UI-Tests gesichert und danach
wiederhergestellt. Wird `test.html` direkt als Datei (`file://`) geöffnet,
blockieren manche Browser den Zugriff auf das iframe – dann laufen nur die
Unit-Tests und die UI-Tests werden mit einem Hinweis übersprungen.

**Schnell und gezielt testen:**

- `test.html?nur=orbit` führt nur Tests aus, deren Name „orbit“ enthält
  (Umlaute als ae/oe/ue); `test.html?teil=2/4` nur das zweite von vier Paketen.
  Jeder Test zeigt seine Dauer.
- `node tools/test/run.js` (Playwright mit Chromium) startet die Suite headless
  in vier parallelen Paketen mit eigenem Webserver, listet Fehler und die zehn
  langsamsten Tests; `--teile 2`, `--nur orbit`. Exit-Code 1 bei Fehlern.
- Die WebGL-Demos rendern im Test (`?test=1`, setzt `loadApp` automatisch)
  intern in 320×180 statt 960×540, und lange Prüfschleifen über den ganzen
  Song schalten mit `demo.dry = true` das Zeichnen ab – sie prüfen nur den
  Zustand (Szene, Text, Effekte). So läuft die ganze Suite in rund 20 s statt
  über 10 Minuten.

## Hinweis zum Zwischenspeicher

GitHub Pages lässt Browser Dateien bis zu 10 Minuten zwischenspeichern. Damit
nach einer Änderung nicht alte Skripte mit neuen Seiten gemischt werden, hängen
alle CSS- und JS-Adressen eine Versionsnummer an (`?v=…`). Bei Änderungen an
CSS oder JS die Nummer in allen HTML-Dateien erhöhen.

## Dateien

| Datei | Inhalt |
| --- | --- |
| `index.html` | Oberfläche der Taskverwaltung |
| `katzen.html` | Katzen-Morphing |
| `gesichter.html` | Gesichter-Morphing |
| `katzenspiel.html` | Katzen-Jump'n'Run |
| `demo.html` | Amiga-Demo |
| `katzendemo.html` | Katzen-Demo |
| `katzenfrieden.html` | Demo „Katzenfrieden“ |
| `synaesthesie.html` | Psychedelische Demo SYNÄSTHESIE (`js/synaesthesie.js`, `js/synaesthesie-musik.js`, `css/synaesthesie.css`, `audio/synaesthesie.mp3`) |
| `kernschmelze.html` | Industrial-Hardcore-Demo KERNSCHMELZE (`js/kernschmelze.js`, `js/kernschmelze-musik.js`, `css/kernschmelze.css`, `audio/kernschmelze.mp3`) |
| `fraktalsturm.html` | Fraktal-Demo FRAKTALSTURM (`js/fraktalsturm.js`, `js/fraktalsturm-musik.js`, `css/fraktalsturm.css`, `audio/fraktalsturm.mp3`) |
| `CLAUDE.md` | Kurzanleitung und Regeln für neue Demos |
| `js/lyria-track.js` | Gemeinsame Auswertung und Wiedergabe der Lyria-Tracks |
| `js/demo-runner.js` | Gemeinsamer Ablauf der Musik-Demos |
| `tools/audio/` | `lyria.py`, `analyse.py`, `liedzeilen.py`, `gemini.py` – Musik erzeugen und analysieren |
| `tools/neu-demo.js` | Gerüst-Generator für neue Demos |
| `tools/video/bilder.js` | Kontaktbogen einer Demo |
| `tools/stempel.sh` | Cache-Stempel setzen |
| `ignite.html` | Demo IGNITE (`js/ignite.js`, `js/ignite-musik.js`, `css/ignite.css`, `audio/ignite.mp3`) |
| `aufbruch2027.html` | Demo 2027 (`js/aufbruch2027.js`, `js/aufbruch2027-musik.js`, `css/aufbruch2027.css`, `audio/aufbruch2027.mp3`) |
| `static.html` | Demo STATIC (`js/static.js`, `js/static-musik.js`, `css/static.css`, `audio/static.mp3`) |
| `awake.html` | Demo AWAKE (`js/awake.js`, `js/awake-musik.js`, `css/awake.css`, `audio/awake.mp3`) |
| `latent.html` | Demo LATENT (`js/latent.js`, gemeinsame Szenen für LATENT, AWAKE und STATIC in `js/latent-engine.js`, `js/latent-musik.js`, `css/latent.css`, `audio/latent.mp3`) |
| `fischfabrik.html` | Demo FISCHFABRIK (`js/fischfabrik.js`, `js/fischfabrik-musik.js`, `css/fischfabrik.css`, `audio/fischfabrik.mp3`) |
| `anker.html` | Amiga-Demo ANKER mit Piratenkatzen (`js/anker.js`, `js/anker-musik.js`, `css/anker.css`, `audio/anker.mp3`) |
| `orbit.html` | Minimalistische Demo ORBIT (`js/orbit.js`, `js/orbit-musik.js`, `css/orbit.css`, `audio/orbit.mp3`) |
| `lichtjahre.html` | WebGL-Demo LICHTJAHRE (`js/lichtjahre.js`, `js/lichtjahre-musik.js`, `css/lichtjahre.css`, `audio/lichtjahre.mp3`) |
| `overdrive.html` | Hardstyle-Demo OVERDRIVE (`js/overdrive.js`, `js/overdrive-musik.js`, `css/overdrive.css`, `audio/overdrive.mp3`) |
| `herpes.html` | Erklärvideo „Herpes – einfach erklärt“ (`js/herpes.js`, `js/herpes-musik.js`, `css/herpes.css`, `img/herpes/`, `audio/herpes-sprecher.mp3`) |
| `jaeger.html` | Kurzfilm „Der Jäger und seine Beute“ (`js/jaeger.js`, `js/jaeger-musik.js`, `css/jaeger.css`, `img/jaeger/`, `audio/jaeger-sprecher.mp3`) |
| `miauai.html` | Demo „MIAU.AI“ (`js/miauai.js`, `js/miauai-musik.js`, `css/miauai.css`) |
| `js/toon/toon.js` | Zeichentrick-Werkzeugkasten (Zeitleiste, Kamera, Gelenk-Figuren, Cel-Zeichnung, Filter, Comic-Text) |
| `morgenlicht.html` | Zeichentrickfilm „Morgenlicht“ (`js/morgenlicht.js`, `js/morgenlicht-musik.js`, `css/morgenlicht.css`) |
| `regenkatze.html` | Comic-Roman „Die Katze im Regen“ (`js/regenkatze.js`, `js/regenkatze-musik.js`, `css/regenkatze.css`) |
| `drachen.html` | Fantasy-Demo „Drachenfeuer“ (`js/drachen.js`, `js/drachen-musik.js`, `css/drachen.css`) |
| `roadtrip.html` | Katzen-Demo „Regenbogen-Roadtrip“ (`js/roadtrip.js`, `js/roadtrip-musik.js`, `css/roadtrip.css`) |
| `rave.html` | Katzen-Demo „Miau-Rave“ (`js/rave.js`, `js/rave-musik.js`, `css/rave.css`) |
| `habanera.html` | Comic „Katzen-Habanera“ (`js/habanera.js`, `js/habanera-musik.js`, `css/habanera.css`) |
| `singularity.html` | Shader-Demo SINGULARITY (`js/singularity.js`, `js/singularity-musik.js`, `css/singularity.css`) |
| `neon.html` | Shader-Demo HYPERFLUX |
| `andi.html` | Geburtstags-Demo für Andi (`js/andi.js`, `js/andi-musik.js`) |
| `gluehwuermchen.html` | Mini-Demo Glühwürmchen (`js/gluehwuermchen.js`) |
| `zweikatzen.html` | Demo „Zwei Katzen“ |
| `tools/video/` | Video-Rendering (`render.js`, Liste der Demos in `demos.js`) |
| `.github/workflows/videos.yml` | Workflow „Demo-Videos“ → Release „videos“ |
| `test.html` | Testseite (`?nur=…`, `?teil=i/n`) |
| `tools/test/run.js` | Führt die Tests headless in parallelen Paketen aus |
| `js/taskstore.js` | Datenlogik (Anlegen, Ändern, Filtern, Speichern) |
| `js/app.js` | Verbindung von Oberfläche und Logik |
| `js/morph.js` | Morphing-Logik (Delaunay, affine Verzerrung, Überblendung) |
| `js/katzen.js` | Oberfläche des Katzen-Morphings |
| `js/face.js` | Gesichtspunkte, Zuschnitt und MediaPipe-Erkennung |
| `js/gesichter.js` | Oberfläche des Gesichter-Morphings |
| `js/gesichter-demo.js` | Punkte der Beispielgesichter |
| `js/spiel.js` | Spielregeln des Jump'n'Run (Physik, Level, Treffer) |
| `js/katzenspiel.js` | Zeichnen, Steuerung und Ablauf des Spiels |
| `js/musik.js` | Hintergrundmusik des Spiels (Web Audio) |
| `js/demo-musik.js` | Synthetischer Demo-Sound |
| `js/demo.js` | Effekte und Ablauf der Amiga-Demo |
| `js/katzendemo-musik.js` | Song der Katzen-Demo (Miau-Synth, Schnurr-Bass) |
| `js/katzendemo.js` | Szenen der Katzen-Demo (Pixel-Art-Katzen, Band, Longcats) |
| `js/frieden-musik.js` | Song von Katzenfrieden (mit Tempo-Steigerung) |
| `js/frieden.js` | Szenen von Katzenfrieden (Streit, Minze, Tanz) |
| `js/neon-musik.js` | Soundtrack von HYPERFLUX |
| `js/neon.js` | Shader und Ablauf von HYPERFLUX (WebGL2) |
| `js/geschichte-musik.js` | Musik zu „Zwei Katzen“ |
| `js/geschichte.js` | Szenen von „Zwei Katzen“ (Zimmer, Glücks- und Regenbogenkatze) |
| `js/tests.js` | Testframework und Testfälle |
| `css/style.css` | Comic-Dino-Styles |
| `css/katzen.css` | Katzen-Styles |
| `css/gesichter.css` | Pop-Art-Comic-Styles der Gesichterseite |
| `css/katzenspiel.css` | Styles des Spiels |
| `css/demo.css` | Styles der Amiga-Demo |
| `css/neon.css` | Styles von HYPERFLUX |
| `img/` | Grafiken als SVG (Dinos, Katzen, Comic-Gesichter, Pfoten) |
