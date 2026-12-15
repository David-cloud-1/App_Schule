'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link2, Loader2, Lock, Megaphone, Shuffle } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { createDuel, loadDuel, loadDuelSubjects, searchDuelOpponents } from '@/lib/duell-api'
import {
  DUEL_ANSWER_MS,
  DUEL_POINTS_CORRECT,
  DUEL_POINTS_SPEED_MAX,
  DUEL_QUESTION_COUNT,
  type DuelCreateRequest,
  type DuelStakeBudget,
  type DuelSubjectOption,
} from '@/lib/duell'
import { NIEMAND_FREI_TEXT } from '@/lib/duell-text'
import { currencyWord } from '@/lib/stat-format'
import { cn } from '@/lib/utils'
import { DuellKopf } from './duell-kopf'
import { EinsatzWahl } from './einsatz-wahl'

interface Gegner {
  id: string
  name: string
}

interface DuellNeuProps {
  /** Person aus „Zuletzt gespielt“ */
  gegnerId?: string
  /** Revanche: Duell, aus dem Gegner und Fach übernommen werden */
  revancheId?: string
  /** Name der Währung (Standard „Frachtmünzen“) */
  currencyName?: string
}

type Weg = NonNullable<DuelCreateRequest['mode']>

/**
 * „Neues Duell“ (PROJ-159, PROJ-160): erst das Fach, dann der Weg zum Gegner
 * (Zufall, offene Herausforderung, Link). Bei Revanche und „Herausfordern“
 * steht der Gegner schon fest, dann startet das Fach sofort das Duell.
 */
