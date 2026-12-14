/**
 * PROJ-157: Wann am Rundenende gefeiert wird (Konfetti, Feier-Ton, Feier-Vibration).
 *
 * Reine Regeln ohne Browser. Alle drei Spieloberflächen (Quiz, „Lücken
 * schließen“, Blitzrunde) benutzen dieselbe Regel, damit sie sich gleich
 * verhalten. Mehrere Anlässe auf einmal ergeben trotzdem genau EINE Feier.
 */

/** Eine Runde gilt erst ab so vielen Fragen als „perfekt“ */
export const PERFEKT_MIN_FRAGEN = 5

export type FeierAnlass = 'level' | 'badge' | 'perfekt' | 'wette'

export interface RundenAusgang {
  /** Neues Level erreicht */
  leveledUp?: boolean
  /** Zahl neu freigeschalteter Badges */
  newBadges?: number
  /** Richtig beantwortete Fragen */
  correct: number
  /** Gestellte bzw. beantwortete Fragen der Runde */
  total: number
  /** Ausgang der Wette: true = gewonnen, false = verloren, null/undefined = keine Wette */
  wagerWon?: boolean | null
}

/** Alle Anlässe, die auf diese Runde zutreffen (für Tests und Auswertung). */
export function feierAnlaesse(r: RundenAusgang): FeierAnlass[] {
  const out: FeierAnlass[] = []
  if (r.leveledUp) out.push('level')
  if ((r.newBadges ?? 0) > 0) out.push('badge')
  if (istPerfekt(r.correct, r.total)) out.push('perfekt')
  if (r.wagerWon === true) out.push('wette')
  return out
}

/** Ob am Rundenende gefeiert wird – höchstens einmal je Runde. */
export function sollFeiern(r: RundenAusgang): boolean {
  return feierAnlaesse(r).length > 0
}

/** Alle Fragen richtig, mindestens {@link PERFEKT_MIN_FRAGEN} Fragen. */
export function istPerfekt(correct: number, total: number): boolean {
  return total >= PERFEKT_MIN_FRAGEN && correct === total
}
