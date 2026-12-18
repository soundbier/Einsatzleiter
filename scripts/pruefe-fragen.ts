// Prüft den Fragenkatalog. Aufruf: node scripts/pruefe-fragen.ts [pfad.csv]
import { readFileSync } from 'node:fs';
import { pruefeFragen } from '../src/fragen/validierung.ts';

const pfad = process.argv[2] ?? 'data/fragen.csv';
const { fragen, fehler } = pruefeFragen(readFileSync(pfad, 'utf8'));

if (fehler.length > 0) {
  console.error(`${pfad}: ${fehler.length} Fehler`);
  for (const f of fehler) console.error(`  Zeile ${f.zeile}: ${f.meldung}`);
  process.exit(1);
}
console.log(`${pfad}: ${fragen.length} Fragen, keine Fehler`);