export function DuellNeu({ gegnerId, revancheId, currencyName }: DuellNeuProps) {
  const muenzen = currencyWord(currencyName)
  const router = useRouter()
  const [subjects, setSubjects] = useState<DuelSubjectOption[] | null>(null)
  const [gegner, setGegner] = useState<Gegner | null>(null)
  const [letztesFach, setLetztesFach] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const [startingId, setStartingId] = useState<string | null>(null)
  const [fach, setFach] = useState<DuelSubjectOption | null>(null)
  /** PROJ-161: Einsatz in Münzen, 0 = ohne */
  const [stake, setStake] = useState(0)
  const [budget, setBudget] = useState<DuelStakeBudget | undefined>(undefined)
  /** gesetzt, wenn aus dem Zufallsgegner eine offene Herausforderung wurde */
  const [ersatzDuell, setErsatzDuell] = useState<string | null>(null)
  const startingRef = useRef(false)

  const laden = useCallback(async () => {
    setLoadError(null)
    const [faecher, revanche, treffer] = await Promise.all([
      loadDuelSubjects(),
      revancheId ? loadDuel(revancheId) : Promise.resolve(null),
      gegnerId && !revancheId ? searchDuelOpponents({ id: gegnerId }) : Promise.resolve(null),
    ])
    if (!faecher.ok) {
      setLoadError(faecher.message)
      return
    }
    setSubjects(faecher.data.subjects)
    setBudget(faecher.data.stake)

    if (revanche) {
      if (!revanche.ok) {
        setLoadError(revanche.message)
        return
      }
      const other = revanche.data.other
      if (other.id) setGegner({ id: other.id, name: other.name ?? 'deinem Gegner' })
      setLetztesFach(revanche.data.subject?.id ?? null)
    } else if (treffer) {
      if (!treffer.ok) {
        setLoadError(treffer.message)
        return
      }
      const person = treffer.data.people.find((p) => p.user_id === gegnerId)
      if (person) setGegner({ id: person.user_id, name: person.name })
    }
  }, [gegnerId, revancheId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmal beim Öffnen laden
    void laden()
  }, [laden])

  /** `startId` markiert den gedrückten Knopf (Fach oder Weg) */
  async function anlegen(startId: string, req: DuelCreateRequest) {
    // Doppeltippen legt genau ein Duell an
    if (startingRef.current) return
    startingRef.current = true
    setStartingId(startId)
    setStartError(null)
    const res = await createDuel(stake > 0 ? { ...req, stake: stake as NonNullable<DuelCreateRequest['stake']> } : req)
    if (!res.ok) {
      startingRef.current = false
      setStartingId(null)
      setStartError(res.message)
      return
    }
    if (res.data.fell_back_to_open) {
      // Erst sagen, was passiert ist – die Runde beginnt per Knopf
      setErsatzDuell(res.data.duel_id)
      return
    }
    router.push(`/duell/${encodeURIComponent(res.data.duel_id)}`)
  }

  function waehlen(subject: DuelSubjectOption) {
    if (!subject.available) return
    if (gegner) {
      void anlegen(subject.id, { subject_id: subject.id, opponent_id: gegner.id })
    } else {
      setStartError(null)
      setFach(subject)
    }
  }

  const gegnerGesucht = !!(gegnerId || revancheId)
  const gegnerFehlt = gegnerGesucht && subjects !== null && !gegner && !loadError
  // Solange der vorgewählte Gegner lädt, darf kein Fach den falschen Weg nehmen
  const bereit = subjects !== null

  if (ersatzDuell) {
    return (
      <div className="min-h-screen bg-[#111827]">
        <DuellKopf title="Neues Duell" backHref="/duell" backLabel="Zurück zu den Duellen" />
        <main className="mx-auto max-w-md space-y-5 px-4 pb-6 pt-8 text-center">
          <Megaphone className="mx-auto size-10 text-[#1CB0F6]" aria-hidden="true" />
          <p role="status" className="text-base leading-relaxed text-[#F9FAFB]">
            {NIEMAND_FREI_TEXT}
          </p>
          <Button asChild className="min-h-14 w-full rounded-2xl bg-[#58CC02] text-base font-bold text-white hover:bg-[#4CAD02] active:scale-95">
            <Link href={`/duell/${encodeURIComponent(ersatzDuell)}`}>Deine Runde spielen</Link>
          </Button>
        </main>
      </div>
    )
  }

  if (fach) {
    return (
      <div className="min-h-screen bg-[#111827]">
        <DuellKopf title="Neues Duell" backHref="/duell" backLabel="Zurück zu den Duellen" />
        <main className="mx-auto max-w-md space-y-5 px-4 pb-6 pt-4">
          <section className="space-y-1">
            <h2 className="text-xl font-bold text-[#F9FAFB]">Gegen wen?</h2>
            <p className="text-sm leading-relaxed text-[#9CA3AF]">
              Fach: {fach.name}.{' '}
              <button
                type="button"
                onClick={() => {
                  setFach(null)
                  setStartError(null)
                }}
                disabled={startingId !== null}
                className="inline-flex min-h-11 items-center font-semibold text-[#1CB0F6]"
              >
                Fach ändern
              </button>
            </p>
          </section>

          {stake > 0 && (
            <p className="rounded-2xl border border-[#FFD700]/40 bg-[#FFD700]/10 p-3 text-sm font-semibold text-[#F9FAFB]" data-testid="duell-einsatz-gewaehlt">
              Einsatz: {stake} {muenzen} – wer gewinnt, bekommt {stake * 2}
            </p>
          )}

          {startError && <StartFehler text={startError} />}

          <div className="space-y-3">
            <WegKnopf
              weg="random"
              titel="Zufallsgegner"
              text="Jemand aus deinem Bereich, möglichst auf deinem Level"
              icon={Shuffle}
              haupt
              startingId={startingId}
              onClick={(weg) => void anlegen(weg, { subject_id: fach.id, mode: weg })}
            />
            <WegKnopf
              weg="open"
              titel="Offene Herausforderung"
              text="Wer zuerst annimmt, spielt gegen dich"
              icon={Megaphone}
              startingId={startingId}
              onClick={(weg) => void anlegen(weg, { subject_id: fach.id, mode: weg })}
            />
            <WegKnopf
              weg="link"
              titel="Link teilen"
              text="Du schickst den Link an jemanden aus deinem Bereich"
              icon={Link2}
              startingId={startingId}
              onClick={(weg) => void anlegen(weg, { subject_id: fach.id, mode: weg })}
            />
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#111827]">
      <DuellKopf title="Neues Duell" backHref="/duell" backLabel="Zurück zu den Duellen" />
      <main className="mx-auto max-w-md space-y-5 px-4 pb-6 pt-4">
        <section className="space-y-1">
          <h2 className="text-xl font-bold text-[#F9FAFB]">{gegner ? `Duell gegen ${gegner.name}` : 'In welchem Fach?'}</h2>
          <p className="text-sm leading-relaxed text-[#9CA3AF]">
            {gegner ? 'Wähle das Fach. ' : ''}
            {DUEL_QUESTION_COUNT} Fragen, {DUEL_ANSWER_MS / 1000} Sekunden je Frage. Richtig bringt {DUEL_POINTS_CORRECT} Punkte, dazu bis zu{' '}
            {DUEL_POINTS_SPEED_MAX} fürs Tempo.{' '}
            {gegner ? `${gegner.name} hat dann 24 Stunden Zeit.` : 'Danach wählst du, gegen wen du spielst.'}
          </p>
        </section>

        {gegnerFehlt && (
          <Alert role="alert" className="rounded-2xl border-[#FF9600]/50 bg-[#FF9600]/10 text-[#F9FAFB]">
            <AlertDescription className="text-[#F9FAFB]">
              Diese Person kannst du gerade nicht herausfordern. Du kannst gegen jemand anderen spielen.
            </AlertDescription>
          </Alert>
        )}

        {loadError && (
          <Alert role="alert" className="rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
            <AlertDescription className="flex flex-col gap-3 text-[#F9FAFB]">
              <span>{loadError}</span>
              <Button
                type="button"
                variant="outline"
                onClick={() => void laden()}
                className="min-h-11 rounded-2xl border-[#4B5563] bg-transparent text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
              >
                Erneut versuchen
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {startError && <StartFehler text={startError} />}

        {subjects === null && !loadError && (
          <div className="space-y-3" role="status" aria-label="Fächer werden geladen">
            <Skeleton className="h-[72px] w-full rounded-2xl bg-[#1F2937]" />
            <Skeleton className="h-[72px] w-full rounded-2xl bg-[#1F2937]" />
            <Skeleton className="h-[72px] w-full rounded-2xl bg-[#1F2937]" />
          </div>
        )}

        {subjects !== null && subjects.length === 0 && (
          <p className="rounded-2xl border border-dashed border-[#4B5563] p-4 text-center text-sm text-[#9CA3AF]">
            In deinem Bereich gibt es noch kein Fach für Duelle.
          </p>
        )}

        {bereit && subjects.length > 0 && (
          <EinsatzWahl value={stake} onChange={setStake} budget={budget} currencyWord={muenzen} disabled={startingId !== null} />
        )}

        {bereit && subjects.length > 0 && (
          <ul className="space-y-3" aria-label="Fächer">
            {subjects.map((s) => {
              const starting = startingId === s.id
              const gesperrt = !s.available
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => waehlen(s)}
                    disabled={gesperrt || startingId !== null}
                    aria-describedby={gesperrt ? `fach-${s.id}-grund` : undefined}
                    className={cn(
                      'flex min-h-[72px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all duration-200',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1CB0F6]',
                      gesperrt
                        ? 'cursor-not-allowed border-[#374151] bg-[#1F2937]/50 opacity-60'
                        : 'border-[#4B5563] bg-[#1F2937] hover:border-[#58CC02]/70 hover:bg-[#374151] active:scale-[0.98]',
                      starting && 'border-[#58CC02]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                        gesperrt ? 'bg-[#374151] text-[#6B7280]' : 'bg-[#1CB0F6]/15 text-[#1CB0F6]',
                      )}
                      aria-hidden="true"
                    >
                      {s.code}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm font-bold text-[#F9FAFB]" title={s.name}>
                        {s.name}
                      </span>
                      {gesperrt ? (
                        <span id={`fach-${s.id}-grund`} className="flex items-center gap-1 text-xs text-[#9CA3AF]">
                          <Lock className="size-3" aria-hidden="true" />
                          Zu wenige Fragen für ein Duell
                        </span>
                      ) : letztesFach === s.id ? (
                        <span className="block text-xs font-semibold text-[#58CC02]">Wie im letzten Duell</span>
                      ) : null}
                    </span>
                    {starting && <Loader2 className="size-5 shrink-0 animate-spin text-[#58CC02]" aria-label="Duell wird angelegt" />}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </main>
    </div>
  )
}

function StartFehler({ text }: { text: string }) {
  return (
    <Alert role="alert" className="rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
      <AlertDescription className="flex flex-col gap-2 text-[#F9FAFB]">
        <span>{text}</span>
        <Link href="/duell" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1CB0F6]">
          Zu den Duellen
        </Link>
      </AlertDescription>
    </Alert>
  )
}

interface WegKnopfProps {
  weg: Weg
  titel: string
  text: string
  icon: typeof Shuffle
  /** Hauptaktion (grün) */
  haupt?: boolean
  startingId: string | null
  onClick: (weg: Weg) => void
}

function WegKnopf({ weg, titel, text, icon: Icon, haupt = false, startingId, onClick }: WegKnopfProps) {
  const starting = startingId === weg
  return (
    <button
      type="button"
      onClick={() => onClick(weg)}
      disabled={startingId !== null}
      className={cn(
        'flex min-h-[72px] w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all duration-200 active:scale-[0.98]',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1CB0F6]',
        haupt ? 'border-[#58CC02] bg-[#58CC02] text-white hover:bg-[#4CAD02]' : 'border-[#4B5563] bg-[#1F2937] text-[#F9FAFB] hover:bg-[#374151]',
      )}
    >
      <Icon className="size-6 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block text-base font-bold">{titel}</span>
        <span className={cn('block text-xs', haupt ? 'text-white/90' : 'text-[#9CA3AF]')}>{text}</span>
      </span>
      {starting && <Loader2 className="size-5 shrink-0 animate-spin" aria-label="Duell wird angelegt" />}
    </button>
  )
}
