import { NextResponse } from 'next/server'
import type { SupabaseClient } from '@supabase/supabase-js'
import { kernWerkzeug } from '@/lib/werkzeugkiste-editor'
import { ausgabePfad, dateiVorhanden, kern, kernFehlerAntwort, leseAdresse } from '@/lib/werkzeugkiste-server'
import { LOESUNGS_HINWEISE, loesungsDateiname, type Loesungsblatt, type LoesungsHinweis } from '@/lib/werkzeugkiste-loesungen'

export const NUR_SEITE = 'Lösungen gibt es nur bei Interaktiven Seiten.'
export const KEINE_GRUNDLAGE = 'Zu diesem Material sind keine Inhalte gespeichert, aus denen sich die Lösungen ableiten lassen.'

interface Quelle {
  ownerId: string
  ablaufId: string
  titel: string
  werkzeug: string
  antwort: string
  einstellungen: Record<string, unknown> | null
  entwurfOffen: boolean
}

/**
 * Lässt den Kern das Lösungsblatt bauen und antwortet damit. Die Zugriffsprüfung liegt bei der Route;
 * gespeichert wird nichts. Nach außen gehen nur die Felder des Blatts, nie Besitzer oder Antwort.
 */
export async function loesungsblattAntwort(service: SupabaseClient, q: Quelle) {
  try {
    const pfad = ausgabePfad(q.ownerId, q.ablaufId)
    const url = (await dateiVorhanden(service, pfad)) ? await leseAdresse(service, pfad) : null
    const r = await kern<{ html?: unknown; titel?: unknown; aufgaben?: unknown; hinweise?: unknown; unfertig?: unknown }>(
      '/api/loesungen',
      {
        antwort: q.antwort,
        werkzeug: kernWerkzeug(q.werkzeug),
        einstellungen: q.einstellungen ?? {},
        titel: q.titel,
        datum: new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date()),
        ...(url ? { datei: { url } } : {}),
      },
      50_000,
    )
    if (typeof r.html !== 'string' || !r.html) throw new Error('leer')
    const unfertig = Number(r.unfertig) || 0
    const roh: unknown[] = Array.isArray(r.hinweise) ? r.hinweise : []
    const hinweise: LoesungsHinweis[] = LOESUNGS_HINWEISE.filter(
      (h) => roh.includes(h) || (h === 'entwurf_offen' && q.entwurfOffen) || (h === 'unfertig' && unfertig > 0),
    )
    const blatt: Loesungsblatt = {
      html: r.html,
      titel: q.titel,
      dateiname: loesungsDateiname(q.titel),
      aufgaben: Number(r.aufgaben) || 0,
      hinweise,
      unfertig,
    }
    return NextResponse.json(blatt, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (e) {
    return kernFehlerAntwort(e)
  }
}
