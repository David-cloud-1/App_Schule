import type { SupabaseClient } from '@supabase/supabase-js'
import { baueBetriebStand, type BetriebStand, type KaufZeile, type PlatzierungsZeile } from './betrieb-stand'

/**
 * Lädt den Stand eines Betriebs (PROJ-34) über die Service-Rolle: eigene Seite
 * und Besuch (PROJ-162) rechnen damit gleich. Nur auf dem Server benutzen und
 * immer mit einer geprüften Nutzer-ID aufrufen, weil RLS hier nicht greift.
 * `null` = Datenbankfehler.
 */
export async function ladeBetriebStand(service: SupabaseClient, userId: string): Promise<BetriebStand | null> {
  const [kaeufe, platz] = await Promise.all([
    service
      .from('user_shop_items')
      .select('purchased_at, shop_items(id, name, description, icon, category, icon_key, price, rarity_override)')
      .eq('user_id', userId)
      .order('purchased_at')
      .limit(500),
    service.from('betrieb_platzierungen').select('item_id, x, y').eq('user_id', userId).limit(500),
  ])

  if (kaeufe.error || platz.error) {
    console.error('[ladeBetriebStand]', kaeufe.error ?? platz.error)
    return null
  }

  return baueBetriebStand(
    (kaeufe.data ?? []) as unknown as KaufZeile[],
    (platz.data ?? []) as unknown as PlatzierungsZeile[],
  )
}
