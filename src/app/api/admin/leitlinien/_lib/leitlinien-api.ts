import { NextResponse } from 'next/server'
import { findeLeitlinieNachSlug } from '@/lib/leitlinien/katalog'
import type { LeitlinieEintrag } from '@/lib/leitlinien/typen'

/** Gemeinsame Helfer der Leitlinien-Schnittstellen (PROJ-151). Alles läuft mit der Sitzung der Person. */
export const NO_STORE = { 'Cache-Control': 'private, no-store' }
const GENERIC_ERROR = 'Das hat nicht geklappt. Bitte versuche es erneut.'

export const NOT_FOUND = () => NextResponse.json({ error: 'Diese Leitlinie gibt es nicht.' }, { status: 404 })

/** Nur bekannte Leitlinien; sonst 404, ohne die Datenbank zu fragen */
export function leitlinieAusAdresse(slug: string): LeitlinieEintrag | null {
  return findeLeitlinieNachSlug(slug)
}

export function fehlerAntwort(route: string, error: { code?: string; message?: string }): NextResponse {
  if (error.code === 'LLM02') return NextResponse.json({ error: error.message ?? GENERIC_ERROR }, { status: 409 })
  if (error.code === 'LLM01') return NOT_FOUND()
  if (error.code === '42501') return NextResponse.json({ error: 'Das ist hier nicht erlaubt.' }, { status: 403 })
  console.error(`[${route}]`, error.code ?? '', error.message ?? '')
  return NextResponse.json({ error: GENERIC_ERROR }, { status: 500 })
}
