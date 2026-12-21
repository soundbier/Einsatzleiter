# Einsatzleiter-Trainer – Übersicht für den Nachbau in Unreal Engine 5.9

Stand: 2026-12-21. Zusammenfassung der Web-App als Ausgangspunkt für die UE-Entwicklung. Maßgeblich bleiben der Code in `src/einsatz/` und `docs/design.md`; bei Abweichungen gilt der Code. Startprompt für Claude Code: `docs/prompts/unreal-engine-phase1.md`.

## 1. Worum es geht

Ein Übungs-Planspiel für Feuerwehr-Gruppenführer. Der Spieler ist Fahrzeugführer und trainiert den Führungsvorgang nach FwDV 3: **Erkunden → Beurteilen → Befehlen**. Fehler und Zögern verschlechtern die Lage in Echtzeit, am Ende gibt es eine Auswertung.

Zwei Module:

| Modul | Inhalt |
|---|---|
| **Fragenmodus** | 199 Fragen (NABK-Lernunterlagen GF I/GF II) aus `data/fragen.csv`; Quiz (sc/mc) und Karteikarten (frei); Leitner-Lernstand 1–5 |
| **Einsatzmodus** | Kern des Spiels: Szenario erkunden, Mannschaft führen, Befehle geben, Feedback |

Heute: statische Web-App (TypeScript, Vite, Photo Sphere Viewer), Erkundung über feste 360°-Panoramen. Ziel in UE: frei begehbare 3D-Welt, Logik bleibt gleich.

## 2. Spielablauf Einsatzmodus

```
Startmenü ─► Alarm ─► Szene (Echtzeit) ─► Feedback
```

1. **Startmenü:** Ausrückeordnung wählen (mehrere Fahrzeuge, auch mehrfach; erstes = eigenes Fahrzeug, weitere treffen je +90 s ein), Befehlsmodus A oder B, Schalter „Wasser realistisch“.
2. **Alarm:** Stichwort, Adresse, Meldebild, mitalarmierte Kräfte. Szenario wird zufällig gewählt und **ausgewürfelt** (Brandort, Vermisste, Eintreffzeiten …).
3. **Szene:** Zeit läuft 1:1 ab Eintreffen (t = 0).
   - Erkunden: zwischen Punkten wechseln, Personen ansprechen (Aussagen, teils wichtig).
   - Mannschaft: jede Person hat genau eine Aufgabe (frei / Betreuung / Einsatz). Trupps = 2 Personen.
   - Befehlen: Modus A (5 Schritte Einheit → Auftrag → Mittel → Ziel → Weg, mit Befehlssatz-Vorschau) oder Modus B (fertige Aktionsknöpfe).
   - Nachalarmieren (Fahrzeuge, Rettungsdienst), Einheit zurückziehen, Denkpause, Übung beenden.
   - Meldungen/Funkprotokoll, Wasserstand je Fahrzeug.
4. **Feedback:** Personen (gefunden/gerettet/übergeben, Zeiten, Endzustand), ausgelöste Verschlechterungen mit Grund, Zeitstrahl (Befehle, Rückmeldungen, Denkpausen), unvollständige Befehle (Modus A), besuchte Punkte/gehörte Aussagen, gewürfelte Ausgangslage; „Gleiche Lage nochmal“.

## 3. Simulation (das Herzstück – 1:1 portieren)

Reine, deterministische Funktionen ohne UI (`src/einsatz/sim/`):

```
starte(szenario, fahrzeuge, wahl, wurf) → Zustand
schritt(zustand, dtSek)                 → Zustand   (UI ruft alle 250 ms auf)
befehl(zustand, befehl)                 → Zustand
setzeDenkpause(zustand, an)             → Zustand
istBeendet(zustand)                     → bool
auswerten(zustand)                      → Feedback   (feedback/auswerten.ts)
```

**Befehle** (`engine.ts`): `auftrag` (Modus A), `aktion` (Modus B), `betreuung`, `sicherungstrupp`, `uebergabe`, `nachalarm`, `nachalarmRettungsdienst`, `zurueckziehen`, `gehe`, `ansprechen`, `abbruch`.

