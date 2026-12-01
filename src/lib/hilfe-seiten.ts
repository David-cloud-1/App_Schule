/**
 * PROJ-140: Welche Seite hat welchen Hilfetext? Diese kleine Zuordnung ist immer
 * geladen (der Seitenkopf braucht sie für den Knopf). Die Texte selbst stehen in
 * `hilfe-texte.ts` und werden erst beim ersten Öffnen geladen.
 *
 * Seiten ohne Eintrag zeigen keinen Hilfe-Knopf (nie ein leeres Feld).
 */
export type HilfeId = 'start' | 'nachweis-detail'

const NACHWEISE = '/admin/leistungsnachweise'
/** Unterseiten der Liste, die kein einzelner Nachweis sind */
const KEIN_NACHWEIS = new Set(['neu', 'schluessel'])

export function hilfeIdFuer(pathname: string): HilfeId | null {
  if (pathname === '/admin') return 'start'
  if (pathname.startsWith(`${NACHWEISE}/`)) {
    const [id, unterseite, ...rest] = pathname.slice(NACHWEISE.length + 1).split('/')
    if (!id || KEIN_NACHWEIS.has(id) || rest.length > 0) return null
    // Die Fragen eines Nachweises erben seine Hilfe, die Druckansichten nicht
    return unterseite === undefined || unterseite === 'fragen' ? 'nachweis-detail' : null
  }
  return null
}
