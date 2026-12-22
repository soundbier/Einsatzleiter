// 360°-Ansicht mit Photo Sphere Viewer. Kennt keine Simulation: bekommt Bild, Blick und Marker
// (aus szeneMarker) und meldet Klicks auf Wege und Personen zurück.
import { Viewer } from '@photo-sphere-viewer/core';
import { MarkersPlugin, type MarkerConfig } from '@photo-sphere-viewer/markers-plugin';
import '@photo-sphere-viewer/core/index.css';
import '@photo-sphere-viewer/markers-plugin/index.css';
import { esc } from '../../shared/html.ts';
import { icon } from '../../shared/icons.ts';
import type { Blick } from '../modell/typen.ts';
import type { SzeneMarker } from './szene-marker.ts';

export interface Panorama {
  /**
   * Zeigt `bild` (wechselt nur, wenn es sich ändert) und ersetzt die Marker, wenn sie sich geändert haben.
   * Ändert sich das Bild am selben Standort, bleiben Blickrichtung und Zoom erhalten.
   */
  zeige(standort: string, bild: string, blick: Blick | undefined, marker: SzeneMarker[], url: (pfad: string) => string): void;
  zerstoere(): void;
}

function markerKonfig(m: SzeneMarker, url: (pfad: string) => string): MarkerConfig {
  const position = { yaw: m.yaw, pitch: m.pitch };
  switch (m.art) {
    case 'weg':
      return { id: m.id, position, html: `<button type="button" class="pano-weg" data-marker="${esc(m.id)}" aria-label="Gehe: ${esc(m.label)}">${icon('pfeil')}${esc(m.label)}</button>`, anchor: 'center center', data: m };
    case 'person': {
      const klasse = ['pano-person', m.angesprochen && 'angesprochen', m.betreut && 'betreut', m.gerettet && 'gerettet'].filter(Boolean).join(' ');
      return { id: m.id, position, html: `<button type="button" class="${klasse}" data-marker="${esc(m.id)}" aria-label="${esc(m.name)} ansprechen"><i></i>${esc(m.name)}</button>`, anchor: 'center left', data: m, tooltip: { content: 'Ansprechen', position: 'top center' } };
    }
    case 'hinweis':
      return { id: m.id, position, html: `<button type="button" class="pano-hinweis${m.untersucht ? ' untersucht' : ''}" data-marker="${esc(m.id)}" aria-label="${esc(m.name)} untersuchen">${icon('auge')}${esc(m.name)}</button>`, anchor: 'center center', data: m };
    case 'overlay':
      // Flammen immer vor dem Rauch zeichnen, sonst entscheidet die Tiefensortierung je nach Blickrichtung.
      return { id: m.id, position, zIndex: m.overlayArt === 'feuer' ? 2 : 1, imageLayer: url(m.bild), size: { width: m.breite, height: m.hoehe }, tooltip: esc(m.text), data: m };
  }
}

export function erstellePanorama(container: HTMLElement, beiWahl: (m: SzeneMarker, perTastatur?: boolean) => void): Panorama {
  const viewer = new Viewer({
    container,
    navbar: ['zoom', 'move', 'fullscreen'],
    defaultZoomLvl: 20,
    loadingTxt: 'Lade Panorama …',
    lang: { zoom: 'Zoom', zoomOut: 'Verkleinern', zoomIn: 'Vergrößern', moveUp: 'Hoch', moveDown: 'Runter', moveLeft: 'Links', moveRight: 'Rechts', fullscreen: 'Vollbild', loadError: 'Panorama konnte nicht geladen werden.' },
    plugins: [MarkersPlugin],
  });
  const markers = viewer.getPlugin<MarkersPlugin>(MarkersPlugin);
  markers.addEventListener('select-marker', ({ marker }) => {
    const m = marker.data as SzeneMarker;
    if (m.art !== 'overlay') beiWahl(m);
  });

  // Tastatur: Marker sind Buttons; Enter/Leertaste wählt sie wie ein Klick (PSV reagiert nur auf Zeiger).
  let aktuelleMarker: SzeneMarker[] = [];
  container.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-marker]')?.dataset.marker;
    const m = id && aktuelleMarker.find((x) => x.id === id);
    if (!m) return;
    e.preventDefault();
    e.stopPropagation();
    beiWahl(m, true);
  });

  let aktuellesBild = '';
  let aktuellerStandort = '';
  let signatur = '';
  let geladen: Promise<unknown> = Promise.resolve();

  return {
    zeige(standort, bild, blick, marker, url) {
      const neueSignatur = JSON.stringify(marker);
      if (bild !== aktuellesBild) {
        const gleicherOrt = standort === aktuellerStandort;
        aktuellesBild = bild;
        aktuellerStandort = standort;
        signatur = '';
        markers.clearMarkers();
        geladen = viewer
          .setPanorama(url(bild), gleicherOrt ? { transition: { effect: 'fade', rotation: false, speed: 800 }, showLoader: false } : { position: blick ?? { yaw: 0, pitch: 0 }, zoom: 20, transition: false, showLoader: true })
          .catch((e: unknown) => console.error(`Panorama ${bild} nicht ladbar:`, e));
      }
      if (neueSignatur === signatur) return;
      signatur = neueSignatur;
      const fuer = aktuellesBild;
      void geladen.then(() => {
        if (fuer !== aktuellesBild || signatur !== neueSignatur) return;
        aktuelleMarker = marker;
        markers.setMarkers(marker.map((m) => markerKonfig(m, url)));
      });
    },
    zerstoere: () => viewer.destroy(),
  };
}
