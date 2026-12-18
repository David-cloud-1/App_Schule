'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ChevronRight, Store } from 'lucide-react'
import { useDepartment } from '@/components/department-provider'
import { ladeBesuchsUebersicht } from '@/lib/betrieb-besuch-api'
import { REAKTION_ANZEIGE, type BesuchsUebersicht } from '@/lib/betrieb-besuch'

/** „3 Besuche, 2× 🔥, 1× 👍“ (Text für Karte und Screenreader) */
export function besuchsText(u: BesuchsUebersicht): string {
  const besuche = `${u.besuche} ${u.besuche === 1 ? 'Besuch' : 'Besuche'}`
  const reaktionen = u.reaktionen.map((r) => `${r.anzahl}× ${REAKTION_ANZEIGE[r.reaktion].emoji}`)
  return [besuche, ...reaktionen].join(', ')
}

/**
 * Karte „Besuch in deinem Betrieb“ auf „Heute“ (PROJ-162). Lädt nach dem
 * Seitenaufbau und zeigt bis dahin, ohne Besuche und bei Fehlern nichts.
 */
export function HeuteBesuche() {
  const { hofShortName } = useDepartment()
  const [daten, setDaten] = useState<BesuchsUebersicht | null>(null)

  useEffect(() => {
    let abgebrochen = false
    void ladeBesuchsUebersicht().then((res) => {
      if (!abgebrochen && res.ok) setDaten(res.data)
    })
    return () => {
      abgebrochen = true
    }
  }, [])

  if (!daten || daten.besuche === 0) return null
  const titel = `Besuch in deinem ${hofShortName || 'Betrieb'}`
  const text = besuchsText(daten)

  return (
    <Link
      href="/betrieb/besucher"
      aria-label={`${titel}: ${text}${daten.neu ? ', neu' : ''}. Besucher ansehen`}
      className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-[#374151] bg-[#1F2937] px-3 py-3 transition-all duration-200 hover:border-[#58CC02]/60 active:scale-95"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#1CB0F6]/20">
        <Store className="size-5 text-[#1CB0F6]" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-bold text-[#F9FAFB]">
          {titel}
          {daten.neu && <span className="rounded-full bg-[#FF9600] px-2 py-0.5 text-xs font-bold text-[#111827]">Neu</span>}
        </span>
        <span className="block truncate text-xs text-[#9CA3AF]">{text}</span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
    </Link>
  )
}
