import { describe, it, expect } from 'vitest'
import {
  addDays,
  applyWeeklyCredit,
  availableFreezes,
  berlinDay,
  daysBetween,
  freezeBlockReason,
  planLearningDay,
  streakBonusXp,
  streakStatus,
  weekStart,
  type StreakState,
} from './streak-rules'

// 2026-12-14 ist ein Montag
const MON = '2026-12-14'
const TUE = '2026-12-15'
const WED = '2026-12-16'
const THU = '2026-12-17'
const SUN = '2026-12-13'

function state(over: Partial<StreakState> = {}): StreakState {
  return { streak: 4, longest: 4, lastDay: MON, freezes: 1, creditWeek: MON, ...over }
}

describe('Kalendertage', () => {
  it('zählt Tage über das Datum', () => {
    expect(addDays(MON, 1)).toBe(TUE)
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(daysBetween(MON, THU)).toBe(3)
    expect(daysBetween(THU, MON)).toBe(-3)
  })

  it('Zeitumstellung: „gestern“ ist immer der Kalendertag davor', () => {
    // Sommerzeit-Ende 25.10.2026 (Tag mit 25 Stunden), Beginn 29.03.2026 (23 Stunden)
    expect(addDays('2026-10-26', -1)).toBe('2026-10-25')
    expect(addDays('2026-10-25', -1)).toBe('2026-10-24')
    expect(addDays('2026-03-30', -1)).toBe('2026-03-29')
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })

  it('berlinDay: kurz nach Mitternacht in Berlin ist schon der neue Tag', () => {
    expect(berlinDay(new Date('2026-12-14T23:30:00Z'))).toBe(TUE)
    // Sommerzeit: 22:30 UTC = 00:30 Berlin
    expect(berlinDay(new Date('2026-07-01T22:30:00Z'))).toBe('2026-07-02')
  })

  it('Woche geht von Montag bis Sonntag', () => {
    expect(weekStart(MON)).toBe(MON)
    expect(weekStart(THU)).toBe(MON)
    expect(weekStart(SUN)).toBe('2026-12-07')
    expect(weekStart('2026-12-20')).toBe(MON) // Sonntag gehört zur Woche davor
  })
})

describe('applyWeeklyCredit', () => {
  it('gibt 1 Freeze in einer neuen Woche', () => {
    expect(applyWeeklyCredit(0, '2026-12-07', TUE)).toEqual({ freezes: 1, creditWeek: MON, credited: true })
  })
  it('nie über 2 – die Woche gilt trotzdem als abgerechnet', () => {
    expect(applyWeeklyCredit(2, '2026-12-07', TUE)).toEqual({ freezes: 2, creditWeek: MON, credited: false })
  })
  it('nur einmal je Woche', () => {
    expect(applyWeeklyCredit(0, MON, THU)).toEqual({ freezes: 0, creditWeek: MON, credited: false })
  })
  it('verpasste Wochen werden nicht angespart', () => {
    expect(applyWeeklyCredit(0, '2026-10-05', TUE).freezes).toBe(1)
  })
  it('ohne bisherige Gutschrift gibt es eine', () => {
    expect(applyWeeklyCredit(1, null, TUE)).toEqual({ freezes: 2, creditWeek: MON, credited: true })
  })
  it('Vorrat bleibt zwischen 0 und 2', () => {
    expect(applyWeeklyCredit(7, MON, TUE).freezes).toBe(2)
    expect(applyWeeklyCredit(-3, MON, TUE).freezes).toBe(0)
  })
})

