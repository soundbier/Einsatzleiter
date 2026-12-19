# Löschwasser realistisch – Design (kurz)

Stand: 2026-12-19. Vom Nutzer freigegeben: „Abbruch bei leerem Tank, setz es so um“.

**Absicht:** Der Gruppenführer lernt, die Wasserversorgung früh zu befehlen. Ein Schnellangriff aus dem Tank ist nur eine Brücke, und ein TSF ohne Tank löscht erst, wenn die Wasserversorgung steht.

**Ansätze:** A) Bei leerem Tank bricht der Löschangriff ab (gewählt). B) Der Befehl wird abgelehnt, wenn das Wasser voraussichtlich nicht reicht. Verworfen, weil B den typischen Fehler „Schnellangriff ohne Nachschub“ nicht abbildet.

**Daten**
- `fahrzeuge.json`:
  - je Fahrzeug `pumpe: boolean` (TSF, TSF-W, LF 20, HLF 20, TLF 3000: ja; MTW, ELW 1, DLK: nein)
  - `wassertank.liter`: TSF-W 750, LF 20 2000, HLF 20 1600, TLF 3000 3000 (außer TLF als `unsicher` markiert)
  - oben `durchfluss`: `c-rohr` 130 l/min Angriff, 60 l/min Nachlöschen; `b-rohr` 400/200 (Herstellerstufen, unsicher)
- Szenario-Aktion: optional `wasser: "verbrauch" | "versorgung"`. Brandbekämpfung und Kühlen verbrauchen, die Wasserversorgung-Aktionen versorgen.

**Ablauf (nur wenn der Modus an ist)**
- Jedes Fahrzeug startet mit vollem Tank (0 l ohne Tank) und `versorgt = false`.
- **Beginn eines Verbrauchsauftrags:** Gewählt wird die erste passende Wasserquelle:
  1. das Fahrzeug der Einheit, wenn es eine Pumpe und Wasser oder Versorgung hat
  2. sonst ein versorgtes Fahrzeug
  3. sonst das Fahrzeug mit dem meisten Wasser
  Ohne Quelle lehnt die Einheit ab: „Kein Löschwasser – erst Wasserversorgung aufbauen!“
- **Verbrauch:** Solange der Auftrag läuft, gilt der Angriffswert je gebundenem Rohr, solange er hält, der Nachlöschwert. Ein versorgtes Fahrzeug verbraucht nichts aus dem Tank.
- **Tank leer:** Alle Verbrauchsaufträge an diesem Fahrzeug brechen ab. Ein laufender Auftrag bleibt ohne Wirkung, beim Nachlöschen endet er einfach. Dazu kommen die Rückmeldung „Wasser weg! Wir gehen zurück.“ und eine Verschlechterung „Löschangriff ohne gesicherte Wasserversorgung abgebrochen (<Fahrzeug>)“, die das Feedback wie gewohnt zeigt.
- **Versorgungsauftrag fertig:** Versorgt wird das Fahrzeug der Einheit, wenn es eine Pumpe hat, sonst das eigene Fahrzeug, sonst das erste Fahrzeug mit Pumpe. Dazu die Meldung „Wasserversorgung zum <Typ> steht.“

**Oberfläche:** Startmenü mit Schalter „Wasser realistisch“, standardmäßig an. In der Mannschaftskarte steht je Fahrzeug „Wasser 1.450 l“, „Wasser: versorgt“ oder „kein Tank“.

**Nicht-Ziele:** Schlauchlängen und Druckverluste, Pumpenleistung, mehrere Leitungen je Fahrzeug, Wasser bei Menschenrettung (das C-Rohr wird dort nur mitgeführt).

**Ausgeschalteter Modus:** Verhalten wie heute. In der Simulation ist der Standard aus, damit bestehende Tests unverändert bleiben.
