import { describe, expect, it } from 'vitest';
import kb from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import { auswerten, sollBilanz } from '../feedback/auswerten.ts';
import { befehl, paAuftraege, rueckzugsdruck, starte, type Zustand } from '../sim/index.ts';
import { fest, laufe, letzte } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

/** Kellerbrand mit laufender Kühlung unter PA (bindet den Trupp dauerhaft) */
function imKeller(): Zustand {
  let z = starte(fest(kb, { gefahrstoff: 'gasflaschen' }), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
  z = befehl(z, { art: 'sicherheitstrupp' });
  z = befehl(z, { art: 'aktion', aktionId: 'brand_keller' });
  expect(paAuftraege(z)).toHaveLength(1);
  return z;
}

describe('Atemschutzüberwachung', () => {
  it('Druckabfrage meldet den Druck und verschiebt die nächste Abfrage', () => {
    let z = laufe(imKeller(), 60);
    const id = paAuftraege(z)[0].id;
    z = befehl(z, { art: 'druckabfrage', auftragId: id });
    const a = z.auftraege.find((x) => x.id === id)!;
    expect(a.pa!.abfragen).toHaveLength(1);
    expect(a.pa!.abfragen[0].druck).toBeLessThan(300);
    expect(a.pa!.naechste).toBe(z.zeit + 600);
  });

  it('Rückzug dauert, das benutzte Gerät bleibt verbraucht', () => {
    let z = laufe(imKeller(), 100);
    const gebunden = z.mittel.pa.gebunden;
    z = befehl(z, { art: 'zurueckziehen', mitglied: paAuftraege(z)[0].einheit[0] });
    expect(z.mannschaft.filter((m) => m.aufgabe.art === 'rueckzug')).toHaveLength(2);
    z = laufe(z, 121);
    expect(z.mannschaft.some((m) => m.aufgabe.art === 'rueckzug')).toBe(false);
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringMatching(/Restdruck \d+ bar/) });
    expect(z.mittel.pa.gebunden).toBe(gebunden);
  });

  it('Rückzugsdruck liegt über dem Restdruckwarner und steigt mit dem Weg', () => {
    expect(rueckzugsdruck(0)).toBeGreaterThan(55);
    expect(rueckzugsdruck(300)).toBeGreaterThan(rueckzugsdruck(60));
  });
});

describe('Lagemeldung und Übergabe', () => {
  const neu = () => laufe(starte(fest(kb), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' }), 1);
  const nr = (z: Zustand, text: string) => z.szenario.lagemeldung!.findIndex((a) => a.text.includes(text));

  it('wertet falsche und fehlende Aussagen', () => {
    let z = neu();
    z = befehl(z, { art: 'meldung', an: 'leitstelle', aussagen: [nr(z, 'Dachstuhl')] });
    expect(z.meldungen).toHaveLength(1);
    expect(z.meldungen[0].falsch).toEqual(['Dachstuhlbrand']);
    expect(z.meldungen[0].fehlend).toContain('Kellerbrand im Gewerbegebäude');
    expect(auswerten(z).fragen.flatMap((f) => f.ids)).toContain('GF1-077');
  });

  it('ohne Aussage und ohne Zugführer vor Ort gibt es keine Meldung', () => {
    let z = neu();
    z = befehl(z, { art: 'meldung', an: 'leitstelle', aussagen: [] });
    z = befehl(z, { art: 'meldung', an: 'zugfuehrer', aussagen: [0] });
    expect(z.meldungen).toEqual([]);
    z = laufe(z, 600);
    z = befehl(z, { art: 'meldung', an: 'zugfuehrer', aussagen: [0] });
    expect(z.meldungen).toMatchObject([{ an: 'zugfuehrer' }]);
  });
});

describe('Bewertung mit Musterlösung', () => {
  const start = () => starte(fest(kb), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
  const stand = (z: Zustand, text: string) => auswerten(z).soll.find((s) => s.text.includes(text))?.stand;

  it('unterscheidet rechtzeitig, zu spät, fehlt und offen', () => {
    let z = befehl(laufe(start(), 10), { art: 'sicherheitstrupp' });
    expect(stand(z, 'Sicherheitstrupp')).toBe('rechtzeitig');
    expect(stand(z, 'Wasserversorgung')).toBe('offen');
    z = laufe(z, 180);
    expect(stand(z, 'Wasserversorgung')).toBe('fehlt');
    z = befehl(z, { art: 'aktion', aktionId: 'wasser_hof' });
    expect(stand(z, 'Wasserversorgung')).toBe('spaet');
    expect(stand(z, 'Überdrucklüftung')).toBeUndefined();
  });

  it('nicht gestartete Übung: offene Maßnahmen zählen nicht', () => {
    expect(sollBilanz(auswerten(befehl(start(), { art: 'abbruch' }))).gesamt).toBe(0);
  });
});