describe('planLearningDay', () => {
  it('erster Lerntag überhaupt: Serie 1, keine Freeze-Verrechnung', () => {
    const p = planLearningDay(state({ streak: 0, longest: 0, lastDay: null }), TUE)
    expect(p).toMatchObject({ streak: 1, longest: 1, freezesUsed: 0, freezes: 1, newDay: true, changed: true })
  })

  it('gestern gelernt: Serie + 1, kein Freeze', () => {
    const p = planLearningDay(state(), TUE)
    expect(p).toMatchObject({ streak: 5, freezesUsed: 0, freezes: 1 })
  })

  it('zweite Runde am selben Tag ändert nichts', () => {
    const p = planLearningDay(state({ lastDay: TUE }), TUE)
    expect(p).toMatchObject({ streak: 4, freezesUsed: 0, freezes: 1, newDay: false, changed: false })
  })

  it('Freeze reicht: Beispiel aus der Spec – Mo Serie 4, Di verpasst, Mi → 5', () => {
    const p = planLearningDay(state(), WED)
    expect(p).toMatchObject({ streak: 5, longest: 5, freezesUsed: 1, freezes: 0 })
  })

  it('mehrere Tage: zwei verpasste Tage verbrauchen zwei Freezes', () => {
    const p = planLearningDay(state({ freezes: 2 }), THU)
    expect(p).toMatchObject({ streak: 5, freezesUsed: 2, freezes: 0 })
  })

  it('Freeze reicht nicht: keiner wird verbraucht, Serie beginnt bei 1', () => {
    const p = planLearningDay(state({ freezes: 1 }), THU)
    expect(p).toMatchObject({ streak: 1, longest: 4, freezesUsed: 0, freezes: 1 })
  })

  it('lange Pause (10 Tage): Freezes bleiben erhalten, Serie 1', () => {
    const p = planLearningDay(state({ freezes: 2, lastDay: '2026-12-04', creditWeek: '2026-11-30' }), MON)
    // Gutschrift der neuen Woche wäre über 2 → bleibt 2
    expect(p).toMatchObject({ streak: 1, freezesUsed: 0, freezes: 2, credited: false, creditWeek: MON })
  })

  it('Wochengrenze: Gutschrift der neuen Woche rettet den Sonntag', () => {
    // Sa gelernt, So verpasst, Mo zurück – 0 Freezes vorher, Montag gibt 1
    const p = planLearningDay(state({ freezes: 0, lastDay: '2026-12-12', creditWeek: '2026-12-07' }), MON)
    expect(p).toMatchObject({ streak: 5, credited: true, freezesUsed: 1, freezes: 0, creditWeek: MON })
  })

  it('Obergrenze 2 beim Nachholen', () => {
    const p = planLearningDay(state({ freezes: 2, lastDay: SUN, creditWeek: '2026-12-07' }), MON)
    expect(p).toMatchObject({ freezes: 2, credited: false, streak: 5 })
  })

  it('Zeitumstellung: Lerntag vor und nach der Umstellung zählt als „gestern“', () => {
    const p = planLearningDay(state({ lastDay: '2026-10-25', creditWeek: '2026-10-19' }), '2026-10-26')
    expect(p).toMatchObject({ streak: 5, freezesUsed: 0 })
  })

  it('gerissene Serie (0) wird nicht gerettet', () => {
    const p = planLearningDay(state({ streak: 0 }), WED)
    expect(p).toMatchObject({ streak: 1, freezesUsed: 0, freezes: 1 })
  })

  it('Gutschrift allein ist auch eine Änderung (zweite Runde, neue Woche)', () => {
    const p = planLearningDay(state({ lastDay: MON, creditWeek: '2026-12-07', freezes: 0 }), MON)
    expect(p).toMatchObject({ newDay: false, credited: true, changed: true, freezes: 1 })
  })

  it('Uhr läuft zurück (letzter Tag in der Zukunft): nichts ändert sich', () => {
    const p = planLearningDay(state({ lastDay: WED }), TUE)
    expect(p).toMatchObject({ streak: 4, newDay: false })
  })
})

describe('streakBonusXp', () => {
  it('kein Bonus bei Serie 0 oder 1', () => {
    expect(streakBonusXp(0, 'full')).toBe(0)
    expect(streakBonusXp(1, 'full')).toBe(0)
  })
  it('Frühbonus ab 2 Tagen', () => {
    expect(streakBonusXp(2, 'full')).toBe(2)
    expect(streakBonusXp(6, 'half')).toBe(1)
  })
  it('ab 7 Tagen der große Bonus, nicht addiert', () => {
    expect(streakBonusXp(7, 'full')).toBe(5)
    expect(streakBonusXp(40, 'half')).toBe(2)
  })
})

