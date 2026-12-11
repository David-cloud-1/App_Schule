import { NextResponse } from 'next/server'
import { requireTeacherOrAdmin } from '../../_lib/auth'
import { fehlerAntwort, NO_STORE } from '../_lib/leitlinien-api'
import { LEITLINIEN } from '@/lib/leitlinien/inhalt'
import { MAX_ANGEHEFTET, MAX_ZULETZT, type MeineLeitlinien } from '@/lib/leitlinien/typen'

const ROUTE = 'api/admin/leitlinien/meine'

/**
 * GET /api/admin/leitlinien/meine (PROJ-151): angeheftete und zuletzt geöffnete Leitlinien
 * der angemeldeten Person. Zeilenregeln liefern nur die eigenen; Unbekanntes (eine Leitlinie,
 * die es nicht mehr gibt) wird still übersprungen.
 */
export async function GET() {
  const auth = await requireTeacherOrAdmin()
  if (auth.error) return auth.error
  const res = await auth.supabase
    .from('leitlinien_merker')
    .select('leitlinie, angeheftet_am, zuletzt_am')
    .or('angeheftet_am.not.is.null,zuletzt_am.not.is.null')
    .limit(100)
  if (res.error) return fehlerAntwort(ROUTE, res.error)

  const bekannt = new Set(LEITLINIEN.map((l) => l.slug))
  const zeilen = (res.data ?? []).filter((z) => bekannt.has(z.leitlinie))
  const sortiert = (feld: 'angeheftet_am' | 'zuletzt_am') =>
    zeilen
      .filter((z) => z[feld])
      .sort((a, b) => String(b[feld]).localeCompare(String(a[feld])))
      .map((z) => z.leitlinie as string)
  const antwort: MeineLeitlinien = {
    angeheftet: sortiert('angeheftet_am').slice(0, MAX_ANGEHEFTET),
    zuletzt: sortiert('zuletzt_am').slice(0, MAX_ZULETZT),
  }
  return NextResponse.json(antwort, { headers: NO_STORE })
}
