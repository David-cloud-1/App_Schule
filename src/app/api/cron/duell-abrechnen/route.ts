import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { createServiceClient } from '@/lib/supabase-server'
import { settleAllDue } from '@/lib/duell-server'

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
 * Ohne gültiges CRON_SECRET: 401.
 */
export async function GET(request: Request) {
  if (!erlaubt(request)) return NextResponse.json({ error: 'nicht erlaubt' }, { status: 401 })
  const result = await settleAllDue(createServiceClient(), Date.now())
  return NextResponse.json({ ok: true, ...result })
}
