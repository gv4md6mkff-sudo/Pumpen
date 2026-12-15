#!/usr/bin/env python3
"""
RINGFORM – Übungsbilder automatisch mit Gemini erzeugen (Stil wie die Referenzbilder).

Voraussetzungen (einmalig, am Computer):
    pip install google-genai pillow openpyxl
    API-Key erstellen: https://aistudio.google.com/apikey
    export GEMINI_API_KEY="dein-key"          (Windows: set GEMINI_API_KEY=dein-key)

Aufruf aus dem Projektordner:
    python tools/generate_images.py --limit 5                 # erst 5 Bilder testen
    python tools/generate_images.py                           # alle fehlenden Bilder
    python tools/generate_images.py --only "Front Lever"      # nur Übungen mit diesem Text
    python tools/generate_images.py --kategorie Klettern      # nur eine Kategorie
    python tools/generate_images.py --index-only              # nach manuell abgelegten Bildern: Bildliste aktualisieren

Das Skript
  - liest RINGFORM_Uebungen.xlsx (Spalten „Übung“, „Bilddatei“, „Copilot-Prompt“),
  - schickt pro Übung den Prompt + die Stilvorlage(n) aus ./referenz an Gemini (dort stil-referenz.png ablegen),
  - speichert das Ergebnis als media/<dateiname>.jpg (768 × 1024, ca. 100 KB),
  - überspringt vorhandene Bilder (mit --overwrite neu erzeugen),
  - setzt in der Liste den Status auf „erstellt“.
Die Bildgenerierung über die API ist kostenpflichtig (Preise siehe Google AI Studio). Mit --limit klein anfangen.
"""
import argparse, glob, io, os, sys, time

try:
    from google import genai
    from google.genai import types
    from openpyxl import load_workbook
    from PIL import Image
except ImportError:
    sys.exit("Bitte zuerst installieren:  pip install google-genai pillow openpyxl")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def main():
    ap = argparse.ArgumentParser(description="Übungsbilder mit Gemini erzeugen")
    ap.add_argument("--xlsx", default=os.path.join(ROOT, "RINGFORM_Uebungen.xlsx"))
    ap.add_argument("--out", default=os.path.join(ROOT, "media"))
    ap.add_argument("--ref", default=os.path.join(ROOT, "referenz"), help="Ordner mit 1–3 Referenzbildern")
    ap.add_argument("--model", default="gemini-3.1-flash-image", help="z. B. gemini-3.1-flash-image, gemini-3-pro-image, gemini-2.5-flash-image")
    ap.add_argument("--limit", type=int, default=0, help="höchstens so viele neue Bilder")
    ap.add_argument("--only", default="", help="nur Übungen, deren Name diesen Text enthält")
    ap.add_argument("--kategorie", default="", help="nur diese Kategorie (z. B. Klettern)")
    ap.add_argument("--delay", type=float, default=2.0, help="Pause zwischen Anfragen in Sekunden")
    ap.add_argument("--overwrite", action="store_true")
    ap.add_argument("--index-only", action="store_true", help="nur media/index.json aktualisieren (z. B. nach manuell hinzugefügten Bildern)")
    a = ap.parse_args()

    if a.index_only:
        write_index(a.out); return
    if not os.environ.get("GEMINI_API_KEY") and not os.environ.get("GOOGLE_API_KEY"):
        sys.exit("GEMINI_API_KEY ist nicht gesetzt (siehe Hinweise oben im Skript).")
    os.makedirs(a.out, exist_ok=True)
    refs = []
    for p in sorted(glob.glob(os.path.join(a.ref, "*.jp*g")) + glob.glob(os.path.join(a.ref, "*.png")))[:3]:
        refs.append(Image.open(p).convert("RGB"))
    print(f"{len(refs)} Referenzbild(er) aus {a.ref}")

    wb = load_workbook(a.xlsx)
    ws = wb["Übungen"]
    head = {c.value: i for i, c in enumerate(ws[1])}
    need = ["Übung", "Bilddatei", "Kategorie", "Status", "Copilot-Prompt"]
    for n in need:
        if n not in head:
            sys.exit(f"Spalte „{n}“ fehlt in {a.xlsx}")

    client = genai.Client()
    done = 0
    for row in ws.iter_rows(min_row=2):
        name = row[head["Übung"]].value
        if not name:
            continue
        if a.only and a.only.lower() not in name.lower():
            continue
        if a.kategorie and (row[head["Kategorie"]].value or "") != a.kategorie:
            continue
        target = os.path.join(a.out, os.path.splitext(row[head["Bilddatei"]].value)[0] + ".jpg")
        if os.path.exists(target) and not a.overwrite:
            continue
        if a.limit and done >= a.limit:
            break
        prompt = row[head["Copilot-Prompt"]].value
        img = generate(client, a.model, prompt, refs)
        if img is None:
            print(f"✗ {name}: kein Bild erhalten")
            continue
        img.thumbnail((768, 1024))
        img.save(target, "JPEG", quality=82)
        row[head["Status"]].value = "erstellt"
        done += 1
        print(f"✓ {name} → {os.path.relpath(target, ROOT)}")
        if done % 10 == 0:
            wb.save(a.xlsx)
        time.sleep(a.delay)
    wb.save(a.xlsx)
    write_index(a.out)
    print(f"Fertig: {done} neue Bilder. Danach den Ordner media/ zu GitHub hochladen.")

def write_index(out):
    """media/index.json: welche Bilder/Videos vorhanden sind – die App lädt nur diese."""
    import json
    files = os.listdir(out) if os.path.isdir(out) else []
    idx = {"images": sorted(f[:-4] for f in files if f.lower().endswith(".jpg")),
           "videos": sorted(f[:-4] for f in files if f.lower().endswith(".mp4"))}
    with open(os.path.join(out, "index.json"), "w", encoding="utf-8") as fh:
        json.dump(idx, fh, ensure_ascii=False, indent=1)
    print(f"media/index.json: {len(idx['images'])} Bilder, {len(idx['videos'])} Videos")

def generate(client, model, prompt, refs, tries=3):
    contents = [prompt] + refs
    for t in range(tries):
        try:
            try:
                cfg = types.GenerateContentConfig(response_modalities=["IMAGE"], image_config=types.ImageConfig(aspect_ratio="3:4"))
            except Exception:
                cfg = types.GenerateContentConfig(response_modalities=["IMAGE"])
            r = client.models.generate_content(model=model, contents=contents, config=cfg)
            for part in r.candidates[0].content.parts:
                if getattr(part, "inline_data", None) and part.inline_data.data:
                    return Image.open(io.BytesIO(part.inline_data.data)).convert("RGB")
        except Exception as e:
            wait = 5 * (t + 1)
            print(f"  Fehler ({e.__class__.__name__}: {str(e)[:120]}) – neuer Versuch in {wait} s")
            time.sleep(wait)
    return None

if __name__ == "__main__":
    main()
