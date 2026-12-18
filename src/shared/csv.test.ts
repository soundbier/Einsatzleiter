import { describe, expect, it } from 'vitest';
import { parseCsv } from './csv.ts';

describe('parseCsv', () => {
  it('trennt an Semikolons und zählt Zeilen', () => {
    expect(parseCsv('a;b;c\n1;2;3\n')).toEqual([
      { zeile: 1, felder: ['a', 'b', 'c'] },
      { zeile: 2, felder: ['1', '2', '3'] },
    ]);
  });
  it('versteht Anführungszeichen, verdoppelte Anführungszeichen und Umbrüche im Feld', () => {
    const z = parseCsv('id;text\n1;"a;b ""x""\nzweite"\n2;y');
    expect(z[1]).toEqual({ zeile: 2, felder: ['1', 'a;b "x"\nzweite'] });
    expect(z[2]).toEqual({ zeile: 4, felder: ['2', 'y'] });
  });
  it('akzeptiert CRLF, BOM, Umlaute und überspringt Leerzeilen', () => {
    expect(parseCsv('\ufeffä;ö\r\n\r\nü;ß')).toEqual([
      { zeile: 1, felder: ['ä', 'ö'] },
      { zeile: 3, felder: ['ü', 'ß'] },
    ]);
  });
  it('behält leere Felder', () => {
    expect(parseCsv('a;;\n')[0].felder).toEqual(['a', '', '']);
  });
  it('meldet offene Anführungszeichen', () => {
    expect(() => parseCsv('a;"b\nc')).toThrow(/Zeile 1/);
  });
});
