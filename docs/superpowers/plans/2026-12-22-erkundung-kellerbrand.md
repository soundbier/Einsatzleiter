# Mehr Erkundung im Kellerbrand – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Im Szenario `kellerbrand-gewerbe` gibt es anklickbare Hinweise und drei neue Standorte.

**Architecture:** Neue optionale Liste `hinweise` in szenario.json, analog zu `personen` durch Sim → Marker → UI → Auswertung. Neue Standorte sind reine Daten.

**Tech Stack:** TypeScript, Vite, Vitest, Photo Sphere Viewer.

**Spec:** `docs/superpowers/specs/2026-12-22-erkundung-kellerbrand-design.md`

## Global Constraints
- Keine neuen Aktionen, Regeln, Fahrzeuge; `zimmerbrand-mfh` bleibt unverändert.
- `hinweise` ist optional.
- UI-Texte deutsch; Farben/Abstände nur über Tokens in `src/styles/app.css`; Icons aus `src/shared/icons.ts`.
- Neue Bilder: equirectangular 2:1.
- Nach jeder Aufgabe: `npm test` und `npm run build` grün.

## Review Focus
1. Nach dem Löschen/Lüften darf ein Rauch-Hinweis nicht mehr sichtbar sein (Test in Task 2).
2. Untersuchen eines Hinweises an einem anderen Standort wird ignoriert (Task 1).
3. Wiederholtes Anklicken erzeugt nur einen Protokolleintrag (Task 1).
4. Ohne WebGL sind Hinweise in der Text-Erkundung bedienbar (Task 3, manuell).
5. Personen- und Hinweis-Popup schließen sich gegenseitig; Escape schließt beide (Task 3, manuell).

---

### Task 1: Modell, Validierung, Simulation

**Files:** Modify `src/einsatz/modell/typen.ts`, `modell/validierung.ts`, `sim/zustand.ts`, `sim/engine.ts`, `sim/index.ts`, `__tests__/test-szenario.ts`; Create `__tests__/hinweise.test.ts`

**Interfaces – Produces:**
- `interface Hinweis extends Marker { id: string; name: string; befund: string; wichtig: boolean; sichtbarWenn?: Bedingung }`, `Szenario.hinweise?: Hinweis[]`
- `Zustand.untersucht: string[]`
- `Befehl`: `{ art: 'untersuchen'; hinweisId: string }`; `Ereignis`: `{ art: 'untersuchen'; hinweisId: string }`
- `hinweiseAmStandort(z: Zustand): Hinweis[]` (Standort passt und `sichtbarWenn` erfüllt), Export in `sim/index.ts`

- [ ] **Step 1:** Im Testszenario `hinweise` ergänzen: `h1` an Punkt `a` (`sichtbarWenn: { bereich: <vorhandener Bereich>, rauchMindestens: 1 }`, wichtig), `h2` an Punkt `b` (ohne Bedingung, unwichtig).
- [ ] **Step 2:** Failing Tests:
  - `hinweiseAmStandort(neu()).map(h => h.id)` → `['h1']`
  - `untersuchen h1` zweimal → `untersucht` = `['h1']`, genau ein Ereignis `untersuchen`
  - `untersuchen h2` am Punkt `a` → `untersucht` = `[]`
  - Validierung: `hinweise[0].punkt: 'x'` → Fehler enthält `hinweise[0].punkt`; doppelte id → Fehler; fehlendes `befund` → Fehler; Szenario ohne `hinweise` → keine Fehler
- [ ] **Step 3:** `npx vitest run src/einsatz/__tests__/hinweise.test.ts` → FAIL.
- [ ] **Step 4:** Implementieren (Validierung wie Overlays; `eindeutig` für ids; `pruefeBedingung` für `sichtbarWenn`).
- [ ] **Step 5:** `npm test` → PASS. Commit `Erkundung: Hinweise in Modell und Simulation`.

### Task 2: Marker, Auswertung, Hinweise im Kellerbrand

**Files:** Modify `ui/szene-marker.ts`, `feedback/auswerten.ts`, `data/szenarien/kellerbrand-gewerbe/szenario.json`, `__tests__/kellerbrand.test.ts`, `__tests__/szene-marker.test.ts`, `__tests__/sim.test.ts` (alle unter `src/einsatz/` außer JSON)

**Interfaces – Produces:**
- `SzeneMarker`: `{ art: 'hinweis'; id: 'hinweis:<id>'; hinweisId; name; yaw; pitch; untersucht: boolean }`, Reihenfolge: Wege, Personen, Hinweise, Overlays
- `Feedback.erkundung.hinweise: { untersucht: string[]; uebersehen: string[] }` (Namen; `uebersehen` = nur wichtige, nicht untersuchte)

- [ ] **Step 1:** Failing Tests: Marker-Liste enthält `hinweis:h1` mit `untersucht: false`, nach Befehl `true`; Auswertung ohne Untersuchen → `{ untersucht: [], uebersehen: [<Name h1>] }`; Kellerbrand: `fest(kb, { gefahrstoff: 'keiner' })` hat keinen Hinweis `warnschild`, `gasflaschen` genau einen; nach Löschen und Lüften (Ablauf des vorhandenen Modus-B-Tests, vor der Übergabe, am Hof) fehlt `lichtschaechte` in `hinweiseAmStandort`.
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementieren und Daten eintragen:

