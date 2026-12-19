// Prüft data/fahrzeuge.json und alle data/szenarien/*/szenario.json.
// Aufruf: node scripts/pruefe-inhalte.ts [datenordner]
import { readdirSync, readFileSync } from 'node:fs';
import { pruefeFahrzeuge, pruefeSzenarioRoh } from '../src/einsatz/modell/validierung.ts';
import type { FahrzeugDaten } from '../src/einsatz/modell/typen.ts';

const basis = process.argv[2] ?? 'data';
let fehlerGesamt = 0;

function lies(pfad: string): unknown {
  try {
    return JSON.parse(readFileSync(pfad, 'utf8'));
  } catch (e) {
    console.error(`${pfad}: ${(e as Error).message}`);
    fehlerGesamt++;
    return undefined;
  }
}

function bericht(pfad: string, fehler: string[], hinweise: string[]): void {
  fehlerGesamt += fehler.length;
  console.log(`${pfad}: ${fehler.length ? `${fehler.length} Fehler` : 'keine Fehler'}${hinweise.length ? `, ${hinweise.length} Hinweise` : ''}`);
  for (const f of fehler) console.error(`  Fehler   ${f}`);
  for (const h of hinweise) console.log(`  Hinweis  ${h}`);
}

function dateienIn(ordner: string, prefix = ''): string[] {
  return readdirSync(ordner, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? dateienIn(`${ordner}/${e.name}`, `${prefix}${e.name}/`) : [`${prefix}${e.name}`],
  );
}

const fzPfad = `${basis}/fahrzeuge.json`;
const fz = lies(fzPfad);
if (fz !== undefined) {
  const r = pruefeFahrzeuge(fz);
  bericht(fzPfad, r.fehler, r.hinweise);
  if (r.fehler.length === 0) {
    for (const e of readdirSync(`${basis}/szenarien`, { withFileTypes: true })) {
      if (!e.isDirectory()) continue;
      const ordner = `${basis}/szenarien/${e.name}`;
      const pfad = `${ordner}/szenario.json`;
      const s = lies(pfad);
      if (s === undefined) continue;
      const r2 = pruefeSzenarioRoh(s, fz as FahrzeugDaten, new Set(dateienIn(ordner)));
      if ((s as { id?: unknown }).id !== e.name) r2.fehler.push(`id: muss dem Ordnernamen „${e.name}“ entsprechen`);
      bericht(pfad, r2.fehler, r2.hinweise);
    }
  }
}
if (fehlerGesamt > 0) process.exit(1);
