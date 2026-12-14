'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ChevronRight, Swords } from 'lucide-react'
import { loadDuelOverview } from '@/lib/duell-api'
import type { DuelRecord } from '@/lib/duell'
import { bilanzLeer, bilanzText } from '@/lib/duell-text'

/**
 * Bilanz im Profil („Ich“, PROJ-159): Siege, Niederlagen, Unentschieden über
 * alle Duelle und der Weg zur Duell-Übersicht. Die Zahlen laden nach; bis
 * dahin und bei einem Fehler steht nur der Link da.
 */
export function DuellBilanzKarte() {
  const [record, setRecord] = useState<DuelRecord | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadDuelOverview().then((res) => {
      if (!cancelled && res.ok) setRecord(res.data.record)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Link
      href="/duell"
      className="flex min-h-11 items-center gap-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-4 transition-all duration-200 hover:border-[#58CC02]/60 active:scale-95"
    >
      <Swords size={20} className="shrink-0 text-[#58CC02]" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-[#F9FAFB]">Duelle</span>
        <span className="block text-xs text-[#9CA3AF]" data-testid="profil-duell-bilanz">
          {record === null ? 'Deine Bilanz gegen andere Azubis' : bilanzLeer(record) ? 'Noch kein Duell gespielt' : bilanzText(record)}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-[#9CA3AF]" aria-hidden="true" />
    </Link>
  )
}
