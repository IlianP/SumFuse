# Hinweise für KI-Agenten

Ergänzt README.de.md (Aufbau, Befehle). Hier steht nur, was man beim Arbeiten sonst falsch annimmt.

## Deployment
- **Ein Push auf `main` deployt automatisch** auf Cloudflare Workers (Worker `sumfuse`, https://sumfuse.ilianos1.workers.dev/), wenige Minuten nach dem Merge. Nicht selbst deployen, also kein `wrangler deploy` und kein Upload per Cloudflare-API.
- Die Anbindung ist in der Cloudflare-API nicht als Workers-Builds-Trigger zu sehen, und `modified_on` in der Skriptliste kann veraltet sein. Das live laufende Skript ist ein von wrangler gebündeltes Modul, nicht byte-gleich mit `worker.mjs`.
- Prüfen, ob ein Stand live ist: `curl -s https://sumfuse.ilianos1.workers.dev/ | sha256sum` mit `sha256sum SumFuse.html` vergleichen.

## Build und Katalog
- `SumFuse.html` und `worker.mjs` sind erzeugt (`python3 build.py`) und müssen mit committet werden; das CI prüft das.
- Der Rätselkatalog ist append-only: Bestzeiten hängen am Index. Neue Labor-Gruppen hinten in `collections` (game.js) anhängen und mit `node generate.cjs --ops` erzeugen (dauert ca. 4 Minuten). Danach prüfen, dass die alten Einträge von `levels.json` und `grades.txt` unverändert sind.

## Tests
- `feedback.cjs` braucht lokal über 5 Minuten, das ganze CI etwa 9 Minuten. Im Hintergrund laufen lassen.
- Tests mit festen Zahlen zum Labor (z. B. `progress.cjs`) beim Anhängen von Gruppen mitpflegen.
