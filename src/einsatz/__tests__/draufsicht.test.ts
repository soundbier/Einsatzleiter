import { describe, expect, it } from 'vitest';
import roh from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import fz from '../../../data/fahrzeuge.json';
import { aufloesen, grundlage, wuerfelVon } from '../modell/aufloesen.ts';
import type { FahrzeugDaten } from '../modell/typen.ts';
import { befehl, schritt, starte } from '../sim/index.ts';
import { figuren } from '../ui/draufsicht.ts';

const s = aufloesen(roh, { fest: grundlage(wuerfelVon(roh)) }).szenario;

describe('Draufsicht', () => {
  it('hat Orte für alle Punkte und Aktionen', () => {
    expect(Object.keys(s.lageplan!.punkte).sort()).toEqual(s.punkte.map((p) => p.id).sort());
    for (const a of s.aktionen) expect(s.lageplan!.wege[a.id], a.id).toBeDefined();
  });

  it('bewegt den Trupp vom Fahrzeug zum Hydranten und zurück', () => {
    let z = starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(z, { art: 'aktion', aktionId: 'wasser_hof' });
    const ort = () => figuren(z).find((f) => f.art === 'trupp')?.ort;
    expect(ort()).toEqual(s.lageplan!.stellplaetze[0]);
    z = schritt(z, 30);
    expect(ort()).toEqual([14, 50]);
    z = schritt(z, 600);
    expect(ort()).toBeUndefined();
  });
});
