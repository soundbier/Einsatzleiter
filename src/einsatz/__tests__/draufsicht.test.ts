import { describe, expect, it } from 'vitest';
import keller from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import zimmer from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import fz from '../../../data/fahrzeuge.json';
import { aufloesen, grundlage, kombinationen, wuerfelVon } from '../modell/aufloesen.ts';
import type { FahrzeugDaten } from '../modell/typen.ts';
import { befehl, schritt, starte } from '../sim/index.ts';
import { figuren } from '../ui/draufsicht.ts';

describe('Draufsicht', () => {
  it.each([keller, zimmer])('$id: Orte für alle Punkte und Wege in jeder Würfelkombination', (roh) => {
    for (const fest of kombinationen(wuerfelVon(roh))) {
      const s = aufloesen(roh, { fest }).szenario;
      const plan = s.lageplan!;
      for (const p of s.punkte) expect(plan.punkte[p.id], p.id).toBeDefined();
      for (const a of s.aktionen) for (const w of a.wege) expect(plan.wege[`${a.id}/${w.id}`] ?? plan.wege[a.id], `${a.id}/${w.id}`).toBeDefined();
    }
  });

  it('bewegt den Trupp vom Fahrzeug zum Hydranten und zurück', () => {
    const s = aufloesen(keller, { fest: grundlage(wuerfelVon(keller)) }).szenario;
    let z = starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(z, { art: 'aktion', aktionId: 'wasser_hof' });
    const ort = () => figuren(z).find((f) => f.art === 'trupp')?.ort;
    expect(ort()).toEqual(s.lageplan!.stellplaetze[0]);
    z = schritt(z, 30);
    expect(ort()).toEqual(s.lageplan!.wege.wasser_hof[0]);
    z = schritt(z, 600);
    expect(ort()).toBeUndefined();
  });

  it('führt die Menschenrettung in den Keller', () => {
    const s = aufloesen(keller, { fest: grundlage(wuerfelVon(keller)) }).szenario;
    let z = starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(befehl(z, { art: 'sicherheitstrupp' }), { art: 'aktion', aktionId: 'mr_keller' });
    z = schritt(z, 40);
    expect(figuren(z).find((f) => f.art === 'trupp')?.keller).toBe(true);
  });
});
