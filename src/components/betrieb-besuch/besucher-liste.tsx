'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useDepartment } from '@/components/department-provider'
import { ladeBesucherListe, markiereBesucherGesehen } from '@/lib/betrieb-besuch-api'
import { REAKTION_ANZEIGE, type BesucherEintrag } from '@/lib/betrieb-besuch'

/**
 * /betrieb/besucher (PROJ-162): wer hat meinen Betrieb in den letzten 7 Tagen
 * besucht? Öffnen setzt „Neu“ auf „Heute“ zurück. Nur angezeigte Namen.
 */
export function BesucherListe() {
  const { hofShortName } = useDepartment()
  const [eintraege, setEintraege] = useState<BesucherEintrag[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [laedt, setLaedt] = useState(true)
  const [laedtMehr, setLaedtMehr] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const gestartet = useRef(false)

  const laden = useCallback(async (offset: number) => {
    const res = await ladeBesucherListe(offset)
    if (!res.ok) {
      setFehler(res.meldung)
      return
    }
    setFehler(null)
    setEintraege((alt) => (offset === 0 ? res.data.eintraege : [...alt, ...res.data.eintraege]))
    setHasMore(res.data.has_more)
    // „Neu“ zurücksetzen, sobald die erste Seite wirklich angezeigt wird
    if (offset === 0) void markiereBesucherGesehen()
  }, [])

  useEffect(() => {
    if (gestartet.current) return
    gestartet.current = true
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmal beim Öffnen laden
    void laden(0).finally(() => setLaedt(false))
  }, [laden])

  const mehr = async () => {
    setLaedtMehr(true)
    await laden(eintraege.length)
    setLaedtMehr(false)
  }

  return (
    <div className="min-h-screen bg-[#111827] text-[#F9FAFB]">
      <header className="sticky top-0 z-20 bg-[#1F2937] border-b border-[#4B5563]">
        <div className="max-w-md mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            href="/"
            aria-label="Zurück zu Heute"
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#9CA3AF] hover:bg-[#374151] active:scale-95 transition-all duration-200"
          >
            <ArrowLeft className="size-6" aria-hidden="true" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Besucher</h1>
            <p className="text-xs text-[#9CA3AF]">Letzte 7 Tage in deinem {hofShortName || 'Betrieb'}</p>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-4 space-y-3">
        {laedt ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)
        ) : fehler && eintraege.length === 0 ? (
          <div className="text-center py-16 space-y-4" role="status">
            <p>{fehler}</p>
            <Button
              variant="outline"
              onClick={() => {
                setLaedt(true)
                void laden(0).finally(() => setLaedt(false))
              }}
              className="min-h-11 rounded-2xl border-[#4B5563] text-[#9CA3AF]"
            >
              Erneut versuchen
            </Button>
          </div>
        ) : eintraege.length === 0 ? (
          <p className="py-16 text-center text-[#9CA3AF]">Noch niemand war in den letzten 7 Tagen zu Besuch.</p>
        ) : (
          <>
            <ul className="space-y-2">
              {eintraege.map((e, i) => {
                const r = e.reaktion ? REAKTION_ANZEIGE[e.reaktion] : null
                return (
                  <li key={`${e.name}-${e.tag}-${i}`} className="flex min-h-16 items-center gap-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#374151] text-xl">
                      {r ? <span role="img" aria-label={r.label}>{r.emoji}</span> : <span aria-hidden="true">👀</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-sm font-semibold">
                        <span className="truncate">{e.name}</span>
                        {e.neu && <span className="shrink-0 rounded-full bg-[#FF9600] px-2 py-0.5 text-xs font-bold text-[#111827]">Neu</span>}
                      </span>
                      <span className="block text-xs text-[#9CA3AF]">{r ? r.label : 'ohne Reaktion'}</span>
                    </span>
                    <span className="shrink-0 text-xs text-[#9CA3AF]">{e.tag_wort}</span>
                  </li>
                )
              })}
            </ul>
            {hasMore && (
              <div className="text-center">
                <Button
                  variant="outline"
                  onClick={() => void mehr()}
                  disabled={laedtMehr}
                  className="min-h-11 rounded-2xl border-[#4B5563] bg-transparent text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
                >
                  {laedtMehr ? 'Wird geladen …' : 'Mehr zeigen'}
                </Button>
                {fehler && <p className="mt-2 text-xs text-[#FF4B4B]">{fehler}</p>}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
