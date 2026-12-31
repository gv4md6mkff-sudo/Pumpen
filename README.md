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
- **Flüssige Bewegungen**: Alle Übungen laufen als Einzelbild-Folge (`media/anim/aN.webp`, je 6 Übungen als WebP hintereinander; Lage in `media/index.json` → `steps[…].a`). Anfang und Ende werden gehalten, dazwischen 90 ms je Bild, hart umgeschaltet; Ringe bleiben fix. „Zeitlupe“ läuft viermal langsamer. Die Zwischenbilder sind mit dem freien Modell FILM (Frame Interpolation for Large Motion) aus den Schlüsselbildern berechnet, misslungene automatisch ausgelassen. 80 Hang-, Hebel- und Stützübungen an den Ringen zeigen stattdessen durchgehend dieselbe Gelenkfigur in Seitenansicht; Übergänge mit Blickwinkelwechsel werden hart geschnitten und länger gehalten. Fehlt eine Datei, zeigt die App die Schlüsselbilder aus `media/steps/`
- **Einstufung** (kurzer Test pro Workout): wird beim ersten Training eines Workouts und nach über 4 Wochen Pause angeboten (abschaltbar in den Einstellungen), jederzeit über die Karte im Workout oder unter „Anpassen“. Pro Übung ein Testsatz statt aller Sätze – maximale Wiederholungen, maximale Haltezeit (Stoppuhr zählt hoch) bzw. Intervall-Hänge bis zum Versagen –, daher meist nur ein Drittel bis halb so lang wie das Workout.
  - Körpergewicht: Satz 1 knapp unter dem Testergebnis (bis 8 Wdh. genau das Ergebnis, darüber 1 Wdh. bzw. ~5–10 % weniger), jeder weitere Satz etwas weniger (Verhältnis der Vorlage, mindestens ~10 %) – die letzte Wiederholung soll in jedem Satz knapp klappen
  - Mit Last: Wiederholungen bleiben, das Gewicht wird umgerechnet (Wiederholungen nach Epley inkl. mitbewegtem Körpergewicht, Hänge über die Haltekurve nach Rohmert mit 2–3 s Reserve bei Max Hangs, Intervalle über die Hängezahl bzw. die Intensität des Protokolls: Langzeit 35 %, Kurzzeit 75 %); gerundet auf die Gewichtsstufe, im Zweifel leichter
  - Deutlich zu leicht oder zu schwer → kurzer Test der nächsten bzw. leichteren Stufe; Ergebnis weit weg vom Ziel → Kontrolltest mit dem berechneten Gewicht (höchstens 3 Versuche pro Übung)
  - Nicht getestet (bleiben wie bisher): Mobility, Dehnen, Bouldern/Board/Campus, Koordinations- und Präventionsübungen
  - Am Ende eine Übersicht alt → neu, erst mit „Übernehmen“ werden die Vorgaben geändert; die Tests stehen im Verlauf
- **Folgesätze live** (abschaltbar): Nach jedem eingetragenen Satz werden die nächsten Ziele aus dem echten Ergebnis berechnet (Abstufung der Vorlage, mindestens ~10 % weniger). Unter 70 % des Ziels sinkt bei Übungen mit Last das Gewicht statt der Wiederholungen. Die Lernlogik misst weiter an der ursprünglichen Vorgabe (`t0`)
- **Fortschritt pro Übung**: Steigerungen, Rückschritte und Einstufungen gelten auch für dieselbe Übung in anderen Workouts; bei anderer Wiederholungszahl wird die Last umgerechnet. Ein Stufenwechsel tauscht die Übung nur im trainierten Workout
- **Stillstand**: 3 Einheiten in Folge ohne neuen Bestwert → ~10–15 % zurück und neu aufbauen; passiert es innerhalb von 12 Wochen erneut → anderer Wiederholungsbereich (mit Last) bzw. ein Satz mehr
- **Beschwerden**: Körperstelle und Stärke melden (im Training über „Zwickt etwas?“ oder in den Einstellungen). Leicht: stark belastende Übungen leichter · Deutlich: ersetzt oder weggelassen, übrige leichter · Stark: alles Belastende ersetzt oder weggelassen. Zählt nicht als Misserfolg, Vorgaben bleiben. Beim Start wird einmal täglich nachgefragt; danach optional 1 Woche leichter Wiedereinstieg. Zuordnung Übung → Körperstelle: `STR`/`strain()` in `app.js` (grobe Einteilung, keine Diagnose)
- **Körpergewicht**: Verlauf; bei Gewichtsübungen Anzeige „+X% BW“ (Zusatzgewicht bei Klimmzug/Dip/Liegestütz) bzw. „X% BW“ (freies Gewicht, z. B. Bankdrücken)
- **Pausen nach Belastung** (in den Einstellungen änderbar, pro Übung über „…“ überschreibbar): Maximalkraft 3:00 min (Lever, Planche, Flag, Muscle Up, schwere Langhantel/Zusatzgewicht, ≤ 6 Wdh.) · Kraft 2:00 (≤ 10 Wdh.) · Muskelaufbau 1:30 · Core 1:00 · Mobility 0:30
- **Aufwärmen passend zum Workout**: Puls hochfahren → Mobilisation der beanspruchten Bereiche (Schultern Zug/Druck, Handgelenke, Beine/Hüfte, Hüftstreckung, Rumpf) → 2 spezifische Übungen locker (leichtere Stufe der ersten Hauptübungen); Langhantelübungen bekommen zusätzlich automatische Aufwärmsätze; Maximalkraft-Skills (z. B. Front Lever) starten mit einer Vorübung der leichteren Stufe (z. B. Front Lever Gehockt – flacher Rücken, 10 s). Einseitige Übungen laufen als getrennte Sätze links/rechts mit 20 s Seitenwechsel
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
- Vorhanden: Human Flag, Skin The Cat Gehockt, 90 90 – mit Händen.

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

