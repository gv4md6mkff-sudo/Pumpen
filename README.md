# RINGFORM – Ringe- & Calisthenics-Trainer (iPhone-WebApp)

Eigenständige PWA für Ringe- und Calisthenics-Training.
Keine Server, keine Accounts: alle Daten liegen lokal im Browser (localStorage).

## Funktionen
- **Heute**: Wochenleiste, Tagesworkout, verpasste Einheiten nachholen
- **Bibliothek**: 688 Übungen inkl. 38 Kletter-/Boulderübungen durchsuchbar und filterbar, Skills, Trainingsstile, Extratraining, eigene Workouts (Builder)
- **Workout**: Übungsliste, „…“-Menü (leichter/schwerer, ersetzen, entfernen), Anpassen (Dauer, Equipment, ganzes Workout härter/leichter, Übungen einzeln)
- **Training**: Warm-up mit Countdown-Bogen, Satz-Ansicht inkl. automatischer Aufwärmsätze bei der Langhantel, Halte-Timer, Pausen-Ring, Wiederholungs-Picker, „Gib nicht auf!“-Dialog, Fortsetzen nach App-Neustart, Bildschirm bleibt an
- **Lernlogik** nach jedem Training:
  - Alle Ziele erreicht → Gewicht ↑ (Langhantel +2,5 bzw. +5 kg Beine, sonst +1 kg) oder Wiederholungen/Sekunden ↑
  - Deutlich übertroffen oder „zu leicht“ → doppelter Schritt
  - Obergrenze erreicht → automatisch nächste Stufe der Progression (z. B. Front Lever Gewinkelt → Gespreizt)
  - Ziele klar verfehlt → Ziel ↓, nach zwei Fehlversuchen leichtere Variante
- **Körpergewicht**: Verlauf; bei Gewichtsübungen Anzeige „+X% BW“ (Zusatzgewicht bei Klimmzug/Dip/Liegestütz) bzw. „X% BW“ (freies Gewicht, z. B. Bankdrücken)
- **Pausen nach Belastung** (in den Einstellungen änderbar, pro Übung über „…“ überschreibbar): Maximalkraft 3:00 min (Lever, Planche, Flag, Muscle Up, schwere Langhantel/Zusatzgewicht, ≤ 6 Wdh.) · Kraft 2:00 (≤ 10 Wdh.) · Muskelaufbau 1:30 · Core 1:00 · Mobility 0:30
- **Aufwärmen passend zum Workout**: Puls hochfahren → Mobilisation der beanspruchten Bereiche (Schultern Zug/Druck, Handgelenke, Beine/Hüfte, Hüftstreckung, Rumpf) → 2 spezifische Übungen locker (leichtere Stufe der ersten Hauptübungen); Langhantelübungen bekommen zusätzlich automatische Aufwärmsätze; Maximalkraft-Skills (z. B. Front Lever) starten mit einer Vorübung der leichteren Stufe (z. B. Front Lever Gehockt lvl 2, 10 s). Einseitige Übungen laufen als getrennte Sätze links/rechts mit 20 s Seitenwechsel
- **Countdown-Töne**: 3 · 2 · 1 und Start-Ton vor jeder neuen Einheit (Aufwärmen, Halteübung, Pausenende). Die Töne laufen als Mediendateien und sind damit auch bei stummgeschaltetem iPhone hörbar; Test unter Einstellungen › „Töne testen“
- **Fortschritt**: Statistiken, Aktivität der letzten 12 Wochen, Bestleistungen, kompletter Verlauf (jede Einheit mit allen Sätzen), Diagramm pro Übung (3 Monate / 1 Jahr / Max)
- **Backup**: nach jedem Training automatisch als JSON-Datei anbieten (Teilen-Menü → „In Dateien sichern“), Laden per Dateiauswahl; optional vollautomatische Sicherung in einen privaten GitHub-Gist inkl. „Letzten Stand laden“

