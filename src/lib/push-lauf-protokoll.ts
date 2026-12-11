import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Lauf-Protokoll des Erinnerungs-Crons (PROJ-18, Nachtrag 2026-12-11). Jeder
 * Aufruf hinterlässt eine Zeile, damit sich später nachlesen lässt, ob der
 * Zeitplan feuerte und warum nichts verschickt wurde (Vercel-Logs halten im
 * Hobby-Tarif nur eine Stunde). Das Protokoll darf den Versand nie stören:
 * Fehler beim Schreiben werden verschluckt.
 */
export type LaufErgebnis = 'gelaufen' | 'kein-termin' | 'abgelehnt' | 'schluessel-fehlen' | 'fehler'

export interface LaufEintrag {
  lauf: string
  ergebnis: LaufErgebnis
  grund?: string
  zahlen?: Record<string, unknown>
}

/** Nur kurze Kennungen wie „17utc“ zulassen, damit niemand Beliebiges ins Protokoll schreibt */
export function laufName(raw: string | null): string {
  return raw && /^[a-z0-9_-]{1,40}$/i.test(raw) ? raw : 'unbekannt'
}

export async function protokolliereLauf(service: SupabaseClient, eintrag: LaufEintrag): Promise<void> {
  try {
    const { error } = await service.from('push_lauf_protokoll').insert({
      lauf: eintrag.lauf,
      ergebnis: eintrag.ergebnis,
      grund: eintrag.grund ? eintrag.grund.slice(0, 300) : null,
      zahlen: eintrag.zahlen ?? null,
    })
    if (error) console.error('[push-lauf-protokoll]', error.message)
  } catch (err) {
    console.error('[push-lauf-protokoll]', (err as Error).message)
  }
}
