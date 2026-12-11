import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { createServiceClient } from '@/lib/supabase-server'
import { berlinTime, isReminderWindow } from '@/lib/push-reminder'
import { laufName, protokolliereLauf } from '@/lib/push-lauf-protokoll'
import { runReminderJob } from '@/lib/push-reminder-job'
import { configureWebPush, sendPush } from '@/lib/push-send'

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
 * GET /api/cron/push-erinnerung (PROJ-18) — Zeitplan von Vercel, dienstags und
 * donnerstags. Drei Einträge (17, 18 und 19 Uhr UTC, `?lauf=…`); in jeder
 * Jahreszeit treffen zwei davon das Fenster 19 bis 21 Uhr Berlin, der dritte
 * tut nichts. Ein zweiter Treffer am selben Tag verschickt nichts doppelt
 * (Tages-Eintrag je Konto) und dient als Netz, falls der erste scheitert.
 *
 * Jeder Aufruf schreibt eine Zeile ins Lauf-Protokoll (`push_lauf_protokoll`).
 *
 * `?dry=1` rechnet nur und zählt (ohne Termin-Prüfung, ohne Versand, ohne
 * Speichern, ohne Protokoll) — zum Prüfen mit gültigem CRON_SECRET. Antwort
 * enthält nur Zahlen. Ohne gültiges CRON_SECRET: 401.
 */
export async function GET(request: Request) {
  const url = new URL(request.url)
  const lauf = laufName(url.searchParams.get('lauf'))

  if (!erlaubt(request)) {
    // Nur Aufrufe des Zeitplans protokollieren, sonst füllt jeder fremde Besuch die Tabelle
    if ((request.headers.get('user-agent') ?? '').includes('vercel-cron')) {
      try {
        await protokolliereLauf(createServiceClient(), { lauf, ergebnis: 'abgelehnt', grund: 'CRON_SECRET stimmt nicht oder fehlt' })
      } catch {
        // Protokoll ist nur Beiwerk, die Antwort bleibt 401
      }
    }
    return NextResponse.json({ error: 'nicht erlaubt' }, { status: 401 })
  }

  const dry = url.searchParams.get('dry') === '1'
  const now = new Date()
  const service = createServiceClient()

  if (!dry && !isReminderWindow(now)) {
    const t = berlinTime(now)
    const grund = `kein Erinnerungstermin (Di/Do, 19 bis 21 Uhr Berlin); jetzt Wochentag ${t.weekday}, ${t.hour} Uhr`
    await protokolliereLauf(service, { lauf, ergebnis: 'kein-termin', grund })
    return NextResponse.json({ ok: true, ausgefuehrt: false, grund })
  }

  if (!dry) {
    let konfiguriert = false
    try {
      konfiguriert = configureWebPush()
    } catch (err) {
      // Ungültiger Schlüssel: web-push wirft schon beim Einrichten
      const grund = `VAPID-Schlüssel ungültig: ${(err as Error).message}`
      console.error('[cron/push-erinnerung]', grund)
      await protokolliereLauf(service, { lauf, ergebnis: 'fehler', grund })
      return NextResponse.json({ error: 'VAPID-Schlüssel ungültig' }, { status: 500 })
    }
    if (!konfiguriert) {
      console.error('[cron/push-erinnerung] VAPID-Schlüssel fehlen')
      await protokolliereLauf(service, { lauf, ergebnis: 'schluessel-fehlen', grund: 'VAPID-Schlüssel fehlen' })
      return NextResponse.json({ error: 'VAPID-Schlüssel fehlen' }, { status: 500 })
    }
  }

  try {
    const result = await runReminderJob({ service, now, send: sendPush, dry })
    if (!dry) await protokolliereLauf(service, { lauf, ergebnis: 'gelaufen', zahlen: { ...result } })
    return NextResponse.json({ ok: true, ausgefuehrt: true, ...result })
  } catch (err) {
    const grund = (err as Error).message
    console.error('[cron/push-erinnerung]', grund)
    if (!dry) await protokolliereLauf(service, { lauf, ergebnis: 'fehler', grund })
    return NextResponse.json({ error: 'Lauf fehlgeschlagen' }, { status: 500 })
  }
}
