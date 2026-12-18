'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import Link from 'next/link'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { LeaderboardEntry, type LeaderboardEntryData } from '@/components/leaderboard-entry'
import { Separator } from '@/components/ui/separator'
import { Button } from '@/components/ui/button'
import { useDepartment } from '@/components/department-provider'

type Period = 'week' | 'month' | 'all'

interface LeaderboardResponse {
  entries: LeaderboardEntryData[]
  current_user: LeaderboardEntryData | null
  /** PROJ-160: Person direkt vor mir, wenn sie nicht in den Top 10 steht */
  ahead?: LeaderboardEntryData | null
  /** PROJ-162: Es gibt weitere Plätze („Mehr zeigen“) */
  has_more?: boolean
}

interface LeaderboardClientProps {
  userId: string
}

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Diese Woche',
  month: 'Dieser Monat',
  all: 'Gesamt',
}

export function LeaderboardClient({ userId }: LeaderboardClientProps) {
  const { hofShortName } = useDepartment()
  const hofName = hofShortName || 'Betrieb'
  const [period, setPeriod] = useState<Period>('week')
  const [data, setData] = useState<LeaderboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // PROJ-162: weitere Plätze nach „Mehr zeigen“ (je 20)
  const [more, setMore] = useState<LeaderboardEntryData[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState(false)
  // Jede neue Liste (Zeitraum gewechselt) bekommt eine Nummer. Antworten für eine
  // ältere Nummer werden verworfen, damit nie Plätze zweier Zeiträume gemischt werden.
  const listeNr = useRef(0)

  const fetchLeaderboard = useCallback(async (p: Period) => {
    const nr = ++listeNr.current
    setLoading(true)
    setLoadingMore(false)
    setError(null)
    setMore([])
    setMoreError(false)
    try {
      const res = await fetch(`/api/leaderboard?period=${p}`)
      if (!res.ok) throw new Error('Fehler beim Laden der Rangliste')
      const json: LeaderboardResponse = await res.json()
      if (nr !== listeNr.current) return
      setData(json)
      setHasMore(!!json.has_more)
    } catch (e) {
      if (nr !== listeNr.current) return
      setError(e instanceof Error ? e.message : 'Unbekannter Fehler')
    } finally {
      if (nr === listeNr.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchLeaderboard(period)
  }, [period, fetchLeaderboard])

  const showMore = async () => {
    if (!data) return
    const nr = listeNr.current
    setLoadingMore(true)
    setMoreError(false)
    try {
      const res = await fetch(`/api/leaderboard?period=${period}&offset=${10 + more.length}`)
      if (!res.ok) throw new Error('more failed')
      const json: { entries: LeaderboardEntryData[]; has_more?: boolean } = await res.json()
      if (nr !== listeNr.current) return
      setMore((m) => [...m, ...json.entries])
      setHasMore(!!json.has_more)
    } catch {
      if (nr === listeNr.current) setMoreError(true)
    } finally {
      if (nr === listeNr.current) setLoadingMore(false)
    }
  }

  // Stehe ich (oder die Person vor mir) schon in den nachgeladenen Plätzen,
  // zeigt „Deine Position“ sie nicht noch einmal
  const ichInMehr = more.some((e) => e.id === userId)
  const aheadInMehr = !!data?.ahead && more.some((e) => e.id === data.ahead!.id)

  return (
    <div className="space-y-4">
      {/* Period tabs */}
      <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
        <TabsList className="w-full bg-[#1F2937] border border-[#4B5563] rounded-xl p-1">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <TabsTrigger
              key={p}
              value={p}
              className="flex-1 text-xs rounded-lg data-[state=active]:bg-[#374151] data-[state=active]:text-[#F9FAFB] text-[#9CA3AF]"
            >
              {PERIOD_LABELS[p]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Content */}
      {error && (
        <div className="bg-[#1F2937] border border-[#FF4B4B]/50 rounded-2xl p-4 text-center text-[#FF4B4B] text-sm">
          {error}
        </div>
      )}

      {loading && (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-[60px] w-full rounded-2xl bg-[#1F2937]" />
          ))}
        </div>
      )}

      {!loading && !error && data && (
        <>
          {data.entries.length === 0 ? (
            <div className="bg-[#1F2937] border border-[#4B5563] rounded-2xl p-8 text-center">
              <p className="text-[#9CA3AF] text-sm">
                Noch keine Daten für diesen Zeitraum.
              </p>
              <p className="text-[#6B7280] text-xs mt-1">
                Lerne jetzt und erscheine in der Rangliste!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {data.entries.map((entry) => (
                <LeaderboardEntry key={entry.id} entry={entry} currentUserId={userId} hofName={hofName} />
              ))}
              {more.map((entry) => (
                <LeaderboardEntry key={entry.id} entry={entry} currentUserId={userId} hofName={hofName} />
              ))}
            </div>
          )}

          {hasMore && (
            <div className="text-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => void showMore()}
                disabled={loadingMore}
                className="min-h-11 rounded-2xl border-[#4B5563] bg-transparent text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
              >
                {loadingMore ? 'Wird geladen …' : 'Mehr zeigen'}
              </Button>
              {moreError && <p className="mt-2 text-xs text-[#FF4B4B]">Das hat leider nicht geklappt. Versuch es gleich noch einmal.</p>}
            </div>
          )}

          {/* Own position when outside top 10 */}
          {data.current_user && !ichInMehr && (
            <>
              <div className="flex items-center gap-2 my-2">
                <Separator className="flex-1 bg-[#374151]" />
                <span className="text-xs text-[#6B7280]">Deine Position</span>
                <Separator className="flex-1 bg-[#374151]" />
              </div>
              {data.ahead && !aheadInMehr && <LeaderboardEntry entry={data.ahead} currentUserId={userId} hofName={hofName} />}
              <LeaderboardEntry entry={data.current_user} currentUserId={userId} hofName={hofName} />
            </>
          )}

          <p className="text-center text-[#6B7280] text-xs pt-2">
            Nicht in der Rangliste erscheinen? Das stellst du in{' '}
            <Link href="/profile" className="text-[#9CA3AF] underline underline-offset-2">
              deinem Profil
            </Link>{' '}
            ein.
          </p>
        </>
      )}
    </div>
  )
}
