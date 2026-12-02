import { useCallback, useEffect, useState } from 'react'
import { SUCH_API, SUCH_PAUSE_MS, saeubern, sucheInhalte, type SuchAntwort } from '@/lib/schnellsuche'

export type SuchFehler = 'offline' | 'abgemeldet' | 'gebremst' | 'fehler'

export const FEHLER_TEXT: Record<SuchFehler, string> = {
  offline: 'Gerade keine Verbindung. Seiten und Aktionen findest du weiterhin.',
  abgemeldet: 'Bitte neu anmelden, dann kann die Suche wieder Inhalte finden.',
  gebremst: 'Kurz durchatmen – die Suche geht gleich wieder.',
  fehler: 'Die Inhalte konnten gerade nicht durchsucht werden.',
}

interface Stand {
  /** Zu welcher Anfrage der Stand gehört */
  schluessel: string
  /** Suchtext, zu dem `antwort` passt (zum Hervorheben) */
  text: string
  antwort: SuchAntwort | null
  fehler: SuchFehler | null
}

const LEER: Stand = { schluessel: '', text: '', antwort: null, fehler: null }

/**
 * Inhaltssuche vom Server: wartet kurz nach dem Tippen, bricht alte Anfragen ab und verwirft
 * späte alte Antworten. Die alten Treffer bleiben stehen, bis neue da sind (kein Flackern).
 * Nichts wird gemerkt; beim Schließen der Suche ist alles weg.
 */
export function useSchnellsuche(eingabe: string, bereich: string | null) {
  const text = saeubern(eingabe)
  const aktiv = sucheInhalte(text)
  const schluessel = aktiv ? JSON.stringify([text, bereich]) : ''
  const [stand, setStand] = useState<Stand>(LEER)
  const [versuch, setVersuch] = useState(0)

  useEffect(() => {
    if (!schluessel) {
      setStand(LEER)
      return
    }
    const abbruch = new AbortController()
    const fertig = (antwort: SuchAntwort | null, fehler: SuchFehler | null) => {
      if (!abbruch.signal.aborted) setStand({ schluessel, text, antwort, fehler })
    }
    const warte = setTimeout(async () => {
      if (navigator.onLine === false) return fertig(null, 'offline')
      try {
        const res = await fetch(SUCH_API, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bereich ? { q: text, bereich } : { q: text }),
          signal: abbruch.signal,
        })
        // Abgelaufene Sitzung: 401 oder Umleitung auf die Anmeldeseite
        if (res.status === 401 || res.redirected) return fertig(null, 'abgemeldet')
        if (res.status === 429) return fertig(null, 'gebremst')
        if (!res.ok) return fertig(null, 'fehler')
        const daten = (await res.json()) as SuchAntwort
        if (!Array.isArray(daten?.gruppen)) return fertig(null, 'fehler')
        fertig(daten, null)
      } catch {
        fertig(null, 'offline')
      }
    }, SUCH_PAUSE_MS)
    return () => {
      clearTimeout(warte)
      abbruch.abort()
    }
  }, [schluessel, text, bereich, versuch])

  const erneut = useCallback(() => setVersuch((v) => v + 1), [])

  return {
    antwort: aktiv ? stand.antwort : null,
    antwortText: stand.text,
    fehler: aktiv && stand.schluessel === schluessel ? stand.fehler : null,
    laedt: aktiv && stand.schluessel !== schluessel,
    erneut,
  }
}
