'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { searchDuelOpponents } from '@/lib/duell-api'
import { DUEL_SEARCH_MAX_QUERY, DUEL_SEARCH_PAGE, type DuelOpponentOption } from '@/lib/duell'

/** So lange wartet die Suche nach dem letzten Tastendruck */
export const SUCHE_VERZOEGERUNG_MS = 300

const outlineBtn =
  'min-h-11 shrink-0 rounded-2xl border-[#4B5563] bg-transparent font-semibold text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]'

/** „Gegner suchen“ auf /duell (PROJ-160): Azubis des eigenen Bereichs, je Seite 30. */
export function GegnerSuchen() {
  const [q, setQ] = useState('')
  const [people, setPeople] = useState<DuelOpponentOption[] | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const anfrageRef = useRef(0)
  const offsetRef = useRef(0)

  const laden = useCallback(async (suche: string, offset: number) => {
    // Nur die neueste Antwort zählt
    const anfrage = ++anfrageRef.current
    setLoading(true)
    setError(null)
    const res = await searchDuelOpponents({ q: suche, offset })
    if (anfrage !== anfrageRef.current) return
    if (res.ok) {
      offsetRef.current = offset
      setPeople((alt) => (offset === 0 ? res.data.people : [...(alt ?? []), ...res.data.people]))
      setHasMore(res.data.has_more)
    } else setError(res.message)
    setLoading(false)
  }, [])

  useEffect(() => {
    const id = setTimeout(() => void laden(q.trim(), 0), q ? SUCHE_VERZOEGERUNG_MS : 0)
    return () => clearTimeout(id)
  }, [q, laden])

  return (
    <section aria-labelledby="duell-gegner-suchen" className="space-y-3">
      <h2 id="duell-gegner-suchen" className="text-base font-bold text-[#F9FAFB]">
        Gegner suchen
      </h2>
      <Input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        maxLength={DUEL_SEARCH_MAX_QUERY}
        aria-label="Nach Namen suchen"
        placeholder="Name suchen"
        className="h-11 rounded-xl border-[#4B5563] bg-[#1F2937] text-base text-[#F9FAFB] placeholder:text-[#9CA3AF] focus-visible:ring-[#1CB0F6]"
      />

      {error && (
        <Alert role="alert" className="rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
          <AlertDescription className="flex flex-col gap-3 text-[#F9FAFB]">
            <span>{error}</span>
            <Button type="button" variant="outline" onClick={() => void laden(q.trim(), 0)} className={outlineBtn}>
              Erneut versuchen
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {people === null && loading && (
        <div role="status" aria-label="Gegner werden geladen" className="space-y-2">
          <Skeleton className="h-[68px] w-full rounded-2xl bg-[#1F2937]" />
          <Skeleton className="h-[68px] w-full rounded-2xl bg-[#1F2937]" />
        </div>
      )}

      {people !== null && people.length === 0 && !hasMore && !loading && (
        <p className="rounded-2xl border border-dashed border-[#4B5563] p-4 text-center text-sm text-[#9CA3AF]">
          Niemand gefunden. Unter „Neues Duell“ findest du auch Zufallsgegner und offene Herausforderung.
        </p>
      )}

      {people !== null && people.length > 0 && (
        <ul className="space-y-2">
          {people.map((p) => (
            <li key={p.user_id} className="flex items-center gap-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[#F9FAFB]" title={p.name}>
                  {p.name}
                </p>
                <p className="text-xs text-[#9CA3AF]">Level {p.level}</p>
              </div>
              {p.open_duel_id ? (
                <Button type="button" variant="outline" disabled aria-label={`Wartet: Duell gegen ${p.name} läuft schon`} className={outlineBtn}>
                  Wartet
                </Button>
              ) : (
                <Button asChild variant="outline" className={outlineBtn}>
                  <Link href={`/duell/neu?gegner=${encodeURIComponent(p.user_id)}`} aria-label={`${p.name} herausfordern`}>
                    Herausfordern
                  </Link>
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {hasMore && (
        <Button
          type="button"
          variant="outline"
          onClick={() => void laden(q.trim(), offsetRef.current + DUEL_SEARCH_PAGE)}
          disabled={loading}
          className={`w-full ${outlineBtn}`}
        >
          {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
          Mehr zeigen
        </Button>
      )}
    </section>
  )
}