## Klettern & Bouldern
14 Workouts: Hangboard Basics, Max Hangs, Repeaters 7/3, Intermittent Hangs 10/20, 7/53 Hangs, Density Hangs, Abrahangs, No-Hangs & Block Lifts (Crimp/Pinch, Finger Curls), Campus Power, Kletter-Zugkraft (Blockieren, Frenchies, Offset, einarmige Negative), Boulder-Power (Limit + 4×4), Trainingsboard, Antagonisten & Prävention, ARC.
- **Intervall-Timer** für Hang/Pause-Protokolle (z. B. 7 s / 3 s): 3·2·1 vor jedem Hang, Start-Ton beim Greifen, tiefer Doppelton beim Loslassen
- **Last am Hangboard**: Zusatzgewicht (+) oder Entlastung per Seilzug (−), Anzeige in % Körpergewicht, automatische Progression in 2,5-kg-Schritten
- Leistenbreite/Griff als Hinweis pro Übung, Aufwärmen mit Finger-Mobilisation und Henkel-Hang

## Bilder für alle Übungen
- Stil: schlichte Comic-Illustration, gleiche Figur, hellgrauer Hintergrund. `RINGFORM_Uebungen.xlsx` enthält den Stil-Prompt (Blatt „Copilot-Start“) und einen fertigen Prompt pro Übung, sortiert nach Priorität.
- Weg 1: Bilder mit Microsoft Copilot erzeugen und als ZIP an Claude übergeben (Dateiname = Spalte „Bilddatei“).
- Weg 2: `tools/generate_images.py` erzeugt per Gemini-API alle fehlenden Bilder; die Stilvorlage `stil-referenz.png` dazu in `referenz/` legen.
- Vorhanden: Human Flag, Skin The Cat Gehockt, 90 90 lvl 1.

## Eigene Animationen
1. Pro Übung `media/<dateiname>.mp4` (Video) und optional `media/<dateiname>.jpg` (Vorschaubild) ablegen – Dateinamen stehen in `RINGFORM_Uebungen.xlsx` und in der App unter jeder Übung.
2. In `config.js` `images: true` (Standard) bzw. `videos: true` setzen. Fehlende Dateien werden automatisch durch die Platzhalter-Grafik ersetzt.

## Deployment auf GitHub Pages
1. Neues Repository anlegen (z. B. `ringform`).
2. Alle Dateien aus diesem Ordner ins Repo-Root hochladen (`index.html` muss im Root liegen).
3. Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main` / Ordner `/ (root)` → Save.
4. Nach ca. 1 Minute erreichbar unter `https://<dein-name>.github.io/ringform/`.
5. Auf dem iPhone in **Safari** öffnen → Teilen → **Zum Home-Bildschirm**. Danach läuft die App im Vollbild und offline.

## Updates
Nach Code-Änderungen in `sw.js` die Konstante `VERSION` erhöhen (aktuell `ringform-v9`, nächste `ringform-v10`), damit iPhones die neue Version laden. Deine Trainingsdaten bleiben dabei erhalten.

## Dateien
| Datei | Inhalt |
|---|---|
| `index.html` | Einstieg, iOS-Meta-Tags |
| `styles.css` | Design |
| `config.js` | Schalter für eigene Bilder/Animationen |
| `media/`, `referenz/` | Übungsbilder, Stilvorlagen |
| `tools/generate_images.py` | Bilder per Gemini-API erzeugen |
| `RINGFORM_Uebungen.xlsx` | Übungsliste mit Dateinamen und Prompts |
| `data.js` | Übungen, Progressionsketten, Workouts, Warm-up |
| `art.js` | Illustrationen (Strichfiguren statt Videos), Muskelkarte, Icons |
| `app.js` | Oberfläche, Trainings-Player, Lernlogik, Speicher |
| `sw.js`, `manifest.webmanifest`, `icons/` | PWA / Offline / Home-Bildschirm |

## Hinweis
Safari kann lokale Daten von Websites löschen, die länger nicht geöffnet wurden. Als Home-Bildschirm-App ist das deutlich robuster. Trotzdem gelegentlich ein Backup exportieren.
