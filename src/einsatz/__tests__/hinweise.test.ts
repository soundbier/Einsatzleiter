import { describe, expect, it } from 'vitest';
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

  it('prüft das Schema', () => {
    const fehler = (aendere: (s: ReturnType<typeof testSzenario>) => void) => {
      const s = testSzenario();
      aendere(s);
      return pruefeSzenario(s, FZ).fehler.join('\n');
    };
    expect(fehler((s) => (s.hinweise![0].punkt = 'x'))).toMatch(/hinweise\[0\]\.punkt/);
    expect(fehler((s) => (s.hinweise![1].id = 'h1'))).toMatch(/hinweise/);
    expect(fehler((s) => delete (s.hinweise![0] as { befund?: string }).befund)).toMatch(/hinweise\[0\]\.befund/);
    expect(fehler((s) => delete s.hinweise)).toBe('');
  });
});
