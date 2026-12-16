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

- 300 eigenständig generierte Rätsel, je 100 mit 3 × 3, 4 × 4 und 5 × 5 Kacheln.
- Einzelne Rätsel auf Zeit mit Bestzeit pro Rätsel – spiele so viele, wie du magst.
- Kurzes interaktives Tutorial beim ersten Start (überspringbar, jederzeit über ? wiederholbar) und eine kompakte, bebilderte Regelübersicht.
- Optionale sofortige Sackgassenwarnungen und visualisierte Erklärungen der Fehlerursache.
- Fehlertraining mit bis zu 30 lösbaren Stellungen unmittelbar vor einer Sackgasse.
- Rückgängig, Neustart und Tipps. Mit Tipp zählt die Runde nicht für die Bestzeit.
- Deutsch und Englisch, automatisch nach Browsersprache oder manuell über die Einstellungen.
- Haptisches Feedback auf unterstützten Touchgeräten.
- Responsive Darstellung auf Smartphone und Desktop.

Einstellungen, Übungsstellungen und Bestzeiten bleiben lokal im Browser gespeichert, getrennt nach Webadresse. Ein Konto ist nicht erforderlich.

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
- `levels.json`: Rätselkatalog, erzeugt mit `generate.py`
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
node --check worker.mjs
```

Optional kann mit Python Playwright und installiertem Chromium `python3 check.py` zur Oberflächenprüfung ausgeführt werden. Die Reihenfolge der Rätsel sollte stabil bleiben, damit vorhandene Bestzeiten weiterhin zum richtigen Rätsel gehören.

## Hosting

SumFuse läuft auf Cloudflare Workers. Das erzeugte Modul `worker.mjs` liefert Spiel und Favicon ohne externe Laufzeitdienste oder Bindings aus. Für einen eigenen Deploy mit Cloudflare-Zugang den Namen in `wrangler.jsonc` prüfen und `npx wrangler deploy` ausführen.

Der Quellcode wird in diesem öffentlichen Repository gepflegt. Verbesserungsvorschläge sind als Issues willkommen.
