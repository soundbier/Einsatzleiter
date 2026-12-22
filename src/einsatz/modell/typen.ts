// Datenschemata für fahrzeuge.json und szenario.json (siehe docs/design.md, Abschnitt 6).

export interface Unsicher {
  unsicher?: boolean;
}

export interface FahrzeugTyp {
  typ: string;
  name: string;
  norm: string;
  eigenesFahrzeugWaehlbar: boolean;
  besatzung: { fuehrer: number; mannschaft: number } & Unsicher;
  fuehrerRolle: string;
  rollen: string[];
  trupps: Record<string, string[]>;
  mittel: ({ id: string; anzahl: number } & Unsicher)[];
  wassertank?: { liter: number } & Unsicher;
  /** Feuerlöschkreiselpumpe oder Tragkraftspritze an Bord: kann Wasser abgeben und versorgt werden */
  pumpe: boolean;
}

export interface FahrzeugDaten {
  schemaVersion: 1;
  rollen: Record<string, string>;
  mittel: Record<string, string>;
  mittelJePerson: string[];
  /** Wasserverbrauch je Strahlrohr in l/min (Modus „Wasser realistisch“) */
  durchfluss: Record<string, { angriff: number; nachloeschen: number } & Unsicher>;
  fahrzeuge: FahrzeugTyp[];
}

export const PERSON_STATUS = ['verborgen', 'sichtbar', 'gefunden', 'gerettet', 'uebergeben'] as const;
export type PersonStatus = (typeof PERSON_STATUS)[number];

export type Bedingung =
  | { alle: Bedingung[] }
  | { eine: Bedingung[] }
  | { nicht: Bedingung }
  | { person: string; status: PersonStatus }
  | { person: string; betreut: boolean }
  | { person: string; zustandMindestens: string }
  | { person: string; aktiv: boolean }
  | { bereich: string; feuerHoechstens: number }
  | { bereich: string; feuerMindestens: number }
  | { bereich: string; rauchHoechstens: number }
  | { bereich: string; rauchMindestens: number }
  | { bereich: string; gelueftet: boolean }
  | { aktionLaeuft: string; ueber?: string }
  | { aktionErledigt: string }
  | { fahrzeugVorOrt: string }
  | { rettungsdienstVorOrt: boolean }
  | { alleBetroffenen: PersonStatus }
  | { sicherheitstruppSteht: boolean }
  /** Lagemeldung an die Leitstelle abgegeben */
  | { lagemeldung: boolean }
  | { zugfuehrerVorOrt: boolean }
  /** Einsatz an den Zugführer übergeben */
  | { uebergeben: boolean }
  /** Fahrzeugtyp oder „RTW“ nachalarmiert */
  | { nachgefordert: string }
  /** Erkundungspunkt aufgesucht */
  | { besucht: string }
  /** Hinweis untersucht */
  | { untersucht: string };

export type Wirkung =
  | { person: string; status: Exclude<PersonStatus, 'verborgen'> }
  | { person: string; zustand: string }
  | { person: string; zustandStufe: number }
  | { person: string; aktiv: true }
  | { bereich: string; feuer: number }
  | { bereich: string; feuerStufe: number }
  | { bereich: string; rauch: number }
  | { bereich: string; rauchStufe: number }
  | { bereich: string; gelueftet: boolean }
  | { meldung: string };

export interface Blick {
  yaw: number;
  pitch: number;
}
export interface Marker extends Blick {
  punkt: string;
}

export interface Punkt {
  id: string;
  name: string;
  /** Lagebeschreibung in Textform (Alternativtext zum Panorama) */
  beschreibung: string;
  /** Panorama, equirectangular 2:1, relativ zum Szenario-Ordner */
  bild: string;
  /** Ersetzt Bild (und Beschreibung), solange `wenn` gilt; der erste Treffer zählt. Gleiche Kameraposition wie `bild`. */
  varianten?: { wenn: Bedingung; bild: string; beschreibung?: string }[];
  start?: boolean;
  /** Zählt im Feedback nicht als versäumt, wenn er nicht besucht wurde */
  optional?: boolean;
  blick?: Blick;
  verbindungen: ({ ziel: string; label: string } & Blick)[];
}

export interface Bereich {
  id: string;
  name: string;
  feuer: number;
  rauch: number;
  gelueftet: boolean;
}

export interface Overlay extends Blick {
  punkt: string;
  art: 'rauch' | 'feuer' | 'gefahr';
  /** Beschreibung, z. B. „Dichter Rauch aus Fenster 2. OG“ (Tooltip/Alternativtext) */
  text: string;
  /** transparentes PNG, relativ zum Szenario-Ordner */
  bild: string;
  /** Anzeigegröße in Pixeln */
  breite: number;
  hoehe: number;
  sichtbarWenn: Bedingung | null;
}

