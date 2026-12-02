import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { clearedValue, initialValues, readFilters, writeFilters, type ListFilterDef, type ListFilterValues } from '@/lib/list-filters'

/** Feld im Verlaufseintrag des Browsers: der Suchtext steht nie in der Adresse (PROJ-139, A3) */
const SEARCH_STATE = 'wsSuche'
/** Alte Links tragen den Suchtext in der Adresse; er wird übernommen und dort entfernt */
const LEGACY_SEARCH_PARAM = 'q'
const SEARCH_DELAY = 300

/** Suchtext des aktuellen Verlaufseintrags */
export function storedSearch(): string {
  const value = (window.history.state as Record<string, unknown> | null)?.[SEARCH_STATE]
  return typeof value === 'string' ? value : ''
}

/** Angaben für einen neuen Verlaufseintrag, der den Suchtext behalten soll */
export const searchState = (search: string): Record<string, string> => (search ? { [SEARCH_STATE]: search } : {})

// PROJ-141: Die Schnellsuche übergibt ihren Suchtext an die Zielseite — nie in der Adresse
// oder einem Browser-Speicher. Im selben Tab liegt er im Arbeitsspeicher, für einen neuen Tab im
// Fensternamen, den die Zielseite einmal liest und sofort leert.
let handover: { href: string; text: string } | null = null
const HANDOVER_EVENT = 'ws-suchtext'
const HANDOVER_NAME = 'ws-suche:'

function sortiert(params: URLSearchParams): string {
  return [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join('&')
}

/** Zeigt die Adresse schon genau auf `href`? Dann ändert ein Aufruf nichts an ihr. */
function schonHier(href: string): boolean {
  const target = new URL(href, window.location.origin)
  return (
    target.pathname === window.location.pathname &&
    sortiert(target.searchParams) === sortiert(new URLSearchParams(window.location.search))
  )
}

export function handOverSearch(href: string, text: string) {
  handover = { href, text }
  // Ändert sich die Adresse, holt die Seite den Text beim Wechsel selbst ab (sonst überschriebe
  // der neue, leere Verlaufseintrag ihn gleich wieder). Bleibt sie gleich, direkt melden.
  if (schonHier(href)) window.dispatchEvent(new Event(HANDOVER_EVENT))
}

/** Fenstername für einen neuen Tab, der den Suchtext an die Zielseite übergibt */
export function handOverWindowName(href: string, text: string): string {
  return HANDOVER_NAME + JSON.stringify({ href, text })
}

/** Liefert den Text genau einmal, und nur auf der gemeinten Seite (Pfad und Reiter) */
export function takeHandOver(): string | null {
  if (!handover && window.name.startsWith(HANDOVER_NAME)) {
    try {
      const daten = JSON.parse(window.name.slice(HANDOVER_NAME.length)) as { href?: unknown; text?: unknown }
      if (typeof daten.href === 'string' && typeof daten.text === 'string') handover = { href: daten.href, text: daten.text }
    } catch {
      // kaputter Name: nichts übernehmen
    }
    window.name = ''
  }
  if (!handover) return null
  const target = new URL(handover.href, window.location.origin)
  const here = new URLSearchParams(window.location.search)
  if (target.pathname !== window.location.pathname) return null
  if (target.searchParams.get('tab') !== here.get('tab')) return null
  const { text } = handover
  handover = null
  return text
}

/** Für Seiten mit eigenem Suchfeld (Schulrecht): ruft `onText`, sobald ein Text übergeben wird */
export function useSearchHandOver(onText: (text: string) => void) {
  const callback = useRef(onText)
  const paramString = useSearchParams()?.toString() ?? ''
  useEffect(() => {
    callback.current = onText
  })
  const take = useCallback(() => {
    const text = takeHandOver()
    if (text !== null) callback.current(text)
  }, [])
  // Beim Öffnen und bei jedem Adresswechsel (Schnellsuche von einer anderen Stelle der Seite)
  useEffect(() => {
    take()
  }, [take, paramString])
  useEffect(() => {
    window.addEventListener(HANDOVER_EVENT, take)
    return () => window.removeEventListener(HANDOVER_EVENT, take)
  }, [take])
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
    window.history.replaceState(searchState(search), '', url)
  } catch {
    // Safari bremst sehr viele Änderungen in kurzer Zeit: dann fehlt nur das Merken
  }
}

