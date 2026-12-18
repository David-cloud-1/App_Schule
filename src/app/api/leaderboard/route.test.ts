import { describe, it, expect, vi, beforeEach } from 'vitest'

// Bereich des Nutzers und Fächer seines Bereichs (PROJ-23)
vi.mock('@/lib/departments-server', () => ({
  getDepartmentOfUser: vi.fn(async () => ({ id: 'dept-sped', classLevels: [10, 11, 12] })),
  getDepartmentSubjectIds: vi.fn(async () => ['subj-lop', 'subj-ksk']),
}))
import { GET } from './route'
import { NextRequest } from 'next/server'
import { chainMock, eqValue } from '@/test/supabase-chain-mock'

vi.mock('@/lib/supabase-server', () => ({
  createClient: vi.fn(),
  createServiceClient: vi.fn(),
}))

import { createClient, createServiceClient } from '@/lib/supabase-server'

const USER_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
const OTHER_ID = 'bbbbbbbb-cccc-dddd-eeee-ffffffffffff'
const OPT_OUT_ID = 'cccccccc-dddd-eeee-ffff-000000000000'

function makeRequest(period?: string): NextRequest {
  const url = period
    ? `http://localhost/api/leaderboard?period=${period}`
    : 'http://localhost/api/leaderboard'
  return new NextRequest(url)
}

const BASE_PROFILES = [
  { id: USER_ID, display_name: 'Alice', total_xp: 200, leaderboard_opt_out: false },
  { id: OTHER_ID, display_name: 'Bob', total_xp: 150, leaderboard_opt_out: false },
]

const PROFILES_WITH_OPT_OUT = [
  { id: USER_ID, display_name: 'Alice', total_xp: 200, leaderboard_opt_out: false },
  { id: OTHER_ID, display_name: 'Bob', total_xp: 150, leaderboard_opt_out: false },
  { id: OPT_OUT_ID, display_name: 'Charlie', total_xp: 300, leaderboard_opt_out: true },
]

function makeAuthClient(user: unknown) {
  return {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
  }
}

let lastService: ReturnType<typeof chainMock>

function makeServiceClientAllTime(profiles: unknown[]) {
  lastService = chainMock((table) => (table === 'profiles' ? { data: profiles } : {}))
  return lastService.client
}

function makeServiceClientPeriod(
  sessions: { user_id: string; xp_earned: number }[],
  profiles: { id: string; display_name: string | null; leaderboard_opt_out: boolean }[],
  sessionError: unknown = null,
  profileError: unknown = null,
) {
  lastService = chainMock((table) => {
    if (table === 'quiz_sessions') return { data: sessions, error: sessionError }
    if (table === 'profiles') return { data: profiles, error: profileError }
    return {}
  })
  return lastService.client
}

