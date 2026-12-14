import type { SupabaseClient } from '@supabase/supabase-js'

export type RoundReward = {
  userId: string
  /** Zuwachs, nicht der neue Stand */
  xp: number
  /** Zuwachs; negativ bei Joker oder verlorener Wette */
  coins: number
  streak: number
  longestStreak: number
  day: string
}

export type BookedTotals = { totalXp: number; coinBalance: number }

/**
 * PROJ-161: Rundenlohn in einem Schritt in der Datenbank buchen. XP und Münzen
 * werden addiert, damit gleichzeitige Buchungen (Shop, Duell) erhalten bleiben.
 * Liefert die neuen Stände oder `null`, wenn die Buchung fehlschlug.
 */
export async function bookRoundReward(
  service: SupabaseClient,
  reward: RoundReward,
): Promise<BookedTotals | null> {
  const { data, error } = await service.rpc('book_round_reward', {
    p_user_id: reward.userId,
    p_xp: reward.xp,
    p_coins: reward.coins,
    p_streak: reward.streak,
    p_longest: reward.longestStreak,
    p_day: reward.day,
  })
  if (error || !data) {
    console.error('[book_round_reward]', error ?? 'kein Profil')
    return null
  }
  const row = data as { total_xp: number; coin_balance: number }
  return { totalXp: row.total_xp, coinBalance: row.coin_balance }
}
