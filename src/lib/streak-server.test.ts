import { describe, it, expect, vi } from 'vitest'
import { recordLearningDay, takeFreezeNotice } from './streak-server'

type Row = {
  current_streak: number
  longest_streak: number
  last_session_date: string | null
  streak_freezes: number
  freeze_credit_week: string | null
}

const MON = '2026-12-14'
const WED = '2026-12-16'

/**
 * Service-Client mit einer Profilzeile. apply_learning_day verhält sich wie in
 * SQL: schreibt nur, wenn Tag, Vorrat und Woche noch dem Erwarteten entsprechen.
 * `beforeApply` simuliert eine gleichzeitige Änderung (Kauf, zweite Runde).
 */
function fakeService(row: Row | null, beforeApply?: (row: Row, call: number) => void, rpcError?: unknown) {
  let applyCalls = 0
  const applied: Record<string, unknown>[] = []
  const client = {
    from: vi.fn(() => {
      const chain = {
        select: vi.fn(() => chain),
        eq: vi.fn(() => chain),
        maybeSingle: vi.fn(async () => ({ data: row ? { ...row } : null, error: null })),
      }
      return chain
    }),
    rpc: vi.fn(async (name: string, p: Record<string, unknown>) => {
      if (rpcError) return { data: null, error: rpcError }
      if (name !== 'apply_learning_day' || !row) return { data: null, error: null }
      beforeApply?.(row, applyCalls)
      applyCalls++
      const same =
        row.last_session_date === p.p_expect_last &&
        row.streak_freezes === p.p_expect_freezes &&
        row.freeze_credit_week === p.p_expect_week
      if (!same) return { data: false, error: null }
      applied.push(p)
      Object.assign(row, {
        current_streak: p.p_streak,
        longest_streak: Math.max(row.longest_streak, p.p_longest as number),
        last_session_date: p.p_day,
        streak_freezes: p.p_freezes,
        freeze_credit_week: p.p_week,
      })
      return { data: true, error: null }
    }),
  }
  return { client: client as never, applied, get applyCalls() { return applyCalls } }
}

describe('recordLearningDay', () => {
  it('speichert Serie und Freeze-Verbrauch in einem Aufruf', async () => {
    const row: Row = { current_streak: 4, longest_streak: 4, last_session_date: MON, streak_freezes: 1, freeze_credit_week: MON }
    const svc = fakeService(row)
    const r = await recordLearningDay(svc.client, 'u1', WED)
    expect(r).toEqual({ streak: 5, longest: 5, freezes: 0, freezesUsed: 1, saved: true })
    expect(svc.applied).toEqual([
      expect.objectContaining({ p_day: WED, p_streak: 5, p_used: 1, p_freezes: 0, p_expect_freezes: 1, p_credited: false }),
    ])
    expect(row).toMatchObject({ current_streak: 5, last_session_date: WED, streak_freezes: 0 })
  })

  it('zweite Runde am selben Tag schreibt nichts', async () => {
    const row: Row = { current_streak: 3, longest_streak: 3, last_session_date: WED, streak_freezes: 1, freeze_credit_week: MON }
    const svc = fakeService(row)
    const r = await recordLearningDay(svc.client, 'u1', WED)
    expect(r).toMatchObject({ streak: 3, freezesUsed: 0, saved: true })
    expect(svc.applyCalls).toBe(0)
  })

  it('gleichzeitiger Kauf: liest neu und verrechnet mit dem neuen Vorrat', async () => {
    const row: Row = { current_streak: 4, longest_streak: 4, last_session_date: '2026-12-13', streak_freezes: 0, freeze_credit_week: '2026-12-07' }
    // Erster Versuch: In der Zwischenzeit wird ein Freeze gekauft (inkl. Gratis-Woche)
    const svc = fakeService(row, (r, call) => {
      if (call === 0) Object.assign(r, { streak_freezes: 2, freeze_credit_week: MON })
    })
    const result = await recordLearningDay(svc.client, 'u1', WED)
    // Letzter Tag So (13.), heute Mi (16.) → Mo + Di verpasst = 2 Freezes. Vorher 0 Vorrat
    // (+1 Gratis-Woche reicht nicht); erst mit dem gekauften Stand rettet es.
    expect(result).toEqual({ streak: 5, longest: 5, freezes: 0, freezesUsed: 2, saved: true })
    expect(svc.applyCalls).toBe(2)
  })

  it('zwei Runden gleichzeitig: die zweite verbraucht keinen Freeze doppelt', async () => {
    const row: Row = { current_streak: 4, longest_streak: 4, last_session_date: MON, streak_freezes: 1, freeze_credit_week: MON }
    const svc = fakeService(row)
    const [a, b] = await Promise.all([recordLearningDay(svc.client, 'u1', WED), recordLearningDay(svc.client, 'u1', WED)])
    expect([a.streak, b.streak]).toEqual([5, 5])
    expect(a.freezesUsed + b.freezesUsed).toBe(1)
    expect(svc.applied).toHaveLength(1)
    expect(row.streak_freezes).toBe(0)
  })

  it('Datenbankfehler: nichts versprechen – kein Bonus, keine Rettung', async () => {
    const row: Row = { current_streak: 4, longest_streak: 4, last_session_date: MON, streak_freezes: 1, freeze_credit_week: MON }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const svc = fakeService(row, undefined, { message: 'boom' })
    const r = await recordLearningDay(svc.client, 'u1', WED)
    expect(r).toMatchObject({ saved: false, freezesUsed: 0, streak: 0 })
    spy.mockRestore()
  })

  it('gibt nach mehreren Konflikten auf, ohne endlos zu laufen', async () => {
    const row: Row = { current_streak: 4, longest_streak: 4, last_session_date: MON, streak_freezes: 1, freeze_credit_week: MON }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const svc = fakeService(row, (r) => {
      r.freeze_credit_week = r.freeze_credit_week === MON ? '2026-12-07' : MON
    })
    const r = await recordLearningDay(svc.client, 'u1', WED)
    expect(r.saved).toBe(false)
    expect(svc.applyCalls).toBe(4)
    spy.mockRestore()
  })
})

describe('takeFreezeNotice', () => {
  it('liefert die Zahl oder 0', async () => {
    const rpc = vi.fn().mockResolvedValueOnce({ data: 2, error: null }).mockResolvedValueOnce({ data: null, error: null })
    const svc = { rpc } as never
    expect(await takeFreezeNotice(svc, 'u1')).toBe(2)
    expect(await takeFreezeNotice(svc, 'u1')).toBe(0)
  })
})
