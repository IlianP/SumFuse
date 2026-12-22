# Hinweise für KI-Agenten

Ergänzt README.de.md (Aufbau, Befehle). Hier steht nur, was man beim Arbeiten sonst falsch annimmt.

## Deployment
- **Ein Merge auf `main` deployt automatisch** auf Cloudflare Workers (Worker `sumfuse`, https://sumfuse.ilianos1.workers.dev/), etwa 20–40 Sekunden nach dem Push, unabhängig vom CI. Beobachtet am 19.12.: Push 21:31:02, `modified_on` des Workers 21:31:40. Nicht selbst deployen, also kein `wrangler deploy` und kein Upload per Cloudflare-API.
- Der Auslöser ist nicht geklärt: Das CI (`.github/workflows/ci.yml`) hat keinen Deploy-Schritt, und die Workers-Builds-Trigger-API liefert für `sumfuse` eine leere Liste. Wahrscheinlich Cloudflares eigene Git-Anbindung; bestätigen kann das nur das Cloudflare-Dashboard (Worker → Settings → Builds).
- Das live laufende Skript ist ein von wrangler gebündeltes Modul, nicht byte-gleich mit `worker.mjs`. Ob ein Stand live ist, zeigt der Hash der Seite: `curl -s https://sumfuse.ilianos1.workers.dev/ | sha256sum` gegen `sha256sum SumFuse.html`.

## Build und Katalog
- `SumFuse.html` und `worker.mjs` sind erzeugt (`python3 build.py`) und müssen mit committet werden; das CI prüft das.
- Der Rätselkatalog ist append-only: Bestzeiten hängen am Index. Nach jedem Erzeugen prüfen, dass die alten Einträge von `levels.json` und `grades.txt` unverändert sind.
- Katalogindex ≠ angezeigte Reihenfolge: Die Sprung-Rätsel (Index 1450–1569) stehen hinter dem Labor, werden aber über `mix.json` nach Schwierigkeit unter die normalen Level gemischt. Reihenfolge immer über `c.ids` (game.js) lesen, nie über `c.start + n`.
- Neue Rätseltechniken bevorzugt so einstreuen (Muster: `node generate.cjs --leaps`, ca. 5 Minuten auf 4 Kernen); das Labor ist für neue Regeln. Hinter dem Labor ist der Index belegt: Eine neue Labor-Gruppe braucht einen eigenen Startindex ab 1570, nicht bloß einen Eintrag am Ende von `groups`.

## Tests
- `feedback.cjs` nutzt alle Kerne und braucht auf 4 Kernen gut 6 Minuten. Im Hintergrund laufen lassen.
- Tests mit festen Zahlen zum Labor (z. B. `progress.cjs`) beim Anhängen von Gruppen mitpflegen.