describe('Anzeige', () => {
  it('availableFreezes zählt die offene Gratis-Woche mit', () => {
    expect(availableFreezes(1, '2026-12-07', TUE)).toBe(2)
    expect(availableFreezes(1, MON, TUE)).toBe(1)
    expect(availableFreezes(null, null, TUE)).toBe(1)
  })

  it('streakStatus: gestern/heute gilt die Serie', () => {
    expect(streakStatus(4, MON, 0, TUE)).toEqual({ streak: 4, freezesNeeded: 0 })
    expect(streakStatus(4, TUE, 0, TUE)).toEqual({ streak: 4, freezesNeeded: 0 })
  })
  it('streakStatus: Freeze hält die Flamme an', () => {
    expect(streakStatus(4, MON, 1, WED)).toEqual({ streak: 4, freezesNeeded: 1 })
  })
  it('streakStatus: reicht der Vorrat nicht, ist die Serie 0', () => {
    expect(streakStatus(4, MON, 1, THU)).toEqual({ streak: 0, freezesNeeded: 0 })
  })
  it('streakStatus: Zeitstempel statt Datum wird als Berliner Tag gelesen', () => {
    expect(streakStatus(3, '2026-12-14T23:30:00Z', 0, TUE).streak).toBe(3)
  })
})

// ── QA (PROJ-158) ───────────────────────────────────────────────────────────
describe('QA: Anzeige und Abrechnung stimmen überein', () => {
  it('Flamme an ⇔ die nächste Runde setzt die Serie fort (alle Kombinationen)', () => {
    const today = THU
    for (let gap = 0; gap <= 6; gap++) {
      for (let freezes = 0; freezes <= 2; freezes++) {
        for (const creditWeek of [MON, '2026-12-07', null]) {
          for (const streak of [0, 1, 5]) {
            const lastDay = addDays(today, -gap)
            const shown = streakStatus(streak, lastDay, availableFreezes(freezes, creditWeek, today), today)
            const plan = planLearningDay({ streak, longest: streak, lastDay, freezes, creditWeek }, today)
            const continues = gap === 0 ? plan.streak === streak : plan.streak === streak + 1
            expect(shown.streak > 0, `gap=${gap} f=${freezes} w=${creditWeek} s=${streak}`).toBe(streak > 0 && continues)
            expect(shown.freezesNeeded).toBe(shown.streak > 0 ? plan.freezesUsed : 0)
            expect(plan.freezes).toBeGreaterThanOrEqual(0)
            expect(plan.freezes).toBeLessThanOrEqual(2)
          }
        }
      }
    }
  })

  it('Jahreswechsel: Woche ab Mo 28.12.2026, Gutschrift am 1.1. nicht doppelt', () => {
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
    expect(applyWeeklyCredit(0, '2026-12-28', '2027-01-01').credited).toBe(false)
    expect(applyWeeklyCredit(0, '2026-12-21', '2027-01-01')).toEqual({ freezes: 1, creditWeek: '2026-12-28', credited: true })
  })

  it('Rettung über zwei Wochen: Sa gelernt, So + Mo verpasst, Di zurück mit 1 Freeze', () => {
    const plan = planLearningDay(
      { streak: 3, longest: 3, lastDay: '2026-12-12', freezes: 1, creditWeek: '2026-12-07' },
      TUE,
    )
    expect(plan).toMatchObject({ streak: 4, freezesUsed: 2, freezes: 0, credited: true })
  })
})

describe('freezeBlockReason (QA BUG-1: Knopf nach dem Kauf)', () => {
  it('nach Kauf 0 → 1 mit genug Münzen bleibt der Kauf möglich', () => {
    expect(freezeBlockReason(1, 40, 30)).toBeNull()
  })
  it('voll geht vor zu wenig Münzen', () => {
    expect(freezeBlockReason(2, 0, 30)).toBe('full')
  })
  it('zu wenig Münzen', () => {
    expect(freezeBlockReason(1, 29, 30)).toBe('too_poor')
  })
})
