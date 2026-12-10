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

/** Ergebnis des Kerns, bevor es zur Antwort wird */
export interface GebautesBlatt {
  html: string
  aufgaben: number
  /** Rohe Hinweise des Kerns (nur fürs Fenster der Lehrkraft, nie nach außen) */
  hinweiseRoh: unknown[]
  unfertig: number
}

/**
 * Lässt den Kern das Lösungsblatt bauen. Wirft bei Fehlern (Kern nicht erreichbar, leeres Blatt).
 * Gemeinsam für „Lösungen ansehen“ (PROJ-136) und den Lösungslink (PROJ-151).
 */
export async function baueLoesungsblatt(service: SupabaseClient, q: Omit<Quelle, 'entwurfOffen'>): Promise<GebautesBlatt> {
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
  return {
    html: r.html,
    aufgaben: Number(r.aufgaben) || 0,
    hinweiseRoh: Array.isArray(r.hinweise) ? r.hinweise : [],
    unfertig: Number(r.unfertig) || 0,
  }
}

/**
 * Lässt den Kern das Lösungsblatt bauen und antwortet damit. Die Zugriffsprüfung liegt bei der Route;
 * gespeichert wird nichts. Nach außen gehen nur die Felder des Blatts, nie Besitzer oder Antwort.
 */
export async function loesungsblattAntwort(service: SupabaseClient, q: Quelle) {
  try {
    const b = await baueLoesungsblatt(service, q)
    const hinweise: LoesungsHinweis[] = LOESUNGS_HINWEISE.filter(
      (h) => b.hinweiseRoh.includes(h) || (h === 'entwurf_offen' && q.entwurfOffen) || (h === 'unfertig' && b.unfertig > 0),
    )
    const blatt: Loesungsblatt = {
      html: b.html,
      titel: q.titel,
      dateiname: loesungsDateiname(q.titel),
      aufgaben: b.aufgaben,
      hinweise,
      unfertig: b.unfertig,
    }
    return NextResponse.json(blatt, { headers: { 'Cache-Control': 'private, no-store' } })
  } catch (e) {
    return kernFehlerAntwort(e)
  }
}