describe('GET /api/leaderboard', () => {
  beforeEach(() => vi.clearAllMocks())

  it('returns 401 when unauthenticated', async () => {
    vi.mocked(createClient).mockResolvedValue(makeAuthClient(null) as never)
    vi.mocked(createServiceClient).mockReturnValue({} as never)
    const res = await GET(makeRequest())
    expect(res.status).toBe(401)
    const body = await res.json()
    expect(body.error).toBe('Unauthorized')
  })

  describe('period=all', () => {
    it('returns top 10 entries sorted by total_xp descending', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime(BASE_PROFILES) as never)

      const res = await GET(makeRequest('all'))
      expect(res.status).toBe(200)
      const body = await res.json()

      expect(body.entries).toHaveLength(2)
      expect(body.entries[0].display_name).toBe('Alice')
      expect(body.entries[0].total_xp).toBe(200)
      expect(body.entries[0].rank).toBe(1)
      expect(body.entries[1].display_name).toBe('Bob')
      expect(body.entries[1].rank).toBe(2)
    })

    it('marks current user entry with is_current_user=true', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime(BASE_PROFILES) as never)

      const res = await GET(makeRequest('all'))
      const body = await res.json()

      const myEntry = body.entries.find((e: { is_current_user: boolean }) => e.is_current_user)
      expect(myEntry).toBeDefined()
      expect(myEntry.display_name).toBe('Alice')
    })

    it('omits opted-out users from the public entries list', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientAllTime(PROFILES_WITH_OPT_OUT) as never,
      )

      const res = await GET(makeRequest('all'))
      const body = await res.json()

      const names = body.entries.map((e: { display_name: string }) => e.display_name)
      expect(names).not.toContain('Charlie')
    })

    it('returns current_user=null when current user is in top 10', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime(BASE_PROFILES) as never)

      const res = await GET(makeRequest('all'))
      const body = await res.json()
      expect(body.current_user).toBeNull()
    })

    it('returns current_user entry pinned when outside top 10', async () => {
      const manyProfiles = Array.from({ length: 10 }, (_, i) => ({
        id: `user-${i}`,
        display_name: `User${i}`,
        total_xp: 1000 - i * 10,
        leaderboard_opt_out: false,
      }))
      const currentUserProfile = {
        id: USER_ID,
        display_name: 'Alice',
        total_xp: 5,
        leaderboard_opt_out: false,
      }

      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientAllTime([...manyProfiles, currentUserProfile]) as never,
      )

      const res = await GET(makeRequest('all'))
      const body = await res.json()

      expect(body.entries).toHaveLength(10)
      expect(body.current_user).not.toBeNull()
      expect(body.current_user.is_current_user).toBe(true)
      expect(body.current_user.rank).toBe(11)
    })
  })

  describe('PROJ-160 BUG-3: „Gesamt“ mit eigenem Opt-out', () => {
    it('zählt versteckte Personen weder beim Rang noch bei der Person vor mir', async () => {
      const top = Array.from({ length: 12 }, (_, i) => ({
        id: `u-${i}`, display_name: `User${i}`, role: 'student', total_xp: 1000 - i * 10, leaderboard_opt_out: false,
      }))
      const hidden = { id: OPT_OUT_ID, display_name: 'Charlie', role: 'student', total_xp: 2000, leaderboard_opt_out: true }
      const me = { id: USER_ID, display_name: 'Alice', role: 'student', total_xp: 5, leaderboard_opt_out: true }
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime([hidden, ...top, me]) as never)

      const body = await (await GET(makeRequest('all'))).json()
      expect(body.current_user.rank).toBe(13)
      expect(body.ahead).toMatchObject({ id: 'u-11', is_ahead: true })
    })
  })

  describe('period=week (default)', () => {
    it('aggregates XP from quiz_sessions for the current week', async () => {
      const sessions = [
        { user_id: USER_ID, xp_earned: 50 },
        { user_id: USER_ID, xp_earned: 30 },
        { user_id: OTHER_ID, xp_earned: 100 },
      ]
      const profiles = [
        { id: USER_ID, display_name: 'Alice', leaderboard_opt_out: false },
        { id: OTHER_ID, display_name: 'Bob', leaderboard_opt_out: false },
      ]

      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod(sessions, profiles) as never,
      )

      const res = await GET(makeRequest('week'))
      expect(res.status).toBe(200)
      const body = await res.json()

      expect(body.entries[0].display_name).toBe('Bob')
      expect(body.entries[0].total_xp).toBe(100)
      expect(body.entries[1].display_name).toBe('Alice')
      expect(body.entries[1].total_xp).toBe(80)
    })

    it('defaults to week period when no period param provided', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod([], [{ id: USER_ID, display_name: 'Alice', leaderboard_opt_out: false }]) as never,
      )

      const res = await GET(makeRequest())
      expect(res.status).toBe(200)
    })

    it('includes current user with 0 XP when they have no sessions this week', async () => {
      const sessions = [{ user_id: OTHER_ID, xp_earned: 100 }]
      const profiles = [
        { id: USER_ID, display_name: 'Alice', leaderboard_opt_out: false },
        { id: OTHER_ID, display_name: 'Bob', leaderboard_opt_out: false },
      ]

      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod(sessions, profiles) as never,
      )

      const res = await GET(makeRequest('week'))
      const body = await res.json()

      const myEntry = body.current_user ?? body.entries.find((e: { is_current_user: boolean }) => e.is_current_user)
      expect(myEntry).toBeDefined()
      expect(myEntry.total_xp).toBe(0)
    })

    it('excludes opted-out users from public entries', async () => {
      const sessions = [
        { user_id: OPT_OUT_ID, xp_earned: 500 },
        { user_id: USER_ID, xp_earned: 50 },
      ]
      const profiles = [
        { id: USER_ID, display_name: 'Alice', leaderboard_opt_out: false },
        { id: OPT_OUT_ID, display_name: 'Charlie', leaderboard_opt_out: true },
      ]

      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod(sessions, profiles) as never,
      )

      const res = await GET(makeRequest('week'))
      const body = await res.json()

      const names = body.entries.map((e: { display_name: string }) => e.display_name)
      expect(names).not.toContain('Charlie')
    })

    it('returns 500 when quiz_sessions query fails', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod([], [], { message: 'DB error' }) as never,
      )

      const res = await GET(makeRequest('week'))
      expect(res.status).toBe(500)
    })
  })

  describe('period=month', () => {
    it('returns correct entries for month period', async () => {
      const sessions = [{ user_id: USER_ID, xp_earned: 200 }]
      const profiles = [{ id: USER_ID, display_name: 'Alice', leaderboard_opt_out: false }]

      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod(sessions, profiles) as never,
      )

      const res = await GET(makeRequest('month'))
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.entries[0].total_xp).toBe(200)
    })
  })

  describe('tiebreaker', () => {
    it('sorts alphabetically when two users have identical XP', async () => {
      const sessions = [
        { user_id: USER_ID, xp_earned: 100 },
        { user_id: OTHER_ID, xp_earned: 100 },
      ]
      const profiles = [
        { id: USER_ID, display_name: 'Zara', leaderboard_opt_out: false },
        { id: OTHER_ID, display_name: 'Anna', leaderboard_opt_out: false },
      ]

      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod(sessions, profiles) as never,
      )

      const res = await GET(makeRequest('week'))
      const body = await res.json()

      expect(body.entries[0].display_name).toBe('Anna')
      expect(body.entries[1].display_name).toBe('Zara')
    })
  })

  describe('Bereichstrennung (PROJ-23)', () => {
    it('lädt für die Gesamt-Rangliste nur Profile des eigenen Bereichs', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: 'u1' }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime([]) as never)
      await GET(makeRequest('all'))
      const q = lastService.queries.find((x) => x.table === 'profiles')!
      expect(eqValue(q.calls, 'department_id')).toBe('dept-sped')
    })

    it('zählt Wochen-XP von Nutzern anderer Bereiche nicht mit', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: 'u1' }) as never)
      // u-fremd hat XP, gehört aber nicht zum Bereich (fehlt in der gefilterten Profilliste)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod(
          [{ user_id: 'u1', xp_earned: 10 }, { user_id: 'u-fremd', xp_earned: 999 }],
          [{ id: 'u1', display_name: 'Ich', leaderboard_opt_out: false }],
        ) as never,
      )
      const res = await GET(makeRequest('week'))
      const body = await res.json()
      expect(body.entries.map((e: { id: string }) => e.id)).toEqual(['u1'])
      const q = lastService.queries.find((x) => x.table === 'profiles')!
      expect(eqValue(q.calls, 'department_id')).toBe('dept-sped')
    })
  })

  describe('Lehrer-Rollen erscheinen nur unter Pseudonym (PROJ-44)', () => {
    const TEACHER_ID = 'dddddddd-eeee-ffff-0000-111111111111'
    const PROFILES = [
      { id: USER_ID, display_name: 'Alice Azubi', pseudonym: 'Flinker Pionier', show_real_name: true, role: 'student', total_xp: 200, leaderboard_opt_out: false },
      // „Mit Klarnamen erscheinen“ ist an – für Lehrer-Rollen darf das nie wirken
      { id: TEACHER_ID, display_name: 'Petra Schweiger', pseudonym: 'Weiser Kompass', show_real_name: true, role: 'teacher', total_xp: 150, leaderboard_opt_out: false },
    ]

    it('zeigt eine Lehrkraft trotz „Klarname an“ mit Pseudonym, einen Azubi mit Klarname', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime(PROFILES) as never)

      const body = await (await GET(makeRequest('all'))).json()
      const names = body.entries.map((e: { display_name: string }) => e.display_name)
      expect(names).toEqual(['Alice Azubi', 'Weiser Kompass'])
      expect(JSON.stringify(body)).not.toContain('Petra Schweiger')
    })

    it('gilt für alle Lehrer-Rollen und für die eigene Zeile', async () => {
      const all = PROFILES.map((p) => ({ ...p, role: 'department_admin' }))
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: TEACHER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime(all) as never)

      const body = await (await GET(makeRequest('all'))).json()
      expect(body.entries.every((e: { display_name: string }) => !/Alice|Petra/.test(e.display_name))).toBe(true)
    })

    it('verrät die Rolle nicht: keine Rolle, kein Klarname, keine Einstellungen in der Antwort', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime(PROFILES) as never)

      const body = await (await GET(makeRequest('all'))).json()
      for (const entry of body.entries) {
        expect(Object.keys(entry).sort()).toEqual(['can_challenge', 'can_visit', 'display_name', 'duel_waiting', 'id', 'is_ahead', 'is_current_user', 'level', 'rank', 'total_xp'])
      }
      expect(JSON.stringify(body)).not.toMatch(/teacher|role|show_real_name|pseudonym/)
    })

    it('zeigt eine Lehrkraft ohne Pseudonym neutral statt mit Klarname', async () => {
      const noPseudonym = [{ ...PROFILES[1], pseudonym: null }]
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(makeServiceClientAllTime([PROFILES[0], ...noPseudonym]) as never)

      const body = await (await GET(makeRequest('all'))).json()
      expect(body.entries[1].display_name).toBe('Unbekannt')
    })

    it('gilt auch für Woche/Monat', async () => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(
        makeServiceClientPeriod(
          [{ user_id: USER_ID, xp_earned: 50 }, { user_id: TEACHER_ID, xp_earned: 80 }],
          PROFILES as never,
        ) as never,
      )

      const body = await (await GET(makeRequest('week'))).json()
      expect(body.entries.map((e: { display_name: string }) => e.display_name)).toEqual(['Weiser Kompass', 'Alice Azubi'])
    })
  })

  describe('PROJ-162: Betrieb ansehen und „Mehr zeigen“', () => {
    const person = (i: number, extra: Record<string, unknown> = {}) => ({
      id: `u-${String(i).padStart(2, '0')}`,
      display_name: `User${i}`,
      role: 'student',
      department_id: 'dept-sped',
      total_xp: 10_000 - i * 10,
      leaderboard_opt_out: false,
      ...extra,
    })
    const me = { id: USER_ID, display_name: 'Alice', role: 'student', department_id: 'dept-sped', total_xp: 1, leaderboard_opt_out: false }

    function service(profiles: unknown[], placed: Record<string, number>) {
      const rpc = vi.fn(async (_name: string, args: { p_ids: string[] }) => ({
        data: args.p_ids.filter((id) => placed[id] != null).map((id) => ({ user_id: id, anzahl: placed[id] })),
        error: null,
      }))
      lastService = chainMock((table) => (table === 'profiles' ? { data: profiles } : {}), { rpc })
      return { client: lastService.client, rpc }
    }

    it('setzt can_visit nur bei besuchbaren Personen (≥ 5 Gegenstände, Schalter an, Azubi)', async () => {
      const profiles = [
        person(1),
        person(2, { betrieb_besuche_erlaubt: false }),
        person(3),
        person(4, { role: 'teacher' }),
        me,
      ]
      const { client } = service(profiles, { 'u-01': 5, 'u-02': 9, 'u-03': 4, 'u-04': 9, [USER_ID]: 9 })
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(client as never)

      const body = await (await GET(makeRequest('all'))).json()
      const visit = Object.fromEntries(body.entries.map((e: { id: string; can_visit: boolean }) => [e.id, e.can_visit]))
      expect(visit).toEqual({ 'u-01': true, 'u-02': false, 'u-03': false, 'u-04': false, [USER_ID]: false })
      expect(body.has_more).toBe(false)
    })

    it('Lehrkräfte (auch in der Azubi-Ansicht) bekommen nie den Knopf', async () => {
      const { client, rpc } = service([person(1), { ...me, role: 'teacher' }], { 'u-01': 9 })
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(client as never)

      const body = await (await GET(makeRequest('all'))).json()
      expect(body.entries.every((e: { can_visit: boolean }) => !e.can_visit)).toBe(true)
      expect(rpc).not.toHaveBeenCalled()
    })

    it('„Mehr zeigen“ liefert die nächsten 20 Plätze mit Knöpfen, ohne eigene Zeile und Person vor mir', async () => {
      const profiles = [...Array.from({ length: 35 }, (_, i) => person(i + 1)), me]
      const placed = Object.fromEntries(profiles.map((p) => [p.id, 9]))
      const { client } = service(profiles, placed)
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(client as never)

      const first = await (await GET(makeRequest('all'))).json()
      expect(first.entries).toHaveLength(10)
      expect(first.has_more).toBe(true)

      const res = await GET(new NextRequest('http://localhost/api/leaderboard?period=all&offset=10'))
      const page = await res.json()
      expect(page.entries.map((e: { rank: number }) => e.rank)).toEqual(Array.from({ length: 20 }, (_, i) => i + 11))
      expect(page.entries.every((e: { can_visit: boolean }) => e.can_visit)).toBe(true)
      expect(page.has_more).toBe(true)
      expect(page.current_user).toBeUndefined()
      expect(page.ahead).toBeUndefined()

      const last = await (await GET(new NextRequest('http://localhost/api/leaderboard?period=all&offset=30'))).json()
      expect(last.entries).toHaveLength(6)
      expect(last.has_more).toBe(false)
    })

    it.each(['5', '-1', 'abc', '10.5'])('lehnt einen ungültigen Versatz ab (%s)', async (offset) => {
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(service([me], {}).client as never)
      const res = await GET(new NextRequest(`http://localhost/api/leaderboard?period=all&offset=${offset}`))
      expect(res.status).toBe(400)
    })

    it('„Mehr zeigen“ gilt auch für Woche', async () => {
      const profiles = [...Array.from({ length: 15 }, (_, i) => person(i + 1)), me]
      const sessions = profiles.map((p, i) => ({ user_id: p.id, xp_earned: 500 - i }))
      const rpc = vi.fn(async () => ({ data: [], error: null }))
      lastService = chainMock(
        (table) => (table === 'quiz_sessions' ? { data: sessions } : table === 'profiles' ? { data: profiles } : {}),
        { rpc },
      )
      vi.mocked(createClient).mockResolvedValue(makeAuthClient({ id: USER_ID }) as never)
      vi.mocked(createServiceClient).mockReturnValue(lastService.client as never)

      const page = await (await GET(new NextRequest('http://localhost/api/leaderboard?period=week&offset=10'))).json()
      expect(page.entries).toHaveLength(6)
      expect(page.has_more).toBe(false)
      expect(page.entries.every((e: { can_visit: boolean }) => !e.can_visit)).toBe(true)
    })
  })
})