**Reihenfolge in `schritt`:** Eintreffen → Wasserverbrauch → fertige Aufträge (Wirkungen) → Regeln (nur ohne Denkpause) → Endprüfung.

**Kernregeln:**
- **Aufträge:** Prüfung (Einheit frei, Mittel da, Voraussetzung) → binden → läuft `dauer` je Weg → Wirkungen + Rückmeldung → `nachEnde` frei oder gebunden (Status `laeuft` → `haelt`/`erledigt`, Zurückziehen → `abgebrochen`).
- **Modus A unvollständig:** Ziel oder Pflichtmittel fehlt → Rückfrage, nicht ausgeführt. Weg fehlt → Standardweg.
- **Verschlechterungsregeln:** Bedingung `wenn` + Schwelle `nachSekunden`; Akkumulator wächst nur ohne Denkpause; löst genau einmal aus.
- **Denkpause:** stoppt nur Regel-Akkumulatoren; Zeit, Aufträge, Anfahrten laufen weiter.
- **Sicherungstrupp:** Innenangriffe ohne Sicherungstrupp werden abgelehnt („Kein Sicherungstrupp gestellt – wir gehen so nicht vor!“). Sicherungstrupp darf Aufgaben am Eingang (Lüftung) übernehmen.
- **Rauchschutzvorhang** als Vorab-Teilaufgabe (+45 s).
- **Betreuung:** Zeugen bis 3 je Betreuer, Betroffene 1:1; Übergabe an Rettungsdienst mit Kapazität.
- **Wasser realistisch:** Tanks je Fahrzeug, Durchfluss je Rohr (Angriff/Nachlöschen); Tank leer → Löschangriff bricht ab + Verschlechterung; Versorgungsauftrag macht Fahrzeug unbegrenzt.
- **Personenstatus** steigt nur: verborgen < sichtbar < gefunden < gerettet < übergeben. Personen mit `aktiv: false` kommen erst per Regel hinzu (Ausbreitung).
- **Bereiche:** Feuer und Rauch je 0–3, `gelueftet`.

**Bedingungssprache** (`modell/bedingungen.ts`): `alle`, `eine`, `nicht`, Person (status/betreut/zustandMindestens/aktiv), Bereich (feuer/rauch Mindestens/Hoechstens, gelueftet), `aktionLaeuft` (+ `ueber`), `aktionErledigt`, `fahrzeugVorOrt`, `rettungsdienstVorOrt`, `alleBetroffenen`.
**Wirkungen** (`sim/wirkungen.ts`): Personenstatus/-zustand/-aktiv, Bereich feuer/rauch (absolut oder Stufe), gelüftet, Meldung.

**Würfel** (`modell/aufloesen.ts`): Vor `starte` wird die Rohform (`wuerfel`, `nurWenn`, `$je`, `{PLATZHALTER}`) in ein festes Szenario aufgelöst. Die Simulation kennt keine Würfel.

## 4. Daten (bleiben Datendateien)

| Datei | Inhalt |
|---|---|
| `data/fahrzeuge.json` | MTW, ELW 1, TSF, TSF-W, LF 20, HLF 20, TLF 3000, DLK 23/12: Besatzung, Rollen, Standard-Trupps, Mittel (`mittelJePerson`), Pumpe, Tank, Durchfluss; unsichere Normwerte markiert |
| `data/szenarien/zimmerbrand-mfh/` | MVP: 4 Punkte (vorne, eingang, treppenraum, rueckseite), 6 Personen, 9 Aktionen, 10 Regeln, 6 Würfel |
| `data/szenarien/kellerbrand-gewerbe/` | 2 Punkte (hof, kellerabgang), 2 Personen, 6 Aktionen, 4 Regeln, 5 Würfel |
| `data/fragen.csv` | Fragenkatalog, `;`-getrennt, UTF-8 |

