/** Eine gelesene Zeile: Feldwerte plus Zeilennummer in der Datei (1-basiert, Beginn des Datensatzes). */
export interface CsvZeile {
  zeile: number;
  felder: string[];
}

/**
 * Liest CSV mit Semikolon als Trenner und `"` als Feldbegrenzer.
 * `""` im begrenzten Feld = ein `"`; Zeilenumbrüche im begrenzten Feld bleiben erhalten.
 * Leere Zeilen werden übersprungen. Ein BOM am Anfang wird entfernt.
 */
export function parseCsv(text: string): CsvZeile[] {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const zeilen: CsvZeile[] = [];
  let felder: string[] = [];
  let feld = '';
  let inAnf = false;
  let zeile = 1;
  let start = 1;
  let leer = true;

  const feldEnde = () => {
    felder.push(feld);
    feld = '';
  };
  const satzEnde = () => {
    feldEnde();
    if (!(leer && felder.length === 1 && felder[0] === '')) zeilen.push({ zeile: start, felder });
    felder = [];
    leer = true;
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inAnf) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          feld += '"';
          i++;
        } else inAnf = false;
      } else {
        if (c === '\n') zeile++;
        feld += c;
      }
      continue;
    }
    if (c === '"') {
      inAnf = true;
      leer = false;
    } else if (c === ';') {
      feldEnde();
      leer = false;
    } else if (c === '\r' && text[i + 1] === '\n') {
      continue;
    } else if (c === '\n' || c === '\r') {
      satzEnde();
      zeile++;
      start = zeile;
    } else {
      feld += c;
      leer = false;
    }
  }
  if (inAnf) throw new Error(`CSV: Anführungszeichen ab Zeile ${start} nicht geschlossen`);
  if (feld !== '' || felder.length > 0) satzEnde();
  return zeilen;
}
