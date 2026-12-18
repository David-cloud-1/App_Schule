import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { createServiceClient } from '@/lib/supabase-server'
import { settleAllDue } from '@/lib/duell-server'
import { raeumeBesucheAuf } from '@/lib/betrieb-besuch-server'

export const maxDuration = 300

function erlaubt(request: Request): boolean {
  const secret = process.env.CRON_SECRET
  const kopf = request.headers.get('authorization') ?? ''
  if (!secret) return false
  const soll = Buffer.from(`Bearer ${secret}`)
  const ist = Buffer.from(kopf)
  return soll.length === ist.length && timingSafeEqual(soll, ist)
}

/**
 * GET /api/cron/duell-abrechnen (PROJ-159) — täglicher Zeitplan von Vercel.
 * Rechnet abgelaufene Duelle ab (kampfloser Sieg, niemand hat angenommen,
 * Gegner zu Ende gewertet) und entfernt Duelle, deren Herausforderer seine Runde
 * nie beendet hat. Tagsüber passiert dasselbe beim Öffnen der App; dieser Lauf
 * fängt alle ab, die niemand mehr öffnet. Antwort enthält nur Zahlen.
 * PROJ-162: löscht außerdem Betriebsbesuche, die älter als 30 Tage sind
 * (eigener Zeitplan wäre nur dafür nötig gewesen).
 * Ohne gültiges CRON_SECRET: 401.
 */
export async function GET(request: Request) {
  if (!erlaubt(request)) return NextResponse.json({ error: 'nicht erlaubt' }, { status: 401 })
  const service = createServiceClient()
  const result = await settleAllDue(service, Date.now())
  const besucheAufgeraeumt = await raeumeBesucheAuf(service)
  return NextResponse.json({ ok: true, ...result, besuche_aufgeraeumt: besucheAufgeraeumt })
}
