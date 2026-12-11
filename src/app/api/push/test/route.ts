import { NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase-server'
import { appIconPrefix } from '@/lib/push-client'
import { buildPayload } from '@/lib/push-reminder'
import { configureWebPush, sendPush } from '@/lib/push-send'

/**
 * POST /api/push/test (PROJ-18, Nachtrag 2026-12-11) — schickt eine Test-Meldung
 * an die eigenen angemeldeten Geräte. So sieht man sofort, ob Erinnerungen
 * ankommen, und muss nicht bis Dienstag warten. Nur eigene Geräte, kein Body.
 * Zähler: höchstens 5 Tests in 10 Minuten (Rate-Limit im Proxy, Bucket `push-test`).
 *
 * Antwort: { devices, delivered, gone, failed } — nur Zahlen. Geräte, die der
 * Push-Dienst als abgemeldet meldet (404/410), werden gelöscht.
 */
export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const service = createServiceClient()
  const [devicesRes, profileRes] = await Promise.all([
    service.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', user.id).limit(10),
    service.from('profiles').select('department_id').eq('id', user.id).maybeSingle(),
  ])
  if (devicesRes.error || profileRes.error) {
    console.error('[push/test]', devicesRes.error?.message ?? profileRes.error?.message)
    return NextResponse.json({ error: 'Test konnte nicht gestartet werden' }, { status: 500 })
  }
  const devices = devicesRes.data ?? []
  if (devices.length === 0) {
    return NextResponse.json({ error: 'Auf deinem Konto ist noch kein Gerät für Erinnerungen angemeldet.' }, { status: 409 })
  }

  let konfiguriert = false
  try {
    konfiguriert = configureWebPush()
  } catch (err) {
    console.error('[push/test] VAPID-Schlüssel ungültig:', (err as Error).message)
  }
  if (!konfiguriert) {
    return NextResponse.json({ error: 'Erinnerungen sind gerade nicht verfügbar.' }, { status: 503 })
  }

  type Bereich = { code: string; app_name: string; currency_name: string; hof_name: string }
  let dept: Bereich | null = null
  const departmentId = profileRes.data?.department_id as string | null | undefined
  if (departmentId) {
    const { data } = await service
      .from('departments')
      .select('code, app_name, currency_name, hof_name')
      .eq('id', departmentId)
      .maybeSingle()
    dept = (data as Bereich | null) ?? null
  }
  const payload = {
    ...buildPayload(0, null, {
      appName: dept?.app_name ?? 'Lern-App',
      currencyName: dept?.currency_name ?? 'Münzen',
      hofName: dept?.hof_name ?? 'Sammlung',
      iconPrefix: appIconPrefix(dept?.code),
    }),
    body: 'Das ist eine Test-Meldung. Deine Erinnerungen funktionieren.',
  }

  const outcomes = await Promise.all(devices.map((d) => sendPush({ endpoint: d.endpoint, p256dh: d.p256dh, auth: d.auth }, payload)))
  const gone = devices.filter((_d, i) => outcomes[i] === 'gone')
  if (gone.length > 0) {
    await service
      .from('push_subscriptions')
      .delete()
      .eq('user_id', user.id)
      .in('id', gone.map((d) => d.id))
  }

  return NextResponse.json(
    {
      devices: devices.length,
      delivered: outcomes.filter((o) => o === 'ok').length,
      gone: gone.length,
      failed: outcomes.filter((o) => o === 'error').length,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
