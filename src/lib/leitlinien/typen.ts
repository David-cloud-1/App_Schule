/** Eine Leitlinie der Schule (PROJ-152): feste Angaben aus `inhalt.ts` */
export interface LeitlinieEintrag {
  /** Adresse und Schlüssel für Angeheftet/Zuletzt; wird nie umbenannt */
  slug: string
  /** Kennung in der Momentaufnahme (`leitlinien.json`) */
  kennung: string
  /** Angezeigter Titel */
  titel: string
  /** Prüfsumme des Wortlauts, zu dem die Zuordnung geprüft wurde */
  pruefsumme: string
  /** Alltagswörter und -wendungen für die Suche (mindestens 6) */
  woerter: readonly string[]
  /** Gibt es ein Original-PDF zum Herunterladen? */
  pdf: boolean
  /** Titel der zusätzlichen Formulare (PDF) */
  formulare: readonly string[]
  /** PROJ-124: Darstellung; ohne Angabe wird der Text einheitlich gesetzt wie bisher */
  art?: LeitlinienArt
}

/** Info = nachschlagen (Zitate, Tabellen), Entscheidung = „Darf ich weitergeben?“, Notfall = große Schrift und Nummern */
export type LeitlinienArt = 'info' | 'entscheidung' | 'notfall'

/** Was die Übersicht und die Suche je Leitlinie brauchen (vom Server gebaut, Text inklusive) */
export interface LeitlinieSuchEintrag {
  slug: string
  titel: string
  bereich: string
  stand: string | null
  woerter: readonly string[]
  text: string
  /** Kennung der zugehörigen Checkliste, falls vorhanden */
  checkliste: string | null
}

/** Angeheftet und zuletzt geöffnet der angemeldeten Person (Schnittstelle `GET /api/admin/leitlinien/meine`) */
export interface MeineLeitlinien {
  angeheftet: string[]
  zuletzt: string[]
}

export const MAX_ANGEHEFTET = 10
export const MAX_ZULETZT = 5
