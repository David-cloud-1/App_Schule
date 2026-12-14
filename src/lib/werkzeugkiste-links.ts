/**
 * Öffentlicher Link „Link für alle“ (PROJ-67) — Typen, Texte und reine
 * Hilfsfunktionen, die auch die Oberfläche nutzt. Server-Teil: siehe
 * `werkzeugkiste-links-server.ts`.
 *
 * Ein Link gehört zu einem fertigen Material im Format „Interaktive Seite“.
 * Er zeigt die fertige HTML-Seite ohne Anmeldung, ohne Angaben zur Person.
 */

/** Nur dieses Ergebnis-Format bekommt einen Link (H5P lässt sich ohne Player nicht öffnen) */
export const LINK_FORMAT = 'seite'
/** Der Code hat genau 48 Hexzeichen (mehr als 180 Bit Zufall) */
export const LINK_CODE_MUSTER = /^[0-9a-f]{48}$/
export const LINK_ADMIN_SEITE = 50

/**
 * PROJ-151: Art des Links. „azubis“ zeigt die Einheit (`/s/<code>`), „loesungen“ das
 * Lösungsblatt (`/l/<code>`). Die Datenbank trennt beide streng: Ein Code öffnet nur
 * die Seite seiner Art.
 */
export const LINK_ARTEN = ['azubis', 'loesungen'] as const
export type LinkArt = (typeof LINK_ARTEN)[number]

/** Öffentlicher Pfad eines Links je Art */
export function linkPfad(art: LinkArt, code: string): string {
  return `${art === 'loesungen' ? '/l/' : '/s/'}${code}`
}

/** PROJ-151: Texte zum Lösungslink */
export const LOESUNGSLINK_TEXTE = {
  titel: 'Lösungen (Link)',
  menue: 'Lösungen (Link) …',
  zeile: 'Lösungen per Link an',
  hinweis: 'Wer diesen Link hat, sieht alle Lösungen dieser Seite ohne Anmeldung. Gib ihn nur an Lehrkräfte weiter.',
  abschaltenText:
    'Der Link funktioniert danach nicht mehr. Was schon gesehen, gedruckt oder gespeichert wurde, lässt sich nicht zurückholen.',
  nurSeite: 'Nur bei Interaktiver Seite',
  keineGrundlage: 'Aus diesem Material lassen sich keine Lösungen ableiten.',
  artAdmin: 'Lösungen',
  artAdminAzubis: 'Für Azubis',
  loeschenHinweis: 'Der Link zu den Lösungen wird dabei ebenfalls abgeschaltet.',
  loeschenHinweisBeide: 'Der Link für Azubis und der Link zu den Lösungen werden dabei ebenfalls abgeschaltet.',
} as const

/** PROJ-151: Erklärsatz im Fenster, wenn das Material einer Kollegin oder einem Kollegen gehört */
export function regalLoesungslinkHinweis(besitzerName: string): string {
  return `Wer diesen Link hat, sieht alle Lösungen ohne Anmeldung. Der Link zeigt immer die aktuelle Fassung von ${besitzerName}. Nimmt ${besitzerName} das Material aus dem Regal, ist der Link aus.`
}

export const LINK_TEXTE = {
  erzeugen: 'Link für Azubis erzeugen',
  kopieren: 'Link kopieren',
  kopiert: 'Link kopiert',
  abschalten: 'Link abschalten',
  nurSeite: 'Nur bei Interaktiver Seite',
  nichtAktiv: 'Dieser Link ist nicht mehr aktiv.',
  hinweisTitel: 'Link für Azubis erzeugen?',
  hinweis: 'Jeder, der diesen Link hat, kann das Material öffnen, auch ohne Konto. Du kannst ihn jederzeit abschalten.',
  hinweisFortschritt:
    'Im Link merkt sich die Seite deinen Lernfortschritt nicht. Heruntergeladen und lokal geöffnet merkt sie ihn sich wie bisher.',
  hinweisDatenschutz: 'Bitte stehen keine Namen oder Noten von Schülerinnen und Schülern im Material.',
  abschaltenTitel: 'Link abschalten?',
  abschaltenText: 'Der Link funktioniert danach nicht mehr. Wer ihn schon hat, sieht „nicht mehr aktiv“.',
  loeschenHinweis: 'Der Link für Azubis wird dabei ebenfalls abgeschaltet.',
  ueberarbeitenHinweis: 'Dein Link für Azubis zeigt danach die neue Fassung.',
  // PROJ-150: Links aus dem Regal
  regalMenue: 'Für Azubis (Link) …',
  regalZeile: 'Link für Azubis an',
  regalErzeugen: 'Link erzeugen',
  dateiFehlt: 'Die Datei fehlt, der Link ist nicht aktiv.',
  // PROJ-151: zählt Links für Azubis und Lösungslinks mit
  fremdeLinksHinweis:
    'Alle Links zu diesem Material (für Azubis und für Lösungen) werden dabei abgeschaltet, auch die von Kolleginnen und Kollegen.',
} as const

