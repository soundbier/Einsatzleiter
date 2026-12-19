# Zufall im Szenario und wachsende Lagen – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Ziel:** Jeder Durchlauf von `zimmerbrand-mfh` und `kellerbrand-gewerbe` wird beim Start ausgewürfelt; Lagen sind teils von Anfang an größer und wachsen bei Fehlern.

**Architektur:** Neues reines Modul `aufloesen.ts` macht aus der Rohform (mit `wuerfel`, `nurWenn`, `$je`, `{PLATZHALTER}`) ein normales `Szenario`. Validierung prüft jede Kombination. Simulation bekommt nur das Personenfeld `aktiv`; UI löst vor `starte` auf und zeigt im Feedback die Ausgangslage.

**Tech Stack:** TypeScript (strict), Vite, Vitest, Python/Pillow (nur Platzhalter-Generator).

**Spec:** `docs/superpowers/specs/2026-12-19-zufall-und-ausbreitung-design.md`

## Global Constraints

- Keine neuen Abhängigkeiten.
- Erster Wert jedes Würfels = heutige Lage; Szenarien ohne `wuerfel` verhalten sich unverändert.
- Mehr als 5000 Kombinationen je Szenario = Validierungsfehler.
- Fehlermeldungen aus Kombinationen beginnen mit `[würfel=wert, …] `.
- Simulation bleibt rein/deterministisch; Zufall nur in `aufloesen` über übergebbare `zufall`.
- Alle Texte Deutsch; Inhalte sind fiktive Übungsinhalte.
- Nach jeder Aufgabe: `npm test` und `npm run pruefen` grün.

## Review Focus

1. Leere `alle`/`eine`-Liste nach `nurWenn`-Filter: `alle: []` wäre still wahr, `eine: []` still falsch → Validierung meldet leere Liste als Fehler (Test in Task 2).
2. Platzhalter nur in Zeichenketten-Werten ersetzen, nie in Objektschlüsseln (z. B. Fahrzeugtyp-Schlüssel in `nachalarm.je`) (Test in Task 1).
3. `zufall()` liefert Werte nahe 1 → Index darf nicht über das Ende hinauslaufen (Test in Task 1).
4. `fest` mit unbekanntem Würfel/Wert → Fehler statt stiller Fallback; fehlender Würfel in `fest` → wird gewürfelt (Test in Task 1).
5. Inaktive Person darf weder angesprochen, betreut, übergeben noch per Marker angezeigt werden (Test in Task 3).

---

### Task 1: Modul `aufloesen`

**Files:**
- Create: `src/einsatz/modell/aufloesen.ts`
- Test: `src/einsatz/__tests__/aufloesen.test.ts`

**Interfaces:**
- Produces:
  - `interface WuerfelWert { id: string; gewicht?: number; beschreibung?: string; texte?: Record<string, string> }`
  - `interface Wuerfel { id: string; werte: WuerfelWert[] }`
  - `type WuerfelErgebnis = Record<string, string>`
  - `interface Aufgeloest { szenario: Szenario; ergebnis: WuerfelErgebnis; ausgangslage: string[] }`
  - `wuerfelVon(roh: unknown): Wuerfel[]` (leer, wenn kein Block)
  - `grundlage(wuerfel: Wuerfel[]): WuerfelErgebnis` (je Würfel erster Wert)
  - `kombinationen(wuerfel: Wuerfel[]): WuerfelErgebnis[]` (kartesisches Produkt, Grundlage zuerst)
  - `aufloesen(roh: unknown, opt?: { zufall?: () => number; fest?: Partial<WuerfelErgebnis> }): Aufgeloest` — wirft `Error` bei unbekanntem Würfel/Wert in `fest`. Ergebnis ist **nicht** validiert (Cast auf `Szenario`).

