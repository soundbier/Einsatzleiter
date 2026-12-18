# Eigene Ausrückeordnung Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mehrere eigene Fahrzeuge im Einsatzmodus wählbar, gestaffeltes Eintreffen, keine Doppelalarmierung.

**Architecture:** `Wahl.fahrzeug` wird zu `Wahl.fahrzeuge: string[]`; `starte()` legt alle eigenen Fahrzeuge an und kürzt die Szenario-Alarmierung über eine exportierte Hilfsfunktion, die auch die Alarmkarte nutzt. Startmenü bekommt Zählerzeilen.

**Tech Stack:** TypeScript, Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-18-ausrueckeordnung-design.md`

## Global Constraints
- Staffelabstand: 90 s je weiterem Fahrzeug (Index i → Eintreffen `i * 90`).
- Erstes Fahrzeug: `instanzId 'f1'`, `eigenes: true`, sofort vor Ort.
- Weitere eigene Fahrzeuge: `eigenes: false`.
- Vorbelegung im Menü: `['LF 20']`.

## Review Focus
- Nachalarm-ID-Kollision: `neueId(z,'f')` darf keine bereits vergebene `instanzId` erzeugen → `z.zaehler` nach dem Anlegen auf Anzahl Fahrzeuge setzen.
- Zwei gewählte DLK, Szenario alarmiert eine → beide eigenen kommen, Szenario-DLK entfällt (nicht negativ/doppelt).
- Gewählter Typ nicht im Szenario-`alarmiert` → Szenario-Liste unverändert.
- Leere Auswahl → `starte` wirft; UI-Knopf deaktiviert.
- Unbekannter Typ in `fahrzeuge` → `starte` wirft wie bisher.

---

### Task 1: Simulation – mehrere eigene Fahrzeuge

**Files:**
- Modify: `src/einsatz/sim/zustand.ts`
- Modify (Aufrufe `{ fahrzeug: X }` → `{ fahrzeuge: [X] }`): `src/einsatz/__tests__/sim.test.ts`, `mvp.test.ts`, `szene-marker.test.ts`
- Test: `src/einsatz/__tests__/sim.test.ts` (neuer `describe('Ausrückeordnung')`)

**Interfaces:**
- Produces: `interface Wahl { fahrzeuge: string[]; modus: Modus }`, `export const STAFFEL_S = 90`, `export function restAlarmierung(alarmiert: {typ:string;eintreffen:number}[], eigene: string[]): {typ:string;eintreffen:number}[]` (entfernt je Element von `eigene[1..]` **und** `eigene[0]` ein passendes Vorkommen, erstes Vorkommen zuerst).

- [ ] **Step 1: Failing tests** (testSzenario alarmiert `TSF @50`):
  - `starte(..., {fahrzeuge:['LF 20','MTW','DLK 23/12']})` → `fahrzeuge.map(f=>[f.instanzId,f.typ,f.eintreffen,f.eigenes])` beginnt mit `['f1','LF 20',0,true]`, `['f2','MTW',90,false]`, `['f3','DLK 23/12',180,false]`, dann `['f4','TSF',50,false]`.
  - `{fahrzeuge:['LF 20','TSF']}` → kein Fahrzeug mit `eintreffen 50`; genau ein `TSF`.
  - `restAlarmierung([{typ:'DLK 23/12',eintreffen:420}], ['LF 20','DLK 23/12','DLK 23/12'])` → `[]`.
  - Nach `befehl(z,{art:'nachalarm',typ:'LF 20'})` sind alle `instanzId` eindeutig.
  - `starte(..., {fahrzeuge:[]})` wirft.
- [ ] **Step 2:** `npx vitest run src/einsatz/__tests__/sim.test.ts` → FAIL.
- [ ] **Step 3:** In `starte()` implementieren; `z.zaehler = z.fahrzeuge.length` am Ende; Protokoll „X (eigenes Fahrzeug)“ nur für f1. Testaufrufe umstellen.
- [ ] **Step 4:** `npm test` → alle PASS.
- [ ] **Step 5:** Commit „Sim: mehrere eigene Fahrzeuge mit gestaffeltem Eintreffen“.

### Task 2: Daten + Startmenü + Alarmkarte

**Files:**
- Modify: `data/fahrzeuge.json` (DLK 23/12 `eigenesFahrzeugWaehlbar: true`)
- Modify: `src/einsatz/ui/einsatz.ts`, zugehöriges CSS (wo `.wahl` definiert ist)

**Interfaces:**
- Consumes: `Wahl.fahrzeuge`, `STAFFEL_S`, `restAlarmierung` aus Task 1 (über `../sim/index.ts` bzw. `zustand.ts`).

- [ ] **Step 1:** `wahlFahrzeug` → `let wahlFahrzeuge: string[] = ['LF 20']`. Startmenü: je wählbarem Typ Zeile `Typ  [−] n [+]  F/M`; `+` hängt an, `−` entfernt letztes Vorkommen; nur der Fahrzeugbereich wird neu gerendert (Modus-Wahl bleibt erhalten).
- [ ] **Step 2:** Unter der Liste: Reihenfolge „1. LF 20 (du) · 2. MTW +1:30 · …“ und „Stärke F/M = Summe“ (Summe aus `besatzung.fuehrer`/`mannschaft`). „Alarm auslösen“ `disabled` bei leerer Liste.
- [ ] **Step 3:** Alarmkarte: „Mitalarmiert“ aus `restAlarmierung(s.kraefte.alarmiert, wahlFahrzeuge)` + Rettungsdienst. `starte(..., { fahrzeuge: wahlFahrzeuge, modus })`.
- [ ] **Step 4:** `npm run build` → ohne Fehler (inkl. `pruefen`, `tsc`); `npm test` → PASS.
- [ ] **Step 5:** Im Browser (Playwright, `npm run dev`) prüfen: LF 20 + MTW + DLK wählen, Alarm → „Mitalarmiert“ ohne DLK; Szene zeigt MTW nach 1:30 vor Ort. Screenshot ansehen.
- [ ] **Step 6:** Commit „Startmenü: eigene Ausrückeordnung wählbar“.
