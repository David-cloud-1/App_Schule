'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, RefreshCw } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { acceptOpenChallenge, loadOpenChallenges } from '@/lib/duell-api'
import type { DuelOpenChallenge } from '@/lib/duell'
import { einsatzKurz } from '@/lib/duell-text'
import { currencyWord } from '@/lib/stat-format'
import { FachPille } from './duell-kopf'
import { Restzeit } from './restzeit'

/**
 * „Offene Herausforderungen“ auf /duell (PROJ-160): Name, Level, Fach und
 * Restzeit – bewusst ohne Punkte. Lädt beim Öffnen, beim Zurückkehren in die
 * App und per „Aktualisieren“.
 */
export function OffeneHerausforderungen({ darfAnnehmen, currencyName }: { darfAnnehmen: boolean; currencyName?: string }) {
  const muenzen = currencyWord(currencyName)
  const [coins, setCoins] = useState<number | null>(null)
  const router = useRouter()
  const [list, setList] = useState<DuelOpenChallenge[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [acceptError, setAcceptError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [acceptingId, setAcceptingId] = useState<string | null>(null)
  const acceptingRef = useRef(false)

  const laden = useCallback(async () => {
    setLoading(true)
    const res = await loadOpenChallenges()
    if (res.ok) {
      setList(res.data.challenges)
      setCoins(res.data.coins ?? null)
      setLoadError(null)
    } else setLoadError(res.message)
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmal beim Öffnen laden
    void laden()
    const onVisible = () => {
      if (document.visibilityState === 'visible') void laden()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [laden])

  async function annehmen(id: string) {
    if (acceptingRef.current) return
    acceptingRef.current = true
    setAcceptingId(id)
    setAcceptError(null)
    const res = await acceptOpenChallenge(id)
    if (res.ok) {
      router.push(`/duell/${encodeURIComponent(res.data.duel_id)}`)
      return
    }
    acceptingRef.current = false
    setAcceptingId(null)
    setAcceptError(res.message)
    // „Schon vergeben“ oder abgelaufen: die Liste stimmt nicht mehr
    void laden()
  }

  return (
    <section aria-labelledby="duell-offene" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="duell-offene" className="text-base font-bold text-[#F9FAFB]">
          Offene Herausforderungen
        </h2>
        <Button
          type="button"
          variant="ghost"
          onClick={() => void laden()}
          disabled={loading}
          className="min-h-11 shrink-0 rounded-2xl text-[#9CA3AF] hover:bg-[#374151] hover:text-[#F9FAFB]"
        >
          <RefreshCw className={loading ? 'size-4 animate-spin' : 'size-4'} aria-hidden="true" />
          Aktualisieren
        </Button>
      </div>

      {(acceptError || loadError) && (
        <Alert role="alert" className="rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
          <AlertDescription className="text-[#F9FAFB]">{acceptError ?? loadError}</AlertDescription>
        </Alert>
      )}

      {list === null && loading && (
        <div role="status" aria-label="Offene Herausforderungen werden geladen">
          <Skeleton className="h-[72px] w-full rounded-2xl bg-[#1F2937]" />
        </div>
      )}

      {list !== null && list.length === 0 && (
        <p className="rounded-2xl border border-dashed border-[#4B5563] p-4 text-center text-sm text-[#9CA3AF]">
          Gerade steht keine Herausforderung offen.
        </p>
      )}

      {list !== null && list.length > 0 && (
        <ul className="space-y-3">
          {list.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-3">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-bold text-[#F9FAFB]" title={c.challenger_name}>
                  {c.challenger_name}
                </p>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-xs text-[#9CA3AF]">Level {c.level}</span>
                  <FachPille code={c.subject_code} name={c.subject_name} />
                  <Restzeit deadlineAt={c.deadline_at} />
                </div>
                {(c.stake ?? 0) > 0 && (
                  <p className="text-xs font-semibold text-[#FFD700]" data-testid="offen-einsatz">
                    {einsatzKurz(c.stake ?? 0, muenzen)} – Gewinner bekommt {(c.stake ?? 0) * 2}
                    {coins !== null && coins < (c.stake ?? 0) ? `. Dafür fehlen dir ${muenzen}` : ''}
                  </p>
                )}
              </div>
              {darfAnnehmen && (
                <Button
                  type="button"
                  onClick={() => void annehmen(c.id)}
                  disabled={acceptingId !== null || (coins !== null && coins < (c.stake ?? 0))}
                  aria-label={`Herausforderung von ${c.challenger_name} annehmen`}
                  className="min-h-11 shrink-0 rounded-2xl bg-[#58CC02] font-bold text-white hover:bg-[#4CAD02] active:scale-95"
                >
                  {acceptingId === c.id && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                  {(c.stake ?? 0) > 0 ? 'Annehmen und spielen' : 'Annehmen'}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
