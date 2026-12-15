import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { verifyAnswers } from '@/lib/answer-key'
import { bookRoundReward } from '@/lib/book-reward'
import { getLevelFromXp } from '@/lib/xp-utils'
import { checkAndAwardBadges, toBadgeDisplay } from '@/lib/badges'
import { recordLearningDay, takeFreezeNotice } from '@/lib/streak-server'
import { streakBonusXp } from '@/lib/streak-rules'

const AnswerSchema = z.object({
  question_id:        z.string().uuid(),
  selected_option_id: z.string().uuid(),
  // Still accepted from older clients, but ignored — the server decides.
  is_correct:         z.boolean().optional(),
})

const BodySchema = z.object({
  subject_id: z.string().uuid().nullable().optional(),
  answers:    z.array(AnswerSchema).min(1).max(20),
})

// XP rules (PROJ-4). Serien-Bonus je richtiger Antwort seit PROJ-158 in
// streak-rules.ts (ab 2 Tagen klein, ab 7 groß).
const XP_PER_CORRECT = 10

// Coin rules (PROJ-19) — a normal round pays out far less than the daily
// Blitzrunde bonus, so the once-a-day round stays clearly more valuable.
const COIN_PER_CORRECT       = 1
const COIN_SESSION_BONUS     = 3
const COIN_SESSION_MIN_TOTAL = 5

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = BodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request body', details: parsed.error.flatten() },
      { status: 400 },
    )
  }

  // The client's is_correct is ignored: correctness is re-derived from the
  // answer key server-side, one answer per question (PROJ-19 BUG-2).
  const { subject_id } = parsed.data
  const answers = await verifyAnswers(parsed.data.answers)
  const score = answers.filter((a) => a.is_correct).length
  const total = answers.length

  // XP, streak and coins are written with the service client — the user's
  // own role may only change their settings columns on profiles (BUG-1).
  const service = createServiceClient()

  // ── Fetch current profile stats ────────────────────────────────────────────
  const { data: profile } = await supabase
    .from('profiles')
    .select('total_xp')
    .eq('id', user.id)
    .single()

  const prevTotalXp = (profile?.total_xp as number | null) ?? 0

  // ── Streak (PROJ-5, Freeze seit PROJ-158) – nur am Server ──────────────────
  const day       = await recordLearningDay(service, user.id)
  const newStreak = day.streak

  // ── XP calculation (PROJ-4) ───────────────────────────────────────────────
  // Bonus nach der NEUEN Serie (heute gelernt zählt schon mit)
  // Bonus nur, wenn der Lerntag gespeichert ist – sonst wird nichts versprochen (QA BUG-3)
  const bonusPerCorrect = day.saved ? streakBonusXp(newStreak, 'full') : 0
  const streakBonusXpEarned = score * bonusPerCorrect
  const xpEarned       = score * (XP_PER_CORRECT + bonusPerCorrect)
  const newTotalXp     = prevTotalXp + xpEarned

  const oldLevel   = getLevelFromXp(prevTotalXp)
  const newLevel   = getLevelFromXp(newTotalXp)
  const leveledUp  = newLevel > oldLevel

  // ── Coin calculation (PROJ-19) ────────────────────────────────────────────
  const coinsEarned    = score * COIN_PER_CORRECT + (total >= COIN_SESSION_MIN_TOTAL ? COIN_SESSION_BONUS : 0)

  // ── Insert session row ────────────────────────────────────────────────────
  const { data: session, error: sessionError } = await supabase
    .from('quiz_sessions')
    .insert({
      user_id:    user.id,
      subject_id: subject_id ?? null,
      score,
      total,
      xp_earned:  xpEarned,
    })
    .select('id')
    .single()

  if (sessionError || !session) {
    console.error('[POST /api/quiz/sessions] session insert:', sessionError)
    return NextResponse.json({ error: 'Failed to save session' }, { status: 500 })
  }

  // ── Insert individual answer rows ─────────────────────────────────────────
  const answerRows = answers.map((a) => ({
    session_id:         session.id,
    user_id:            user.id,
    question_id:        a.question_id,
    selected_option_id: a.selected_option_id,
    is_correct:         a.is_correct,
  }))

  const { error: answersError } = await supabase.from('quiz_answers').insert(answerRows)

  if (answersError) {
    console.error('[POST /api/quiz/sessions] answers insert:', answersError)
    // Non-fatal — session was saved successfully
  }

  // ── Update profile (XP + coins) ──────────────────────────────────────────
  // Gebucht wird der Zuwachs, nicht der Stand (PROJ-161). Fehlschlag ist nicht
  // fatal: Die Runde ist gespeichert, die Antwort zeigt den gerechneten Stand.
  const booked = await bookRoundReward(service, { userId: user.id, xp: xpEarned, coins: coinsEarned })
  const freezeRescued = await takeFreezeNotice(service, user.id)

  // ── Badge check (PROJ-7) ──────────────────────────────────────────────────
  const newBadges = await checkAndAwardBadges(supabase, user.id, {
    streak: newStreak,
    level: newLevel,
    sessionScore: score,
    sessionTotal: total,
    isRetroactive: false,
  })

  return NextResponse.json({
    session_id:   session.id,
    score,
    total,
    xp_earned:    xpEarned,
    new_total_xp: booked?.totalXp ?? newTotalXp,
    new_streak:   newStreak,
    streak_bonus_xp: streakBonusXpEarned,
    freeze_rescued:  freezeRescued,
    leveled_up:   leveledUp,
    old_level:    oldLevel,
    new_level:    newLevel,
    // IDs wie bisher; die Details (Name, Icon, Beschreibung) kommen seit
    // PROJ-22 aus der Datenbank und nicht mehr aus einer Konstante im Client.
    new_badges:        newBadges.map((b) => b.id),
    new_badge_details: newBadges.map(toBadgeDisplay),
    coins_earned: coinsEarned,
  })
}
