'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import {
  parseWeitermachen,
  WEITERMACHEN_API,
  WEITERMACHEN_ART,
  type WeitermachenEintrag,
} from '@/lib/weitermachen'
import { relativesDatum } from '@/lib/werkzeugkiste-materialien'

/**
 * PROJ-140: „Weitermachen“, bis zu vier eigene angefangene Sachen. Gibt es
 * nichts oder lässt sich nichts laden, fehlt der Abschnitt ganz.
 */
export function WeitermachenCard() {
  const [eintraege, setEintraege] = useState<WeitermachenEintrag[]>([])

  const lade = useCallback(async () => {
    if (typeof fetch !== 'function') return
    try {
      const res = await fetch(WEITERMACHEN_API, { cache: 'no-store' })
      setEintraege(res?.ok ? parseWeitermachen(await res.json()) : [])
    } catch {
      setEintraege([])
    }
  }, [])

  useEffect(() => {
    void lade()
    const sichtbar = () => {
      if (document.visibilityState === 'visible') void lade()
    }
    document.addEventListener('visibilitychange', sichtbar)
    return () => document.removeEventListener('visibilitychange', sichtbar)
  }, [lade])

  if (eintraege.length === 0) return null

  return (
    <section aria-labelledby="home-weitermachen" className="space-y-3 print:hidden">
      <h2 id="home-weitermachen" className="text-base font-semibold text-ws-text">
        Weitermachen
      </h2>
      <ul className="divide-y divide-ws-line overflow-hidden rounded-xl border border-ws-line bg-ws-surface">
        {eintraege.map((e) => (
          <li key={`${e.art}-${e.id}`}>
            <Link
              href={e.href}
              className="group flex min-h-14 items-center gap-4 px-4 py-3 transition-colors duration-200 hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ws-green"
            >
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 break-words font-semibold text-ws-text" title={e.titel}>
                  {e.titel}
                </span>
                <span className="block text-sm text-ws-muted group-hover:text-ws-text">
                  {WEITERMACHEN_ART[e.art]} · {relativesDatum(e.zuletzt)}
                </span>
              </span>
              <ChevronRight
                className="size-5 shrink-0 text-ws-muted transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
