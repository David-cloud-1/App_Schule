'use client'

import Link from 'next/link'
import { Swords, Trophy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { DuelCard, DuelOutcome } from '@/lib/duell'
import { einsatzKurz } from '@/lib/duell-text'
import { currencyWord } from '@/lib/stat-format'
import { FachPille } from './duell-kopf'
import { Restzeit } from './restzeit'
import { TeilenKnopf } from './teilen-knopf'
import { cn } from '@/lib/utils'

export type DuellKartenArt = 'wartet-auf-dich' | 'wartet-auf-gegner' | 'ergebnis'

const OUTCOME_LABEL: Record<DuelOutcome, { text: string; cls: string }> = {
  win: { text: 'Sieg', cls: 'border-[#58CC02]/40 bg-[#58CC02]/10 text-[#58CC02]' },
  walkover: { text: 'Kampfloser Sieg', cls: 'border-[#58CC02]/40 bg-[#58CC02]/10 text-[#58CC02]' },
  draw: { text: 'Unentschieden', cls: 'border-[#1CB0F6]/40 bg-[#1CB0F6]/10 text-[#1CB0F6]' },
  loss: { text: 'Niederlage', cls: 'border-[#FF4B4B]/40 bg-[#FF4B4B]/10 text-[#FF4B4B]' },
  unclaimed: { text: 'Nicht angenommen', cls: 'border-[#4B5563] bg-[#374151]/40 text-[#9CA3AF]' },
  declined: { text: 'Abgelehnt', cls: 'border-[#4B5563] bg-[#374151]/40 text-[#9CA3AF]' },
}

const primaryBtn =
  'min-h-11 w-full rounded-2xl bg-[#58CC02] font-bold text-white shadow-lg transition-all duration-200 hover:bg-[#4CAD02] active:scale-95'
const outlineBtn =
  'min-h-11 w-full rounded-2xl border-[#4B5563] bg-transparent font-semibold text-[#F9FAFB] transition-all duration-200 hover:bg-[#374151] hover:text-[#F9FAFB] active:scale-95'

interface DuellKarteProps {
  card: DuelCard
  art: DuellKartenArt
  /** false = Lehrkraft in der Schüleransicht: nur ansehen */
  darfSpielen?: boolean
  currencyName?: string
}

/** Eine Karte in der Duell-Übersicht (PROJ-159). */
export function DuellKarte({ card, art, darfSpielen = true, currencyName }: DuellKarteProps) {
  const name = card.other.name
  const href = `/duell/${encodeURIComponent(card.id)}`
  const outcome = card.outcome ? OUTCOME_LABEL[card.outcome] : null
  // Offene Herausforderung, die noch niemand angenommen hat: kein Link zum Teilen
  const offen = card.match_kind === 'open' && !card.other.id

  let titel: string
  if (art === 'wartet-auf-dich') {
    titel = card.role === 'opponent' ? `${name ?? 'Jemand'} fordert dich heraus` : name ? `Deine Runde gegen ${name}` : offen ? 'Deine offene Herausforderung' : 'Dein Duell per Link'
  } else if (art === 'wartet-auf-gegner') {
    titel = name ? `Wartet auf ${name}` : offen ? 'Steht für alle offen' : 'Wartet auf einen Gegner'
  } else {
    titel = name ? `Ergebnis gegen ${name}` : 'Ergebnis'
  }

  return (
    <li className="rounded-2xl border border-[#4B5563] bg-[#1F2937] p-4 shadow-lg">
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            art === 'ergebnis' ? 'bg-[#FFD700]/20' : 'bg-[#58CC02]/20',
          )}
        >
          {art === 'ergebnis' ? <Trophy className="size-5 text-[#FFD700]" /> : <Swords className="size-5 text-[#58CC02]" />}
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-sm font-bold text-[#F9FAFB]">{titel}</p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <FachPille code={card.subject_code} name={card.subject_name} />
            {art !== 'ergebnis' && <Restzeit deadlineAt={card.deadline_at} />}
            {(card.stake ?? 0) > 0 && (
              <span className="text-xs font-semibold text-[#FFD700]">{einsatzKurz(card.stake ?? 0, currencyWord(currencyName))}</span>
            )}
            {art === 'wartet-auf-gegner' && card.my_points !== null && (
              <span className="text-xs font-semibold text-[#9CA3AF]">Du: {card.my_points} Punkte</span>
            )}
            {art === 'ergebnis' && outcome && (
              <span className={cn('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold', outcome.cls)}>
                {outcome.text}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2">
        {art === 'wartet-auf-dich' && darfSpielen && (
          <Button asChild className={primaryBtn}>
            <Link href={href}>{card.role === 'opponent' ? 'Jetzt spielen' : 'Weiterspielen'}</Link>
          </Button>
        )}
        {art === 'wartet-auf-gegner' && card.invite_code && !offen && darfSpielen && (
          <TeilenKnopf code={card.invite_code} subjectName={card.subject_name} />
        )}
        {art === 'ergebnis' && (
          <Button asChild className={primaryBtn}>
            <Link href={href}>Ergebnis ansehen</Link>
          </Button>
        )}
        {(art === 'wartet-auf-gegner' || (art === 'wartet-auf-dich' && !darfSpielen)) && (
          <Button asChild variant="outline" className={outlineBtn}>
            <Link href={href}>Ansehen</Link>
          </Button>
        )}
      </div>
    </li>
  )
}
