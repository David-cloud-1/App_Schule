import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { clearedValue, initialValues, readFilters, writeFilters, type ListFilterDef, type ListFilterValues } from '@/lib/list-filters'

/** Feld im Verlaufseintrag des Browsers: der Suchtext steht nie in der Adresse (PROJ-139, A3) */
const SEARCH_STATE = 'wsSuche'
/** Alte Links tragen den Suchtext in der Adresse; er wird übernommen und dort entfernt */
const LEGACY_SEARCH_PARAM = 'q'
const SEARCH_DELAY = 300

function storedSearch(): string {
  const value = (window.history.state as Record<string, unknown> | null)?.[SEARCH_STATE]
  return typeof value === 'string' ? value : ''
}

/**
 * Ersetzt den Verlaufseintrag (nie ein neuer). Das Objekt enthält bewusst nur
 * das eigene Feld: Next.js ergänzt seine Angaben selbst und gleicht damit
 * `useSearchParams` ohne Server-Anfrage an.
 */
function replaceEntry(search: string, params?: URLSearchParams) {
  const qs = params?.toString()
  const url = params ? `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}` : undefined
  try {
    window.history.replaceState(search ? { [SEARCH_STATE]: search } : {}, '', url)
  } catch {
    // Safari bremst sehr viele Änderungen in kurzer Zeit: dann fehlt nur das Merken
  }
}

/**
 * Filter einer Liste (PROJ-139): Werte stehen in der Adresse, der Suchtext im
 * Verlaufseintrag. „Zurück“ und Neuladen bringen beides wieder, über das Menü
 * beginnt die Seite ohne. `search: false` für Listen ohne Suchfeld: ein `?q=`
 * in der Adresse gehört dann jemand anderem und bleibt stehen.
 */
export function useListFilters(defs: readonly ListFilterDef[], { search = true }: { search?: boolean } = {}) {
  const searchParams = useSearchParams()
  const paramString = searchParams?.toString() ?? ''
  const [query, setQueryState] = useState('')
  const queryRef = useRef('')
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null)

  const values = useMemo<ListFilterValues>(() => readFilters(defs, new URLSearchParams(paramString)), [defs, paramString])

  const applyQuery = useCallback((next: string) => {
    queryRef.current = next
    setQueryState(next)
  }, [])

  // Beim Öffnen und bei jedem Wechsel des Verlaufseintrags: Suchtext von dort
  useEffect(() => {
    if (!search) return
    const params = new URLSearchParams(window.location.search)
    const legacy = params.get(LEGACY_SEARCH_PARAM)
    if (legacy !== null) {
      params.delete(LEGACY_SEARCH_PARAM)
      applyQuery(legacy)
      replaceEntry(legacy, params)
      return
    }
    // Eine Eingabe wartet noch aufs Merken: sie gilt
    if (pending.current === null) applyQuery(storedSearch())
  }, [search, paramString, applyQuery])

  useEffect(
    () => () => {
      if (pending.current) clearTimeout(pending.current)
    },
    [],
  )

  const stopPending = () => {
    if (pending.current) clearTimeout(pending.current)
    pending.current = null
  }

  const setValues = useCallback(
    (next: ListFilterValues) => {
      stopPending()
      replaceEntry(queryRef.current, writeFilters(defs, next, new URLSearchParams(window.location.search)))
    },
    [defs],
  )

  // Von der Adresse ausgehen: zwei schnelle Änderungen überschreiben sich sonst gegenseitig
  const setValue = useCallback(
    (key: string, value: string) => setValues({ ...readFilters(defs, new URLSearchParams(window.location.search)), [key]: value }),
    [defs, setValues],
  )

  const setQuery = useCallback(
    (next: string) => {
      applyQuery(next)
      stopPending()
      pending.current = setTimeout(() => {
        pending.current = null
        replaceEntry(queryRef.current)
      }, SEARCH_DELAY)
    },
    [applyQuery],
  )

  /** × einer Marke */
  const clear = useCallback(
    (key: string) => {
      const def = defs.find((d) => d.key === key)
      if (def) setValue(key, clearedValue(def, values[key]))
    },
    [defs, setValue, values],
  )

  /** Alles auf Vorgabe, auch die Suche */
  const reset = useCallback(() => {
    applyQuery('')
    setValues(initialValues(defs))
  }, [applyQuery, defs, setValues])

  /** Weitere Angaben in die Adresse schreiben, die keine Filter sind (Sortierung) */
  const setParams = useCallback((change: (current: URLSearchParams) => URLSearchParams) => {
    stopPending()
    replaceEntry(queryRef.current, change(new URLSearchParams(window.location.search)))
  }, [])

  /** Gesetzte Filter als Adress-Angaben (ohne Suchtext), z. B. für „Zurück zur Liste“ */
  const filterParams = useMemo(() => writeFilters(defs, values, new URLSearchParams()).toString(), [defs, values])

  return { values, query, paramString, setValue, setParams, setQuery, clear, reset, filterParams }
}

export type ListFilters = ReturnType<typeof useListFilters>