- [ ] **Step 1: Failing tests** (`describe('aufloesen')`), Mini-Rohszenario als Objekt im Test:
  - `ohne wuerfel unverändert`: `aufloesen(x).szenario` `toEqual(x)`, `ergebnis` `{}`, `ausgangslage` `[]`.
  - `nurWenn UND/ODER`: Liste `[{id:'a',nurWenn:{w1:'x'}},{id:'b',nurWenn:{w1:'y',w2:['p','q']}},{id:'c'}]` mit `fest {w1:'y',w2:'q'}` → ids `['b','c']`, kein `nurWenn`-Schlüssel mehr.
  - `$je`: `{ "$je": "w1", "x": 300, "y": { "a": 1 } }` bei `w1=y` → `{a:1}`; verschachtelt in `kraefte.nachalarm.je["DLK 23/12"]`.
  - `Platzhalter`: `"Rauch {G}"` mit `texte {G:'1. OG'}` → `"Rauch 1. OG"`; `"{{x}}"` → `"{x}"`; Objektschlüssel `"{G}"` bleibt unverändert.
  - `Gewichtung`: Würfel mit Gewichten 3/1; `zufall = () => 0.74` → erster, `() => 0.75` → zweiter, `() => 0.999999` → zweiter (kein Überlauf).
  - `fest`: `fest {w1:'nix'}` wirft `/w1/`; `fest {}` würfelt alle.
  - `ausgangslage`: nur Beschreibungen vorhandener `beschreibung` in Würfel-Reihenfolge.
  - `kombinationen`: 2×3 Werte → 6 Einträge, `[0]` = `grundlage`.
  - `wuerfel`-Block fehlt im Ergebnis-Szenario.
- [ ] **Step 2:** `npx vitest run src/einsatz/__tests__/aufloesen.test.ts` → FAIL (Modul fehlt).
- [ ] **Step 3: Implementieren.** Reihenfolge je Knoten (rekursiv): `$je` ersetzen (Ergebnis erneut auflösen) → in Arrays Elemente mit nicht passendem `nurWenn` entfernen, `nurWenn` löschen → Strings: `{NAME}` per Regex `/\{\{|\}\}|\{([A-Z0-9_]+)\}/g` ersetzen (unbekannter Name bleibt stehen; die Validierung meldet ihn). Platzhalter-Tabelle = Vereinigung der `texte` aller gewürfelten Werte. Würfeln: kumulative Gewichte, `r = zufall() * summe`, erster Wert mit `r < kumuliert`, sonst letzter.
- [ ] **Step 4:** Test → PASS; `npm test` grün.
- [ ] **Step 5:** Commit `Sim: Szenario-Würfel beim Start auflösen`.

### Task 2: Validierung der Rohform und aller Kombinationen

**Files:**
- Modify: `src/einsatz/modell/validierung.ts`, `scripts/pruefe-inhalte.ts`, `src/einsatz/ui/daten.ts`
- Test: `src/einsatz/__tests__/validierung.test.ts`

**Interfaces:**
- Consumes: Task 1 (`wuerfelVon`, `kombinationen`, `aufloesen`).
- Produces: `pruefeSzenarioRoh(d: unknown, fz: FahrzeugDaten, dateien?: Set<string>): Pruefergebnis` — ersetzt in Skript und `ladeSzenarien` den Aufruf von `pruefeSzenario`. `ladeSzenarien(): unknown[]` liefert jetzt Rohszenarien (Typ `RohSzenario = { id: string; titel: string }` reicht der UI).

- [ ] **Step 1: Failing tests** in `validierung.test.ts`, Basis = Test-Szenario mit angehängtem `wuerfel`:
  - unbekannter Würfel in `nurWenn` → Fehler enthält `nurWenn` und Würfel-ID.
  - unbekannter Wert in `nurWenn` → Fehler.
  - `$je` ohne Eintrag für einen Wert → Fehler mit Pfad.
  - Würfel mit 1 Wert, doppelte Würfel-ID, `gewicht <= 0`, ungleiche `texte`-Namen je Würfel → je ein Fehler.
  - Kombination, die doppelte Person-ID erzeugt → Fehler beginnt mit `[w1=…`.
  - unbekannter Platzhalter `{XY}` nach Auflösen → Fehler `unbekannter Platzhalter {XY}`.
  - `{ "alle": [] }` bzw. `{ "eine": [] }` irgendwo in Bedingungen → Fehler `leere Liste` (auch ohne Würfel, in `pruefeSzenario`).
  - mehr als 5000 Kombinationen (z. B. 13 Würfel × 2 Werte) → genau ein Fehler `zu viele Kombinationen`.
  - Szenario ohne `wuerfel` → gleiche Fehler wie `pruefeSzenario`.
- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3: Implementieren.** `pruefeSzenarioRoh`: erst Würfelblock und alle `nurWenn`/`$je` im Rohbaum prüfen (Pfadangaben wie bisher); bei Fehlern abbrechen. Dann für jede Kombination `aufloesen(d, { fest })` → `pruefeSzenario` + Restprüfung (kein `{NAME}`); Fehler mit Präfix `[w=v, …] ` sammeln, identische Fehlertexte über Kombinationen nur einmal melden (mit erster Kombination). In `pruefeSzenario` die Bedingungsprüfung um „leere Liste“ ergänzen. Skript und `daten.ts` auf `pruefeSzenarioRoh` umstellen.
- [ ] **Step 4:** Tests → PASS; `npm run pruefen` grün.
- [ ] **Step 5:** Commit `Prüfung: Würfelangaben und alle Kombinationen`.

### Task 3: Personenfeld `aktiv`

**Files:**
- Modify: `src/einsatz/modell/typen.ts`, `bedingungen.ts`, `validierung.ts`, `src/einsatz/sim/zustand.ts`, `wirkungen.ts`, `engine.ts`, `src/einsatz/feedback/auswerten.ts`, `docs/design.md` (5.4)
- Test: `src/einsatz/__tests__/sim.test.ts`

**Interfaces:**
- Produces: `Person.aktiv?: boolean` (Standard `true`); `PersonZustand.aktiv: boolean`; `Lage.personen[].aktiv`; Bedingung `{ person; aktiv: boolean }`; Wirkung `{ person; aktiv: true }`.

- [ ] **Step 1: Failing tests** (Test-Szenario um Betroffenen `spaet` mit `aktiv: false`, Marker am Start, ergänzen; Regel `r_aktiv`: `wenn` beliebig wahr, `nachSekunden: 10`, Wirkung `{person:'spaet',aktiv:true}`):
  - `alleBetroffenen` ist erfüllt, obwohl `spaet` verborgen/inaktiv ist.
  - `personenAmStandort` enthält `spaet` erst nach Auslösen der Regel.
  - `ansprechen`, `betreuung`, `uebergabe` auf inaktive Person → Rückmeldung, Zustand unverändert.
  - `auswerten(z).personen` enthält `spaet` nicht, solange inaktiv; nach Aktivierung schon.
  - Bedingung `{person:'spaet',aktiv:true}` wechselt von falsch auf wahr.
  - Validierung: Wirkung `{person:'x',aktiv:false}` → Fehler (nur `true` erlaubt).
- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3: Implementieren.** `starte`: `aktiv: p.aktiv ?? true`. `alleBetroffenen` filtert `aktiv`. Wirkung setzt `aktiv = true` und protokolliert nichts Eigenes (Meldung kommt aus der Regel). `personenAmStandort` und die eingebauten Aufträge prüfen `aktiv`. Feedback: Personen und `erreichbar` nur aktive. Validierung kennt Feld, Bedingung und Wirkung.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** Commit `Sim: Personen, die erst bei Ausbreitung zur Lage gehören`.

### Task 4: Würfel in Start, Feedback und Oberfläche

**Files:**
- Modify: `src/einsatz/sim/zustand.ts`, `src/einsatz/feedback/auswerten.ts`, `src/einsatz/ui/einsatz.ts`, `src/einsatz/ui/feedback.ts`, `src/styles/app.css` (nur falls nötig), `src/einsatz/__tests__/hilfen.ts`, `mvp.test.ts`, `kellerbrand.test.ts`, `wege.test.ts`, `validierung.test.ts`
- Test: `src/einsatz/__tests__/sim.test.ts`

