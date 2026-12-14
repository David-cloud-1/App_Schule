'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ChevronRight, Swords, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { loadDuelOverview } from '@/lib/duell-api'
import type { DuelCard, DuelOverview } from '@/lib/duell'
import {
  bilanzLeer,
  bilanzText,
  ergebnisKartenText,
  herausforderungsText,
  heuteHinweise,
  offeneHerausforderungenText,
  vieleDuelleWartenText,
  vieleErgebnisseText,
} from '@/lib/duell-text'
import { cn } from '@/lib/utils'
import { FachPille } from './duell-kopf'
import { Restzeit } from './restzeit'

/**
 * Duell auf „Heute“ (PROJ-159): Karten für Duelle, die auf mich warten, und
 * neue Ergebnisse – dazu ein fester Einstieg in die Duell-Übersicht.
 * Die Karten laden nach und zeigen bis dahin nichts; schlägt das Laden fehl,
 * bleibt nur der Einstieg stehen, die Startseite wird nie gestört.
 */
export function HeuteDuell({ darfSpielen = true }: { darfSpielen?: boolean }) {
  const [overview, setOverview] = useState<DuelOverview | null>(null)

  useEffect(() => {
    let cancelled = false
    void loadDuelOverview().then((res) => {
      if (!cancelled && res.ok) setOverview(res.data)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const hinweise = overview ? heuteHinweise(overview) : []
  const bilanz = overview && !bilanzLeer(overview.record) ? bilanzText(overview.record) : null

  // PROJ-160: höchstens ein Hinweis, nur für Azubis (nur sie können annehmen)
  const offen = darfSpielen ? (overview?.open_challenges_count ?? 0) : 0

  return (
    <section aria-label="Duell" className="space-y-3">
      {hinweise.length > 0 && (
        <ul className="space-y-3" data-testid="heute-duell-karten">
          {hinweise.map((h) => {
            if (h.kind === 'spielen-viele') {
              return (
                <li key="spielen-viele">
                  <SammelKarte text={vieleDuelleWartenText(h.count)} href="/duell" aktion="Zu den Duellen" />
                </li>
              )
            }
            if (h.kind === 'ergebnis-viele') {
              return (
                <li key="ergebnis-viele">
                  <SammelKarte text={vieleErgebnisseText(h.count)} href="/duell" aktion="Zu den Duellen" ergebnis />
                </li>
              )
            }
            return (
              <li key={`${h.kind}-${h.card.id}`}>
                <EinzelKarte card={h.card} ergebnis={h.kind === 'ergebnis'} darfSpielen={darfSpielen} />
              </li>
            )
          })}
        </ul>
      )}

      {offen > 0 && <SammelKarte text={offeneHerausforderungenText(offen)} href="/duell" aktion="Zu den Duellen" />}

      <Link
        href="/duell"
        className="flex min-h-[68px] items-center gap-3 rounded-2xl border border-[#374151] bg-[#1F2937] px-3 py-3 transition-all duration-200 hover:border-[#58CC02]/60 active:scale-95"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#58CC02]/20">
          <Swords className="size-5 text-[#58CC02]" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold text-[#F9FAFB]">Duell</span>
          <span className="block truncate text-xs text-[#9CA3AF]">{bilanz ?? 'Fordere jemanden zu 5 Fragen heraus'}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
      </Link>
    </section>
  )
}

const karteCls = 'rounded-2xl border border-[#FF9600]/40 bg-[#FF9600]/10 p-4'
const knopfCls = 'min-h-11 w-full rounded-2xl bg-[#58CC02] font-bold text-white hover:bg-[#4CAD02] active:scale-95'

function EinzelKarte({ card, ergebnis, darfSpielen }: { card: DuelCard; ergebnis: boolean; darfSpielen: boolean }) {
  const href = `/duell/${encodeURIComponent(card.id)}`
  return (
    <div className={cn(karteCls, ergebnis && 'border-[#FFD700]/40 bg-[#FFD700]/10')}>
      <div className="flex items-start gap-3">
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', ergebnis ? 'bg-[#FFD700]/20' : 'bg-[#FF9600]/20')}>
          {ergebnis ? (
            <Trophy className="size-5 text-[#FFD700]" aria-hidden="true" />
          ) : (
            <Swords className="size-5 text-[#FF9600]" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-bold leading-snug text-[#F9FAFB]">{ergebnis ? ergebnisKartenText(card) : herausforderungsText(card)}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <FachPille code={card.subject_code} name={card.subject_name} />
            {!ergebnis && <Restzeit deadlineAt={card.deadline_at} />}
          </div>
        </div>
      </div>
      {(ergebnis || darfSpielen) && (
        <Button asChild className={cn(knopfCls, 'mt-3')}>
          <Link href={href}>{ergebnis ? 'Ergebnis ansehen' : card.role === 'opponent' ? 'Jetzt spielen' : 'Weiterspielen'}</Link>
        </Button>
      )}
    </div>
  )
}

function SammelKarte({ text, href, aktion, ergebnis = false }: { text: string; href: string; aktion: string; ergebnis?: boolean }) {
  return (
    <Link
      href={href}
      aria-label={`${text}. ${aktion}`}
      className={cn(karteCls, 'flex min-h-11 items-center gap-3 transition-all duration-200 active:scale-95', ergebnis && 'border-[#FFD700]/40 bg-[#FFD700]/10')}
    >
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-full', ergebnis ? 'bg-[#FFD700]/20' : 'bg-[#FF9600]/20')}>
        {ergebnis ? <Trophy className="size-5 text-[#FFD700]" aria-hidden="true" /> : <Swords className="size-5 text-[#FF9600]" aria-hidden="true" />}
      </span>
      <span className="min-w-0 flex-1 text-sm font-bold text-[#F9FAFB]">{text}</span>
      <ChevronRight className="size-5 shrink-0 text-[#9CA3AF]" aria-hidden="true" />
    </Link>
  )
}
