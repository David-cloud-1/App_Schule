import { describe, it, expect, vi, beforeEach } from 'vitest'
import { POST } from './route'
import { NextRequest } from 'next/server'

vi.mock('@/lib/supabase-server', () => ({
  createClient: vi.fn(),
  createServiceClient: vi.fn(),
}))

// Correctness is decided server-side from the answer key (PROJ-19 BUG-2).
// By default the "key" agrees with each fixture's is_correct flag; one test
// overrides it to prove a client's own claim is ignored.
vi.mock('@/lib/answer-key', () => ({
  verifyAnswers: vi.fn(async (answers: { is_correct?: boolean }[]) =>
    answers.map((a) => ({ ...a, is_correct: a.is_correct === true })),
  ),
}))

import { createClient, createServiceClient } from '@/lib/supabase-server'
import { verifyAnswers } from '@/lib/answer-key'
import { addDays, berlinDay, weekStart } from '@/lib/streak-rules'

// The profile write now goes through the service client; tests route it to
// the same mock. Serie: apply_learning_day (PROJ-158), XP/Münzen: book_reward.
let currentMock: unknown = null
let lastApplied: Record<string, unknown> | null = null

// Proper v4 UUIDs
const Q1 = '550e8400-e29b-41d4-a716-446655440001'
const Q2 = '550e8400-e29b-41d4-a716-446655440002'
const A1 = '660e8400-e29b-41d4-a716-446655440001'
const A2 = '660e8400-e29b-41d4-a716-446655440002'
const SUBJECT_ID = '770e8400-e29b-41d4-a716-446655440001'

/** Berliner Kalendertag ± n Tage (wie die Route, PROJ-158) */
function getBerlinDate(offsetDays = 0): string {
  return addDays(berlinDay(), offsetDays)
}
/** Gratis-Freeze dieser Woche ist schon abgerechnet – Tests steuern den Vorrat selbst */
const THIS_WEEK = weekStart(berlinDay())

const VALID_ANSWERS = [
  { question_id: Q1, selected_option_id: A1, is_correct: true },
  { question_id: Q2, selected_option_id: A2, is_correct: false },
]

const ALL_CORRECT = [
  { question_id: Q1, selected_option_id: A1, is_correct: true },
  { question_id: Q2, selected_option_id: A2, is_correct: true },
]

function makeRequest(body: unknown): NextRequest {
  return { json: () => Promise.resolve(body) } as unknown as NextRequest
}

function makeInvalidJsonRequest(): NextRequest {
  return { json: () => Promise.reject(new SyntaxError('Unexpected token')) } as unknown as NextRequest
}

interface MockOptions {
  profile?: {
    total_xp?: number
    current_streak?: number
    longest_streak?: number
    last_session_date?: string | null
    coin_balance?: number
    streak_freezes?: number
    freeze_credit_week?: string | null
  } | null
  sessionData?: unknown
  sessionError?: unknown
  answersError?: unknown
  profileUpdateError?: unknown
}

function makeSupabaseMock(user: unknown, opts: MockOptions = {}) {
  const {
    profile: profileOpt = { total_xp: 0, current_streak: 0, longest_streak: 0, last_session_date: null, coin_balance: 0 },
    sessionData = { id: 'sess-uuid-1' },
    sessionError = null,
    answersError = null,
    profileUpdateError = null,
  } = opts
  const profile = profileOpt === null ? null : { streak_freezes: 0, freeze_credit_week: THIS_WEEK, ...profileOpt }
  void profileUpdateError

  // profiles SELECT builder (Profil + Serie lesen)
  const profileSelectBuilder = {
    select:      vi.fn().mockReturnThis(),
    eq:          vi.fn().mockReturnThis(),
    single:      vi.fn().mockResolvedValue({ data: profile, error: null }),
    maybeSingle: vi.fn().mockResolvedValue({ data: profile, error: null }),
  }

  // quiz_sessions INSERT builder
  const sessionBuilder = {
    insert: vi.fn().mockReturnThis(),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({ data: sessionData, error: sessionError }),
  }

  // quiz_answers INSERT builder
  const answersBuilder = {
    insert: vi.fn().mockResolvedValue({ error: answersError }),
  }

  currentMock = {
    rpc: vi.fn(async (name: string, p: { p_xp: number; p_coins: number; p_used?: number }) => {
      if (name === 'apply_learning_day') {
        lastApplied = p as unknown as Record<string, unknown>
        return { data: true, error: null }
      }
      if (name === 'take_freeze_notice') {
        return { data: lastApplied && (lastApplied.p_used as number) > 0 ? lastApplied.p_used : null, error: null }
      }
      return {
        data: {
          total_xp: (profile?.total_xp ?? 0) + p.p_xp,
          coin_balance: Math.max(0, (profile?.coin_balance ?? 0) + p.p_coins),
        },
        error: null,
      }
    }),
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
    from: vi.fn().mockImplementation((table: string) => {
      if (table === 'profiles') return profileSelectBuilder
      if (table === 'quiz_sessions') return sessionBuilder
      return answersBuilder // quiz_answers
    }),
  }
  return currentMock
}

