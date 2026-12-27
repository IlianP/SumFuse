# Hinweise für KI-Agenten

Ergänzt README.de.md (Aufbau, Befehle). Hier steht nur, was man beim Arbeiten sonst falsch annimmt.

## Deployment
- **Ein Merge auf `main` deployt automatisch** auf Cloudflare Workers (Worker `sumfuse`, https://sumfuse.ilianos1.workers.dev/), etwa 20–40 Sekunden nach dem Push, unabhängig vom CI. Beobachtet am 19.12.: Push 21:31:02, `modified_on` des Workers 21:31:40. Nicht selbst deployen, also kein `wrangler deploy` und kein Upload per Cloudflare-API.
- Der Auslöser ist nicht geklärt: Das CI (`.github/workflows/ci.yml`) hat keinen Deploy-Schritt, und die Workers-Builds-Trigger-API liefert für `sumfuse` eine leere Liste. Wahrscheinlich Cloudflares eigene Git-Anbindung; bestätigen kann das nur das Cloudflare-Dashboard (Worker → Settings → Builds).
- Das live laufende Skript ist ein von wrangler gebündeltes Modul, nicht byte-gleich mit `worker.mjs`. Ob ein Stand live ist, zeigt der Hash der Seite: `curl -s https://sumfuse.ilianos1.workers.dev/ | sha256sum` gegen `sha256sum SumFuse.html`.

## Build und Katalog
- `SumFuse.html` und `worker.mjs` sind erzeugt (`python3 build.py`) und müssen mit committet werden; das CI prüft das.
- Der Rätselkatalog ist append-only: Bestzeiten hängen am Index. Nach jedem Erzeugen prüfen, dass die alten Einträge von `levels.json` und `grades.txt` unverändert sind.
- Katalogindex ≠ angezeigte Reihenfolge: Die Sprung-Rätsel (Index 1450–1569) und Lücken-Rätsel (1570–1689) stehen hinter dem Labor, werden aber über `mix.json` nach Schwierigkeit unter die normalen Level gemischt. Reihenfolge immer über `c.ids` (game.js) lesen, nie über `c.start + n`.
- Hauptspiel sind die 200 Level (`path.json`, `way` in game.js): Sie leihen sich nur Katalogindizes, Bestzeiten bleiben am Index. `node generate.cjs --path` (ca. 1,5 Minuten) wählt sie neu; das ändert nur Levelnummern. `track` in app.js ist das gerade gespielte Set (Level oder Sammlung), `collectionOf(i)` die Heimat eines Rätsels.
- Index 1690–1737 sind die ×2/+2-Rätsel (`--sums`), im Labor als `late` geführt. Ein erneutes `--sums` entwertet ihre Bestzeiten, sobald Rezept oder Schwierigkeitskurve anders sind. `--leaps` und `--gaps` schneiden alles hinter ihrem Bereich ab; danach also `--sums` und `--path`.
- Neue Rätselarten: ab Index 1738 anhängen (Labor-Gruppe in `late`, nicht am Ende von `groups`) und in `buildPath` (generate.cjs) in die Level aufnehmen. In die Größen des freien Spiels einstreuen (Muster `MIXED`) nur bei Bedarf: Das vergrößert die Stufen (`c.layer`) und verschiebt die angezeigten Nummern.

## Tests
- `test.cjs` und `feedback.cjs` nutzen alle Kerne. `feedback.cjs` braucht auf 4 Kernen gut 6 Minuten, also im Hintergrund laufen lassen.
- Tests mit festen Zahlen zum Labor (z. B. `progress.cjs`) beim Anhängen von Gruppen mitpflegen.
