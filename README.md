# Einsatzleiter-Trainer

Übungs-Web-App für Feuerwehr-Gruppenführer: Fragenmodus (199 Fragen aus den NABK-Lernunterlagen GF I und GF II), Prüfungsmodus und Einsatzmodus (360°-Planspiel, 5 Szenarien). Design und Plan: [docs/design.md](docs/design.md), [docs/plan.md](docs/plan.md).

## Cloudflare Pages

| Einstellung | Wert |
|---|---|
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(leer)* |
| Node-Version | aus `.nvmrc` (22) – Cloudflare liest die Datei automatisch |

Eigene Domain: Umgebungsvariable `SEITEN_URL` (z. B. `https://example.org`) setzen, sonst nutzt das Vorschaubild geteilter Links die Adresse des jeweiligen Deployments.

`public/_headers` setzt die Sicherheits-Header und `noindex`. Cloudflare Web Analytics ausgeschaltet lassen: Die Datenschutzseite sagt zu, dass es keine Statistik gibt.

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

Die Bilder von `zimmerbrand-mfh` sind echte Panoramen mit fest eingezeichnetem Brand (2. OG links) und Person am Fenster (Rückseite); diese beiden Würfel sind deshalb festgelegt. `python3 tools/platzhalter/erzeuge_platzhalter.py` (Pillow nötig) erzeugt Platzhalter mit yaw-Skala nach `tools/platzhalter/ausgabe/` (nicht eingecheckt).

Mit `punkte[].varianten` wechselt das Panorama je nach Lage: `{ "wenn": <Bedingung>, "bild": …, "beschreibung": … }`, der erste Treffer gilt, sonst `bild`. Bei `pkw-brand` sind Flammen und Rauch des PKW in den Bildern; sobald er gelöscht ist, erscheint `<punkt>-geloescht.jpg`.

Platzhalter für `pkw-brand` und `unwetter-baum` erzeugt `tools/platzhalter/erzeuge_szenarien.py`. Prompts für echte Bilder: [docs/prompts/panoramen-neue-szenarien.md](docs/prompts/panoramen-neue-szenarien.md).

Fertige Prompts je Einsatz zum Nachbau in Blender mit Claude Code: [docs/prompts/blender-szenen.md](docs/prompts/blender-szenen.md).

Eigene Panoramen aus Blender (≥ 4.0, Cycles):

1. In der Szene für jeden Erkundungspunkt ein Empty `EP_<punkt-id>` auf Augenhöhe (ca. 1,7 m) setzen; Bildmitte (yaw 0) zeigt entlang der +Y-Achse des Empties.
2. Rendern:

```bash
blender szene.blend --background --python tools/blender/render_panoramen.py
```

3. `panoramen/<punkt-id>.jpg` (neben der .blend-Datei) nach `data/szenarien/<id>/bilder/` kopieren, `npm run pruefen` ausführen.

## Lizenz

Alle Rechte vorbehalten, siehe [LICENSE](LICENSE).
