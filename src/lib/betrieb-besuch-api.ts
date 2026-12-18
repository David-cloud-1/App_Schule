/**
 * PROJ-162: Browser-Aufrufe für Betriebsbesuche. Keine stille Wiederholung:
 * Besuch und Reaktion brauchen Netz und werden nicht zwischengespeichert.
 */
import {
  GENUG_BESUCHT,
  NICHT_BESUCHBAR,
  type BesuchAntwort,
  type BesucherListe,
  type BesuchsUebersicht,
  type Reaktion,
} from '@/lib/betrieb-besuch'

export const KEIN_NETZ = 'Gerade nicht möglich – prüf deine Verbindung.'
const ALLGEMEIN = 'Das hat leider nicht geklappt. Versuch es gleich noch einmal.'

export type BesuchFehler = 'nicht-besuchbar' | 'genug' | 'netz' | 'sonst'
export type BesuchErgebnis<T> = { ok: true; data: T } | { ok: false; art: BesuchFehler; meldung: string }

async function aufruf<T>(url: string, init?: RequestInit): Promise<BesuchErgebnis<T>> {
  try {
    const res = await fetch(url, { cache: 'no-store', ...init })
    if (res.ok) return { ok: true, data: (await res.json()) as T }
    if (res.status === 404) return { ok: false, art: 'nicht-besuchbar', meldung: NICHT_BESUCHBAR }
    if (res.status === 429) return { ok: false, art: 'genug', meldung: GENUG_BESUCHT }
    return { ok: false, art: 'sonst', meldung: ALLGEMEIN }
  } catch {
    return { ok: false, art: 'netz', meldung: KEIN_NETZ }
  }
}

export const ladeBesuch = (besitzerId: string) => aufruf<BesuchAntwort>(`/api/betrieb/besuch/${encodeURIComponent(besitzerId)}`)

export const setzeReaktion = (besitzerId: string, reaktion: Reaktion | null) =>
  aufruf<{ reaktion: Reaktion | null }>(`/api/betrieb/besuch/${encodeURIComponent(besitzerId)}/reaktion`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reaktion }),
  })

export const ladeBesuchsUebersicht = () => aufruf<BesuchsUebersicht>('/api/betrieb/besucher')

export const ladeBesucherListe = (offset = 0) => aufruf<BesucherListe>(`/api/betrieb/besucher?liste=1&offset=${offset}`)

export const markiereBesucherGesehen = () => aufruf<{ ok: true }>('/api/betrieb/besucher/gesehen', { method: 'POST' })

export const setzeBesucheErlaubt = (erlaubt: boolean) =>
  aufruf<{ erlaubt: boolean }>('/api/profile/betrieb-besuche', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ erlaubt }),
  })
