'use client'

import { useEffect, useState } from 'react'
import { loadOpenDuelCount } from '@/lib/duell-api'

/**
 * PROJ-159: Zahl der Duelle, die auf mich warten (Zahl an „Heute“ in der
 * Navigation). Wird beim Wechsel der Seite neu geholt, billig (eine Abfrage).
 * Ist `aktiv` falsch (keine Leiste, nicht angemeldet) oder schlägt der Aufruf
 * fehl, gibt es keine Zahl – nie eine Fehlermeldung.
 */
export function useOffeneDuelle(aktiv: boolean, pfad: string | null): number {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!aktiv) return
    let cancelled = false
    void loadOpenDuelCount().then((res) => {
      if (cancelled) return
      setCount(res.ok && Number.isFinite(res.data.count) ? Math.max(0, res.data.count) : 0)
    })
    return () => {
      cancelled = true
    }
  }, [aktiv, pfad])
  return count
}