**Interfaces:**
- Consumes: Task 1 `aufloesen`, `grundlage`, `wuerfelVon`.
- Produces:
  - `starte(szenario, fz, wahl, wurf?: { ergebnis: WuerfelErgebnis; ausgangslage: string[] })`; `Zustand.wurf: { ergebnis; ausgangslage }` (ohne Angabe `{ ergebnis: {}, ausgangslage: [] }`).
  - `Feedback.ausgangslage: string[]`.
  - Testhilfe `fest(roh: unknown, werte?: Partial<WuerfelErgebnis>): Szenario` in `hilfen.ts` = `aufloesen(roh, { fest: { ...grundlage(wuerfelVon(roh)), ...werte } }).szenario`.

- [ ] **Step 1: Failing test:** `starte(..., { ergebnis:{a:'x'}, ausgangslage:['Brand 1. OG'] })` → `auswerten(z).ausgangslage` = `['Brand 1. OG']`; ohne `wurf` → `[]`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3: Implementieren.** Bestehende Szenario-Tests nutzen `fest(mvp)` / `fest(kb)` statt `mvp as Szenario`. UI: `alarm(roh, festWerte?)` ruft `aufloesen(roh, { fest: festWerte })` auf und reicht `wurf` an `starte`. Feedback-Bildschirm: Karte „Ausgangslage“ ganz oben (Liste der Beschreibungen, ausgeblendet wenn leer); Knopf „Gleiche Lage nochmal“ neben „Neuer Einsatz“ startet `alarm(roh, z.wurf.ergebnis)` mit gleicher Fahrzeugwahl und gleichem Modus.
- [ ] **Step 4:** `npm test` grün; `npm run dev`, im Browser beide Szenarien bis Feedback, Knopf „Gleiche Lage nochmal“ prüfen.
- [ ] **Step 5:** Commit `UI: Ausgangslage im Feedback, gleiche Lage nochmal`.

### Task 5: Kellerbrand Gewerbe – Würfel und Ausbreitung

**Files:**
- Modify: `data/szenarien/kellerbrand-gewerbe/szenario.json`
- Test: `src/einsatz/__tests__/kellerbrand.test.ts`

**Interfaces:**
- Consumes: Tasks 1–4 (`fest`, `aktiv`, `pruefeSzenarioRoh`).

Würfel (erster Wert = heute): `vermisst` `ja`(7)/`nein`(3); `fundort` `lager`/`werkstatt`/`heizraum` (`mr_keller`-Dauer 180/150/240 s, Rückmeldung, Hausmeister-Hinweis); `gefahrstoff` `keiner`(2)/`gasflaschen`(1)/`loesemittel`(1); `eg_rauch` `leicht`(Rauch 1)/`stark`(Rauch 2); `hlf` `normal` 180/`spaet` 300. Neue Regeln `r_ins_eg`, `r_gasflaschen`, `r_loesemittel` (ersetzt `r_ausbreitung` per `nurWenn`), Aktionen `kuehlen`, `brand_eg`; `ende` + `{bereich:'eg',feuerHoechstens:0}`. Gefahr-Overlay (`overlays/gefahr.png`) am Kellerabgang nur bei Gasflaschen/Lösemittel. Person `mitarbeiter`, `mr_keller`, `r_mitarbeiter` nur bei `vermisst=ja`. Werte laut Spec Abschnitt 9.

- [ ] **Step 1: Failing tests:**
  - `pruefeSzenarioRoh(kb, FZ).fehler` = `[]`.
  - Bestehender Durchlauf mit `fest(kb)` endet weiter mit `endbedingung`.
  - `fest(kb,{vermisst:'nein'})`: ohne Menschenrettung, Brand löschen + lüften → `endbedingung`.
  - `fest(kb,{gefahrstoff:'gasflaschen'})`: 240 s nach Eintreffen ohne `kuehlen` → Verschlechterung `r_gasflaschen` im Protokoll, Keller-Feuer 3.
  - Ausbreitung: nur warten bis `r_ins_eg` auslöst → `eg.feuer >= 1`; danach `brand_keller`, `brand_eg`, Lüftung, Übergabe → `endbedingung`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Szenario-Datei umsetzen.
