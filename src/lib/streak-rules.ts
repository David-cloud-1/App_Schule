/**
 * PROJ-158: Die Serie verzeiht – eine Regel für alle Stellen.
 *
 * Reine Funktionen ohne Datenbank, auch im Browser nutzbar. Quiz, Blitzrunde,
 * Rundenzettel und Duell rechnen die Serie nur noch hier (über
 * `recordLearningDay` in `streak-server.ts`); die Anzeige (`activeStreak`)
 * nutzt dieselben Bausteine.
 *
 * Alle Tage sind Kalendertage in Europe/Berlin als "YYYY-MM-DD". Gerechnet
 * wird mit dem Datum, nie mit 24 Stunden – so stimmt „gestern“ auch an den
 * Tagen der Zeitumstellung.
 */

/** Höchstens so viele Freezes auf Vorrat */
export const FREEZE_MAX = 2
/** Preis, falls der Bereich keinen eigenen setzt (departments.freeze_price) */
export const FREEZE_DEFAULT_PRICE = 30

/** Ab dieser Serie gibt es den kleinen Frühbonus … */
export const EARLY_STREAK_THRESHOLD = 2
/** … ab dieser den bisherigen großen. Die Stufen addieren sich nicht. */
export const STREAK_BONUS_THRESHOLD = 7
export const STREAK_BONUS_XP = {
  early: { full: 2, half: 1 },
  week: { full: 5, half: 2 },
} as const

export type BonusTier = 'full' | 'half'

// ── Kalendertage ────────────────────────────────────────────────────────────

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/

/** Berliner Kalendertag eines Zeitpunkts */
export function berlinDay(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('sv', { timeZone: 'Europe/Berlin' }).format(date)
}

/** Tag als Mittag UTC – weit weg von jeder Tagesgrenze */
function noonUtc(day: string): Date {
  return new Date(`${day.slice(0, 10)}T12:00:00Z`)
}

