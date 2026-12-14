/**
 * PROJ-143, PROJ-155: Welche Einträge das ⋯-Menü in „Meine Materialien“ hat. Höchstens
 * drei Gruppen in fester Reihenfolge: Ansehen/Teilen · Erzeugen · Löschen. Leere Gruppen
 * fallen weg, so stehen nie doppelte Trennlinien da.
 *
 * Was bei einem Material NIE geht, fehlt (statt ausgegraut zu sein): Ohne Skript gibt es
 * weder „Mit KI neu erzeugen …“ noch „Gleiches Skript, anderes Werkzeug“. Ausgegraut mit
 * Grund bleiben nur Aktionen, die SPÄTER gehen (z. B. „Erst Änderungen übernehmen“).
 */

export type MenuePunkt = 'loesungen' | 'vorschau' | 'umbenennen' | 'teilen' | 'ueberarbeiten' | 'anderes' | 'antwort' | 'loeschen'

export interface MenueLage {
  entwurf: boolean
  /** Interaktive Seite (Regel wie der Server) */
  interaktiv: boolean
  format: string | null
  hatVorschau: boolean
  hatAntwort: boolean
  /** Eigene Seite (ohne Skript und KI) */
  eigene: boolean
  /** PROJ-155: Es gibt kein Skript (Kopie aus dem Regal, Skript entfernt, eigene Seite) */
  ohneSkript?: boolean
}

export function menueGruppen(z: MenueLage): MenuePunkt[][] {
  if (z.entwurf) return [['loeschen']]
  const ansehen: MenuePunkt[] = []
  // Bei H5P mit Vorschau steht nur die Vorschau; der ausgegraute Hinweis bleibt, wenn es keine gibt
  if (z.interaktiv || (z.format === 'h5p' && !z.hatVorschau)) ansehen.push('loesungen')
  if (!z.interaktiv && z.hatVorschau) ansehen.push('vorschau')
  ansehen.push('teilen', 'umbenennen')
  const mitSkript = !z.eigene && !z.ohneSkript
  const erzeugen: MenuePunkt[] = [
    ...(mitSkript ? (['ueberarbeiten', 'anderes'] as const) : []),
    ...(z.hatAntwort && !z.eigene ? (['antwort'] as const) : []),
  ]
  return [ansehen, erzeugen, ['loeschen']].filter((g) => g.length > 0) as MenuePunkt[][]
}
