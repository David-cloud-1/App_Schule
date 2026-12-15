'use client'

import Link from 'next/link'
import { useEffect, useRef } from 'react'
import { Check, Clock, Coins, Frown, Handshake, Swords, Trophy, X, Zap } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import type { DuelCompareRow, DuelView } from '@/lib/duell'
import { antwortZeitText, belohnungText, einsatzErgebnisText, ergebnisKopf, feiertSieg } from '@/lib/duell-text'
import { rundenendeFeedback } from '@/lib/feedback'
import { currencyWord } from '@/lib/stat-format'
import { cn } from '@/lib/utils'
import { DuellKopf, FachPille } from './duell-kopf'
import { Restzeit } from './restzeit'
import { EinsatzBanner } from './einsatz-wahl'
import { TeilenKnopf } from './teilen-knopf'

const primaryBtn =
  'min-h-14 w-full rounded-2xl bg-[#58CC02] text-base font-bold text-white shadow-lg transition-all duration-200 hover:bg-[#4CAD02] active:scale-95'
const outlineBtn =
  'min-h-11 w-full rounded-2xl border-[#4B5563] bg-transparent font-semibold text-[#F9FAFB] transition-all duration-200 hover:bg-[#374151] hover:text-[#F9FAFB] active:scale-95'

const FEIER_KEY = 'duell-gefeiert-'

/** Feier höchstens einmal je Duell und Sitzung, nie bei jedem Öffnen. */
function feierEinmal(duelId: string, sieg: boolean, geradeGespielt: boolean) {
  try {
    if (sieg) {
      if (sessionStorage.getItem(FEIER_KEY + duelId)) return
      sessionStorage.setItem(FEIER_KEY + duelId, '1')
      rundenendeFeedback(true)
    } else if (geradeGespielt) {
      rundenendeFeedback(false)
    }
  } catch {
    if (sieg || geradeGespielt) rundenendeFeedback(sieg)
  }
}