## Figurenbibliothek & Animationen (`figure.js`, `anim.js`)

**Aufbau**
- `figure.js` – zentrale Figurenbibliothek
  - `T` Design-Tokens: Knochenlängen, Breiten, Farben, Konturstärke, Eigenschatten.
  - `solve(pose)` Skelett: Gelenkwinkel (FK) bzw. Zielpunkte (IK) → Gelenkpunkte. Knochenlängen bleiben immer exakt gleich.
  - `draw(q)` Körperkomponenten (Kopf/Gesicht/Haare, Rumpf mit Shirt, Hose, Arme mit Händen, Beine mit Schuhen) mit durchgehender Kontur je Körperschicht.
  - `POSES`, `MOTIONS`, `TIMING`, `ASSIGN` – Bewegungsbibliothek (Grundposen, Abläufe, Timing, Zuordnung Übung → Ablauf).
- `anim.js` – Takt, Bildausschnitt, Geräte (Ringe, Stange, Hanteln …) und Zuordnung aller übrigen Übungen (ältere Punkt-Posen, werden ebenfalls mit `figure.js` gezeichnet).

**Neue Übung ergänzen (Beispiel)**
```js
// 1. Grundposen in POSES (Seitansicht, Blick rechts, Boden y = 97)
lungeDown: { root: [48, 70], t: 4, aN: { sh: 4, el: 10 }, aF: { sh: -2, el: 10 },
             lN: { to: [62, 94.2], bend: 1, foot: 90 }, lF: { to: [30, 94.2], bend: -1, foot: 20 } },
// 2. Ablauf in MOTIONS: [Pose, Bewegungsdauer ms, Haltedauer ms, Beschriftung]
lunge: M('R', FY, [['stand', 900, 600, '1 · Stand'], ['lungeDown', 1000, 700, '2 · Absenken'], ['stand', 1000, 300, '3 · Zurück']]),
// 3. Zuordnung in ASSIGN
[/^Ausfallschritte$/, 'lunge'],
```
Pose-Felder: `root` Becken, `t` Rumpfneigung (0 = aufrecht), `h` Kopfneigung, Arme `{sh, el}` (Schulter-/Ellenbogenwinkel, 0 = hängend) oder `{to:[x,y]}` für feste Hände, Beine `{hip, knee, foot}` oder `{to:[x,y]}` für feste Füße (IK, `bend` wählt die Knierichtung).

## Update auf GitHub Pages (ab v39)
1. Immer den **kompletten** Inhalt des Ordners hochladen – inkl. `media/` (mit `anim/` und `steps/`), `icons/` und allen `.js`-Dateien. Achtung: Der Web-Upload von GitHub nimmt max. 100 Dateien pro Vorgang – `media/` (141 Dateien) daher in zwei Schritten hochladen.
2. 1–2 Minuten warten, App schließen und neu öffnen.
3. In der App: Einstellungen › „Dateien auf dem Server prüfen“ – zeigt fehlende oder veraltete Dateien.
4. Neues App-Icon: altes Home-Bildschirm-Symbol löschen und über Safari › Teilen › „Zum Home-Bildschirm“ neu hinzufügen (iOS übernimmt Icons sonst nicht).
