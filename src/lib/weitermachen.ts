/**
 * PROJ-140: „Weitermachen“ auf dem Start. Typen und reine Logik, die
 * Oberfläche und Schnittstelle teilen.
 *
 * `GET /api/admin/weitermachen` → `{ eintraege: WeitermachenEintrag[] }`,
 * zuletzt bearbeitete zuerst. Nur Titel, Art, Zeit und Ziel, nie Inhalte.
 */
export const WEITERMACHEN_API = '/api/admin/weitermachen'
export const WEITERMACHEN_MAX = 4

export const WEITERMACHEN_ART = {
  nachweis: 'Nachweis im Entwurf',
  ablauf: 'Werkzeugkiste, noch nicht fertig',
  seite: 'Baukasten, Änderungen noch nicht übernommen',
  checkliste: 'Checkliste, angefangen',
} as const

export type WeitermachenArt = keyof typeof WEITERMACHEN_ART

export interface WeitermachenEintrag {
  art: WeitermachenArt
  id: string
  titel: string
  /** Zeitpunkt der letzten Bearbeitung (ISO) */
  zuletzt: string
  href: string
}

function istEintrag(wert: unknown): wert is WeitermachenEintrag {
  if (typeof wert !== 'object' || wert === null) return false
  const e = wert as Record<string, unknown>
  return (
    typeof e.art === 'string' &&
    Object.hasOwn(WEITERMACHEN_ART, e.art) &&
    typeof e.id === 'string' &&
    typeof e.titel === 'string' &&
    typeof e.zuletzt === 'string' &&
    !Number.isNaN(Date.parse(e.zuletzt)) &&
    // Nur Ziele im Lehrkräfte-Bereich
    typeof e.href === 'string' &&
    e.href.startsWith('/admin/')
  )
}

/** Unlesbares fällt weg; neueste zuerst, höchstens vier */
export function parseWeitermachen(wert: unknown): WeitermachenEintrag[] {
  const liste = (wert as { eintraege?: unknown } | null)?.eintraege
  if (!Array.isArray(liste)) return []
  return liste
    .filter(istEintrag)
    .sort((a, b) => Date.parse(b.zuletzt) - Date.parse(a.zuletzt))
    .slice(0, WEITERMACHEN_MAX)
}
