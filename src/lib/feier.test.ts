import { describe, expect, it } from 'vitest'
import { feierAnlaesse, istPerfekt, PERFEKT_MIN_FRAGEN, sollFeiern } from './feier'

describe('PROJ-157 Feier-Regel', () => {
  it('feiert nicht ohne Anlass', () => {
    expect(sollFeiern({ correct: 7, total: 10 })).toBe(false)
    expect(feierAnlaesse({ correct: 7, total: 10, wagerWon: false, newBadges: 0, leveledUp: false })).toEqual([])
  })

  it('feiert ein neues Level', () => {
    expect(feierAnlaesse({ leveledUp: true, correct: 3, total: 10 })).toEqual(['level'])
  })

  it('feiert ein neues Badge', () => {
    expect(feierAnlaesse({ newBadges: 1, correct: 3, total: 10 })).toEqual(['badge'])
  })

  it('feiert eine perfekte Runde ab 5 Fragen', () => {
    expect(feierAnlaesse({ correct: 10, total: 10 })).toEqual(['perfekt'])
    expect(feierAnlaesse({ correct: PERFEKT_MIN_FRAGEN, total: PERFEKT_MIN_FRAGEN })).toEqual(['perfekt'])
  })

  it('feiert 4 von 4 nicht als perfekt', () => {
    expect(istPerfekt(4, 4)).toBe(false)
    expect(sollFeiern({ correct: 4, total: 4 })).toBe(false)
  })

  it('zählt 0 von 0 nie als perfekt', () => {
    expect(istPerfekt(0, 0)).toBe(false)
  })

  it('feiert eine gewonnene, aber keine verlorene Wette', () => {
    expect(feierAnlaesse({ correct: 6, total: 10, wagerWon: true })).toEqual(['wette'])
    expect(sollFeiern({ correct: 6, total: 10, wagerWon: false })).toBe(false)
    expect(sollFeiern({ correct: 6, total: 10, wagerWon: null })).toBe(false)
  })

  it('ergibt bei mehreren Anlässen trotzdem genau eine Feier', () => {
    const r = { leveledUp: true, newBadges: 2, correct: 10, total: 10, wagerWon: true }
    expect(feierAnlaesse(r)).toEqual(['level', 'badge', 'perfekt', 'wette'])
    expect(sollFeiern(r)).toBe(true)
  })
})
