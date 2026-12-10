/**
 * Regal des Kollegiums als Liste (PROJ-149), rein und ohne React: was eine
 * Zeile zeigt, welcher Knopf sichtbar ist, was ins ⋯-Menü kommt und wie die
 * Sortierung in der Adresse steht.
 */
import { istEditierbar } from '@/lib/werkzeugkiste-editor'
import { LOESUNGSLINK_TEXTE } from '@/lib/werkzeugkiste-links'
import { REGAL_SORTIERUNGEN, type RegalKarte, type RegalLinkFilter, type RegalSortierung, type RegalVon } from '@/lib/werkzeugkiste-regal'

/** Einträge im ⋯-Menü einer Regal-Zeile, in dieser Reihenfolge */
export type RegalMenuePunkt = 'loesungen' | 'loesungslink' | 'herunterladen' | 'kopie' | 'link'

export interface RegalAktionen {
  /** Der eine sichtbare Umriss-Knopf; `null` = keiner */
  sichtbar: 'ansehen' | 'herunterladen' | null
  menue: RegalMenuePunkt[]
}

/** H5P hat keine Vorschau (PROJ-143) */
export const istAnsehbar = (k: Pick<RegalKarte, 'format'>): boolean => k.format !== 'h5p'

/** Lösungen nur bei Interaktiver Seite – gleiche Regel wie der Server (PROJ-136) */
export const hatLoesungen = (k: Pick<RegalKarte, 'werkzeug' | 'format'>): boolean =>
  istEditierbar({ werkzeug: k.werkzeug, status: 'fertig', format: k.format })

/**
 * Sichtbar ist nur „Ansehen“; bei H5P (keine Vorschau) stattdessen
 * „Herunterladen“. Alles andere steht im ⋯-Menü, und nur, wenn es geht.
 */
export function regalAktionen(k: RegalKarte): RegalAktionen {
  const ansehbar = istAnsehbar(k)
  const sichtbar = ansehbar ? 'ansehen' : k.hatDatei ? 'herunterladen' : null
  const menue: RegalMenuePunkt[] = []
  // PROJ-151: Lösungslink nach derselben Regel wie „Lösungen ansehen“ (auch bei eigenen: derselbe Link)
  if (hatLoesungen(k)) menue.push('loesungen', 'loesungslink')
  if (k.hatDatei && sichtbar !== 'herunterladen') menue.push('herunterladen')
  if (k.anpassbar && !k.vonMir) menue.push('kopie')
  // PROJ-150: Link für Azubis bei Interaktiver Seite mit Datei (auch bei eigenen: derselbe Link)
  if (k.linkMoeglich) menue.push('link')
  return { sichtbar, menue }
}

/** Spalte „Geladen“: „Noch nie“, „1-mal“, „12-mal“ (in der Karte steht „Geladen“ davor) */
export function geladenKurz(n: number): string {
  return n > 0 ? `${n}-mal` : 'Noch nie'
}

const gleich = (a: string, b: string) => a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de')

/**
 * Zweite Zeile des Titels: Werkzeug · Format · „mit dir geteilt“ · „Link für Azubis an“ (PROJ-150)
 * · „Lösungen per Link an“ (PROJ-151).
 * Ist der Titel nur der Werkzeugname (z. B. „Kahoot-Quiz“), fehlt das Werkzeug hier,
 * damit nichts doppelt steht (PROJ-149, BUG-1).
 */
export function regalUntertitel(
  titel: string,
  werkzeug: string,
  format: string | null,
  mitMirGeteilt: boolean,
  meinLink = false,
  meinLoesungslink = false,
): string {
  return [
    gleich(titel, werkzeug) ? null : werkzeug,
    format,
    mitMirGeteilt ? 'mit dir geteilt' : null,
    meinLink ? 'Link für Azubis an' : null,
    // PROJ-151
    meinLoesungslink ? LOESUNGSLINK_TEXTE.zeile : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

/** Jede Spalte hat eine feste Richtung: Titel und Fach A–Z, Geteilt neueste, Geladen häufigste zuerst */
export const SORT_RICHTUNG: Record<RegalSortierung, 'asc' | 'desc'> = {
  titel: 'asc',
  fach: 'asc',
  neueste: 'desc',
  geladen: 'desc',
}

export const SORT_NAME: Record<RegalSortierung, string> = {
  titel: 'Titel (A–Z)',
  fach: 'Fach (A–Z)',
  neueste: 'Neueste zuerst',
  geladen: 'Am häufigsten geladen',
}

/** Sortierung aus der Adresse; Unbekanntes und Fehlendes = neueste */
export function leseSortierung(wert: string | null | undefined): RegalSortierung {
  return (REGAL_SORTIERUNGEN as readonly string[]).includes(wert ?? '') ? (wert as RegalSortierung) : 'neueste'
}

/** Filter „Von“ als Werte der Filterleiste (der erste ist neutral) */
export const VON_OPTIONEN: readonly { value: RegalVon; label: string }[] = [
  { value: 'alle', label: 'Alle' },
  { value: 'kollegium', label: 'Kollegium' },
  { value: 'mir', label: 'Von mir' },
]

/** PROJ-150: Filter „Für Azubis (Link)“ */
export const LINK_OPTIONEN: readonly { value: RegalLinkFilter; label: string }[] = [
  { value: 'alle', label: 'Alle' },
  { value: 'mein', label: 'Nur mit meinem Link' },
]

/** Genaues Datum für das `title` der Spalte „Geteilt“ */
export function genauesDatum(iso: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? ''
    : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })
}
