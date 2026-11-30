import { useSyncExternalStore } from 'react'

/** Ab hier zeigt der Lehrkräfte-Bereich Seitenleiste und Tabellen, darunter Schublade und Karten */
const TABLE_FROM = 1024

let printing = false

function subscribe(onChange: () => void) {
  const before = () => {
    printing = true
    onChange()
  }
  const after = () => {
    printing = false
    onChange()
  }
  const mql = window.matchMedia?.(`(max-width: ${TABLE_FROM - 1}px)`)
  mql?.addEventListener('change', onChange)
  window.addEventListener('beforeprint', before)
  window.addEventListener('afterprint', after)
  return () => {
    mql?.removeEventListener('change', onChange)
    window.removeEventListener('beforeprint', before)
    window.removeEventListener('afterprint', after)
  }
}

const snapshot = () => !printing && window.innerWidth < TABLE_FROM

/**
 * Schmal = Karten und Schublade, sonst Tabelle und Fenster (PROJ-139). Es wird
 * nur eine Form gebaut. Gedruckt wird immer die Tabelle.
 */
export function useIsNarrowList(): boolean {
  return useSyncExternalStore(subscribe, snapshot, () => false)
}
