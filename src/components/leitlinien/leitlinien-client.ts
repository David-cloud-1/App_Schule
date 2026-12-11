import type { MeineLeitlinien } from '@/lib/leitlinien/typen'

/** Aufrufe der Leitlinien-Schnittstellen (PROJ-151). Fehler tragen einen verständlichen Satz. */
export class LeitlinienFehler extends Error {}

async function sende<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, { ...init, headers: { 'Content-Type': 'application/json', ...init?.headers } })
  } catch {
    throw new LeitlinienFehler('Keine Verbindung. Das wurde nicht gespeichert.')
  }
  if (!res.ok) {
    let meldung = 'Das hat nicht geklappt. Bitte versuche es erneut.'
    try {
      const body = (await res.json()) as { error?: unknown }
      if (typeof body.error === 'string' && body.error) meldung = body.error
    } catch {
      /* keine lesbare Antwort: allgemeiner Satz */
    }
    throw new LeitlinienFehler(meldung)
  }
  return (await res.json()) as T
}

const adresse = (slug: string) => `/api/admin/leitlinien/${encodeURIComponent(slug)}`

export const ladeMeine = () => sende<MeineLeitlinien>('/api/admin/leitlinien/meine', { cache: 'no-store' })

export const setzeAngeheftet = (slug: string, angeheftet: boolean) =>
  sende<{ angeheftet: boolean }>(`${adresse(slug)}/anheften`, { method: 'PUT', body: JSON.stringify({ angeheftet }) })

/** Trägt die Leitlinie in „Zuletzt geöffnet“ ein; Fehler bleiben still (der Text kommt ja mit der Seite) */
export function meldeGeoeffnet(slug: string): void {
  void fetch(`${adresse(slug)}/geoeffnet`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).catch(
    () => undefined,
  )
}

/** Adresse zum Herunterladen: `original` oder `formular-0`, `formular-1` … */
export const pdfHref = (slug: string, datei: string) => `${adresse(slug)}/pdf?datei=${encodeURIComponent(datei)}`
