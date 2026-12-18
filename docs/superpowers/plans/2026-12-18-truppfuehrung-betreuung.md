# Truppführung, Sicherungstrupp, Betreuung, Mannschaftsübersicht – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vorhang beim Auftrag mitnehmen, Sicherungstrupp mit Softblock, wählbare Betreuung mit Sammelstelle, kompakte Mannschaftsübersicht.

**Architecture:** Sim-Logik in `src/einsatz/sim/` (rein, testbar mit vitest), Szenario-Schema in `modell/typen.ts` + `validierung.ts`, UI in `ui/einsatz.ts`.

**Tech Stack:** TypeScript, Vite, vitest.

**Spec:** `docs/superpowers/specs/2026-12-18-truppfuehrung-betreuung-design.md`

## Global Constraints
- Kein Übersteuern des Softblocks.
- Softblock-Text: „Kein Sicherungstrupp gestellt – wir gehen so nicht vor!“
- Zeugen je Betreuer max. 3; Betroffene 1:1.
- Vorab-Dauer Rauchschutzvorhang im MVP: 45 s.

## Review Focus
- Sicherungstrupp-Mitglied läuft Lüftung, dann Sicherungstrupp zurückziehen → Lüftung läuft weiter, Mitglied danach frei.
- Vorhang mitgewählt, aber Rauchschutz schon erledigt → Vorhang nicht gebunden, keine Zusatzzeit.
- Übergabe eines Betroffenen gibt nur dessen Betreuer frei; Zeugen-Betreuer behalten übrige Zeugen.
- Zurückziehen eines Zeugen-Betreuers setzt alle seine Zeugen auf „nicht betreut“.
- Zwei Fahrzeuge gleichen Typs → „1. HLF 20“/„2. HLF 20“ in Übersicht und Truppnamen.

---

### Task 1: Vorab-Teilaufgabe (Rauchschutzvorhang)
**Files:** `modell/typen.ts` (`Aktion.vorab?: { mittel: string; aktion: string; dauer: number }`, `Aktion.innenangriff?: boolean`, `Aktion.amEingang?: boolean`), `modell/validierung.ts`, `sim/engine.ts` (`fuehreAus`), `__tests__/sim.test.ts`, `test-szenario.ts` (Aktion `vorhang`, `rettung.vorab`), `szenario.json`.
- [ ] Test: Rettung mit `['pa','rauchschutzvorhang']` → zwei Aufträge; `vorhang` erledigt bei t=45, Rettung endet bei 60+45; Vorhang gebunden bis 45.
- [ ] Test: Vorab-Aktion schon erledigt → Vorhang ignoriert, Ende 60.
- [ ] Implementieren, Tests grün, Commit.

### Task 2: Sicherungstrupp + Softblock
**Files:** `sim/zustand.ts` (`Mitglied.sicherung: boolean`), `sim/mannschaft.ts` (`istFrei` schließt `sicherung` aus; `freiAmEingang`), `sim/engine.ts` (Befehl `{ art: 'sicherungstrupp'; einheit?: EinheitWahl }`, Softblock in `fuehreAus`, Zurückziehen-Sperre), Tests.
- [ ] Tests: ohne SiTr → Innenangriff abgelehnt mit Softblock-Text; nicht-Innenangriff läuft; SiTr bindet 2 PA; SiTr-Mitglied darf `amEingang`-Aktion; SiTr nicht zurückziehbar während Innenangriff läuft/hält; Review-Focus 1.
- [ ] Implementieren, Commit.

### Task 3: Betreuung mit Sammelstelle
**Files:** `sim/zustand.ts` (`Aufgabe.betreuung.personIds: string[]`), `sim/engine.ts`, `sim/mannschaft.ts` (`betreuerOptionen(z, personId)`), Tests.
- [ ] Tests: 3 Zeugen bei einem Betreuer ok, 4. abgelehnt; Betroffener nicht zu Zeugen-Betreuer; Review-Focus 3+4.
- [ ] Implementieren, Commit.

### Task 4: UI
**Files:** `ui/einsatz.ts`, `styles/app.css`, `sim/mannschaft.ts` (`fahrzeugName(z, f)`).
- [ ] Modus A: Auftrag „Sicherungstrupp“; Modus B: Knopf. Betreuer-Auswahl im Popup/Lagetext. Mannschaftsblöcke (details, Truppzeilen). Test für `fahrzeugName` (Review-Focus 5).
- [ ] `npm run build`, `npm test`, Sichtprüfung per Playwright-Screenshot, Commit, Push.
