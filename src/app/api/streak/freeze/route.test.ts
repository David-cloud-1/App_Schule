import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET, POST } from './route'
import { addDays, berlinDay, weekStart } from '@/lib/streak-rules'

vi.mock('@/lib/supabase-server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/departments', () => ({
  getDepartmentForUser: vi.fn(async () => ({ id: 'dept-sped', currencyName: 'Frachtmünzen' })),
}))

import { createClient } from '@/lib/supabase-server'

const TODAY = berlinDay()
const THIS_WEEK = weekStart(TODAY)

type Profile = Record<string, unknown>

function mockClient(opts: {
  user?: unknown
  profile?: Profile | null
  price?: number | null
  rpc?: { data: unknown; error: unknown }
}) {
  const { user = { id: 'u1' }, profile = null, price = 30, rpc = { data: null, error: null } } = opts
  const client = {
    auth: { getUser: vi.fn(async () => ({ data: { user } })) },
    from: vi.fn((table: string) => {
      const chain = {
        select: vi.fn(() => chain),
        eq: vi.fn(() => chain),
        maybeSingle: vi.fn(async () =>
          table === 'profiles' ? { data: profile, error: null } : { data: price === null ? null : { freeze_price: price }, error: null },
        ),
      }
      return chain
    }),
    rpc: vi.fn(async () => rpc),
  }
  vi.mocked(createClient).mockResolvedValue(client as never)
  return client
}

const PROFILE: Profile = {
  streak_freezes: 1,
  freeze_credit_week: THIS_WEEK,
  coin_balance: 100,
  current_streak: 4,
  last_session_date: addDays(TODAY, -1),
}

describe('GET /api/streak/freeze', () => {
  beforeEach(() => vi.clearAllMocks())

  it('401 ohne Anmeldung', async () => {
    mockClient({ user: null })
    expect((await GET()).status).toBe(401)
  })

  it('zeigt Vorrat, Preis und ob gekauft werden kann', async () => {
    mockClient({ profile: PROFILE })
    const body = await (await GET()).json()
    expect(body).toEqual({
      freezes: 1,
      max: 2,
      price: 30,
      coin_balance: 100,
      currency_name: 'Frachtmünzen',
      can_buy: true,
      blocked_reason: null,
      streak: 4,
      freezes_needed: 0,
    })
  })

  it('zählt die offene Gratis-Woche mit; bei 2 ist der Kauf gesperrt', async () => {
    mockClient({ profile: { ...PROFILE, freeze_credit_week: addDays(THIS_WEEK, -7) } })
    const body = await (await GET()).json()
    expect(body).toMatchObject({ freezes: 2, can_buy: false, blocked_reason: 'full' })
  })

  it('zu wenig Münzen sperrt mit Grund', async () => {
    mockClient({ profile: { ...PROFILE, coin_balance: 29 } })
    expect(await (await GET()).json()).toMatchObject({ can_buy: false, blocked_reason: 'too_poor' })
  })

  it('Preis kommt aus dem Bereich', async () => {
    mockClient({ profile: PROFILE, price: 45 })
    expect(await (await GET()).json()).toMatchObject({ price: 45 })
  })

  it('Freeze hält die Serie: verpasster Tag wird angezeigt', async () => {
    mockClient({ profile: { ...PROFILE, last_session_date: addDays(TODAY, -2) } })
    expect(await (await GET()).json()).toMatchObject({ streak: 4, freezes_needed: 1 })
  })
})

describe('POST /api/streak/freeze', () => {
  beforeEach(() => vi.clearAllMocks())

  it('401 ohne Anmeldung, ohne Datenbankaufruf', async () => {
    const c = mockClient({ user: null })
    expect((await POST()).status).toBe(401)
    expect(c.rpc).not.toHaveBeenCalled()
  })

  it('kauft über die atomare Datenbankfunktion – der Browser schickt keine Werte', async () => {
    const c = mockClient({ rpc: { data: { ok: true, freezes: 2, coin_balance: 70, price: 30 }, error: null } })
    const res = await POST()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ freezes: 2, new_coin_balance: 70 })
    expect(c.rpc).toHaveBeenCalledWith('buy_streak_freeze')
  })

  it('Vorrat voll → 409 mit verständlichem Satz', async () => {
    mockClient({ rpc: { data: { ok: false, error: 'freeze_stock_full', freezes: 2, coin_balance: 100, price: 30 }, error: null } })
    const res = await POST()
    expect(res.status).toBe(409)
    expect((await res.json()).error).toMatch(/schon 2 Freezes/)
  })

  it('zu wenig Münzen → 409 mit Währungsname des Bereichs', async () => {
    mockClient({ rpc: { data: { ok: false, error: 'insufficient_funds', freezes: 0, coin_balance: 3, price: 30 }, error: null } })
    const res = await POST()
    expect(res.status).toBe(409)
    expect((await res.json()).error).toBe('Nicht genug Frachtmünzen')
  })

  it('Datenbankfehler → 500 ohne technische Details', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    mockClient({ rpc: { data: null, error: { message: 'relation does not exist' } } })
    const res = await POST()
    expect(res.status).toBe(500)
    expect((await res.json()).error).toBe('Kauf fehlgeschlagen')
    spy.mockRestore()
  })
})
