"""Erzeugt ein Musikstück mit Googles Musik-KI Lyria.

  python3 tools/audio/lyria.py prompt.txt audio/xyz.mp3 [--seed 7] [--modell lyria-3.5]

prompt.txt: Stil, Besetzung, Spannungsbogen, Stimme und ggf. Songtext
([Verse]/[Chorus]-Abschnitte). Regeln: keine echten Bands, Songs oder Sänger
nennen, keine fremden Texte. lyria-3.5 liefert ganze Songs bis ~3 Minuten,
lyria-3-clip-preview ~30-s-Skizzen (schnell zum Ausprobieren). Für mehrere
Varianten einfach mit verschiedenen --seed starten. Der von Lyria erkannte
Text mit Abschnittsmarken wird ausgegeben und als .txt neben die MP3 gelegt.
"""
import argparse, base64, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from gemini import call

a = argparse.ArgumentParser()
a.add_argument("prompt"); a.add_argument("out")
a.add_argument("--modell", default="lyria-3.5"); a.add_argument("--seed", type=int)
o = a.parse_args()
cfg = {"responseModalities": ["AUDIO", "TEXT"]}
if o.seed is not None: cfg["seed"] = o.seed
text = []
for p in call(o.modell, [{"text": open(o.prompt).read()}], cfg):
    if "inlineData" in p: open(o.out, "wb").write(base64.b64decode(p["inlineData"]["data"]))
    elif "text" in p: text.append(p["text"])
open(os.path.splitext(o.out)[0] + ".txt", "w").write("\n".join(text))
print("\n".join(text)[:1500]); print("gespeichert:", o.out)
