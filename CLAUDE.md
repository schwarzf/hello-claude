# Hinweise für Claude

Browser-Demos und Dino-Taskliste: reines HTML/CSS/JS, kein Build. GitHub Pages
läuft vom Branch `claude/peaceful-gauss-03zlhd`. Mit dem Nutzer Deutsch sprechen;
er testet auf dem iPad (Safari).

## Regeln
- Videos nur im GitHub-Release „videos“, nie im Repo.
- Im Bild/Video keine Technik- oder Herstellernamen (Lyria, Google, Gemini, Claude …).
- Ab IGNITE (und in allen neuen Demos): keine Songtexte/Liedzeilen und keine eingeblendeten
  Wörter im Bild – nur Bild und Musik. Liedzeilen-Zeiten dürfen intern die Szenen steuern.
  Ältere Demos bleiben unverändert.
- Lyria-Prompts: keine echten Bands, Songs oder Sänger nennen, keine fremden Texte;
  Stimmen nie einer echten Person nachbilden. Songtexte selbst schreiben.
- GitHub nur per `gh api` (REST). Keine Pull Requests ohne Auftrag.

## Neue Musik-Demo – Ablauf
1. Musik: Prompt in eine Datei, dann
   `python3 tools/audio/lyria.py prompt.txt audio/<name>.mp3 --seed 1` (Varianten: andere Seeds).
   Lyria kann keine Aufnahme bearbeiten – jeder Aufruf ist ein neuer Song.
2. Aufbau: `python3 tools/audio/analyse.py audio/<name>.mp3 --profil` und, bei Gesang,
   `python3 tools/audio/liedzeilen.py audio/<name>.mp3 text.txt > zeilen.json`.
3. Modul: `python3 tools/audio/analyse.py audio/<name>.mp3 --name XyzMusik --bpm 150
   --abschnitt intro=0 --abschnitt drop1=63.4 … --drop drop1 --hard aufbau
   [--liedzeilen zeilen.json] --titel XYZ -o js/<name>-musik.js`
4. Gerüst: `node tools/neu-demo.js <name> --titel XYZ --emoji 🎸 --text "…" [--pixel]`
   (Seite, CSS, JS mit DemoRunner, Karte „NEU“, demos.js, test.html, 2 Tests, README).
5. Szenen in `js/<name>.js` bauen: `renderAt(t)` ist eine reine Funktion der Zeit,
   `current` hält den prüfbaren Zustand, `dry` überspringt das Zeichnen.
   Prüfen ohne Video: `node tools/video/bilder.js <name> --abschnitte -o bogen.png`.
6. Tests schärfen (js/tests.js), README-Szenenliste füllen, `node tools/test/run.js`.
7. `tools/stempel.sh`, Commit (mit Session-Trailer), Push.
8. Video im Release: `gh api --method POST repos/schwarzf/hello-claude/actions/workflows/videos.yml/dispatches
   -f ref=claude/peaceful-gauss-03zlhd -f 'inputs[demos]=<name>'`
9. Vorschau für den Nutzer: `node tools/video/render.js <name> vorschau.mp4 --parallel 4 --vorschau`.

## Bausteine
- `js/lyria-track.js` – Auswertung der Analyse (at, spec, notes, lyric) und Abspielen.
- `js/demo-runner.js` – Start/Schleife/Vollbild/Teil-Anzeige, `window.<name>`-Schnittstelle.
- `tools/video/render.js` – Video (30 fps, H.264 CRF 18, BT.709); `--teil`, `--ton`, `--parallel`, `--vorschau`, `--max`.
- `tools/test/run.js` – alle Tests in 4 parallelen Browsern (~20 s); `--nur <wort>`.
- Seiten laden mit `?test=1` eine kleine Shader-Auflösung (nur für Tests).
- WebGPU (Beispiel `js/ignite.js`): headless nie die WebGPU-Fläche anzeigen (zerstört das Gerät);
  fürs Video `frame: "<name>.capture(t)"` mit Zurücklesen – render.js/bilder.js warten auf Promises.
  Zufall im Shader nur per Ganzzahl-Hash (PCG), sin-Hash verklumpt bei vielen Partikeln.
