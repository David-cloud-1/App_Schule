'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useOptionalAdminRole } from '@/components/admin/admin-role-provider'
import {
  ERSTE_SCHRITTE_API,
  parseErsteSchritte,
  type ErsteSchritteAktion,
  type ErsteSchritteStand,
} from '@/lib/erste-schritte'

/** Karte und Hilfe sind getrennte Stellen: Nach einer Änderung lesen beide neu */
const GEAENDERT = 'erste-schritte:geaendert'

export async function sendeErsteSchritte(aktion: ErsteSchritteAktion): Promise<boolean> {
  try {
    const res = await fetch(ERSTE_SCHRITTE_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ aktion }),
    })
    return !!res?.ok
  } catch {
    return false
  }
}

/** Einmal je geladener App reicht, der Server merkt es dauerhaft */
let fragenGemeldet = false

/** Nur für Tests: setzt die Merkhilfe zurück */
export function setzeFragenMeldungZurueck() {
  fragenGemeldet = false
}

/**
 * Schritt „Fragen ansehen“ (T2): Die Lerninhalte melden ihr Öffnen. Scheitert
 * das, bleibt die Seite unberührt, und beim nächsten Öffnen wird neu gemeldet.
 */
export function useMeldeFragenAngesehen() {
  const rolle = useOptionalAdminRole()
  const aktiv = !!rolle && !rolle.isSuperAdmin
  useEffect(() => {
    if (!aktiv || fragenGemeldet || typeof fetch !== 'function') return
    fragenGemeldet = true
    // Durch die Warteschlange: Wer sofort zum Start zurückgeht, liest erst danach
    void nacheinander('fragen-angesehen').then((ok) => {
      if (ok) melde()
      else fragenGemeldet = false
    })
  }, [aktiv])
}

/** Anfragen nacheinander, damit „Rückgängig“ nie vor dem „Ausblenden“ ankommt */
let warteschlange: Promise<unknown> = Promise.resolve()
function nacheinander(aktion: ErsteSchritteAktion): Promise<boolean> {
  const lauf = warteschlange.then(() => sendeErsteSchritte(aktion))
  warteschlange = lauf
  return lauf
}

function melde() {
  window.dispatchEvent(new Event(GEAENDERT))
}

export async function blendeEin(): Promise<boolean> {
  const ok = await nacheinander('einblenden')
  if (ok) melde()
  else toast.error('Das hat nicht geklappt. Bitte versuche es erneut.')
  return ok
}

/**
 * Stand der ersten Schritte. `null`, solange nichts Verlässliches da ist. Liest
 * beim Aufbau, beim Zurückkehren in den Tab und nach jeder Änderung neu.
 */
export function useErsteSchritte(aktiv: boolean) {
  const [stand, setStand] = useState<ErsteSchritteStand | null>(null)
  /** Zählt hoch, sobald eine Antwort überholt ist */
  const lauf = useRef(0)

  const lade = useCallback(async () => {
    if (!aktiv || typeof fetch !== 'function') return
    const meiner = ++lauf.current
    let neu: ErsteSchritteStand | null = null
    try {
      await warteschlange
      const res = await fetch(ERSTE_SCHRITTE_API, { cache: 'no-store' })
      if (res?.ok) neu = parseErsteSchritte(await res.json())
    } catch {
      neu = null
    }
    if (meiner === lauf.current) setStand(neu)
  }, [aktiv])

  useEffect(() => {
    if (!aktiv) return
    void lade()
    const sichtbar = () => {
      if (document.visibilityState === 'visible') void lade()
    }
    const neu = () => void lade()
    document.addEventListener('visibilitychange', sichtbar)
    window.addEventListener(GEAENDERT, neu)
    return () => {
      lauf.current++
      document.removeEventListener('visibilitychange', sichtbar)
      window.removeEventListener(GEAENDERT, neu)
    }
  }, [aktiv, lade])

  /** Wirkt sofort; schlägt das Speichern fehl, kommt die Karte zurück */
  const blendeAus = useCallback(
    async (mitRueckgaengig: boolean) => {
      lauf.current++
      setStand((s) => s && { ...s, ausgeblendet: true })
      const speichern = nacheinander('ausblenden')
      let toastId: string | number | undefined
      if (mitRueckgaengig) {
        toastId = toast('Erste Schritte ausgeblendet', {
          description: 'Zurückholen kannst du sie über die Hilfe auf dem Start.',
          action: { label: 'Rückgängig', onClick: () => void blendeEin() },
        })
      }
      if (await speichern) melde()
      else {
        if (toastId !== undefined) toast.dismiss(toastId)
        toast.error('Ausblenden hat nicht geklappt. Bitte versuche es erneut.')
        lauf.current++
        setStand((s) => s && { ...s, ausgeblendet: false })
      }
    },
    [],
  )

  return { stand, blendeAus }
}
