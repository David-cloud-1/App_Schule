import { describe, expect, it, vi } from 'vitest'
import {
  DECLINE_ERRORS,
  STAKE_PAY_ERRORS,
  declineDuel,
  isDuelLoadError,
  payStake,
} from '@/lib/duell-server'
import { DUEL_REWARD_RULES, DUEL_STAKE_MAX_HELD, DUEL_STAKE_PAIR_PER_DAY } from '@/lib/duell'

// PROJ-161, Schritt 2: dünne Hüllen um die Datenbank-Funktionen. Die eigentlichen
// Regeln prüft supabase/tests/proj161_duell_einsatz_probe.sql in der Datenbank.

function clientWith(result: { data: unknown; error: unknown }) {
  const rpc = vi.fn().mockResolvedValue(result)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { client: { rpc } as any, rpc }
}

describe('payStake', () => {
  it('ruft duel_stake_pay mit den Grenzen aus einer Quelle auf', async () => {
    const { client, rpc } = clientWith({ data: { result: 'paid', coin_balance: 75 }, error: null })
    const out = await payStake(client, 'duel-1', 'user-1')
    expect(rpc).toHaveBeenCalledWith('duel_stake_pay', {
      p_duel_id: 'duel-1',
      p_user_id: 'user-1',
      p_max_held: DUEL_STAKE_MAX_HELD,
      p_pair_per_day: DUEL_STAKE_PAIR_PER_DAY,
    })
    expect(out).toEqual({ result: 'paid', coin_balance: 75 })
  })

  it('gibt Ablehnungen der Datenbank unverändert weiter', async () => {
    const { client } = clientWith({ data: { result: 'not_enough_coins' }, error: null })
    expect(await payStake(client, 'd', 'u')).toEqual({ result: 'not_enough_coins', coin_balance: null })
  })

  it('Datenbankfehler → 500 ohne technische Details', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { client } = clientWith({ data: null, error: { message: 'boom' } })
    const out = await payStake(client, 'd', 'u')
    expect(isDuelLoadError(out) && out.status).toBe(500)
    expect(isDuelLoadError(out) && out.message).not.toMatch(/boom/)
    spy.mockRestore()
  })
})

describe('declineDuel', () => {
  it('ruft duel_decline mit den Belohnungsregeln auf', async () => {
    const { client, rpc } = clientWith({ data: 'declined', error: null })
    expect(await declineDuel(client, 'duel-1', 'user-2')).toBe('declined')
    expect(rpc).toHaveBeenCalledWith('duel_decline', {
      p_duel_id: 'duel-1',
      p_user_id: 'user-2',
      p_rules: DUEL_REWARD_RULES,
    })
  })

  it('Datenbankfehler → 500', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { client } = clientWith({ data: null, error: { message: 'boom' } })
    const out = await declineDuel(client, 'd', 'u')
    expect(isDuelLoadError(out) && out.status).toBe(500)
    spy.mockRestore()
  })
})

describe('Meldungen', () => {
  it('„Dafür fehlen dir Münzen“ wie in der Spec', () => {
    expect(STAKE_PAY_ERRORS.not_enough_coins.message).toBe('Dafür fehlen dir Münzen')
  })
  it('jede Meldung ist ein verständlicher Satz ohne Fachwörter', () => {
    for (const e of [...Object.values(STAKE_PAY_ERRORS), ...Object.values(DECLINE_ERRORS)]) {
      expect(e.message.length).toBeGreaterThan(10)
      expect(e.message).not.toMatch(/stake|ledger|rpc|duel_/i)
    }
  })
})

describe('Belohnungsregeln', () => {
  it('Ablehnen gibt keinen Zusatz (nur Münzen und XP je richtige Antwort)', () => {
    expect(DUEL_REWARD_RULES.outcome.declined).toEqual({ xp: 0, coins: 0 })
  })
})
