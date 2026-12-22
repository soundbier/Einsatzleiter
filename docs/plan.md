# Einsatzleiter-Trainer – Plan

Jede Phase endet mit: Build + Tests lokal ausführen, Commit, Push, Pull Request, Bericht (max. 15 Zeilen), **Stopp bis zur Freigabe**.
Fehlschlag-Grenze: scheitert derselbe Build/Test 3-mal, Stopp mit Ursache und Lösungsvorschlag.
Vor jeder neuen Abhängigkeit außer Vite, TypeScript, Vitest und der 360°-Bibliothek, vor jedem Löschen einer Datei und vor jeder Abweichung vom Context: fragen.

## Phase 0 – Design (dieser PR)
- [x] `docs/design.md`: Architektur, Datenschemata, Bildschirmaufbau
- [x] `docs/plan.md`: Aufgaben je Phase
- Kein Produktcode.

## Phase 1 – Projektgerüst und Startseite
1. `package.json` mit Abhängigkeiten `vite`, `typescript`, `vitest` (devDependencies); Skripte `dev`, `build`, `preview`, `test` (`pruefen` kommt mit dem ersten Prüfskript in Phase 2).
2. `tsconfig.json` (strict, `erasableSyntaxOnly`, `allowImportingTsExtensions`), `vite.config.ts`, `.nvmrc` (Node 22).
3. `index.html`, `src/main.ts`, Hash-Router, Grund-CSS (Desktop ab 1280 px).
4. Startseite mit zwei Kacheln „Fragenmodus“ / „Einsatzmodus“ (Zielseiten zunächst Platzhalter „folgt in Phase 2/3“).
5. PWA: `public/manifest.webmanifest`, Icons 192/512 px (selbst erzeugt), minimaler Service Worker ohne Cache, Registrierung in `main.ts`.
6. `README.md`: lokaler Start, Cloudflare-Pages-Einstellungen (Build-Befehl `npm run build`, Ausgabeordner `dist`, Node-Version über `.nvmrc`).
7. Ein Smoke-Test (Vitest) für den Router.
- Abnahme: `npm run build` und `npm test` laufen; Vorschau zeigt Startseite; Chrome/Edge bieten „Installieren“ an.

## Phase 2 – Fragenmodus (schlank)
Fokus liegt auf dem Einsatzmodus. Der Fragenkatalog wird vorerst **nicht** aus den NLBK-PDFs befüllt; alle Dateien entstehen trotzdem, `data/fragen.csv` enthält nur eine Musterfrage (`id` = `MUSTER-001`, `quelle` = `MUSTER`).
1. [x] `src/shared/csv.ts`: CSV-Parser (Semikolon, Anführungszeichen, Zeilenumbrüche in Feldern, UTF-8) + Tests.
2. [x] `src/fragen/validierung.ts`: Kopfzeile, Spaltenzahl, Pflichtfelder, doppelte IDs, `typ`, `richtig` passt zu `typ` + Tests.
3. [x] `scripts/pruefe-fragen.ts`: Fehlerliste mit Zeilennummern, Exit-Code; eingebunden in `npm run pruefen` und `build`. Kaputte Test-CSV: `scripts/testdaten/fragen-kaputt.csv`.
4. [x] `data/fragen.csv` mit einer Musterfrage. **Umwandlung der NLBK-PDFs verschoben** (nach Phase 4).
5. [x] `src/fragen/lernstand.ts` (localStorage, Leitner 1–5) und `auswahl.ts` (gewichteter Zufall) + Tests.
6. [x] UI: Filter Lehrgang/Kategorie, mc-Quiz mit sofortiger Auflösung, Karteikarte für `frei`.
- Abnahme: `npm run pruefen -- scripts/testdaten/fragen-kaputt.csv` meldet Fehler; Musterfrage lässt sich beantworten; Lernstand bleibt nach Neuladen erhalten.

