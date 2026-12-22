import { describe, expect, it } from 'vitest';
import keller from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import pkw from '../../../data/szenarien/pkw-brand/szenario.json';
import baum from '../../../data/szenarien/unwetter-baum/szenario.json';
import vu from '../../../data/szenarien/vu-landstrasse/szenario.json';
import zimmer from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import fz from '../../../data/fahrzeuge.json';
import { aufloesen, grundlage, kombinationen, wuerfelVon } from '../modell/aufloesen.ts';
import type { FahrzeugDaten } from '../modell/typen.ts';
import { befehl, schritt, starte } from '../sim/index.ts';
import { figuren, szene } from '../ui/draufsicht.ts';

describe('Draufsicht', () => {
  it.each([keller, zimmer, pkw, baum, vu])('$id: Orte und Tätigkeiten für alle Punkte und Wege in jeder Würfelkombination', (roh) => {
    for (const fest of kombinationen(wuerfelVon(roh))) {
      const s = aufloesen(roh, { fest }).szenario;
      const plan = s.lageplan!;
      for (const p of s.punkte) expect(plan.punkte[p.id], p.id).toBeDefined();
      for (const a of s.aktionen) for (const w of a.wege) {
        expect(plan.wege[`${a.id}/${w.id}`] ?? plan.wege[a.id], `${a.id}/${w.id}`).toBeDefined();
        expect(plan.arbeiten?.[`${a.id}/${w.id}`] ?? plan.arbeiten?.[a.id], `${a.id}/${w.id}`).toBeDefined();
      }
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

  it('zeigt das Löschen, bis das Feuer aus ist', () => {
    const s = aufloesen(pkw, { fest: grundlage(wuerfelVon(pkw)) }).szenario;
    let z = starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    const trupp = () => figuren(z).find((f) => f.art === 'trupp');
    expect(trupp()).toMatchObject({ tat: 'geht vor', arbeit: undefined });
    z = schritt(z, 30);
    expect(trupp()).toMatchObject({ tat: 'löscht', arbeit: { art: 'loeschen' } });
    expect(szene(z).geloescht.pkw).toBeGreaterThan(0);
    z = schritt(z, z.auftraege[0].ende - z.zeit);
    expect(trupp()).toMatchObject({ tat: 'kommt zurück', arbeit: undefined });
  });

  it('stellt die Verkehrssicherung nach und nach auf und lässt sie stehen', () => {
    const s = aufloesen(vu, { fest: grundlage(wuerfelVon(vu)) }).szenario;
    let z = starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(z, { art: 'aktion', aktionId: 'absichern' });
    const kegel = () => szene(z).dinge[0]?.orte.length ?? 0;
    expect(kegel()).toBe(0);
    z = schritt(z, 14);
    expect(kegel()).toBeGreaterThan(0);
    expect(kegel()).toBeLessThan(10);
    z = schritt(z, 600);
    expect(figuren(z).some((f) => f.art === 'trupp')).toBe(false);
    expect(kegel()).toBe(10);
  });

  it('zeigt einen Betreuer nur einmal und Eingeklemmte im Fahrzeug', () => {
    let s = aufloesen(zimmer, { fest: grundlage(wuerfelVon(zimmer)) }).szenario;
    let z = starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(befehl(z, { art: 'gehe', punktId: 'eingang' }), { art: 'betreuung', personId: 'anruferin' });
    z = befehl(z, { art: 'betreuung', personId: 'nachbar' });
    const betreute = figuren(z).filter((f) => f.tat?.endsWith('betreut'));
    expect(betreute.map((f) => f.betreut)).toEqual([true, false]);

    s = aufloesen(vu, { fest: grundlage(wuerfelVon(vu)) }).szenario;
    z = befehl(starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' }), { art: 'gehe', punktId: 'fahrerseite' });
    expect(figuren(z).find((f) => f.id === 'fahrer')?.ort).toEqual(s.lageplan!.personen!.fahrer);
  });

  it('führt die Menschenrettung in den Keller', () => {
    const s = aufloesen(keller, { fest: grundlage(wuerfelVon(keller)) }).szenario;
    let z = starte(s, fz as FahrzeugDaten, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(befehl(z, { art: 'sicherheitstrupp' }), { art: 'aktion', aktionId: 'mr_keller' });
    z = schritt(z, 40);
    expect(figuren(z).find((f) => f.art === 'trupp')?.keller).toBe(true);
  });
});
