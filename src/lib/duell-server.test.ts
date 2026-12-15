import { describe, expect, it } from 'vitest'
import { stakePairCount, stakePayError } from './duell-server'

describe('PROJ-161 QA: Einsatz-Hilfen auf dem Server', () => {
  it('BUG-2: Fehlermeldungen nennen die Währung des Bereichs', () => {
    expect(stakePayError('too_poor', 'Taler')).toEqual({ status: 402, message: 'Dafür fehlen dir Taler' })
    expect(stakePayError('hold_limit', 'Taler')?.message).toContain('zu viele Taler')
    expect(stakePayError('too_poor')?.message).toBe('Dafür fehlen dir Münzen')
    expect(stakePayError('taken', 'Taler')?.message).toBe('Dieses Duell hat schon einen Gegner')
    expect(stakePayError('paid', 'Taler')).toBeNull()
    expect(stakePayError('error')?.status).toBe(500)
  })

  it('BUG-4: zählt heutige Einsatz-Duelle mit derselben Person ohne das Duell selbst', () => {
    const rows = [
      { id: 'd1', other: 'b' },
      { id: 'd2', other: 'b' },
      { id: 'd3', other: 'c' },
      { id: 'd4', other: null },
    ]
    expect(stakePairCount(rows, 'b', 'x')).toBe(2)
    expect(stakePairCount(rows, 'b', 'd2')).toBe(1)
    expect(stakePairCount(rows, 'c', 'x')).toBe(1)
    expect(stakePairCount(null, 'b', 'x')).toBe(0)
    expect(stakePairCount(rows, null, 'x')).toBe(0)
  })
})