- [ ] **Step 4:** `npm test`, `npm run pruefen` grün.
- [ ] **Step 5:** Commit `Szenario kellerbrand-gewerbe: Würfel und Ausbreitung`.

### Task 6: Platzhalter-Panorama „vorne“ mit weiteren Fenstern

**Files:**
- Modify: `tools/platzhalter/erzeuge_platzhalter.py`, `data/szenarien/zimmerbrand-mfh/bilder/vorne.jpg` (überschreiben; freigegeben)

- [ ] **Step 1:** In `vorne()` Fenster mit festen Koordinaten zeichnen und im Docstring/Kommentar tabellieren: 2. OG links (yaw 0.2, pitch 0.44, wie heute), 2. OG rechts, 1. OG links, 1. OG rechts, 3. OG links. Positionen so wählen, dass sie in der bestehenden Fassade liegen.
- [ ] **Step 2:** `python3 tools/platzhalter/erzeuge_platzhalter.py` ausführen; nur geänderte Bilder committen (`git status` prüfen; unveränderte Dateien nicht anfassen).
- [ ] **Step 3:** Bild ansehen (Read-Tool auf `vorne.jpg`): Fenster an den Koordinaten, Yaw-Skala lesbar.
- [ ] **Step 4:** Commit `Platzhalter: Fassade vorne mit Fenstern für alle Brandwohnungen`.

### Task 7: Zimmerbrand MFH – Würfel und Ausbreitung

**Files:**
- Modify: `data/szenarien/zimmerbrand-mfh/szenario.json`
- Test: `src/einsatz/__tests__/mvp.test.ts`

**Interfaces:**
- Consumes: Tasks 1–4, Fensterkoordinaten aus Task 6.

Würfel laut Spec Abschnitt 8 (`brandwohnung`, `anfang`, `vermisste`, `fundort`, `fenster`, `dlk`, `rtw`, `hydrant`), neue Bereiche `whg_nachbar`, `whg_darueber`, Person `oben` (`aktiv: false`), Regeln `r_ueberschlag`, `r_rauch_darueber`, `r_nachbar_ausbreitung`, Aktionen `brand_darueber`, `mr_darueber`, `brand_nachbar`; Regeln/Aktionen zu `mutter`/`fenster` mit demselben `nurWenn` wie die Person; `ende` ergänzt. Overlays je Brandwohnung an den Fenstern aus Task 6.

- [ ] **Step 1: Failing tests:**
  - `pruefeSzenarioRoh(mvp, FZ).fehler` = `[]`.
  - Bestehende Durchläufe mit `fest(mvp)` grün.
  - Große Lage `fest(mvp,{brandwohnung:'1og_rechts',anfang:'nachbar_brennt',dlk:'keine',vermisste:'eins',fenster:'nicht_da'})` bis `endbedingung`; Alarm-Meldebild enthält `1. OG`.
  - Ausbreitung: warten bis `r_ueberschlag` → `whg_darueber.feuer >= 1`, Person `oben` aktiv, Meldung mit `3. OG links`; danach löschen, `mr_darueber`, Übergaben → `endbedingung`.
  - Bei `vermisste:'eins'` existiert keine Person `mutter`, und keine Aussage der Anruferin enthält „zwei“.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Szenario-Datei umsetzen.
- [ ] **Step 4:** `npm test`, `npm run build` grün; im Browser drei Durchläufe starten, Overlays am richtigen Fenster prüfen.
- [ ] **Step 5:** Commit `Szenario zimmerbrand-mfh: Würfel und Ausbreitung`.

### Task 8: Dokumentation

**Files:**
- Modify: `docs/design.md` (neuer Abschnitt 12 „Würfel und wachsende Lagen“: Formate aus Spec 5.1–5.6, Prüfung, Feedback), `README.md` (ein Absatz: Würfel in `szenario.json`, `npm run pruefen` prüft alle Kombinationen)

- [ ] **Step 1:** Texte ergänzen.
- [ ] **Step 2:** `npm run build` grün.
- [ ] **Step 3:** Commit `Doku: Würfel und wachsende Lagen`, Push.
