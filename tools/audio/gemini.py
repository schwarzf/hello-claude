"""Gemeinsamer Aufruf der Gemini-API (Lyria und Gemini-Modelle).
Schlüssel: Umgebungsvariable GEMINI_API_KEY; in Claude-Cloud-Sitzungen setzt
der Proxy ihn selbst ein (dann reicht der Platzhalter)."""
import base64, json, os, urllib.error, urllib.request

URL = "https://generativelanguage.googleapis.com/v1beta/models/{}:generateContent"


def call(model, parts, config=None, timeout=900):
    body = {"contents": [{"parts": parts}], "generationConfig": config or {}}
    req = urllib.request.Request(URL.format(model), json.dumps(body).encode(), {
        "Content-Type": "application/json", "x-goog-api-key": os.environ.get("GEMINI_API_KEY", "proxy-injected")})
    try:
        d = json.load(urllib.request.urlopen(req, timeout=timeout))
    except urllib.error.HTTPError as e:
        raise SystemExit("HTTP %s: %s" % (e.code, e.read()[:400].decode("utf8", "replace")))
    c = d["candidates"][0]
    if "content" not in c:   # z. B. RECITATION: zu nah an einem bekannten Werk
        raise SystemExit("Keine Antwort: %s – Prompt umformulieren (keine echten Bands, Songs oder Stimmen nennen)." % c.get("finishReason"))
    return c["content"]["parts"]


def audio_part(path):
    return {"inlineData": {"mimeType": "audio/mpeg", "data": base64.b64encode(open(path, "rb").read()).decode()}}