| id | Punkt | name | befund | wichtig | Bedingung |
|---|---|---|---|---|---|
| lichtschaechte | hof | Kellerlichtschächte | Dunkler Rauch drückt aus den Schächten – der Brand liegt im Keller. | ja | sichtbarWenn keller rauch ≥ 1 |
| hydrant | hof | Überflurhydrant | Frei zugänglich, links neben der Zufahrt. | nein | – |
| fenster_eg | hof | Fenster Erdgeschoss | Scheiben klar, kein Rauch sichtbar. | ja | nurWenn eg_rauch leicht |
| fenster_eg_rauch | hof | Fenster Erdgeschoss | Hinter den Scheiben steht Rauch. | ja | nurWenn eg_rauch stark; sichtbarWenn eg rauch ≥ 1 |
| rolltore | hof | Rolltore | Alle geschlossen, Lieferwagen davor. | nein | – |
| kellertuer | kellerabgang | Kellertür | Einen Spalt offen, Rauch bis fast zum Boden, Türblatt warm. | ja | sichtbarWenn keller rauch ≥ 1 |
| warnschild | kellerabgang | Warnschild | Warnung: Druckgasflaschen. | ja | nurWenn gefahrstoff gasflaschen |
| warnschild_lack | kellerabgang | Warnschild | Warnung: entzündbare Flüssigkeiten. | ja | nurWenn gefahrstoff loesemittel |
| gitterrost | kellerabgang | Gitterrost | Rauch drückt aus dem Lichtschacht. | nein | sichtbarWenn keller rauch ≥ 1 |

  Test-Id für „genau einen“: `warnschild`. yaw/pitch aus der Bildposition: `yaw = (x/1408 − 0.5)·2π`, `pitch = (0.5 − y/704)·π`; keine Überdeckung mit Wegen/Personen/Warnschild-Overlay.
- [ ] **Step 4:** `npm test && npm run pruefen` → PASS. Commit `Kellerbrand: Hinweise zum Untersuchen`.

### Task 3: Oberfläche

**Files:** Modify `ui/panorama.ts`, `ui/einsatz.ts`, `ui/feedback.ts`, `src/styles/app.css`, `docs/design.md`

**Interfaces – Consumes:** `hinweiseAmStandort`, Marker `hinweis`, `Feedback.erkundung.hinweise`.

- [ ] **Step 1:** Marker: Button `.pano-hinweis` (Icon `auge`, `aria-label="<name> untersuchen"`), untersucht gedämpft, Fokusstil wie `.pano-person`.
- [ ] **Step 2:** Klick/Taste/Text-Button `data-untersuchen` → Befehl `untersuchen`; Popup zeigt Name und Befund. `popup` wird `{ art: 'person' | 'hinweis'; id: string } | null`. Text-Erkundung: Abschnitt „Untersuchen“, Befund nach Klick darunter. Hilfezeile: `<kbd>Auge</kbd> untersuchen`.
- [ ] **Step 3:** Feedback-Karte „Erkundung“: Label „Untersucht“, Chips `gut` (untersucht) und `aus` (übersehen). design.md: `hinweise` beim Schema ergänzen.
- [ ] **Step 4:** `npm test && npm run build`; mit Playwright gegen `npm run dev` prüfen (Panorama und ohne WebGL, 1280×800 und 390×844): Hinweis anklicken, Popup, Escape, Person danach, Auswertung.
- [ ] **Step 5:** Commit `Erkundung: Hinweise in der Oberfläche`, push.

### Task 4: Bild-Prompts

**Files:** Create `docs/prompts/panoramen-kellerbrand.md`

- [ ] **Step 1:** Drei Prompts (2:1 equirectangular, ohne Rauch/Feuer, gleiches Gebäude wie `bilder/hof.jpg`: Klinker, beige Blechbänder, bedeckter Himmel; die beiden vorhandenen Bilder als Referenz anhängen): `rueckseite` (zweiter Kellerzugang, Lichtschächte), `eingang` (Treppenraum EG mit Feuerwehrplan-Kasten, Hauptschalter, Kellertür), `sammelplatz` (Zufahrt, Frau in Arbeitskleidung wartet).
- [ ] **Step 2:** Commit, push, Nutzer um die Bilder bitten.

### Task 5: Standorte (je Bild, sobald geliefert)

**Files:** Create `data/szenarien/kellerbrand-gewerbe/bilder/<id>.jpg`; Modify `szenario.json`, `__tests__/kellerbrand.test.ts`

Verbindungen (beidseitig): `hof`↔`rueckseite`, `kellerabgang`↔`rueckseite`, `hof`↔`eingang`, `hof`↔`sammelplatz`.

| Punkt | Hinweise (id: befund; wichtig) | Person |
|---|---|---|
| rueckseite „Gebäuderückseite“ | zugang2: Zweiter Kellerzugang, Tür verschlossen.; ja · schaechte_hinten: Rauch auch aus den hinteren Schächten.; ja (sichtbarWenn keller rauch ≥ 1) | – |
| eingang „Haupteingang / Treppenraum“ | feuerwehrplan: Keller mit Lager, Werkstatt, Heizraum; ein Treppenabgang außen.; ja · hauptschalter: Hauptschalter im Eingang, zugänglich.; nein · eg_luft: `{EG_LAGE}`; ja | – |
| sammelplatz „Sammelplatz an der Zufahrt“ | – | `mitarbeiterin`, Zeugin, sichtbar, unverletzt, betreubar: „Der Keller hat hinten das Lager, neben der Treppe die Werkstatt, am Ende des Gangs die Heizung.“ (wichtig) |

Gefahrstoff zum Feuerwehrplan je `nurWenn` als eigener Hinweis `plan_gefahr` („Im Plan eingetragen: Propangasflaschen.“ / „… brennbare Flüssigkeiten.“; wichtig).

- [ ] **Step 1:** Failing Test: neuer Punkt per `gehe` erreichbar, seine Hinweise/Person am Standort.
- [ ] **Step 2:** Bild ablegen, Punkt, Verbindungen, Marker eintragen (Formel aus Task 2).
- [ ] **Step 3:** `npm test && npm run build` → PASS; Screenshot je Standort. Commit, push.