Szenario-Aufbau: `alarm`, `punkte` (Bild, Blick, Verbindungen mit yaw/pitch, Lagebeschreibung), `bereiche`, `overlays` (Rauch/Feuer/Gefahr mit `sichtbarWenn`), `personen` (Art, Status, Zustand, Marker, Aussagen), `aktionen` (Auftrag, Ziel, Einheit, Mittel, Wege mit Dauer, Voraussetzung, Wirkungen, Rückmeldung, Knopf), `regeln`, `kraefte` (alarmiert, Nachalarm, Rettungsdienst), `ende`, `maxSpielzeit`, `wuerfel`. Winkel in Radiant, Zeiten in Sekunden.

Prüfung: `modell/validierung.ts` (Schema, Referenzen, Erreichbarkeit, jede Würfelkombination) – im Web-Build Pflicht, in UE als Editor-/Ladeprüfung übernehmen.

## 5. Abbildung auf Unreal Engine 5.9

| Web-App | UE 5.9 |
|---|---|
| `sim/`, `modell/`, `feedback/` (TS, rein) | C++-Modul `EinsatzSim` ohne UObject/Actor-Abhängigkeit (Structs + freie Funktionen) |
| JSON-Daten, `import.meta.glob` | `Content/Daten/` (per Skript aus dem Web-Repo kopiert), Laden mit `Json`/`JsonUtilities` |
| Vitest-Tests (`mvp`, `wasser`, `sim` …) | Automation-Tests + Golden Files (Befehlsfolge → Protokoll/Endzustand aus der TS-Sim exportiert) |
| `setInterval` 250 ms → `schritt` | GameMode-Tick → `Schritt(dt)`, Zustand in die Welt spiegeln |
| Panorama-Punkte + Verbindungen | Begehbare Level-Bereiche; Punkte = Trigger-Zonen für `gehe`/Erkundung |
| Personen-Marker (yaw/pitch) | Personen-Actors, Interaktion per Taste (E) → `ansprechen`, Popup |
| Overlays Rauch/Feuer + `sichtbarWenn` | Niagara-Systeme je Bereich, Stärke aus Stufe 0–3 |
| DOM-UI (Mannschaft, Befehl A/B, Meldungen, Feedback) | UMG/CommonUI oder Slate |
| `localStorage` (Lernstand) | `USaveGame` |
| Zufall in `aufloesen` | `FRandomStream` mit Seed (für „Gleiche Lage nochmal“) |

Wichtig für die Portierung:
- **Gleichverhalten:** Bei Abweichung gilt die TypeScript-Sim. Erst Golden-File-Tests grün, dann Welt/UI.
- **Inhalte bleiben Daten:** neue Szenarien ohne Code-Änderung. Für 3D zusätzlich je Szenario eine Weltbeschreibung (z. B. `welt.json`: Positionen der Punkte, Gebäude, Fenster je Bereich, Personen-Standorte, Hydrant).
- **Logik nicht in Blueprints.**
- **Keine realen Herstellermodelle/Logos**; Inhalte sind fiktive Übungslagen.

## 6. Empfohlene Reihenfolge

1. UE-C++-Projekt anlegen, `EinsatzSim` portieren (inkl. Würfel, Wasser, Sicherungstrupp, Betreuung).
2. Golden Files aus der TS-Sim exportieren, Automation-Tests grün.
3. Graubox-Level `zimmerbrand-mfh` aus `welt.json` erzeugen.
4. Spieler (Ich-Perspektive), Interaktion, Rauch/Feuer, Befehlsmenü (Modus B), Funkprotokoll, Denkpause, Feedback → spielbarer Vertical Slice.
5. Danach: Modus A, Kellerbrand, Fragenmodus, echte Assets.

## 7. Wo was steht

- Regeln komplett: `docs/design.md` Abschnitte 5, 6, 10–13
- Einzel-Specs: `docs/superpowers/specs/` (Ausrückeordnung, Truppführung/Betreuung, Löschwasser, Zufall/Ausbreitung)
- Sim-Code: `src/einsatz/sim/engine.ts`, `zustand.ts`, `mannschaft.ts`, `wasser.ts`, `wirkungen.ts`
- Modell: `src/einsatz/modell/typen.ts`, `bedingungen.ts`, `aufloesen.ts`, `validierung.ts`
- Durchspiel-Tests als Referenz: `src/einsatz/__tests__/mvp.test.ts`, `kellerbrand.test.ts`, `wasser.test.ts`
