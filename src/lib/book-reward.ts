import type { SupabaseClient } from '@supabase/supabase-js'

export type RoundReward = {
  userId: string
  /** Zuwachs, nicht der neue Stand */
  xp: number
  /** Zuwachs; negativ bei Joker oder verlorener Wette */
  coins: number
}

export type BookedTotals = { totalXp: number; coinBalance: number }

/**
 * PROJ-161: Rundenlohn in einem Schritt in der Datenbank buchen. XP und Münzen
 * werden addiert, damit gleichzeitige Buchungen (Shop, Duell) erhalten bleiben.
 * Die Serie schreibt seit PROJ-158 allein `recordLearningDay` (streak-server).
 * Liefert die neuen Stände oder `null`, wenn die Buchung fehlschlug.
 */
export async function bookRoundReward(
  service: SupabaseClient,
  reward: RoundReward,
): Promise<BookedTotals | null> {
  const { data, error } = await service.rpc('book_reward', {
    p_user_id: reward.userId,
    p_xp: reward.xp,
    p_coins: reward.coins,
  })
  if (error || !data) {
    console.error('[book_reward]', error ?? 'kein Profil')
    return null
  }
  const row = data as { total_xp: number; coin_balance: number }
  return { totalXp: row.total_xp, coinBalance: row.coin_balance }
}
