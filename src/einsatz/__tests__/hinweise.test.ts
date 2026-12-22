import { describe, expect, it } from 'vitest';
import { auswerten } from '../feedback/auswerten.ts';
import { pruefeSzenario } from '../modell/validierung.ts';
import { befehl, hinweiseAmStandort, starte } from '../sim/index.ts';
import { FZ, testSzenario } from './test-szenario.ts';

const neu = () => starte(testSzenario(), FZ, { fahrzeuge: ['LF 20'], modus: 'B' });

describe('Hinweise', () => {
  it('zeigt nur die Hinweise des Standorts', () => {
    expect(hinweiseAmStandort(neu()).map((h) => h.id)).toEqual(['h1']);
  });

  it('protokolliert das Untersuchen nur einmal', () => {
    let z = befehl(neu(), { art: 'untersuchen', hinweisId: 'h1' });
    z = befehl(z, { art: 'untersuchen', hinweisId: 'h1' });
    expect(z.untersucht).toEqual(['h1']);
    expect(z.protokoll.filter((e) => e.art === 'untersuchen')).toHaveLength(1);
  });

  it('ignoriert Hinweise an anderen Standorten', () => {
    expect(befehl(neu(), { art: 'untersuchen', hinweisId: 'h2' }).untersucht).toEqual([]);
  });

  it('schlägt Fragen nur zu übersehenen wichtigen Hinweisen vor', () => {
    const s = testSzenario();
    s.hinweise!.forEach((h) => (h.fragen = [`F-${h.id}`]));
    const start = () => starte(s, FZ, { fahrzeuge: ['LF 20'], modus: 'B' });
    const vorschlag = (z: ReturnType<typeof start>) => auswerten(z).fragen.filter((f) => f.grund.startsWith('Nicht untersucht'));
    expect(vorschlag(start())).toEqual([{ grund: 'Nicht untersucht: Fenster', ids: ['F-h1'] }]);
    expect(vorschlag(befehl(start(), { art: 'untersuchen', hinweisId: 'h1' }))).toEqual([]);
  });

  it('prüft das Schema', () => {
    const fehler = (aendere: (s: ReturnType<typeof testSzenario>) => void) => {
      const s = testSzenario();
      aendere(s);
      return pruefeSzenario(s, FZ).fehler.join('\n');
    };
    expect(fehler((s) => (s.hinweise![0].punkt = 'x'))).toMatch(/hinweise\[0\]\.punkt/);
    expect(fehler((s) => (s.hinweise![1].id = 'h1'))).toMatch(/hinweise/);
    expect(fehler((s) => delete (s.hinweise![0] as { befund?: string }).befund)).toMatch(/hinweise\[0\]\.befund/);
    expect(fehler((s) => (s.hinweise![0].fragen = [1 as unknown as string]))).toMatch(/hinweise\[0\]\.fragen\[0\]/);
    expect(fehler((s) => delete s.hinweise)).toBe('');
  });
});
