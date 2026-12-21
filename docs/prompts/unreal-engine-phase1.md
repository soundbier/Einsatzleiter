# Prompt: Nachbau in Unreal Engine 5.9 (Phase 1)

Für Claude Code, lokal unter Windows. Vor dem Einfügen `[ARBEITSORDNER]` (z. B. `C:\Projekte`) und `[UE_PFAD]` (z. B. `C:\Program Files\Epic Games\UE_5.9`) ersetzen. Voraussetzungen: Visual Studio 2022 mit „Spieleentwicklung mit C++“, Git mit Git LFS, Node ≥ 22.18.

Hinweis: Der Prompt ist für ein Werkzeug mit echtem Zugriff auf den Rechner (es klont, baut, führt Befehle aus und schreibt Dateien). Vor dem Einfügen Pfade, Rechte, verbotene Aktionen und Stoppbedingungen prüfen.

```xml
<context>
Bestehendes Projekt: „Einsatzleiter-Trainer“, eine Web-App mit TypeScript und Vite unter https://github.com/soundbier/Einsatzleiter.git (Branch main). Es ist ein Planspiel für Feuerwehr-Gruppenführer nach FwDV 3 (Erkunden → Beurteilen → Befehlen). Heute erkundet man feste 360°-Panoramen; Ziel ist eine frei begehbare 3D-Welt in Unreal Engine 5.9.

Arbeitsorte:
- Web-Repo: nach [ARBEITSORDNER]\Einsatzleiter klonen (`git clone https://github.com/soundbier/Einsatzleiter.git`); existiert der Ordner schon, nur `git pull`.
- UE-Projekt: existiert noch nicht. Lege es neu an unter [ARBEITSORDNER]\EinsatzleiterUE (Projektname `EinsatzleiterUE`).
- Engine: [UE_PFAD] (z. B. C:\Program Files\Epic Games\UE_5.9).

Quelle der Wahrheit im Web-Repo (nur lesen):
- data/fahrzeuge.json: Fahrzeuge mit Besatzung, Rollen, Standard-Trupps, Mitteln, `pumpe`, `wassertank`, `durchfluss`
- data/szenarien/<id>/szenario.json: Punkte, Bereiche (Feuer/Rauch 0–3), Personen mit Aussagen, Aktionen mit Wegen, Regeln (Verschlechterungen), Kräfte, Endbedingung; dazu Würfel (`wuerfel`, `nurWenn`, `$je`, `{PLATZHALTER}`)
- src/einsatz/modell/ (Typen, Bedingungen, Würfel auflösen, Validierung), src/einsatz/sim/ (deterministische Simulation: starte, schritt, befehl, Denkpause, Wasser), src/einsatz/feedback/auswerten.ts
- docs/design.md: Abschnitte 5, 6, 10–13 beschreiben die Regeln vollständig
Lies diese Dateien zuerst und fasse die Simulationsregeln in höchstens 20 Zeilen zusammen, bevor du Code schreibst.
</context>

<goal>
Phase 1 (nur diese Phase): ein spielbarer Vertical Slice des Szenarios „zimmerbrand-mfh“ in UE 5.9, Windows, C++.
Fertig, wenn ein Spieler:
1. im Startmenü Fahrzeuge (Ausrückeordnung) und „Wasser realistisch“ wählt,
2. als Gruppenführer in Ich-Perspektive (WASD, Maus) frei um das Mehrfamilienhaus, in den Hauseingang und in den Treppenraum laufen kann,
3. Personen per Taste E anspricht und ihre Aussagen liest,
4. Rauch und Feuer an den Fenstern der betroffenen Bereiche sieht (Stufe 0–3 bestimmt Stärke und Sichtbarkeit),
5. über ein Befehlsmenü (Tab) Aufträge wie in Modus B der Web-App gibt und Rückmeldungen im Funkprotokoll liest,
6. eine Denkpause nutzen kann und am Ende eine Auswertung bekommt (Personen, Verschlechterungen, Zeitstrahl, Ausgangslage).
</goal>

