import type { SupabaseClient } from '@supabase/supabase-js'
import { berlinDay, daysBetween, planLearningDay, toDay, type LearningDayPlan } from '@/lib/streak-rules'

/**
 * PROJ-158: Lerntag buchen – Serie, Gratis-Freeze der Woche und Freeze-Verbrauch.
 * Einzige Stelle, die die Serie schreibt (Quiz, Blitzrunde, Rundenzettel, Duell).
 *
 * Ablauf: Stand lesen → Regel rechnen (streak-rules) → speichern nur, wenn der
 * Stand noch derselbe ist (apply_learning_day). Hat sich etwas geändert
 * (zweite Runde, Kauf, Duell gleichzeitig), wird neu gelesen und gerechnet.
 */

const PROFILE_COLUMNS = 'current_streak, longest_streak, last_session_date, streak_freezes, freeze_credit_week'
const MAX_ATTEMPTS = 4

type ProfileRow = {
  current_streak: number | null
  longest_streak: number | null
  last_session_date: string | null
  streak_freezes: number | null
  freeze_credit_week: string | null
}

export interface LearningDayResult {
  streak: number
  longest: number
  /** Vorrat nach diesem Lerntag */
  freezes: number
  /** So viele Freezes haben gerade die Serie gerettet (0 = keine Rettung) */
  freezesUsed: number
  /** Gespeichert? false = Datenbankfehler, angezeigt wird der alte Stand */
  saved: boolean
}

export async function recordLearningDay(
  service: SupabaseClient,
  userId: string,
  today: string = berlinDay(),
): Promise<LearningDayResult> {
  let last: { row: ProfileRow; plan: LearningDayPlan } | null = null

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const { data, error } = await service.from('profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle()
    if (error || !data) {
      console.error('[streak] profile:', error ?? 'kein Profil')
      break
    }
    const row = data as ProfileRow
    const lastDay = toDay(row.last_session_date)
    const creditWeek = toDay(row.freeze_credit_week)
    const plan = planLearningDay(
      {
        streak: row.current_streak ?? 0,
        longest: row.longest_streak ?? 0,
        lastDay,
        freezes: row.streak_freezes ?? 0,
        creditWeek,
      },
      today,
    )
    last = { row, plan }
    if (!plan.changed) {
      return { streak: plan.streak, longest: plan.longest, freezes: plan.freezes, freezesUsed: 0, saved: true }
    }

    const { data: applied, error: applyError } = await service.rpc('apply_learning_day', {
      p_user_id: userId,
      p_expect_last: row.last_session_date === null ? null : lastDay,
      p_expect_freezes: row.streak_freezes ?? 0,
      p_expect_week: row.freeze_credit_week === null ? null : creditWeek,
      p_day: plan.newDay ? today : lastDay ?? today,
      p_streak: plan.streak,
      p_longest: plan.longest,
      p_freezes: plan.freezes,
      p_week: plan.creditWeek,
      p_credited: plan.credited,
      p_used: plan.freezesUsed,
    })
    if (applyError) {
      console.error('[streak] apply_learning_day:', applyError)
      break
    }
    if (applied === true) {
      return {
        streak: plan.streak,
        longest: plan.longest,
        freezes: plan.freezes,
        freezesUsed: plan.freezesUsed,
        saved: true,
      }
    }
    // Stand hat sich geändert → neu lesen
  }

  // Nicht gespeichert: alten Stand zeigen, nichts versprechen (kein Bonus, keine Rettung)
  const row = last?.row
  const lastDay = toDay(row?.last_session_date)
  const stillValid = lastDay !== null && daysBetween(lastDay, today) <= 1
  console.error('[streak] Lerntag nicht gespeichert')
  return {
    streak: stillValid ? row?.current_streak ?? 0 : 0,
    longest: row?.longest_streak ?? 0,
    freezes: row?.streak_freezes ?? 0,
    freezesUsed: 0,
    saved: false,
  }
}

/**
 * Hinweis „Dein Freeze hat deine Serie gerettet“ einmal abholen. Liefert die
 * Zahl der verbrauchten Freezes oder 0; danach ist der Hinweis weg.
 */
export async function takeFreezeNotice(service: SupabaseClient, userId: string): Promise<number> {
  const { data, error } = await service.rpc('take_freeze_notice', { p_user_id: userId })
  if (error) {
    console.error('[streak] take_freeze_notice:', error)
    return 0
  }
  const n = Array.isArray(data) ? data[0] : data
  return typeof n === 'number' && n > 0 ? n : 0
}