/** PROJ-150: Erklärsatz im Fenster, wenn das Material einer Kollegin oder einem Kollegen gehört */
export function regalLinkHinweis(besitzerName: string): string {
  return `Jeder, der diesen Link hat, kann das Material öffnen. Der Link zeigt immer die aktuelle Fassung von ${besitzerName}. Nimmt ${besitzerName} das Material aus dem Regal, ist der Link aus.`
}

/** PROJ-155: Kurzhinweise im Teilen-Fenster (höchstens eine Zeile je Abschnitt) */
export const TEILEN_TEXTE = {
  titel: 'Teilen',
  regal: 'Fürs Kollegium (Regal)',
  azubis: 'Für Azubis (Link)',
  loesungen: 'Lösungen (Link)',
  regalHinweis: 'Dein Skript bleibt privat.',
  azubisHinweis: 'Ohne Konto. Keine Namen oder Noten von Schülerinnen und Schülern ins Material.',
  loesungenHinweis: 'Nur an Lehrkräfte weitergeben.',
  mehrDazu: 'Mehr dazu',
  mehrZumRegal: 'Mehr zum Regal',
  fertig: 'Fertig',
  rueckgaengig: 'Rückgängig',
  abgeschaltet: 'Link abgeschaltet',
  zurueck: 'Link wieder an',
  qrZeigen: 'QR-Code zeigen',
  personFehlt: 'Wähle mindestens eine Person.',
  bereichFehlt: 'Wähle mindestens einen Bereich.',
  titelTeilen: 'Teilen',
  nurIchTitel: 'Wirklich auf „Nur ich“?',
  nurIchAktion: 'Auf „Nur ich“ stellen',
  materialWeg: 'Dieses Material gibt es nicht mehr oder es wurde gerade geändert. Die Liste wird neu geladen.',
} as const

export interface LinkStand {
  code: string
  erzeugtAm: string
  aufrufe: number
  letzterAufruf: string | null
}

/** Kennzeichen „Öffentlich“ in der Liste „Meine Materialien“ */
export interface MaterialLink {
  aufrufe: number
}

export interface LinkAdminZeile {
  id: string
  titel: string
  werkzeug: string
  /** Besitzerin oder Besitzer des Materials */
  besitzerName: string
  /** PROJ-150: Lehrkraft, die den Link erzeugt hat */
  linkVonName: string
  /** PROJ-150: Link einer Kollegin oder eines Kollegen aus dem Regal */
  ausRegal: boolean
  /** PROJ-151: Einheit für Azubis oder Lösungsblatt */
  art: LinkArt
  erzeugtAm: string
  aufrufe: number
  letzterAufruf: string | null
}

export interface LinkAdminListe {
  eintraege: LinkAdminZeile[]
  gesamt: number
  hatMehr: boolean
}

/** Bekommt dieses Material einen Link? Fertige Interaktive Seite mit Datei, sonst nicht */
export function kannLinkHaben(format: string | null | undefined, hatDatei: boolean): boolean {
  return format === LINK_FORMAT && hatDatei
}

/** Vollständige Adresse für die Zwischenablage; `herkunft` ist `window.location.origin` */
export function linkAdresse(herkunft: string, code: string, art: LinkArt = 'azubis'): string {
  return `${herkunft.replace(/\/+$/, '')}${linkPfad(art, code)}`
}