describe('POST /api/quiz/sessions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lastApplied = null
    vi.mocked(createServiceClient).mockImplementation(() => currentMock as never)
  })

  it('ignores the client-reported is_correct and scores from the server-side key', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    vi.mocked(verifyAnswers).mockImplementationOnce(async (answers) =>
      answers.map((a) => ({ ...a, is_correct: false })),
    )
    const res = await POST(makeRequest({ answers: ALL_CORRECT }))
    const body = await res.json()
    expect(body.score).toBe(0)
    expect(body.xp_earned).toBe(0)
    expect(body.coins_earned).toBe(0)
  })

  it('returns 401 when unauthenticated', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock(null) as never)
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    expect(res.status).toBe(401)
  })

  it('saves session and returns enriched summary for authenticated user', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.session_id).toBe('sess-uuid-1')
    expect(body.score).toBe(1)
    expect(body.total).toBe(2)
    // 1 correct × 10 XP = 10 XP
    expect(body.xp_earned).toBe(10)
    expect(body.new_total_xp).toBe(10)
    expect(body.new_streak).toBe(1)
    expect(body).toHaveProperty('leveled_up')
    expect(body).toHaveProperty('old_level')
    expect(body).toHaveProperty('new_level')
    // 1 correct × 1 coin, no session bonus (only 2 of 10 answers)
    expect(body.coins_earned).toBe(1)
  })

  it('awards session coin bonus for 5+ questions (PROJ-19)', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const fiveCorrect = Array.from({ length: 5 }, (_, i) => ({
      question_id: `550e8400-e29b-41d4-a716-44665544000${i}`,
      selected_option_id: A1,
      is_correct: true,
    }))
    const res = await POST(makeRequest({ answers: fiveCorrect }))
    const body = await res.json()
    // 5 × 1 coin + 3 session bonus
    expect(body.coins_earned).toBe(8)
  })

  it('does not award session coin bonus below 5 questions', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeRequest({ answers: ALL_CORRECT }))
    const body = await res.json()
    // 2 × 1 coin, no bonus
    expect(body.coins_earned).toBe(2)
  })

  it('awards 10 XP per correct answer', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeRequest({ answers: ALL_CORRECT }))
    const body = await res.json()
    // 2 correct × 10 XP
    expect(body.xp_earned).toBe(20)
  })

  it('awards streak bonus (+5 per correct) when streak reaches 7', async () => {
    // Streak is 6, last session was yesterday → new streak = 7 → bonus applies
    const yStr = getBerlinDate(-1)

    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 0, current_streak: 6, longest_streak: 6, last_session_date: yStr },
      }) as never,
    )
    const res = await POST(makeRequest({ answers: ALL_CORRECT }))
    const body = await res.json()
    expect(body.new_streak).toBe(7)
    // 2 correct × (10 + 5) = 30 XP
    expect(body.xp_earned).toBe(30)
  })

  it('does not increment streak when playing twice on same day', async () => {
    const today = getBerlinDate(0)
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 50, current_streak: 3, longest_streak: 5, last_session_date: today },
      }) as never,
    )
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    const body = await res.json()
    expect(body.new_streak).toBe(3) // unchanged
  })

  it('resets streak to 1 when a day was skipped', async () => {
    // last_session_date is 2 days ago (not yesterday)
    const oldDate = getBerlinDate(-2)

    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 100, current_streak: 5, longest_streak: 10, last_session_date: oldDate },
      }) as never,
    )
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    const body = await res.json()
    expect(body.new_streak).toBe(1) // reset
  })

  it('PROJ-158: Frühbonus +2 XP je richtiger Antwort ab Serie 2', async () => {
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 0, current_streak: 1, longest_streak: 1, last_session_date: getBerlinDate(-1) },
      }) as never,
    )
    const res = await POST(makeRequest({ answers: ALL_CORRECT }))
    const body = await res.json()
    expect(body.new_streak).toBe(2)
    expect(body.xp_earned).toBe(24)
    expect(body.streak_bonus_xp).toBe(4)
    expect(body.freeze_rescued).toBe(0)
  })

  it('PROJ-158: ein Freeze rettet einen verpassten Tag', async () => {
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 0, current_streak: 4, longest_streak: 4, last_session_date: getBerlinDate(-2), streak_freezes: 1 },
      }) as never,
    )
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    const body = await res.json()
    expect(body.new_streak).toBe(5)
    expect(body.freeze_rescued).toBe(1)
    expect(lastApplied).toMatchObject({ p_streak: 5, p_used: 1, p_freezes: 0, p_expect_freezes: 1 })
  })

  it('PROJ-158 QA BUG-3: kein Serien-Bonus, wenn der Lerntag nicht gespeichert wurde', async () => {
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 0, current_streak: 2, longest_streak: 2, last_session_date: getBerlinDate(-1) },
      }) as never,
    )
    const mock = currentMock as { rpc: (name: string, p: unknown) => Promise<unknown> }
    const original = mock.rpc
    mock.rpc = vi.fn(async (name: string, p: unknown) =>
      name === 'apply_learning_day' ? { data: null, error: { message: 'db down' } } : original(name, p),
    )
    const res = await POST(makeRequest({ answers: ALL_CORRECT }))
    const body = await res.json()
    expect(res.status).toBe(200)
    expect(body.new_streak).toBe(2) // alter Stand, gestern gelernt
    expect(body.streak_bonus_xp).toBe(0)
    expect(body.xp_earned).toBe(20)
  })

  it('PROJ-158: zweite Runde am selben Tag schreibt die Serie nicht', async () => {
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 0, current_streak: 3, longest_streak: 3, last_session_date: getBerlinDate(0) },
      }) as never,
    )
    await POST(makeRequest({ answers: VALID_ANSWERS }))
    expect(lastApplied).toBeNull()
  })

  it('sets streak to 1 on very first session (null last_session_date)', async () => {
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 0, current_streak: 0, longest_streak: 0, last_session_date: null },
      }) as never,
    )
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    const body = await res.json()
    expect(body.new_streak).toBe(1)
  })

  it('detects level-up correctly', async () => {
    // 90 XP → Level 1; adding 10 XP → 100 XP = Level 2
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, {
        profile: { total_xp: 90, current_streak: 0, longest_streak: 0, last_session_date: null },
      }) as never,
    )
    // 1 correct answer × 10 XP = 10 XP → total 100 XP = Level 2
    const res = await POST(makeRequest({ answers: [
      { question_id: Q1, selected_option_id: A1, is_correct: true },
    ]}))
    const body = await res.json()
    expect(body.leveled_up).toBe(true)
    expect(body.old_level).toBe(1)
    expect(body.new_level).toBe(2)
  })

  it('returns 400 for missing answers field', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeRequest({}))
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.error).toBe('Invalid request body')
  })

  it('returns 400 for empty answers array', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeRequest({ answers: [] }))
    expect(res.status).toBe(400)
  })

  it('returns 400 for invalid UUID in question_id', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeRequest({
      answers: [{ question_id: 'not-a-uuid', selected_option_id: A1, is_correct: true }],
    }))
    expect(res.status).toBe(400)
  })

  it('returns 400 for invalid JSON body', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeInvalidJsonRequest())
    expect(res.status).toBe(400)
  })

  it('returns 500 when session DB insert fails', async () => {
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, { sessionData: null, sessionError: { message: 'DB error' } }) as never,
    )
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    expect(res.status).toBe(500)
    const body = await res.json()
    expect(body.error).toBe('Failed to save session')
  })

  it('still returns 200 when answers insert fails (non-fatal)', async () => {
    vi.mocked(createClient).mockResolvedValue(
      makeSupabaseMock({ id: 'user-1' }, { answersError: { message: 'answers error' } }) as never,
    )
    const res = await POST(makeRequest({ answers: VALID_ANSWERS }))
    expect(res.status).toBe(200)
  })

  it('accepts optional subject_id', async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabaseMock({ id: 'user-1' }) as never)
    const res = await POST(makeRequest({ subject_id: SUBJECT_ID, answers: VALID_ANSWERS }))
    expect(res.status).toBe(200)
  })
})
