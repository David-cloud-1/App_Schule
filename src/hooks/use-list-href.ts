import { useSyncExternalStore } from 'react'
import { LISTS, listHref, type ListName } from '@/lib/list-memory'

const subscribe = () => () => {}

/**
 * „Zurück zur Liste“ mit den gemerkten Filtern (PROJ-139). Der Server kennt den
 * Merker nicht und liefert die Liste ohne Filter, so passt der erste Aufbau.
 */
export function useListHref(list: ListName): string {
  return useSyncExternalStore(
    subscribe,
    () => listHref(list),
    () => LISTS[list].path,
  )
}
