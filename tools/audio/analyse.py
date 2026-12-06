"""Analysiert ein Musikstück und schreibt das fertige Musikmodul js/<name>-musik.js.

Schritt 1 – Überblick (Lautstärke alle 3 s, Tempo, Vorschläge für Grenzen):
  python3 tools/audio/analyse.py audio/xyz.mp3 --profil

Schritt 2 – Modul schreiben:
  python3 tools/audio/analyse.py audio/xyz.mp3 --name XyzMusik --bpm 150 \
      --abschnitt intro=0 --abschnitt drop1=63.4 --abschnitt outro=164 \
      --drop drop1 --hard aufbau --liedzeilen xyz-zeilen.json \
      --titel "XYZ" --text "Hardstyle mit Punk-Gitarren" -o js/xyz-musik.js

Die Abschnittszeiten werden auf den nächsten Schlag gerastet. Ermittelt werden
Schläge, Bass-Kicks (log. Onset im Bassband), Melodietöne (harmonischer Anteil,
Tonklasse aus Chroma), Lautstärke und 16 Frequenzbänder (je 20× pro Sekunde).
Das Modul nutzt js/lyria-track.js (Script-Tag davor nicht vergessen).
Braucht: pip install librosa
"""
import argparse, collections, json, os
import numpy as np
import librosa

a = argparse.ArgumentParser()
a.add_argument("mp3"); a.add_argument("--profil", action="store_true")
a.add_argument("--name"); a.add_argument("--bpm", type=float, default=120)
a.add_argument("--abschnitt", action="append", default=[], help="name=sekunden, in Reihenfolge")
a.add_argument("--drop", default=""); a.add_argument("--hard", default="")
a.add_argument("--kick", type=float, default=0.33, help="Schwelle für Kicks (0–1), kleiner = mehr")
a.add_argument("--liedzeilen", help="JSON von liedzeilen.py oder Liste [[start, ende, text]]")
a.add_argument("--titel", default=""); a.add_argument("--text", default="")
a.add_argument("-o", "--out")
o = a.parse_args()

y, sr = librosa.load(o.mp3, sr=22050, mono=True); DUR = len(y) / sr
H = 256
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, start_bpm=o.bpm, tightness=300)
bt = librosa.frames_to_time(beats, sr=sr)
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=H)[0]
fr = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=H)

if o.profil:
    print("Dauer %.1f s, Tempo %.1f BPM (%d Schläge)" % (DUR, float(np.atleast_1d(tempo)[0]), len(bt)))
    for s in range(0, int(DUR), 3):
        v = rms[(fr >= s) & (fr < s + 3)].mean() / rms.max(); print("%5d s %.2f %s" % (s, v, "#" * int(40 * v)))
    F = np.vstack([librosa.util.normalize(librosa.feature.chroma_cqt(y=y, sr=sr)), librosa.util.normalize(librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13))])
    bd = librosa.segment.agglomerative(librosa.util.sync(F, beats), 12)
    print("Vorschläge für Grenzen:", [round(float(bt[min(i, len(bt) - 1)]), 1) for i in bd])
    raise SystemExit

if not (o.name and o.out and o.abschnitt): raise SystemExit("--name, -o und --abschnitt nötig (oder --profil)")
S = np.abs(librosa.stft(y, n_fft=2048, hop_length=H)); f = librosa.fft_frequencies(sr=sr)
lo = librosa.onset.onset_strength(S=librosa.amplitude_to_db(S[(f > 30) & (f < 200)]), sr=sr, hop_length=H); lo /= np.percentile(lo, 99.5)
kicks = []
for b in bt:
    i = int(b * sr / H); w = lo[max(0, i - 3):i + 4]; j = int(np.argmax(w)); v = float(w[j])
    if v > o.kick: kicks.append((round(float(fr[max(0, i - 3) + j]), 3), round(min(1.0, v), 2)))
