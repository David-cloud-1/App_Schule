'use client'

import { useEffect, useSyncExternalStore } from 'react'

/**
 * Laufende Runden melden hier, was beim Verlassen passiert (PROJ-144). Die
 * Azubi-Ansicht-Leiste liegt außerhalb der Seite und fragt dann vorher nach.
 */
export interface VerlassenFrage {
  titel: string
  text: string
}

export const RUNDE_FRAGE: VerlassenFrage = {
  titel: 'Runde abbrechen?',
  text: 'Wenn du jetzt gehst, wird diese Runde nicht gezählt: keine XP und nichts für dein Tagesziel.',
}

export const PRUEFUNG_FRAGE: VerlassenFrage = {
  titel: 'Prüfung verlassen?',
  text: 'Die Prüfung wird nicht abgegeben. Die Zeit läuft weiter, gegebene Antworten bleiben gespeichert.',
}

let aktuell: VerlassenFrage | null = null
const hoerer = new Set<() => void>()

function setze(frage: VerlassenFrage | null) {
  aktuell = frage
  hoerer.forEach((h) => h())
}

function abonniere(h: () => void) {
  hoerer.add(h)
  return () => {
    hoerer.delete(h)
  }
}

/** In der Seite: `frage` nur übergeben, solange wirklich etwas läuft. Nur Konstanten übergeben. */
export function useVerlassenFrage(frage: VerlassenFrage | null) {
  useEffect(() => {
    if (!frage) return
    setze(frage)
    return () => setze(null)
  }, [frage])
}

export function useOffeneVerlassenFrage(): VerlassenFrage | null {
  return useSyncExternalStore(
    abonniere,
    () => aktuell,
    () => null,
  )
}
