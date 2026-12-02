import { showBottomNav } from '@/lib/bottom-nav'

/**
 * Auf welchen Seiten Lehrkräfte die Leiste „Du siehst die App wie ein Azubi“
 * sehen (PROJ-144): alle Seiten der Spieler-Navigation plus die laufenden
 * Runden. Lehrkräfte-Bereich, öffentliche Links und Anmeldeseiten nicht.
 */
const RUNDEN = /^\/(quiz|blitzrunde|exam|pruefung)(\/|$)/

export function zeigtAzubiLeiste(pathname: string | null): boolean {
  if (!pathname) return false
  return showBottomNav(pathname) || RUNDEN.test(pathname)
}
