"""Lässt ein Gemini-Modell einen Song anhören: Aufbau und Zeitpunkte der Liedzeilen.

  python3 tools/audio/liedzeilen.py audio/xyz.mp3 [text.txt] > xyz-zeilen.json

Mit text.txt (der Songtext, eine Zeile pro Zeile) werden genau diese Zeilen
zeitlich eingeordnet; ohne nur der Aufbau. Ausgabe (JSON):
  {"parts": [{"start", "name", "desc"}], "lines": [[start, ende, "Zeile"]], "hits": [...]}
Zwei Modelle werden befragt und gemittelt (robuster als eines). Ergebnis
mit analyse.py --liedzeilen in das Musikmodul übernehmen; die Teile helfen
beim Wählen der --abschnitt-Zeiten.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from gemini import call, audio_part

MODELLE = ["gemini-3.8-flash", "gemini-3.1-pro-preview"]
mp3 = sys.argv[1]
lyrics = [l.strip() for l in open(sys.argv[2]) if l.strip() and not l.startswith("[")] if len(sys.argv) > 2 else []
q = ("Listen to this whole song carefully. Give the song structure: start time in seconds of each part (intro, verse, chorus, "
     "interlude, bridge, build-up, stop, final chorus, outro) with a few words on the instruments, and times of sudden stops or big hits. ")
if lyrics:
    q += ("These are the lyrics, one line each; give start and end time in seconds of every time each line is sung (repeated lines "
          "appear again), in order:\n" + "\n".join(lyrics) + "\n")
q += 'Answer as JSON: {"parts":[{"start":..,"name":..,"desc":..}],"lines":[{"start":..,"end":..,"text":..}],"hits":[..]}'
res = []
for m in MODELLE:
    try: res.append(json.loads(call(m, [audio_part(mp3), {"text": q}], {"responseMimeType": "application/json"}, 600)[0]["text"]))
    except SystemExit as e: print(m, e, file=sys.stderr)
if not res: raise SystemExit("kein Modell hat geantwortet")
base = max(res, key=lambda r: len(r.get("lines", [])))
lines = []
for l in base.get("lines", []):   # mit den Zeiten der anderen Antwort mitteln, wenn dieselbe Zeile nah dran liegt
    near = [x for r in res if r is not base for x in r.get("lines", []) if abs(x["start"] - l["start"]) < 2.5]
    s = [l["start"]] + [x["start"] for x in near[:1]]; e = [l["end"]] + [x["end"] for x in near[:1]]
    lines.append([round(sum(s) / len(s), 1), round(sum(e) / len(e), 1), l["text"]])
for i in range(1, len(lines)):   # nicht überlappen
    if lines[i][0] < lines[i - 1][1]: lines[i - 1][1] = lines[i][0]
print(json.dumps({"parts": base.get("parts", []), "lines": lines, "hits": base.get("hits", []), "alle": res}, ensure_ascii=False, indent=1))