export interface Person {
  id: string;
  name: string;
  art: 'zeuge' | 'betroffener';
  status: PersonStatus;
  zustand: string;
  betreubar: boolean;
  /** false: gehört erst zur Lage, wenn eine Wirkung `{ person, aktiv: true }` sie aktiviert (Standard true) */
  aktiv?: boolean;
  marker?: Marker;
  markerNachRettung?: Marker;
  aussagen: { text: string; wichtig: boolean }[];
}

/** Anklickbares Detail an einem Standort; `befund` erscheint beim Untersuchen. */
export interface Hinweis extends Marker {
  id: string;
  name: string;
  befund: string;
  wichtig: boolean;
  sichtbarWenn?: Bedingung;
  /** IDs passender Fragen aus fragen.csv, vorgeschlagen, wenn ein wichtiger Hinweis übersehen wurde */
  fragen?: string[];
}

/** Kraft, die bei einem Weg automatisch mitgebunden wird (z. B. Maschinist der Drehleiter). */
export interface Zusatzkraft {
  fahrzeug: string;
  rolle: string;
  /** Aufgabe in der Mannschaftsübersicht, z. B. „Drehleiter bedienen“ */
  aufgabe: string;
}

/** Weg zum Ziel. Optionale Felder ergänzen bzw. ersetzen die Angaben der Aktion für diesen Weg. */
export interface Weg {
  id: string;
  label: string;
  dauer: number;
  /** ersetzt `mittel.erforderlich` der Aktion */
  erforderlich?: string[];
  /** gilt zusätzlich zur Voraussetzung der Aktion */
  voraussetzung?: Bedingung;
  rueckmeldungWennNicht?: string;
  /** ersetzt `innenangriff` der Aktion */
  innenangriff?: boolean;
  zusatzkraefte?: Zusatzkraft[];
  /** ersetzt `rueckmeldung` der Aktion */
  rueckmeldung?: string;
  /** wo die über diesen Weg geretteten Personen danach stehen (ersetzt deren `markerNachRettung`) */
  markerNachRettung?: Marker;
  /** eigener Aktionsknopf (Modus B) für diesen Weg */
  knopf?: string;
}

export interface Aktion {
  id: string;
  auftrag: string;
  ziel: string;
  einheit: 'trupp' | 'person';
  standardEinheit?: string;
  mittel: { erforderlich: string[]; optionen: string[] };
  wege: Weg[];
  standardWeg: string;
  voraussetzung: Bedingung | null;
  rueckmeldungWennNicht: string | null;
  wirkungen: Wirkung[];
  /** ohne Einheit, sie wird vorangestellt */
  rueckmeldung: string;
  nachEnde: 'frei' | 'gebunden';
  knopf: string;
  /** Wird `mittel` mitgegeben, erledigt die Einheit zuerst `aktion` (eigener Auftrag, `dauer` s); der Hauptauftrag verlängert sich um `dauer`. */
  vorab?: { mittel: string; aktion: string; dauer: number };
  /** Modus „Wasser realistisch“: Auftrag verbraucht Löschwasser bzw. stellt eine Wasserversorgung her */
  wasser?: 'verbrauch' | 'versorgung';
  /** Vorgehen unter PA ins Gebäude: nur mit gestelltem Sicherheitstrupp */
  innenangriff?: boolean;
  /** Aufgabe am Bereitstellungsort: darf vom Sicherheitstrupp übernommen werden */
  amEingang?: boolean;
}

export interface Regel {
  id: string;
  wenn: Bedingung;
  nachSekunden: number;
  wirkungen: Wirkung[];
  grund: string;
}

/** Soll-Maßnahme der Musterlösung mit Zeitziel; erscheint erst in der Auswertung. */
export interface Soll {
  id: string;
  text: string;
  begruendung: string;
  /** gilt als erledigt, sobald die Bedingung einmal erfüllt war */
  erfuellt: Bedingung;
  /** ab hier läuft die Frist (Standard: Einsatzbeginn); nie eingetreten = Maßnahme war nicht nötig */
  ab?: Bedingung;
  /** Zeitziel in Sekunden ab Fristbeginn */
  bis: number;
  /** IDs passender Fragen aus fragen.csv, vorgeschlagen bei Versäumnis */
  fragen?: string[];
}

/** Auswählbare Aussage für Lagemeldung und Übergabe */
export interface LageAussage {
  text: string;
  wahr: boolean | Bedingung;
  /** gehört in die Meldung, wenn sie zutrifft */
  wichtig: boolean;
}