## Phase 3 – Einsatzmodus-Kern (ohne 360°)
1. [x] Norm-Recherche Fahrzeuge (Tabelle im PR); nicht belegbare Werte `"unsicher": true`.
2. [x] `data/fahrzeuge.json` (7 wählbare Fahrzeuge + DLK 23/12) mit Rollen, Standard-Trupps, Mitteln.
3. [x] `src/einsatz/modell/`: Typen, Bedingungen, Validierung mit Pfad-Fehlermeldungen und Referenzprüfung (Wirkungen liegen in `sim/wirkungen.ts`, weil sie den Sim-Zustand verändern).
4. [x] `scripts/pruefe-inhalte.ts`; in `pruefen`/`build` eingebunden.
5. [x] `src/einsatz/sim/`: `starte`, `schritt`, `befehl`, `setzeDenkpause`, `istBeendet`; Pool, Aufträge, Regeln, Nachalarm, Rettungsdienst, Ende; zusätzlich Erkundung (`gehe`, `ansprechen`).
6. [x] `src/einsatz/feedback/auswerten.ts` (inkl. Erkundungs-Auswertung).
7. [x] Unit-Tests: Pool, Regeln, Denkpause, Nachalarm, Befehl Modus A/B, Ende/Feedback, Validierung, MVP-Durchlauf.
8. [x] Test-Szenario `src/einsatz/__tests__/test-szenario.ts`; MVP-Szenario-Gerüst ohne Bilder (Punkte mit Lagebeschreibung, Personen, Aktionen, Regeln, Kräfte, Ende).
9. [x] Text-UI: Startmenü → Alarm → Szene (Erkundung als Text statt Panorama) → Feedback.
- Abnahme: `npm test` grün; Einsatz in der Vorschau per Text-UI von Alarm bis Feedback durchspielbar.

## Phase 4 – 360°-Ansicht und spielbares MVP-Szenario
1. [x] **Vorab Freigabe einholen** für `@photo-sphere-viewer/core`, `@photo-sphere-viewer/markers-plugin` und die Peer-Abhängigkeit `three`.
2. [x] Panorama-Komponente: Bild laden, Verbindungspfeile als Marker → Punktwechsel, Personen-Marker → Popup mit Aussagen und Aktionen, Overlays (Rauch/Feuer/Gefahr) abhängig von `sichtbarWenn`.
3. [x] Szene-Layout nach design.md 7.4: Uhr, Denkpause, Mannschaft, Befehl A (5 Schritte + Vorschau) / B (Knöpfe), Nachalarm, Meldungen.
4. [x] Feedback-Bildschirm nach design.md 7.5.
5. [x] Panoramen: CC0 von Poly Haven herunterladen; falls nicht erreichbar, Platzhalter-Panoramen (equirectangular, 4096 × 2048) einmalig erzeugen und committen. Overlays als transparente PNG.
6. [x] MVP-Szenario `data/szenarien/zimmerbrand-mfh/szenario.json` fertig ausarbeiten (Bilder/Overlays eintragen, Texte und Zeiten feinjustieren). Ab hier fehlendes `bild` als Fehler statt Hinweis werten.
7. [x] `tools/blender/render_panoramen.py` + kurze Anleitung im README.
8. [x] Durchspiel-Test: Szenario automatisiert über die Sim-Funktionen von Alarm bis Ende spielen (Vitest).
- Abnahme: In der Vorschau spielbar von Alarm bis Feedback in Modus A und B.
- Umsetzung: Poly Haven war aus der Arbeitsumgebung nicht erreichbar → Platzhalter (`tools/platzhalter/erzeuge_platzhalter.py`).

## Später – Fragenkatalog befüllen
- [x] Fragenkatalog GF I/GF II (199 Fragen) in `data/fragen.csv` eingebunden, `MUSTER-001` entfernt, Typ `sc` ergänzt.
- NLBK-PDFs nach `/quellen/nlbk/` (Upload über GitHub-Weboberfläche) und wörtlich in `data/fragen.csv` übertragen; Musterfrage `MUSTER-001` entfernen.

## Offene Punkte (vor/bei den Phasen zu klären)
- Branch-Namen: Die Arbeitsumgebung gibt den Branch `claude/beautiful-pasteur-3i2v81` vor; pro Phase entsteht ein eigener PR.

## Phase 5 – Bewertung und Umfang
- [x] Musterlösung mit Zeitzielen, passende Fragen zu Fehlern
- [x] Atemschutzüberwachung, Lagemeldung, Übergabe an den Zugführer
- [x] Szenarien PKW-Brand, BMA, Gefahrgut, Unwetter
- [x] Prüfungsmodus, Funkton, Sprachausgabe, Sicherung des Lernstands, Feedback als PDF
- [ ] Echte Panoramen für die vier neuen Szenarien (Platzhalter vorhanden)
- [ ] Fachliche Prüfung von Zeitzielen, Luftverbrauch und neuen Szenarien
