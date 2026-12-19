# Hinweise für KI-Agenten

Ergänzt README.de.md (Aufbau, Befehle). Hier steht nur, was man beim Arbeiten sonst falsch annimmt.

## Deployment
- **Ein Merge auf `main` deployt automatisch** auf Cloudflare Workers (Worker `sumfuse`, https://sumfuse.ilianos1.workers.dev/), etwa 20–40 Sekunden nach dem Push, unabhängig vom CI. Beobachtet am 19.12.: Push 21:31:02, `modified_on` des Workers 21:31:40. Nicht selbst deployen, also kein `wrangler deploy` und kein Upload per Cloudflare-API.
- Der Auslöser ist nicht geklärt: Das CI (`.github/workflows/ci.yml`) hat keinen Deploy-Schritt, und die Workers-Builds-Trigger-API liefert für `sumfuse` eine leere Liste. Wahrscheinlich Cloudflares eigene Git-Anbindung; bestätigen kann das nur das Cloudflare-Dashboard (Worker → Settings → Builds).
- Das live laufende Skript ist ein von wrangler gebündeltes Modul, nicht byte-gleich mit `worker.mjs`. Ob ein Stand live ist, zeigt der Hash der Seite: `curl -s https://sumfuse.ilianos1.workers.dev/ | sha256sum` gegen `sha256sum SumFuse.html`.

## Build und Katalog
- `SumFuse.html` und `worker.mjs` sind erzeugt (`python3 build.py`) und müssen mit committet werden; das CI prüft das.
- Der Rätselkatalog ist append-only: Bestzeiten hängen am Index. Neue Labor-Gruppen hinten in `collections` (game.js) anhängen und mit `node generate.cjs --ops` erzeugen (dauert ca. 4 Minuten). Danach prüfen, dass die alten Einträge von `levels.json` und `grades.txt` unverändert sind.

## Tests
- `feedback.cjs` braucht lokal über 5 Minuten, das ganze CI etwa 9 Minuten. Im Hintergrund laufen lassen.
- Tests mit festen Zahlen zum Labor (z. B. `progress.cjs`) beim Anhängen von Gruppen mitpflegen.
