# Einsatzleiter-Trainer

Übungs-Web-App für Feuerwehr-Gruppenführer: Fragenmodus (199 Fragen aus den NABK-Lernunterlagen GF I und GF II) und Einsatzmodus (360°-Planspiel). Design und Plan: [docs/design.md](docs/design.md), [docs/plan.md](docs/plan.md).

## Cloudflare Pages

| Einstellung | Wert |
|---|---|
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(leer)* |
| Node-Version | aus `.nvmrc` (22) – Cloudflare liest die Datei automatisch |

Jeder Push auf einen Branch erzeugt eine Vorschau-URL, Pushes auf `main` die Produktion.

## Lokal (optional)

```bash
npm install
```

```bash
npm run dev
```

```bash
npm run build
```

```bash
npm test
```

## Würfel in Szenarien

Ein Szenario kann im Block `wuerfel` festlegen, was bei jedem Alarm ausgewürfelt wird (Brandort, Vermisste, Eintreffzeiten …). Elemente gelten mit `nurWenn` nur für bestimmte Werte, `$je` wählt einen Wert je Würfel, `{PLATZHALTER}` ersetzt Text. `npm run pruefen` prüft jede Würfelkombination. Details: [docs/design.md](docs/design.md), Abschnitt 12.

## Panoramen und Overlays

Bilder liegen je Szenario unter `data/szenarien/<id>/bilder/` (equirectangular, 2:1, z. B. 4096 × 2048, JPEG) und `overlays/` (transparente PNG) und werden in `szenario.json` relativ eingetragen. `npm run pruefen` meldet fehlende Angaben oder Dateien als Fehler.

Die Bilder des MVP-Szenarios sind Platzhalter, erzeugt mit `python3 tools/platzhalter/erzeuge_platzhalter.py` (Pillow nötig). Am Horizont steht eine yaw-Skala, die beim Setzen von Markern hilft.

Eigene Panoramen aus Blender (≥ 4.0, Cycles):

1. In der Szene für jeden Erkundungspunkt ein Empty `EP_<punkt-id>` auf Augenhöhe (ca. 1,7 m) setzen; Bildmitte (yaw 0) zeigt entlang der +Y-Achse des Empties.
2. Rendern:

```bash
blender szene.blend --background --python tools/blender/render_panoramen.py
```

3. `panoramen/<punkt-id>.jpg` (neben der .blend-Datei) nach `data/szenarien/<id>/bilder/` kopieren, `npm run pruefen` ausführen.