/** Kalendertag plus/minus n Tage */
export function addDays(day: string, n: number): string {
  const d = noonUtc(day)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Ganze Kalendertage von `from` bis `to` (gestern → heute = 1) */
export function daysBetween(from: string, to: string): number {
  return Math.round((noonUtc(to).getTime() - noonUtc(from).getTime()) / 86_400_000)
}

/** Montag der Kalenderwoche (Montag bis Sonntag) */
export function weekStart(day: string): string {
  const weekday = noonUtc(day).getUTCDay() // 0 = Sonntag
  return addDays(day, -((weekday + 6) % 7))
}

/** Akzeptiert "YYYY-MM-DD" und Zeitstempel; liefert den Berliner Tag */
export function toDay(value: string | null | undefined): string | null {
  if (!value) return null
  if (DAY_RE.test(value)) return value
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : berlinDay(parsed)
}

// ── Freeze-Vorrat ───────────────────────────────────────────────────────────

function clampFreezes(n: number): number {
  return Math.max(0, Math.min(FREEZE_MAX, Math.floor(n)))
}

export interface WeeklyCredit {
  freezes: number
  creditWeek: string
  credited: boolean
}

/**
 * Gratis-Freeze der Woche, nachgeholt beim nächsten Lernen oder Kauf: Ist die
 * laufende Woche noch nicht abgerechnet, gibt es 1 Freeze, solange weniger als
 * 2 da sind. Die Woche gilt danach als abgerechnet – auch wenn der Vorrat voll
 * war. Verpasste Wochen werden nicht angespart.
 *
 * Gleiche Regel in SQL: `buy_streak_freeze()` (Migration PROJ-158).
 */
export function applyWeeklyCredit(freezes: number, creditWeek: string | null, today: string): WeeklyCredit {
  const week = weekStart(today)
  const current = clampFreezes(freezes)
  if (creditWeek !== null && creditWeek >= week) return { freezes: current, creditWeek, credited: false }
  const credited = current < FREEZE_MAX
  return { freezes: credited ? current + 1 : current, creditWeek: week, credited }
}

// ── Lerntag ─────────────────────────────────────────────────────────────────

export interface StreakState {
  streak: number
  longest: number
  /** Letzter Lerntag, null = noch nie gelernt */
  lastDay: string | null
  freezes: number
  /** Montag der zuletzt abgerechneten Gratis-Woche */
  creditWeek: string | null
}

export interface LearningDayPlan {
  streak: number
  longest: number
  freezes: number
  creditWeek: string
  /** Gratis-Freeze dieser Woche wurde gutgeschrieben */
  credited: boolean
  /** So viele Freezes haben verpasste Tage überbrückt (0 = keine Rettung) */
  freezesUsed: number
  /** Erster Lerntag heute – die Serie hat sich bewegt */
  newDay: boolean
  /** Es gibt etwas zu speichern */
  changed: boolean
}

/**
 * Was passiert, wenn heute gelernt wird?
 * - noch nie gelernt → Serie 1
 * - heute schon gelernt → nichts ändert sich
 * - gestern gelernt → Serie + 1
 * - Tage verpasst und genug Freezes für ALLE → Freezes verbrauchen, Serie + 1
 *   (gerettete Tage zählen nicht mit)
 * - sonst → Serie 1, kein Freeze wird verbraucht
 * Vorher wird die Gratis-Gutschrift der Woche nachgeholt.
 */
export function planLearningDay(state: StreakState, today: string): LearningDayPlan {
  const credit = applyWeeklyCredit(state.freezes, state.creditWeek, today)
  const prevStreak = Math.max(0, state.streak)
  const longest = Math.max(0, state.longest)

  let streak = prevStreak
  let freezes = credit.freezes
  let freezesUsed = 0
  let newDay = true

  if (state.lastDay === null) {
    streak = 1
  } else {
    const gap = daysBetween(state.lastDay, today)
    if (gap <= 0) {
      // Heute schon gelernt (oder Uhrzeit-Sprung zurück): Serie bleibt
      newDay = false
    } else if (gap === 1) {
      streak = prevStreak + 1
    } else {
      const missed = gap - 1
      if (prevStreak > 0 && missed <= freezes) {
        freezes -= missed
        freezesUsed = missed
        streak = prevStreak + 1
      } else {
        streak = 1
      }
    }
  }

  return {
    streak,
    longest: Math.max(longest, streak),
    freezes,
    creditWeek: credit.creditWeek,
    credited: credit.credited,
    freezesUsed,
    newDay,
    changed: newDay || credit.credited,
  }
}

// ── Bonus ───────────────────────────────────────────────────────────────────

/** XP-Bonus je richtiger Antwort nach Serie; die Stufen addieren sich nicht */
export function streakBonusXp(streak: number, tier: BonusTier): number {
  if (streak >= STREAK_BONUS_THRESHOLD) return STREAK_BONUS_XP.week[tier]
  if (streak >= EARLY_STREAK_THRESHOLD) return STREAK_BONUS_XP.early[tier]
  return 0
}

// ── Anzeige ─────────────────────────────────────────────────────────────────

/** Freezes, die beim nächsten Lernen zur Verfügung stehen (inkl. Gratis-Woche) */
export function availableFreezes(freezes: number | null | undefined, creditWeek: string | null | undefined, today: string): number {
  return applyWeeklyCredit(freezes ?? 0, toDay(creditWeek ?? null), today).freezes
}

export interface StreakStatus {
  /** Serie, die heute gilt (0 = gerissen) */
  streak: number
  /** Verpasste Tage, die beim nächsten Lernen ein Freeze überbrückt */
  freezesNeeded: number
}

/**
 * Welche Serie gilt heute? Rein lesend – verbraucht wird erst beim Lernen.
 * Wurde gestern oder heute gelernt, gilt die Serie. Sonst gilt sie nur, wenn
 * die Freezes alle verpassten Tage bis gestern abdecken.
 */
export function streakStatus(
  storedStreak: number | null | undefined,
  lastSessionDate: string | null | undefined,
  freezes: number,
  today: string,
): StreakStatus {
  const streak = storedStreak ?? 0
  const lastDay = toDay(lastSessionDate)
  if (streak <= 0 || !lastDay) return { streak: 0, freezesNeeded: 0 }
  const gap = daysBetween(lastDay, today)
  if (gap <= 1) return { streak, freezesNeeded: 0 }
  const missed = gap - 1
  return missed <= freezes ? { streak, freezesNeeded: missed } : { streak: 0, freezesNeeded: 0 }
}

// ── Schnittstelle /api/streak/freeze ────────────────────────────────────────

export type FreezeBlockReason = 'full' | 'too_poor' | null

/** Warum der Kauf gesperrt ist (null = kaufbar). Gleiche Regel für Server und Shop. */
export function freezeBlockReason(freezes: number, coins: number, price: number): FreezeBlockReason {
  if (freezes >= FREEZE_MAX) return 'full'
  if (coins < price) return 'too_poor'
  return null
}

export interface FreezeStatusResponse {
  /** Vorrat, der beim nächsten Lernen bereitsteht (inkl. Gratis-Freeze dieser Woche) */
  freezes: number
  max: number
  price: number
  coin_balance: number
  currency_name: string
  can_buy: boolean
  /** Warum der Kauf-Knopf gesperrt ist */
  blocked_reason: FreezeBlockReason
  /** Serie, die heute gilt */
  streak: number
  /** Verpasste Tage, die beim nächsten Lernen ein Freeze überbrückt */
  freezes_needed: number
}

export interface FreezePurchaseResponse {
  freezes: number
  new_coin_balance: number
}
