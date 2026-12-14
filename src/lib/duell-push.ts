/**
 * PROJ-159: Ereignis-Pushes im Duell („Du wurdest herausgefordert“, „Ergebnis ist da“).
 * Nutzt den Versand aus PROJ-18. Nur an Geräte mit Erlaubnis, nicht zwischen
 * 21 und 7 Uhr, kein Erinnerungs-Push. Fehler stören das Duell nie.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { getDepartmentOfUser } from '@/lib/departments-server'
import { appIconPrefix } from '@/lib/push-client'
import { configureWebPush, sendPush } from '@/lib/push-send'
import { isPushQuietHour } from '@/lib/duell'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = SupabaseClient<any>

export async function pushDuelEvent(
  service: AnyClient,
  userId: string,
  body: string,
  url: string,
  nowMs: number = Date.now(),
): Promise<void> {
  try {
    if (isPushQuietHour(nowMs)) return
    if (!configureWebPush()) return
    const { data, error } = await service
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', userId)
      .limit(10)
    if (error || !data || data.length === 0) return
    const dept = await getDepartmentOfUser(service, userId)
    const payload = {
      title: dept?.appName ?? 'Lern-App',
      body,
      url,
      icon: `/icons/${appIconPrefix(dept?.code)}-192.png`,
    }
    const devices = data as { id: string; endpoint: string; p256dh: string; auth: string }[]
    const results = await Promise.all(devices.map((d) => sendPush(d, payload)))
    const gone = devices.filter((_, i) => results[i] === 'gone').map((d) => d.id)
    if (gone.length > 0) await service.from('push_subscriptions').delete().in('id', gone)
  } catch (err) {
    console.error('[duell-push]', err)
  }
}
