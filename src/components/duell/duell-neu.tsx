'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Lock } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { createDuel, loadDuel, loadDuelOverview, loadDuelSubjects } from '@/lib/duell-api'
import {
  DUEL_ANSWER_MS,
  DUEL_POINTS_CORRECT,
  DUEL_POINTS_SPEED_MAX,
  DUEL_QUESTION_COUNT,
  type DuelSubjectOption,
} from '@/lib/duell'
import { cn } from '@/lib/utils'
import { DuellKopf } from './duell-kopf'

interface Gegner {
  id: string
  name: string
}

interface DuellNeuProps {
  /** Person aus „Zuletzt gespielt“ */
  gegnerId?: string
  /** Revanche: Duell, aus dem Gegner und Fach übernommen werden */
  revancheId?: string
}

/**
 * „Neues Duell“ (PROJ-159): fragt nur nach dem Fach. Danach startet sofort die
 * Runde des Herausforderers. Bei Revanche und „Herausfordern“ steht der Gegner
 * schon fest.
 */
export function DuellNeu({ gegnerId, revancheId }: DuellNeuProps) {
  const router = useRouter()
  const [subjects, setSubjects] = useState<DuelSubjectOption[] | null>(null)
  const [gegner, setGegner] = useState<Gegner | null>(null)
  const [letztesFach, setLetztesFach] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [startError, setStartError] = useState<string | null>(null)
  const [startingId, setStartingId] = useState<string | null>(null)
  const startingRef = useRef(false)

  const laden = useCallback(async () => {
    setLoadError(null)
    const [faecher, revanche, uebersicht] = await Promise.all([
      loadDuelSubjects(),
      revancheId ? loadDuel(revancheId) : Promise.resolve(null),
      gegnerId && !revancheId ? loadDuelOverview() : Promise.resolve(null),
    ])
    if (!faecher.ok) {
      setLoadError(faecher.message)
      return
    }
    setSubjects(faecher.data.subjects)

    if (revanche) {
      if (!revanche.ok) {
        setLoadError(revanche.message)
        return
      }
      const other = revanche.data.other
      if (other.id) setGegner({ id: other.id, name: other.name ?? 'deinem Gegner' })
      setLetztesFach(revanche.data.subject?.id ?? null)
    } else if (uebersicht) {
      if (!uebersicht.ok) {
        setLoadError(uebersicht.message)
        return
      }
      const person = uebersicht.data.recent.find((r) => r.user_id === gegnerId)
      if (person) setGegner({ id: person.user_id, name: person.name })
    }
  }, [gegnerId, revancheId])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmal beim Öffnen laden
    void laden()
  }, [laden])

  async function waehlen(subject: DuelSubjectOption) {
    // Doppeltippen legt genau ein Duell an
    if (startingRef.current || !subject.available) return
    startingRef.current = true
    setStartingId(subject.id)
    setStartError(null)
    const res = await createDuel({ subject_id: subject.id, ...(gegner ? { opponent_id: gegner.id } : {}) })
    if (!res.ok) {
      startingRef.current = false
      setStartingId(null)
      setStartError(res.message)
      return
    }
    router.push(`/duell/${encodeURIComponent(res.data.duel_id)}`)
  }

  const gegnerGesucht = !!(gegnerId || revancheId)
  const gegnerFehlt = gegnerGesucht && subjects !== null && !gegner && !loadError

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
            {gegner ? `${gegner.name} hat dann 24 Stunden Zeit.` : 'Danach schickst du den Link an jemanden aus deinem Bereich.'}
          </p>
        </section>

        {gegnerFehlt && (
          <Alert role="alert" className="rounded-2xl border-[#FF9600]/50 bg-[#FF9600]/10 text-[#F9FAFB]">
            <AlertDescription className="text-[#F9FAFB]">
              Diese Person finde ich nicht mehr. Du kannst trotzdem ein Duell per Link starten.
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

        {startError && (
          <Alert role="alert" className="rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
            <AlertDescription className="flex flex-col gap-2 text-[#F9FAFB]">
              <span>{startError}</span>
              <Link href="/duell" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1CB0F6]">
                Zu den Duellen
              </Link>
            </AlertDescription>
          </Alert>
        )}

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

        {subjects !== null && subjects.length > 0 && (
          <ul className="space-y-3" aria-label="Fächer">
            {subjects.map((s) => {
              const starting = startingId === s.id
              const gesperrt = !s.available
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => void waehlen(s)}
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