/**
 * Filter einer Liste (PROJ-139): Werte stehen in der Adresse, der Suchtext im
 * Verlaufseintrag. „Zurück“ und Neuladen bringen beides wieder, über das Menü
 * beginnt die Seite ohne. `search: false` für Listen ohne Suchfeld: ein `?q=`
 * in der Adresse und ein gemerkter Suchtext gehören dann jemand anderem und
 * bleiben stehen.
 *
 * `query` ist der Text im Suchfeld, `searchTerm` der, mit dem die Liste lädt:
 * nach einer Tipp-Pause, geleert sofort. `null` = noch nicht bekannt (die Seite
 * wartet dann mit dem Laden, statt erst die ungesuchte Liste zu zeigen).
 */
export function useListFilters(defs: readonly ListFilterDef[], { search = true }: { search?: boolean } = {}) {
  const searchParams = useSearchParams()
  const paramString = searchParams?.toString() ?? ''
  const [query, setQueryState] = useState('')
  const [searchTerm, setSearchTerm] = useState<string | null>(search ? null : '')
  const queryRef = useRef('')
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null)

  const values = useMemo<ListFilterValues>(() => readFilters(defs, new URLSearchParams(paramString)), [defs, paramString])

  const applyQuery = useCallback((next: string) => {
    queryRef.current = next
    setQueryState(next)
  }, [])

  /** Text, der gemerkt wird; ohne Suchfeld bleibt der fremde stehen */
  const keptSearch = useCallback(() => (search ? queryRef.current : storedSearch()), [search])

  const takeOver = useCallback(() => {
    const text = takeHandOver()
    if (text === null) return false
    if (pending.current) clearTimeout(pending.current)
    pending.current = null
    applyQuery(text)
    setSearchTerm(text)
    replaceEntry(text)
    return true
  }, [applyQuery])

  useEffect(() => {
    if (!search) return
    window.addEventListener(HANDOVER_EVENT, takeOver)
    return () => window.removeEventListener(HANDOVER_EVENT, takeOver)
  }, [search, takeOver])

  // Beim Öffnen und bei jedem Wechsel des Verlaufseintrags: Suchtext von dort
  useEffect(() => {
    if (!search) return
    if (takeOver()) return
    const params = new URLSearchParams(window.location.search)
    const legacy = params.get(LEGACY_SEARCH_PARAM)
    if (legacy !== null) {
      params.delete(LEGACY_SEARCH_PARAM)
      applyQuery(legacy)
      setSearchTerm(legacy)
      replaceEntry(legacy, params)
      return
    }
    // Eine Eingabe wartet noch aufs Merken: sie gilt
    if (pending.current === null) {
      applyQuery(storedSearch())
      setSearchTerm(storedSearch())
    }
  }, [search, paramString, applyQuery, takeOver])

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
      if (search) setSearchTerm(queryRef.current)
      replaceEntry(keptSearch(), writeFilters(defs, next, new URLSearchParams(window.location.search)))
    },
    [defs, keptSearch, search],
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
      if (next === '') setSearchTerm('')
      pending.current = setTimeout(() => {
        pending.current = null
        setSearchTerm(queryRef.current)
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
    if (search) applyQuery('')
    setValues(initialValues(defs))
  }, [applyQuery, defs, search, setValues])

  /** Weitere Angaben in die Adresse schreiben, die keine Filter sind (Sortierung) */
  const setParams = useCallback((change: (current: URLSearchParams) => URLSearchParams) => {
    stopPending()
    if (search) setSearchTerm(queryRef.current)
    replaceEntry(keptSearch(), change(new URLSearchParams(window.location.search)))
  }, [keptSearch, search])

  /** Gesetzte Filter als Adress-Angaben (ohne Suchtext), z. B. für „Zurück zur Liste“ */
  const filterParams = useMemo(() => writeFilters(defs, values, new URLSearchParams()).toString(), [defs, values])

  return { values, query, searchTerm, paramString, setValue, setParams, setQuery, clear, reset, filterParams }
}

export type ListFilters = ReturnType<typeof useListFilters>