<architecture>
- Projekt anlegen ohne Editor-Assistenten: `EinsatzleiterUE.uproject` (EngineAssociation "5.9"), Source/EinsatzleiterUE.Target.cs, Source/EinsatzleiterUEEditor.Target.cs, Primärmodul `EinsatzleiterUE` und Modul `EinsatzSim` jeweils mit Build.cs. Danach Projektdateien erzeugen und mit [UE_PFAD]\Engine\Build\BatchFiles\Build.bat `EinsatzleiterUEEditor Win64 Development` bauen. Plugins: nur „PythonScriptPlugin“ und „Niagara“ in der .uproject aktivieren.
- Simulation im C++-Modul `EinsatzSim` ohne Abhängigkeit zu Actors oder UObjects (reine Structs und Funktionen, entspricht src/einsatz/sim). Daten liest es aus Content/Daten/, kopiert aus dem Web-Repo durch ein Skript Tools/kopiere-daten.ps1, nicht von Hand.
- Gleichverhalten über Golden Files: Lege im Web-Repo scripts/exportiere-golden.ts an. Es exportiert für die bestehenden Durchspiel-Tests (src/einsatz/__tests__/mvp.test.ts, wasser.test.ts) Befehlsfolge, feste Würfelwerte, Protokoll und Endzustand als JSON nach EinsatzleiterUE\Tests\Golden\ (Ausführen mit `node scripts/exportiere-golden.ts`, Node ≥ 22.18). UE-Automation-Tests (`IMPLEMENT_SIMPLE_AUTOMATION_TEST`) spielen jede Befehlsfolge in EinsatzSim nach und vergleichen Protokoll und Endzustand exakt.
- Welt: Lege im UE-Projekt Content/Daten/zimmerbrand-mfh/welt.json an (3D-Positionen der Erkundungspunkte, Gebäudemaße EG + 3 OG, 2 Wohnungen je Geschoss links/rechts, Fenster je Bereich, Türen, Treppenraum, Personen-Standorte, Hydrant, Straße und Garten laut den Lagebeschreibungen in szenario.json). Ein Editor-Python-Skript Tools/baue_ebene.py erzeugt daraus die Graubox-Ebene (`UnrealEditor-Cmd.exe EinsatzleiterUE.uproject -run=pythonscript -script=Tools/baue_ebene.py`), nur mit Engine-Basismeshes und Engine-Materialien.
- Oberfläche in C++ mit Slate. Keine Blueprints mit Logik; Blueprint-Assets höchstens als dünne Hüllen, die das Python-Skript anlegt.
- Rauch und Feuer: Niagara-Systeme aus den Engine-Vorlagen, gesteuert über einen C++-Actor je Bereich, der Stufe 0–3 aus dem Sim-Zustand liest.
- Echtzeit: Der GameMode ruft `Schritt(dt)` im Tick auf und spiegelt den Zustand in die Welt; Befehle gehen nur über `Befehl(…)`.
- Versionsverwaltung: git-Repo im UE-Projekt mit Unreal-üblicher .gitignore (Binaries, Intermediate, Saved, DerivedDataCache) und Git LFS für .uasset/.umap; nach jedem Meilenstein ein Commit. Nichts pushen.
</architecture>

<constraints>
- Im Web-Repo ausschließlich scripts/exportiere-golden.ts anlegen; dort sonst nichts ändern, nichts committen, nichts pushen.
- Keine Regel neu erfinden: Weicht die C++-Simulation von der TypeScript-Simulation ab, gilt TypeScript. Unklare Stellen melden statt raten.
- Das UE-Spiel umfasst nur den Einsatzmodus; der Fragenmodus (src/fragen/, data/fragen.csv) wird nie übernommen.
- Keine Features über Phase 1 hinaus (kein Modus A, kein Kellerbrand, keine laufenden KI-Figuren: Personen sind statische Platzhalter, der Fortschritt der Trupps steht im Protokoll).
- Keine Modelle oder Logos realer Fahrzeughersteller; Fahrzeuge sind beschriftete Graubox-Körper.
- Halte an und frage, bevor du: weitere Plugins aktivierst oder Abhängigkeiten hinzufügst, Dateien außerhalb von [ARBEITSORDNER]\EinsatzleiterUE löschst, Engine-Dateien oder globale Einstellungen änderst.
</constraints>

<milestones>
Jeden Meilenstein mit Nachweis abschließen (Befehl + gekürzte Ausgabe), dann anhalten und kurz berichten:
1. Repo geklont, Zusammenfassung der Regeln, UE-Projekt angelegt und kompiliert. STOPP zur Freigabe.
2. EinsatzSim mit Würfeln und Wasser in C++; alle Golden-File-Tests grün (`UnrealEditor-Cmd.exe EinsatzleiterUE.uproject -ExecCmds="Automation RunTests EinsatzSim;Quit" -unattended -nullrhi`). STOPP zur Freigabe.
3. welt.json und Graubox-Ebene; je ein Screenshot (HighResShot) von jedem Erkundungspunkt aus szenario.json. STOPP zur Freigabe.
4. Spieler-Pawn, Interaktion (E), Rauch und Feuer je Bereich, Befehlsmenü, Funkprotokoll, Denkpause, Auswertung. Ein Durchlauf von Alarm bis Ende per Automation-Test (skriptgesteuerte Befehle) plus Screenshots von Startmenü, Spiel und Auswertung.
</milestones>

<stop_conditions>
- Schlägt derselbe Build oder Test 3-mal fehl: anhalten, Ursache und Lösungsvorschlag nennen.
- Fehlt die Engine unter [UE_PFAD] oder Visual Studio mit C++-Workload: sofort anhalten und melden.
- Bei jedem STOPP auf meine Antwort warten. Nach Meilenstein 4 enden; keine Phase 2 beginnen.
</stop_conditions>

<output_format>
Bericht je Meilenstein, höchstens 12 Zeilen: angelegte oder geänderte Dateien, ausgeführte Befehle mit Ergebnis, offene Abweichungen zwischen C++ und TypeScript, Entscheidungen, die ich prüfen sollte.
</output_format>
```
