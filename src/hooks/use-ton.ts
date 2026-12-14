'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { abonniereTon, gibTonBeiBeruehrungFrei, istTonAn, setzeTon } from '@/lib/feedback'

/**
 * PROJ-157: Ton an/aus für die Schülerseite. Standard aus, auf dem Gerät
 * gemerkt, auf allen Schülerseiten gleich. Auf dem Server immer „aus“.
 */
export function useTon(): [boolean, () => void] {
  const an = useSyncExternalStore(abonniereTon, istTonAn, () => false)
  // iPhone-Safari: gespeicherten „Ton an“ bei der ersten Berührung freigeben
  useEffect(() => (an ? gibTonBeiBeruehrungFrei() : undefined), [an])
  const umschalten = useCallback(() => setzeTon(!istTonAn()), [])
  return [an, umschalten]
}
