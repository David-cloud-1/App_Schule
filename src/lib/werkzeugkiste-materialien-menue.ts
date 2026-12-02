/**
 * PROJ-143: Welche Einträge das ⋯-Menü in „Meine Materialien“ hat. Vier Gruppen
 * in fester Reihenfolge (Ansehen, Teilen, Mehr, Löschen); leere Gruppen fallen
 * weg, so stehen nie doppelte Trennlinien da. Höchstens 7 Einträge.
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
}

export function menueGruppen(z: MenueLage): MenuePunkt[][] {
  if (z.entwurf) return [['loeschen']]
  const ansehen: MenuePunkt[] = []
  // Bei H5P mit Vorschau steht nur die Vorschau; der ausgegraute Hinweis bleibt, wenn es keine gibt
  if (z.interaktiv || (z.format === 'h5p' && !z.hatVorschau)) ansehen.push('loesungen')
  if (!z.interaktiv && z.hatVorschau) ansehen.push('vorschau')
  ansehen.push('umbenennen')
  const mehr: MenuePunkt[] = z.eigene ? [] : ['ueberarbeiten', 'anderes', ...(z.hatAntwort ? (['antwort'] as const) : [])]
  return [ansehen, ['teilen'], mehr, ['loeschen']].filter((g) => g.length > 0) as MenuePunkt[][]
}
