'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { HINWEISE_API, type HinweisSchluessel, type HinweisStand } from '@/lib/hinweise'

/** Karte und Hilfe sind getrennte Stellen: Eine Änderung erreicht beide */
const GEAENDERT = 'hinweis:geaendert'

/** Gilt für die Sitzung, auch wenn das Speichern scheitert (PROJ-142) */
const ausgeblendetInDerSitzung = new Set<HinweisSchluessel>()

/** Nur für Tests */
export function vergissAusgeblendeteHinweise() {
  ausgeblendetInDerSitzung.clear()
}

async function speichere(schluessel: HinweisSchluessel, ausgeblendet: boolean): Promise<boolean> {
  try {
    const res = await fetch(HINWEISE_API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schluessel, ausgeblendet }),
    })
    return !!res?.ok
  } catch {
    return false
  }
}

function melde(schluessel: HinweisSchluessel, ausgeblendet: boolean) {
  window.dispatchEvent(new CustomEvent(GEAENDERT, { detail: { schluessel, ausgeblendet } }))
}

/**
 * Ob dieses Konto einen Hinweis ausgeblendet hat. `null`, solange das nicht
 * bekannt ist. Scheitert die Abfrage, gilt er als sichtbar.
 */
export function useHinweis(schluessel: HinweisSchluessel) {
  const [ausgeblendet, setAusgeblendet] = useState<boolean | null>(() =>
    ausgeblendetInDerSitzung.has(schluessel) ? true : null,
  )

  useEffect(() => {
    let aktiv = true
    const geaendert = (e: Event) => {
      const stand = (e as CustomEvent<HinweisStand>).detail
      if (stand.schluessel !== schluessel) return
      aktiv = false // eine laufende Abfrage ist damit überholt
      setAusgeblendet(stand.ausgeblendet)
    }
    window.addEventListener(GEAENDERT, geaendert)
    if (!ausgeblendetInDerSitzung.has(schluessel)) {
      void (async () => {
        let neu = false
        try {
          const res = await fetch(`${HINWEISE_API}?schluessel=${schluessel}`, { cache: 'no-store' })
          if (res.ok) neu = ((await res.json()) as HinweisStand).ausgeblendet === true
        } catch {
          // lieber einmal zu viel erklären als nie
        }
        if (aktiv) setAusgeblendet(neu)
      })()
    }
    return () => {
      aktiv = false
      window.removeEventListener(GEAENDERT, geaendert)
    }
  }, [schluessel])

  /** Wirkt sofort; scheitert das Speichern, merkt das erst die nächste Sitzung */
  const blendeAus = useCallback(() => {
    ausgeblendetInDerSitzung.add(schluessel)
    melde(schluessel, true)
    void speichere(schluessel, true)
  }, [schluessel])

  const blendeEin = useCallback(async () => {
    const ok = await speichere(schluessel, false)
    if (ok) {
      ausgeblendetInDerSitzung.delete(schluessel)
      melde(schluessel, false)
    } else toast.error('Das hat nicht geklappt. Bitte versuche es erneut.')
    return ok
  }, [schluessel])

  return { ausgeblendet, blendeAus, blendeEin }
}
