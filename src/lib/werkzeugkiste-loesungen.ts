/**
 * Lösungsblatt einer Interaktiven Seite (PROJ-136): Typen und Wörter für Server und Browser.
 * Das Blatt (`html`) ist zugleich Ansicht, Druckvorlage und Lösungsdatei. Die Hinweise stehen nur im
 * Fenster der Lehrkraft, nie im Blatt, denn die Datei kann an Schüler gehen.
 */

export const LOESUNGS_HINWEISE = ['datei_fehlt', 'stand_abweichend', 'bilder_ausgelassen', 'entwurf_offen', 'unfertig'] as const
export type LoesungsHinweis = (typeof LOESUNGS_HINWEISE)[number]

export interface Loesungsblatt {
  /** Ganze Seite ohne Skripte, nur für den abgeschotteten Rahmen und den Download */
  html: string
  titel: string
  dateiname: string
  aufgaben: number
  hinweise: LoesungsHinweis[]
  /** Unfertige Blöcke, die auch in der Einheit fehlen */
  unfertig: number
}

/** Satz für das Fenster. Bei fremdem Material aus dem Regal ohne Aufforderung, es neu zu bauen. */
export function hinweisText(h: LoesungsHinweis, eigenes: boolean, unfertig = 0): string {
  switch (h) {
    case 'datei_fehlt':
      return eigenes
        ? 'Die fertige Datei ist nicht mehr vorhanden. Die Lösungen stammen aus dem gespeicherten Inhalt.'
        : 'Die Datei zu diesem Material ist nicht mehr vorhanden. Die Lösungen stammen aus dem gespeicherten Inhalt.'
    case 'stand_abweichend':
      return eigenes
        ? 'Die fertige Datei hat einen anderen Stand. Baue die Einheit neu, damit beides übereinstimmt.'
        : 'Die fertige Datei hat einen anderen Stand. Einzelne Lösungen können davon abweichen.'
    case 'bilder_ausgelassen':
      return 'Nicht alle Bilder sind hier enthalten. Du findest sie in der Einheit.'
    case 'entwurf_offen':
      return 'Im Baukasten gibt es Änderungen, die hier noch nicht enthalten sind.'
    case 'unfertig':
      return unfertig === 1
        ? 'Ein unfertiger Block fehlt hier, weil er auch in der Einheit fehlt.'
        : `${unfertig} unfertige Blöcke fehlen hier, weil sie auch in der Einheit fehlen.`
  }
}

/** „<Titel> – Lösungen.html“: Umlaute bleiben, alles Unsichere wird zum Leerzeichen */
export function loesungsDateiname(titel: string): string {
  const sauber = titel
    .replace(/[^\p{L}\p{N} ._–-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[. ]+|[. ]+$/g, '')
    .slice(0, 80)
    .trim()
  return `${sauber || 'Einheit'} – Lösungen.html`
}