// ── Nach der eigenen Runde, Duell läuft noch ────────────────────────────────
export function DuelWartet({ view, currencyName }: { view: DuelView; currencyName?: string }) {
  const muenzen = currencyWord(currencyName)
  const stake = view.stake?.amount ?? 0
  const name = view.other.name
  const offen = view.match_kind === 'open' && !view.other.id
  const mitLink = !offen && !!view.invite_code
  return (
    <div className="min-h-screen bg-[#111827]">
      <DuellKopf title="Duell" backHref="/duell" backLabel="Zurück zu den Duellen" />
      <main className="mx-auto max-w-md space-y-5 px-4 pb-8 pt-6">
        <section className="space-y-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-5 text-center shadow-lg">
          <Swords className="mx-auto size-10 text-[#58CC02]" aria-hidden="true" />
          <p className="text-sm text-[#9CA3AF]">Deine Punkte</p>
          <p className="text-6xl font-bold text-[#F9FAFB]" data-testid="duell-eigene-punkte">
            {view.me.points ?? 0}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <FachPille code={view.subject?.code ?? null} name={view.subject?.name} />
            <Restzeit deadlineAt={view.deadline_at} />
          </div>
        </section>

        {stake > 0 && <EinsatzBanner stake={stake} currencyWord={muenzen} balance={view.stake?.balance ?? null} />}

        {offen ? (
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#F9FAFB]">Deine Herausforderung steht offen</h2>
            <p className="text-sm leading-relaxed text-[#9CA3AF]">
              Alle in deinem Bereich können sie annehmen. Nimmt sie 24 Stunden niemand an, bekommst du die normalen Punkte für deine
              richtigen Antworten.
            </p>
          </section>
        ) : mitLink ? (
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-[#F9FAFB]">Schick den Link los</h2>
            <p className="text-sm leading-relaxed text-[#9CA3AF]">
              Wer den Link zuerst öffnet und annimmt, spielt dieselben Fragen. Dafür hat die Person 24 Stunden Zeit. Den Link findest du
              auch später in der Duell-Übersicht.
            </p>
            <TeilenKnopf code={view.invite_code as string} subjectName={view.subject?.name ?? null} variant="primary" />
          </section>
        ) : (
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#F9FAFB]">{name ? `Jetzt ist ${name} dran` : 'Jetzt ist dein Gegner dran'}</h2>
            <p className="text-sm leading-relaxed text-[#9CA3AF]">
              Sobald gespielt wurde, siehst du das Ergebnis hier und auf „Heute“. Wer nicht rechtzeitig spielt, verliert kampflos.
            </p>
          </section>
        )}

        <Button asChild variant="outline" className={outlineBtn}>
          <Link href="/duell">Zu den Duellen</Link>
        </Button>
      </main>
    </div>
  )
}

// ── Ergebnis ────────────────────────────────────────────────────────────────
interface DuelErgebnisProps {
  view: DuelView
  /** Gerade eben selbst zu Ende gespielt (für den Rundenende-Ton) */
  geradeGespielt?: boolean
  currencyName?: string
  /** false = Lehrkraft in der Schüleransicht: keine Revanche */
  darfHerausfordern?: boolean
}

const KOPF_STIL = {
  win: { icon: Trophy, ring: 'border-[#FFD700]/50 bg-[#FFD700]/15 text-[#FFD700]' },
  draw: { icon: Handshake, ring: 'border-[#1CB0F6]/50 bg-[#1CB0F6]/15 text-[#1CB0F6]' },
  loss: { icon: Frown, ring: 'border-[#FF4B4B]/50 bg-[#FF4B4B]/15 text-[#FF4B4B]' },
  neutral: { icon: Clock, ring: 'border-[#4B5563] bg-[#374151]/50 text-[#9CA3AF]' },
} as const

export function DuelErgebnis({ view, geradeGespielt = false, currencyName, darfHerausfordern = true }: DuelErgebnisProps) {
  const kopf = ergebnisKopf(view)
  const stil = KOPF_STIL[kopf.tone]
  const Icon = stil.icon
  const sieg = feiertSieg(view.outcome)
  const belohnung = belohnungText(view.reward, currencyWord(currencyName ?? 'Münzen'))
  const einsatz = einsatzErgebnisText(view.stake, currencyWord(currencyName ?? 'Münzen'))
  const gefeiert = useRef(false)

  useEffect(() => {
    if (gefeiert.current) return
    gefeiert.current = true
    feierEinmal(view.id, sieg, geradeGespielt)
  }, [view.id, sieg, geradeGespielt])

  const zeigtVergleich = view.comparison !== null
  const zeigtPunkte = view.other.points !== null && view.me.points !== null
  // Revanche nur gegen eine Person, die wirklich mitgespielt hat oder hätte
  const gegnerDa = darfHerausfordern && !!view.other.id && view.end_kind !== 'unclaimed'
  const abgeschaltet = view.other.accepts_challenges === false
  const revanche = gegnerDa && !abgeschaltet

  return (
    <div className="min-h-screen bg-[#111827]">
      <DuellKopf title="Ergebnis" backHref="/duell" backLabel="Zurück zu den Duellen" />
      <main className="mx-auto max-w-md space-y-6 px-4 pb-8 pt-6">
        <section className="space-y-3 text-center" aria-live="polite">
          <div className={cn('mx-auto flex size-20 items-center justify-center rounded-full border-4', stil.ring, sieg && 'animate-pulse')}>
            <Icon className="size-9" aria-hidden="true" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-[#F9FAFB]" data-testid="duell-ergebnis-titel">
            {kopf.title}
          </h2>
          {kopf.text && <p className="text-sm text-[#9CA3AF]">{kopf.text}</p>}
          <div className="flex justify-center">
            <FachPille code={view.subject?.code ?? null} name={view.subject?.name} />
          </div>
        </section>

        {zeigtPunkte && (
          <section aria-label="Punkte" className="grid grid-cols-2 gap-3">
            <PunkteKasten label="Du" punkte={view.me.points ?? 0} vorn={(view.me.points ?? 0) >= (view.other.points ?? 0)} />
            <PunkteKasten
              label={view.other.name ?? 'Gegner'}
              punkte={view.other.points ?? 0}
              vorn={(view.other.points ?? 0) >= (view.me.points ?? 0)}
            />
          </section>
        )}

        {!zeigtPunkte && view.me.points !== null && (
          <section aria-label="Punkte" className="rounded-2xl border border-[#4B5563] bg-[#1F2937] p-4 text-center">
            <p className="text-sm text-[#9CA3AF]">Deine Punkte</p>
            <p className="text-4xl font-bold text-[#F9FAFB]">{view.me.points}</p>
          </section>
        )}

        {belohnung && (
          <section
            aria-label="Belohnung"
            className={cn(
              'flex items-center justify-center gap-2 rounded-2xl border p-3 text-sm font-bold',
              view.reward?.status === 'granted'
                ? 'border-[#FFD700]/40 bg-[#FFD700]/10 text-[#FFD700]'
                : 'border-[#4B5563] bg-[#1F2937] text-[#9CA3AF]',
            )}
            data-testid="duell-belohnung"
          >
            {view.reward?.status === 'granted' && (view.reward.coins > 0 ? <Coins className="size-4" aria-hidden="true" /> : <Zap className="size-4" aria-hidden="true" />)}
            {belohnung}
          </section>
        )}

        {einsatz && (
          <section
            aria-label="Einsatz"
            className={cn(
              'flex items-center justify-center gap-2 rounded-2xl border p-3 text-sm font-bold',
              view.stake?.result?.kind === 'won'
                ? 'border-[#FFD700]/40 bg-[#FFD700]/10 text-[#FFD700]'
                : view.stake?.result?.kind === 'lost'
                  ? 'border-[#FF4B4B]/40 bg-[#FF4B4B]/10 text-[#FF4B4B]'
                  : 'border-[#4B5563] bg-[#1F2937] text-[#9CA3AF]',
            )}
            data-testid="duell-einsatz-ergebnis"
          >
            <Coins className="size-4" aria-hidden="true" />
            {einsatz}
            {view.stake?.balance != null && (
              <span className="font-normal text-[#9CA3AF]" data-testid="duell-muenzstand">
                · Dein Stand: {view.stake.balance}
              </span>
            )}
          </section>
        )}

        {/* Aktionen */}
        <section className="space-y-2">
          {revanche && (
            <Button asChild className={primaryBtn}>
              <Link href={`/duell/neu?revanche=${encodeURIComponent(view.id)}`}>
                <Swords className="size-5" aria-hidden="true" />
                Revanche
              </Link>
            </Button>
          )}
          {gegnerDa && abgeschaltet && (
            <p className="text-center text-sm text-[#9CA3AF]">
              {view.other.name ?? 'Diese Person'} nimmt gerade keine Duelle an
            </p>
          )}
          <Button asChild variant="outline" className={outlineBtn}>
            <Link href="/duell">Zu den Duellen</Link>
          </Button>
        </section>

        {zeigtVergleich && (
          <section className="space-y-3" aria-labelledby="duell-vergleich">
            <div>
              <h3 id="duell-vergleich" className="text-base font-bold text-[#F9FAFB]">
                Frage für Frage
              </h3>
              <p className="text-xs text-[#9CA3AF]">Tippe eine Frage an, dann siehst du die richtige Antwort und die Erklärung.</p>
            </div>
            <Accordion type="multiple" className="space-y-2">
              {(view.comparison as DuelCompareRow[]).map((row) => (
                <VergleichsZeile key={row.index} row={row} otherName={view.other.name ?? 'Gegner'} />
              ))}
            </Accordion>
          </section>
        )}
      </main>
    </div>
  )
}

function PunkteKasten({ label, punkte, vorn }: { label: string; punkte: number; vorn: boolean }) {
  return (
    <div
      className={cn(
        'rounded-2xl border p-4 text-center',
        vorn ? 'border-[#58CC02]/50 bg-[#58CC02]/10' : 'border-[#4B5563] bg-[#1F2937]',
      )}
    >
      <p className="truncate text-xs font-semibold text-[#9CA3AF]">{label}</p>
      <p className={cn('text-4xl font-bold', vorn ? 'text-[#58CC02]' : 'text-[#F9FAFB]')}>{punkte}</p>
      <p className="text-xs text-[#9CA3AF]">Punkte</p>
    </div>
  )
}

function Ergebnis({ wer, a }: { wer: string; a: NonNullable<DuelCompareRow['me']> | NonNullable<DuelCompareRow['other']> | null }) {
  if (!a) return <span className="text-xs text-[#6B7280]">{wer}: –</span>
  const ok = a.correct
  const zeit = antwortZeitText(a.ms, a.timed_out)
  return (
    <span className={cn('flex items-center gap-1 text-xs font-semibold', ok ? 'text-[#58CC02]' : 'text-[#FF4B4B]')}>
      {ok ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : <X className="size-3.5 shrink-0" aria-hidden="true" />}
      <span className="truncate">
        <span className="sr-only">{`${wer}: ${ok ? 'richtig' : 'falsch'}, ${zeit}. `}</span>
        <span aria-hidden="true">
          {wer} · {zeit}
        </span>
      </span>
    </span>
  )
}

function VergleichsZeile({ row, otherName }: { row: DuelCompareRow; otherName: string }) {
  return (
    <AccordionItem value={`frage-${row.index}`} className="rounded-2xl border border-[#4B5563] bg-[#1F2937] px-3">
      <AccordionTrigger className="min-h-14 gap-3 py-3 text-left hover:no-underline">
        <span className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#374151] text-xs font-bold text-[#F9FAFB]"
          >
            {row.index + 1}
          </span>
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="sr-only">Frage {row.index + 1}: </span>
            <span className="line-clamp-2 text-sm font-semibold text-[#F9FAFB]">{row.question_text}</span>
            <span className="flex flex-col gap-0.5">
              <Ergebnis wer="Du" a={row.me} />
              {row.other !== null && <Ergebnis wer={otherName} a={row.other} />}
            </span>
          </span>
        </span>
      </AccordionTrigger>
      <AccordionContent className="space-y-3 pb-4">
        <ul className="space-y-2" aria-label="Antworten">
          {row.options.map((o) => {
            const richtig = o.id === row.correct_option_id
            const meine = row.me?.option_id === o.id
            return (
              <li
                key={o.id}
                className={cn(
                  'flex items-start gap-2 rounded-xl border px-3 py-2 text-sm',
                  richtig
                    ? 'border-[#58CC02] bg-[#58CC02]/10 text-[#58CC02]'
                    : meine
                      ? 'border-[#FF4B4B] bg-[#FF4B4B]/10 text-[#FF4B4B]'
                      : 'border-[#374151] text-[#9CA3AF]',
                )}
              >
                <span className="min-w-0 flex-1">{o.option_text}</span>
                {richtig && <span className="shrink-0 text-xs font-bold">Richtig</span>}
                {!richtig && meine && <span className="shrink-0 text-xs font-bold">Deine Wahl</span>}
              </li>
            )
          })}
        </ul>
        {row.explanation && (
          <p className="rounded-xl bg-[#111827] p-3 text-sm leading-relaxed text-[#F9FAFB]">
            <span className="font-bold text-[#1CB0F6]">Erklärung: </span>
            {row.explanation}
          </p>
        )}
      </AccordionContent>
    </AccordionItem>
  )
}