snap = lambda t: 0.0 if t <= 0 else round(float(bt[np.argmin(abs(bt - t))]), 3)
SECT = [[n, snap(float(t))] for n, t in (x.split("=") for x in o.abschnitt)]
yh = librosa.effects.harmonic(y, margin=3); Sh = np.abs(librosa.stft(yh, n_fft=2048, hop_length=H))
band = Sh[(f > 250) & (f < 2500)]
flux = np.maximum(0, np.diff(band, axis=1, prepend=band[:, :1])).sum(0); flux /= np.percentile(flux, 99)
ons = librosa.onset.onset_detect(onset_envelope=flux, sr=sr, hop_length=H, backtrack=False, delta=0.12, wait=int(0.12 * sr / H), units="frames")
chroma = librosa.feature.chroma_stft(S=Sh ** 2, sr=sr, hop_length=H)
mel = [(round(float(fr[x]), 3), int(np.argmax(chroma[:, x:x + 6].mean(1))), round(float(min(1, flux[x])), 2)) for x in ons if flux[x] > 0.15]
fps = 20
def resamp(v):
    n = int(DUR * fps); idx = np.minimum((np.arange(n) / fps * sr / H).astype(int), len(v) - 1); return v[idx]
env = np.clip(resamp(rms) / np.percentile(rms, 98), 0, 1)
ms = librosa.power_to_db(librosa.feature.melspectrogram(S=S ** 2, sr=sr, n_mels=16, fmax=11000), ref=np.max); ms = np.clip((ms + 60) / 55, 0, 1)
enc = lambda v: "".join("0123456789abcdefghijklmnopqrstuvwxyz"[int(round(x * 35))] for x in v)
data = {"dur": round(DUR, 3), "beats": [round(float(b), 3) for b in bt], "kicks": kicks, "sections": SECT, "melody": mel,
        "env": enc(env), "spec": [enc(resamp(m)) for m in ms]}

lyr = None
if o.liedzeilen:
    j = json.load(open(o.liedzeilen)); lyr = j["lines"] if isinstance(j, dict) else j
src = os.path.relpath(os.path.abspath(o.mp3), os.path.dirname(os.path.dirname(os.path.abspath(o.out)))).replace(os.sep, "/")
drop, hard = [x for x in o.drop.split(",") if x], [x for x in o.hard.split(",") if x]
js = "/**\n * %s – Musik für die Demo „%s“ (%s).\n" % (o.name, o.titel or o.name, src)
if o.text: js += " * %s\n" % o.text
js += (" * Erzeugt von tools/audio/analyse.py: Schläge, Kicks, Abschnitte, Melodietöne,\n"
       " * Lautstärke und Spektrum; Auswertung und Abspielen in js/lyria-track.js.\n"
       " * Abschnitte: %s\n */\n(function () {\n  \"use strict\";\n  var DATA = %s;\n" % (", ".join("%s %.1f" % (n, t) for n, t in SECT), json.dumps(data, separators=(",", ":"))))
if lyr: js += "  var LYRICS = [\n" + ",\n".join("    " + json.dumps(l, ensure_ascii=False) for l in lyr) + "\n  ];\n"
js += "  LyriaTrack.define(%s, { src: %s, data: DATA, drop: %s, hard: %s%s });\n})();\n" % (
    json.dumps(o.name), json.dumps(src), json.dumps(drop), json.dumps(hard), ", lyrics: LYRICS" if lyr else "")
open(o.out, "w").write(js)
print("geschrieben: %s (%d KB), %.1f BPM" % (o.out, len(js) // 1024, 60 / np.median(np.diff(bt))))
for n, (s0, s1) in zip([s[0] for s in SECT], zip([s[1] for s in SECT], [s[1] for s in SECT][1:] + [DUR])):
    print("  %-10s %6.1f–%6.1f  Kicks %3d  Töne %3d" % (n, s0, s1, sum(1 for k in kicks if s0 <= k[0] < s1), sum(1 for m in mel if s0 <= m[0] < s1)))
print("  häufigste Tonklassen:", collections.Counter(m[1] for m in mel).most_common(5))
