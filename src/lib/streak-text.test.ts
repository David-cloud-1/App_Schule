import { describe, expect, it } from 'vitest'
import { daysInRow, daysWord, streakNudge } from './streak-text'

describe('Streak in Worten (PROJ-147, B98)', () => {
  it('beugt Tag/Tage richtig', () => {
    expect(daysInRow(1)).toBe('1 Tag in Folge')
    expect(daysInRow(12)).toBe('12 Tage in Folge')
    expect(daysWord(1)).toBe('Tag')
    expect(daysWord(0)).toBe('Tage')
  })

  it('zeigt bei 0 Tagen einen Satz zum Anfangen, keine „0-Tage“-Angabe', () => {
    const text = streakNudge(0, false)!
    expect(text).toContain('Starte heute deine Serie')
    expect(text).not.toMatch(/0[- ]Tage/)
  })

  it('nennt die Serie ohne „-Tage-Streak“', () => {
    expect(streakNudge(1, false)).toBe('Du lernst seit 1 Tag in Folge. Lern heute, damit es weitergeht.')
    expect(streakNudge(12, false)).not.toContain('-Tage-')
  })

  it('schweigt, wenn heute schon gelernt wurde', () => {
    expect(streakNudge(5, true)).toBeNull()
  })
})