export interface Kraefte {
  alarmiert: { typ: string; eintreffen: number }[];
  nachalarm: { standard: number; je: Record<string, number> };
  rettungsdienst: { id: string; typ: string; eintreffen: number; kapazitaet: number }[];
  rettungsdienstNachalarm: { eintreffen: number; kapazitaet: number };
  /** Zugführer, der den Einsatz übernimmt */
  zugfuehrer?: { eintreffen: number };
}

export type Ort = [number, number];

/** Sichtbare Tätigkeit in der Draufsicht */
export interface Arbeit {
  art: 'loeschen' | 'kuehlen' | 'riegel' | 'bereit' | 'suchen' | 'retten' | 'raeumen' | 'hydrant' | 'absichern' | 'lueften' | 'licht' | 'binden' | 'unterbauen' | 'rauchschutz' | 'posten' | 'schneiden' | 'glas' | 'saegen' | 'strom' | 'funk';
  /** worauf die Tätigkeit gerichtet ist (Brandherd, Patient …) */
  ziel?: Ort;
  /** Leitkegel, Unterbau, Absperrband, Standort des Lüfters bzw. Suchweg ab Ende des Laufwegs */
  orte?: Ort[];
  /** angelegte Leiter [Fuß, Kopf]; bei Zusatzkräften mit Drehleiter beginnt sie am Fahrzeug */
  leiter?: [Ort, Ort];
  /** ersetzt die Beschriftung am Trupp */
  text?: string;
}

/** Lageplan für die Draufsicht; Koordinaten im Raster 100 × 60. */
export interface Lageplan {
  flaechen: { x: number; y: number; breite: number; hoehe: number; art: 'rasen' | 'strasse' | 'weg' | 'gebaeude'; text?: string;
    /** Gebäude: Umriss, falls nicht rechteckig */
    umriss?: Ort[];
    dach?: 'ziegel' | 'flach';
  }[];
  linien?: { art: 'zaun' | 'vordach'; punkte: Ort[] }[];
  beschriftungen?: { text: string; ort: Ort }[];
  /** Untergeschoss, per Umschalter sichtbar; `aktionen` führen dorthin */
  keller?: { aktionen: string[]; raeume: { x: number; y: number; breite: number; hoehe: number; text: string }[] };
  /** Innenwände des Gebäudes als Linien [von, nach] */
  waende: [Ort, Ort][];
  objekte: {
    art: 'auto' | 'baum' | 'busch' | 'container' | 'hydrant' | 'schacht' | 'tuer' | 'treppe' | 'tor' | 'schrank' | 'wandhydrant' | 'sammelplatz' | 'stamm' | 'stammteile';
    ort: Ort;
    dreh?: number;
    farbe?: string;
    breite?: number;
    hoehe?: number;
    /** liegt unter dem Dach */
    innen?: boolean;
    sichtbarWenn?: Bedingung;
  }[];
  /** Von außen sichtbarer Rauch und Flammen */
  effekte: { art: 'rauch' | 'feuer'; ort: Ort; sichtbarWenn?: Bedingung }[];
  /** Standort je Erkundungspunkt-ID */
  punkte: Record<string, Ort>;
  /** Stellplätze in Reihenfolge der Fahrzeuge */
  stellplaetze: Ort[];
  /** Laufweg je „Aktion/Weg“ oder Aktions-ID (ohne Stellplatz), letzter Punkt = Einsatzstelle */
  wege: Record<string, Ort[]>;
  /** Tätigkeit je „Aktion/Weg“ oder Aktions-ID */
  arbeiten?: Record<string, Arbeit>;
  /** Aufenthaltsort vor der Rettung, wenn die Person nicht am Erkundungspunkt steht (Fenster, Fahrzeug) */
  personen?: Record<string, Ort>;
  /** Stellplätze des Rettungsdienstes (Standard: unterer Rand) */
  rettungsmittel?: Ort[];
}

export interface Szenario {
  lageplan?: Lageplan;
  schemaVersion: 1;
  id: string;
  titel: string;
  alarm: {
    stichwort: string;
    meldebild: string;
    adresse: string;
    /** Vorab bekannte Informationen (Zeit, Wetter, Objekt …) */
    kalteLage?: { titel: string; text: string }[];
  };
  maxSpielzeit?: number;
  /** Bereitstellung des Sicherheitstrupps; fehlt bei Einsätzen ohne Innenangriff (dann kein solcher Befehl) */
  sicherheitstrupp?: { ziel: string; punkt: string };
  zustaende: string[];
  punkte: Punkt[];
  bereiche: Bereich[];
  overlays: Overlay[];
  personen: Person[];
  hinweise?: Hinweis[];
  aktionen: Aktion[];
  regeln: Regel[];
  kraefte: Kraefte;
  soll?: Soll[];
  lagemeldung?: LageAussage[];
  ende: Bedingung;
}
