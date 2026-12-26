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

## 3D-Animationen (Detailansicht & Training)

Im großen Bildbereich (Übungsdetail und Training) zeigt die App eine 3D-Figur im Comic-Stil. Vorschaubilder in Listen bleiben die Fotos.

- `rf3d.js` – 3D-Engine (three.js gebündelt), wird erst geladen, wenn eine Übung groß angezeigt wird.
- `media3d/` – Figur (Quaternius Universal Base Characters, CC0) und Texturen.
- Bewegungen: Für jede Übung nutzt die Engine den Ablauf aus `anim.js` (`seqFor` + Posen `P`) und überträgt ihn auf das 3D-Skelett (Hände/Füße bleiben per IK am Boden bzw. an Ringen/Stange).
  Kniebeuge, Liegestütz, Klimmzug (auch mit Zusatzgewicht), Front Lever und Back Lever sind handgemacht.
- Neue Übung: In `anim.js` in `seqFor` einen Ablauf zuordnen – die 3D-Ansicht folgt automatisch.
- Ausschalten: in `config.js` `anim3d: false` (dann wieder die gezeichnete Animation).
- Quellcode der Engine: `tools/rf3d-src/` (Build: `npm i three@0.170.0 esbuild`, dann `npx esbuild tools/rf3d-src/src.js --bundle --minify --format=iife --outfile=rf3d.js`).

### Vorschaubilder ohne Foto
Übungen ohne Foto zeigen in Listen ein Standbild der 3D-Animation (Sammelbilder `media3d/thumbs/s*.jpg`).
Nach neuen Übungen oder geänderten Bewegungen: `python tools/make_3d_thumbs.py`, danach in `config.js` `mediaV` erhöhen.
Sobald eine Übung ein Foto in `media/` hat, wird automatisch das Foto verwendet.

### Korrektur-Stand (Prüfstand-Runde 2)
- Wirbelsäule als gekoppelte Kette (`spineCurve`): Krümmung auf spine_01–03 + Hals verteilt, je Segment begrenzt; `alignLine` richtet danach die Rumpflinie Becken→Schulter exakt aus (Front/Back Lever, Planche).
- Beinstufen parametrisch (`STAGE`, `PL_STAGE`, `stageDirs`): Hüftbeugung, Kniebeugung, Abspreizen – gemeinsam für Front Lever, Back Lever und Planche.
- Bankdrücken: Bahn Schulter → unteres Brustbein, Ellbogen ~53° unten.
- Weiche Schatten (VSM 2048, Schattenkamera folgt dem Motiv, bei Wandgeräten Licht von vorne).
- Verdeckende Geräte (`addOcc`): Wand/Board/Hantelscheiben werden automatisch transparent; manuell über `RF3D.setGhost(true|false|null)`.
- Campus: Zug → Greifen → Fangen, Fingerkuppen auf der Sprossen-Oberkante.
- Hollow Body (`HOLLOW`): Becken-Rückkippung (`pelvicTilt`) + Korrektur-Morph `backFillMorph` (Lendenmulde gefüllt) in Planche und Hebeln; Tuck Hebel 118°/124°, Planche 126°/132°; `limitHipFlex` begrenzt die Hüftbeugung auch in Übergängen.
- Griff-System: `seatHands` (Hand exakt auf Stange/Holm/Hantel, Knöchelachse ausgerichtet, Körper rückt nach), `wrapFingers` (jeder Finger um den Radius, Daumen von der Gegenseite, Ergebnis zwischengespeichert), Ringe/Hanteln folgen dem Griffzentrum; QA über `RF3D._int.gripCheck(F, 'pull'|'bench'|'dips'|'ring')`.
- Gewichtscheibe am Gürtel: kritisch gedämpfte Kettenrichtung (`PEND`), weicht den Oberschenkeln stetig aus.
- Gerader Rücken als Standard (`BACK_FILL_STD`, Ausnahmen über `SPINE_FREE`): wie im Tuck, Rumpfvorlage aus der Hüfte.
- Bodenschutz (`floorGuard`) für alle Übungen: Knie, Fuß und Zehen dringen nie in den Boden ein.
- Neue Bewegungen: Pike-Liegestütz-Familie (`pikePush`: Boden, Füße erhöht, halber Handstand gestreckt/gehockt mit Box), Bankdrücken schräg (30°, Schrägbank) und Floor Press (Boden).
- QA-Messung am geskinnten Mesh: `RF3D._int.measure(F)` (Rückenlinie, Abweichung, Luft Oberschenkel–Bauch, Hüft-/Kniewinkel).

## Update auf GitHub Pages (ab v39)
1. Immer den **kompletten** Inhalt des Ordners hochladen – inkl. `media/`, `media3d/` (mit `thumbs/`), `icons/` und allen `.js`-Dateien. Achtung: Der Web-Upload von GitHub nimmt max. 100 Dateien pro Vorgang – `media/` (141 Dateien) daher in zwei Schritten hochladen.
2. 1–2 Minuten warten, App schließen und neu öffnen.
3. In der App: Einstellungen › „Dateien auf dem Server prüfen“ – zeigt fehlende oder veraltete Dateien.
4. Neues App-Icon: altes Home-Bildschirm-Symbol löschen und über Safari › Teilen › „Zum Home-Bildschirm“ neu hinzufügen (iOS übernimmt Icons sonst nicht).
