/**
 * PROJ-155: Was ist an einem Material geteilt? Eine Stelle für die Spalte „Geteilt“
 * in „Meine Materialien“ (Tabelle und Karte). Klartext statt Pillen, z. B.
 * „Kollegium (alle) · Azubi-Link · Lösungen-Link“; nichts geteilt = „—“.
 */
import type { MaterialRegal } from '@/lib/werkzeugkiste-regal'

export const NICHTS_GETEILT = '—'

export interface GeteiltLage {
  regal?: MaterialRegal | null
  /** aktiver Link für Azubis */
  oeffentlich?: unknown | null
  /** aktiver Lösungslink */
  loesungsLink?: boolean
}

/** „Kollegium (alle)“, „Kollegium (Bereich)“, „Kollegium (3 Personen)“; leer = nicht im Regal */
export function kollegiumText(r: MaterialRegal | null | undefined): string | null {
  if (!r) return null
  if (r.entnommen) return 'Kollegium (vom Admin entnommen)'
  if (r.stufe === 'alle') return 'Kollegium (alle)'
  if (r.stufe === 'fachbereich') return 'Kollegium (Bereich)'
  return `Kollegium (${r.personen === 1 ? '1 Person' : `${r.personen} Personen`})`
}

export function geteiltTeile(z: GeteiltLage): string[] {
  return [kollegiumText(z.regal), z.oeffentlich ? 'Azubi-Link' : null, z.loesungsLink ? 'Lösungen-Link' : null].filter(
    (t): t is string => !!t,
  )
}

/** Text der Spalte „Geteilt“; `null`, wenn nichts geteilt ist (Karten zeigen dann keine Zeile) */
export function geteiltText(z: GeteiltLage): string | null {
  const teile = geteiltTeile(z)
  return teile.length ? teile.join(' · ') : null
}
