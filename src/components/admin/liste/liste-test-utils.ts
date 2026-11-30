import { useSyncExternalStore } from 'react'

/**
 * Test-Helfer (PROJ-139): `useSearchParams` wie in Next.js – folgt der Adresse,
 * auch wenn sie mit `history.replaceState` geändert wird. Einsatz:
 * vi.mock('next/navigation', async () => ({ ...(await import('…/liste-test-utils')).navigationMock }))
 */
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
const original = window.history.replaceState.bind(window.history)
/** Alle Adressen, die geschrieben wurden */
export const written: string[] = []

window.history.replaceState = (data: unknown, unused: string, url?: string | URL | null) => {
  original(data, unused, url)
  if (url) {
    written.push(String(url))
    notify()
  }
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Seite mit dieser Adresse öffnen; `state` = Verlaufseintrag */
export function openAt(url: string, state: unknown = {}) {
  original(state, '', url)
  written.length = 0
  notify()
}

export const navigationMock = {
  useSearchParams: () => {
    const search = useSyncExternalStore(subscribe, () => window.location.search)
    return new URLSearchParams(search)
  },
  usePathname: () => window.location.pathname,
}
