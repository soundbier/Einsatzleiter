import { describe, expect, it } from 'vitest';
import kaputt from '../../scripts/testdaten/fragen-kaputt.csv?raw';
import katalog from '../../data/fragen.csv?raw';
import { pruefeFragen, SPALTEN } from './validierung.ts';

const KOPF = SPALTEN.join(';');
const csv = (...zeilen: string[]) => [KOPF, ...zeilen].join('\n');

describe('pruefeFragen', () => {
  it('akzeptiert gültige mc- und frei-Fragen', () => {
    const r = pruefeFragen(csv(
      'X-1;GF;Recht;mc;Frage?;A;B;;;a,b;;;Q;2024',
      'X-2;GF;Recht;frei;Frage?;;;;;;Lösung;;Q;2024',
    ));
    expect(r.fehler).toEqual([]);
    expect(r.fragen.map((f) => f.richtig)).toEqual([['a', 'b'], []]);
    expect(r.fragen[0].antworten).toHaveLength(2);
  });
  it('akzeptiert sc mit genau einer richtigen Antwort', () => {
    const r = pruefeFragen(csv(
      'X-1;GF;Recht;sc;Frage?;A;B;C;;b;;;Q;2024',
      'X-2;GF;Recht;sc;Frage?;A;B;;;a,b;;;Q;2024',
    ));
    expect(r.fragen.map((f) => f.id)).toEqual(['X-1']);
    expect(r.fehler.map((f) => `${f.zeile}: ${f.meldung}`)).toEqual(['3: sc: genau ein Buchstabe in „richtig“ erlaubt']);
  });
  it('meldet falsche Kopfzeile', () => {
    expect(pruefeFragen('id;frage\n').fehler[0].meldung).toMatch(/Kopfzeile/);
  });
  it('meldet Spaltenzahl, Pflichtfelder, doppelte IDs, typ und richtig mit Zeilennummer', () => {
    const r = pruefeFragen(csv(
      'X-1;GF;Recht;mc;Frage?;A;B;;;a;;;Q;2024',
      'X-1;GF;Recht;mc;Frage?;A;B;;;c;;;Q;2024',
      'X-3;GF;Recht;quiz;Frage?;;;;;;;;Q;2024',
      'X-4;;Recht;frei;Frage?;A;;;;a;;;Q;2024',
      'X-5;GF;Recht',
    ));
    const m = r.fehler.map((f) => `${f.zeile}: ${f.meldung}`);
    expect(m).toContain('3: ID „X-1“ doppelt (zuerst in Zeile 2)');
    expect(m).toContain('3: mc: „richtig“ zeigt auf leere antwort_c');
    expect(m).toContain('4: typ „quiz“ ungültig (erlaubt: sc, mc, frei)');
    expect(m).toContain('5: Pflichtfeld „lehrgang“ ist leer');
    expect(m).toContain('5: frei: antwort_a … antwort_d müssen leer sein');
    expect(m).toContain('5: frei: „richtig“ muss leer sein');
    expect(m).toContain('5: frei: „musterloesung“ ist Pflicht');
    expect(m).toContain('6: 3 Spalten statt 14');
    expect(r.fragen.map((f) => f.id)).toEqual(['X-1']);
  });
  it('findet Fehler in der absichtlich kaputten Test-CSV', () => {
    expect(pruefeFragen(kaputt).fehler.length).toBeGreaterThan(0);
  });
  it('akzeptiert den echten Fragenkatalog ohne Fehler', () => {
    const r = pruefeFragen(katalog);
    expect(r.fehler).toEqual([]);
    expect(r.fragen.length).toBeGreaterThan(0);
  });
});
