'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDepartment } from '@/components/department-provider'
import { ladeBesuch, setzeReaktion, type BesuchFehler } from '@/lib/betrieb-besuch-api'
import type { BesuchAntwort, Reaktion } from '@/lib/betrieb-besuch'
import { getLevelColor } from '@/lib/xp-utils'
import { BetriebAnsicht } from './betrieb-ansicht'
import { ReaktionsLeiste } from './reaktions-leiste'

/**
 * /betrieb/besuch/[id] (PROJ-162): Betrieb einer anderen Person ansehen und mit
 * einer festen Reaktion antworten. Was gezeigt werden darf, entscheidet der
 * Server; diese Seite zeigt nur seine Antwort und bei „nein“ immer denselben Satz.
 */
export function BesuchClient({ besitzerId }: { besitzerId: string }) {
  const { hofShortName, code: departmentCode } = useDepartment()
  const [antwort, setAntwort] = useState<BesuchAntwort | null>(null)
  const [fehler, setFehler] = useState<{ art: BesuchFehler; meldung: string } | null>(null)
  const [laedt, setLaedt] = useState(true)
  const [reaktion, setReaktion] = useState<Reaktion | null>(null)
  const [sendet, setSendet] = useState(false)
  const geladenFuer = useRef<string | null>(null)

  const laden = useCallback(async () => {
    setLaedt(true)
    setFehler(null)
    const res = await ladeBesuch(besitzerId)
    if (res.ok) {
      setAntwort(res.data)
      setReaktion(res.data.reaktion)
    } else {
      setFehler({ art: res.art, meldung: res.meldung })
    }
    setLaedt(false)
  }, [besitzerId])

  useEffect(() => {
    // Ein Besuch wird je Seitenaufruf genau einmal geladen (Strict Mode ruft Effekte doppelt auf)
    if (geladenFuer.current === besitzerId) return
    geladenFuer.current = besitzerId
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void laden()
  }, [besitzerId, laden])

  async function waehle(r: Reaktion) {
    if (sendet) return
    const vorher = reaktion
    const neu = vorher === r ? null : r
    setReaktion(neu)
    setSendet(true)
    const res = await setzeReaktion(besitzerId, neu)
    setSendet(false)
    if (res.ok) {
      setReaktion(res.data.reaktion)
      if (neu) toast.success('Reaktion geschickt')
    } else if (res.art === 'nicht-besuchbar' || res.art === 'genug') {
      setReaktion(vorher)
      setAntwort(null)
      setFehler({ art: res.art, meldung: res.meldung })
    } else {
      setReaktion(vorher)
      toast.error(res.meldung)
    }
  }

  const bereich = hofShortName || 'Betrieb'
  const name = antwort?.besitzer.name ?? ''

  return (
    <div className="min-h-screen bg-[#111827] text-[#F9FAFB]">
      <header className="sticky top-0 z-20 bg-[#1F2937] border-b border-[#4B5563]">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            href="/leaderboard"
            aria-label="Zurück zur Rangliste"
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#9CA3AF] hover:bg-[#374151] active:scale-95 transition-all duration-200"
          >
            <ArrowLeft className="size-6" aria-hidden="true" />
          </Link>
          <div className="min-w-0 flex-1">
            {antwort ? (
              <>
                <h1 className="truncate text-xl font-bold tracking-tight">{name}</h1>
                <p className="text-xs text-[#9CA3AF]">{bereich} ansehen</p>
              </>
            ) : (
              <h1 className="text-xl font-bold tracking-tight">{bereich} ansehen</h1>
            )}
          </div>
          {antwort && (
            <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold ${getLevelColor(antwort.besitzer.level)}`}>
              Lv.{antwort.besitzer.level}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-4 space-y-4">
        {laedt ? (
          <>
            <Skeleton className="h-[52vh] min-h-[280px] w-full rounded-2xl" />
            <Skeleton className="h-12 w-full rounded-full" />
          </>
        ) : fehler || !antwort ? (
          <div className="text-center py-16 space-y-4" role="status">
            <p className="text-[#F9FAFB]">{fehler?.meldung ?? 'Der Betrieb konnte nicht geladen werden.'}</p>
            {fehler && (fehler.art === 'netz' || fehler.art === 'sonst') ? (
              <Button onClick={() => void laden()} variant="outline" className="min-h-11 rounded-2xl border-[#4B5563] text-[#9CA3AF]">
                Erneut versuchen
              </Button>
            ) : (
              <Link href="/leaderboard" className="inline-flex min-h-11 items-center text-sm text-[#1CB0F6] underline underline-offset-2">
                Zurück zur Rangliste
              </Link>
            )}
          </div>
        ) : (
          <>
            <BetriebAnsicht departmentCode={departmentCode} stand={antwort.welt} ariaLabel={`${bereich} von ${name}`} />
            <p className="text-center text-xs text-[#9CA3AF]">Verschieben und zoomen geht, Ändern nicht.</p>
            <section aria-labelledby="reagieren-titel" className="space-y-2">
              <h2 id="reagieren-titel" className="text-sm font-semibold text-[#F9FAFB]">
                Wie gefällt dir das?
              </h2>
              <ReaktionsLeiste gewaehlt={reaktion} onWaehle={(r) => void waehle(r)} disabled={sendet} />
            </section>
          </>
        )}
      </main>
    </div>
  )
}
