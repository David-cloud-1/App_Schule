'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { abonniereTon, istTonAn, setzeTon } from '@/lib/feedback'

/**
 * PROJ-157: Ton an/aus für die Schülerseite. Standard aus, auf dem Gerät
 * gemerkt, auf allen Schülerseiten gleich. Auf dem Server immer „aus“.
 */
export function useTon(): [boolean, () => void] {
  const an = useSyncExternalStore(abonniereTon, istTonAn, () => false)
  const umschalten = useCallback(() => setzeTon(!istTonAn()), [])
  return [an, umschalten]
}
