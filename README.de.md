# SumFuse

[English 🇬🇧](README.md)

**Ein Zahlenrätsel für logisches Denken, schnelle Entscheidungen und persönliche Bestzeiten.**

[SumFuse spielen](https://sumfuse.ilianos1.workers.dev/) · [Fehler melden](https://github.com/IlianP/SumFuse/issues)

## Spielregeln

Verschmelze zwei gleiche, waagerecht oder senkrecht benachbarte Zahlen. Die Zahl im Zielfeld verdoppelt sich, das Ausgangsfeld bleibt leer. Es werden keine Kacheln verschoben oder zufällig neu erzeugt. Ziel ist es, das gesamte Brett zu einer einzigen Zahl zu verschmelzen.

- Hat eine Kachel genau ein gültiges Ziel, genügt standardmäßig ein Antippen.
- Wähle bei mehreren Möglichkeiten Quelle und Ziel durch Antippen oder Ziehen.
- Auf Touchscreens können zwei unterschiedliche Paare gleichzeitig durch eine Zwei-Finger-Geste verschmolzen werden, sofern das Ergebnis eindeutig ist.
- Achte auf die Zugrichtung: Auch ein gültiger Zug kann das Rätsel unlösbar machen.

## Funktionen

- 1.690 generierte Rätsel: 100 auf 3 × 3, je 360 auf 4 × 4 bis 7 × 7, dazu 150 experimentelle Labor-Rätsel in acht Arten (Formen, Lücken, Kaskaden, Fallen, Anker, ×2, ×2 und ÷2, Einsen). Bei „Einsen“ ist fast jede Kachel eine 1: Alles passt zu allem, nur die Form der Paare entscheidet, ob Zweier und Vierer später noch zueinanderfinden. Jedes Set geht nach gemessener Schwierigkeit von leicht nach schwer; sie steht als 1–5 Punkte neben der Rätselnummer und als Spanne je Stufe in der Übersicht. Größere Bretter öffnen sich in Stufen zu je 120: Wer 100 Rätsel einer Stufe löst, schaltet die nächste, schwerere frei. Auf 4 × 4 bis 7 × 7 fehlen in etwa jedem zwölften Rätsel gezielt ein oder zwei Zahlenstufen (etwa die 8 zwischen 4 und 16): Die kleinen Zahlen müssen dann erst unter sich darüber hinauswachsen. Ebenso viele Rätsel haben feste Lücken im Brett, viele Einsen und eine kleine Summe: Um die Lücken muss man herumbauen, und welche Einsen sich paaren, entscheidet früh. Kein Rätsel ist eine gedrehte oder gespiegelte Kopie eines anderen.
- Einzelne Rätsel auf Zeit mit Bestzeit pro Rätsel – spiele so viele, wie du magst.
- Nach jedem gelösten Rätsel platzt die letzte Zahl in die Kacheln, mit denen es begann, jedes Mal etwas anders, und das nächste Rätsel fällt direkt ins Brett. Zeit und Bestzeit stehen darunter, „Nochmal“ führt zurück. Antippen überspringt die Animation; sie lässt sich in den Einstellungen abschalten und entfällt bei „Bewegung reduzieren“.
- Kompakter Knopf für die Brettgröße und eine Rätselübersicht (Rätselnummer antippen), die zeigt, welche Rätsel du allein oder mit Tipp gelöst hast. Jede Größe merkt sich das zuletzt gespielte Rätsel.
- Kurzes interaktives Tutorial beim ersten Start (überspringbar, jederzeit über ? wiederholbar) und eine kompakte, bebilderte Regelübersicht.
- Optionale sofortige Sackgassenwarnungen und visualisierte Erklärungen der Fehlerursache.
- Fehlertraining mit bis zu 30 lösbaren Stellungen unmittelbar vor einer Sackgasse.
- Rückgängig, Neustart und Tipps. Mit Tipp zählt die Runde nicht für die Bestzeit. Im Lernmodus erklärt der Tipp auch, warum dieser Zug und kein anderer.
- Optionaler Nerd-Modus: mögliche Züge, wie viele davon lösbar bleiben, und dein Tempo pro Zug, auch in der Ergebniszeile.
- Spielstand in den Einstellungen exportieren und importieren, um zwischen Geräten zu wechseln; beim Einlesen bleibt das bessere Ergebnis erhalten.
- Deutsch und Englisch, automatisch nach Browsersprache oder manuell über die Einstellungen.
- Haptisches Feedback auf unterstützten Touchgeräten.
- Responsive Darstellung auf Smartphone und Desktop.

Einstellungen, Fortschritt, Übungsstellungen und Bestzeiten bleiben lokal im Browser gespeichert, getrennt nach Webadresse. Ein Konto ist nicht erforderlich.

## Lokal starten

Zum Build wird Python 3 benötigt, für die automatisierten Tests Node.js. Die App hat keine externen Laufzeitabhängigkeiten.

```sh
python3 build.py
```

Öffne anschließend die erzeugte Datei `SumFuse.html` im Browser. Ein Webserver ist dafür nicht nötig.

## Entwicklung und Tests

- `index.html`: Oberfläche und Gestaltung
- `game.js`: Spiellogik, Solver und Fehlererklärungen
- `app.js`: Bedienung, Zeitmessung und lokaler Speicher
- `i18n.js`: Übersetzungen
- `levels.json`: Rätselkatalog, `grades.txt`: Schwierigkeitspunkte je Rätsel (Fünftel des ganzen Katalogs), `mix.json`: Plätze der später eingestreuten Sprung- und Lücken-Rätsel in ihrer Größe (`generate.cjs --leaps`, danach `--gaps`). `generate.cjs` erzeugt alle Rätsel und sortiert jedes Set von leicht nach schwer; 3 × 3 hat nur etwa 350 verschiedene Bretter, davon die Hälfte trivial, und behält deshalb die 100 schwersten (`--sort` sortiert nur um, `--stats` zeigt Schwierigkeitskennzahlen je Set). Schwierigkeit: wie unwahrscheinlich ein vorsichtiger Autopilot (kleinste Zahlen zuerst, offensichtliche Sackgassen meiden) durchkommt, plus der Anteil der Schritte mit versteckter Falle
- `build.py`: erzeugt `SumFuse.html` und `worker.mjs` einschließlich Favicon

Nach Änderungen an den Quellen neu bauen und testen:

```sh
python3 build.py
node test.cjs
node practice.cjs
node tutorial.cjs
node feedback.cjs
node multitouch.cjs
node haptics.cjs
node i18n.cjs
node progress.cjs
node --check worker.mjs
```

Optional kann mit Python Playwright und installiertem Chromium `python3 check.py` zur Oberflächenprüfung ausgeführt werden. Die Reihenfolge der Rätsel sollte stabil bleiben, damit vorhandene Bestzeiten weiterhin zum richtigen Rätsel gehören: Neue Sammlungen werden nur angehängt.

## Hosting

SumFuse läuft auf Cloudflare Workers. Das erzeugte Modul `worker.mjs` liefert Spiel und Favicon ohne externe Laufzeitdienste oder Bindings aus. Für einen eigenen Deploy mit Cloudflare-Zugang den Namen in `wrangler.jsonc` prüfen und `npx wrangler deploy` ausführen.

Der Quellcode wird in diesem öffentlichen Repository gepflegt. Verbesserungsvorschläge sind als Issues willkommen.
