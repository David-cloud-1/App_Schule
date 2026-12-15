'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { Info, Loader2, Swords } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { loadDuelOverview } from '@/lib/duell-api'
import type { DuelOverview, DuelRecentOpponent } from '@/lib/duell'
import { bilanzLeer, bilanzText, paarBilanzText, paarBilanzVorlesen } from '@/lib/duell-text'
import { DuellKarte } from './duell-karte'
import { DuellKopf } from './duell-kopf'
import { GegnerSuchen } from './gegner-suchen'
import { OffeneHerausforderungen } from './offene-herausforderungen'

const primaryBtn =
  'min-h-14 w-full rounded-2xl bg-[#58CC02] text-base font-bold text-white shadow-lg transition-all duration-200 hover:bg-[#4CAD02] active:scale-95'

/**
 * Duell-Übersicht /duell (PROJ-159): Neues Duell, wartet auf dich, neue
 * Ergebnisse, wartet auf Gegner, zuletzt gespielt und Bilanz.
 * Lehrkräfte in der Schüleransicht (`darfHerausfordern` = false) sehen alles,
 * können aber nicht herausfordern.
 */
export function DuellUebersicht({ darfHerausfordern, currencyName }: { darfHerausfordern: boolean; currencyName?: string }) {
  const [data, setData] = useState<DuelOverview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const laden = useCallback(async () => {
    setLoading(true)
    setError(null)
    const res = await loadDuelOverview()
    if (res.ok) setData(res.data)
    else setError(res.message)
    setLoading(false)
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmal beim Öffnen laden
    void laden()
  }, [laden])

  const leer =
    data !== null &&
    data.waiting_for_me.length === 0 &&
    data.waiting_for_other.length === 0 &&
    data.new_results.length === 0 &&
    data.recent.length === 0

  return (
    <div className="min-h-screen bg-[#111827]">
      <DuellKopf title="Duelle" />
      <main className="mx-auto max-w-md space-y-6 px-4 pb-6 pt-4">
        {/* Bilanz */}
        <section aria-label="Deine Bilanz">
          {data ? (
            <p className="text-sm font-semibold text-[#9CA3AF]" data-testid="duell-bilanz">
              {bilanzLeer(data.record) ? 'Noch kein Duell gespielt' : bilanzText(data.record)}
            </p>
          ) : (
            <Skeleton className="h-5 w-64 rounded-full bg-[#374151]" />
          )}
        </section>

        {/* Hauptaktion */}
        {darfHerausfordern ? (
          <Button asChild className={primaryBtn}>
            <Link href="/duell/neu">
              <Swords className="size-5" aria-hidden="true" />
              Neues Duell
            </Link>
          </Button>
        ) : (
          <Alert className="rounded-2xl border-[#1CB0F6]/40 bg-[#1CB0F6]/10 text-[#F9FAFB]">
            <Info className="size-5 text-[#1CB0F6]" />
            <AlertDescription className="text-[#F9FAFB]">
              Du siehst die Seite wie die Azubis. Herausfordern und spielen können nur Azubis.
            </AlertDescription>
          </Alert>
        )}

        {loading && (
          <div className="space-y-3" aria-label="Duelle werden geladen" role="status">
            <Skeleton className="h-28 w-full rounded-2xl bg-[#1F2937]" />
            <Skeleton className="h-28 w-full rounded-2xl bg-[#1F2937]" />
          </div>
        )}

        {error && (
          <Alert role="alert" className="rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
            <AlertDescription className="flex flex-col gap-3 text-[#F9FAFB]">
              <span>{error}</span>
              <Button
                type="button"
                onClick={() => void laden()}
                variant="outline"
                className="min-h-11 rounded-2xl border-[#4B5563] bg-transparent text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
              >
                {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                Erneut versuchen
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {data && (
          <>
            {data.waiting_for_me.length > 0 && (
              <Abschnitt titel="Wartet auf dich" id="duell-wartet-auf-dich">
                {data.waiting_for_me.map((c) => (
                  <DuellKarte key={c.id} card={c} art="wartet-auf-dich" darfSpielen={darfHerausfordern} currencyName={currencyName} />
                ))}
              </Abschnitt>
            )}

            {data.new_results.length > 0 && (
              <Abschnitt titel="Neue Ergebnisse" id="duell-neue-ergebnisse">
                {data.new_results.map((c) => (
                  <DuellKarte key={c.id} card={c} art="ergebnis" darfSpielen={darfHerausfordern} currencyName={currencyName} />
                ))}
              </Abschnitt>
            )}

            <OffeneHerausforderungen darfAnnehmen={darfHerausfordern} currencyName={currencyName} />

            {data.waiting_for_other.length > 0 && (
              <Abschnitt titel="Wartet auf Gegner" id="duell-wartet-auf-gegner">
                {data.waiting_for_other.map((c) => (
                  <DuellKarte key={c.id} card={c} art="wartet-auf-gegner" darfSpielen={darfHerausfordern} currencyName={currencyName} />
                ))}
              </Abschnitt>
            )}

            {data.recent.length > 0 && (
              <Abschnitt titel="Zuletzt gespielt" id="duell-zuletzt-gespielt">
                {data.recent.map((r) => (
                  <ZuletztZeile key={r.user_id} person={r} darfHerausfordern={darfHerausfordern} />
                ))}
              </Abschnitt>
            )}

            {leer && (
              <p className="rounded-2xl border border-dashed border-[#4B5563] p-4 text-center text-sm text-[#9CA3AF]" data-testid="duell-leer">
                Hier landen deine Duelle. Fordere jemanden heraus.
              </p>
            )}

            {darfHerausfordern && <GegnerSuchen />}
          </>
        )}
      </main>
    </div>
  )
}

function Abschnitt({ titel, id, children }: { titel: string; id: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="text-base font-bold text-[#F9FAFB]">
        {titel}
      </h2>
      <ul className="space-y-3">{children}</ul>
    </section>
  )
}

function ZuletztZeile({ person, darfHerausfordern }: { person: DuelRecentOpponent; darfHerausfordern: boolean }) {
  const bilanz = { wins: person.wins, losses: person.losses, draws: person.draws }
  const laeuftSchon = person.open_duel_id !== null
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#F9FAFB]">{person.name}</p>
        <p className="text-xs text-[#9CA3AF]">
          <span aria-hidden="true">Bilanz {paarBilanzText(bilanz)}</span>
          <span className="sr-only">Bilanz: {paarBilanzVorlesen(bilanz)}</span>
        </p>
      </div>
      {darfHerausfordern &&
        (laeuftSchon ? (
          <Button
            asChild
            variant="outline"
            className="min-h-11 shrink-0 rounded-2xl border-[#4B5563] bg-transparent text-[#9CA3AF] hover:bg-[#374151] hover:text-[#F9FAFB]"
          >
            <Link href={`/duell/${encodeURIComponent(person.open_duel_id as string)}`}>Wartet auf {person.name}</Link>
          </Button>
        ) : !person.accepts_challenges ? (
          <p className="max-w-[45%] shrink-0 text-right text-xs text-[#9CA3AF]">Nimmt gerade keine Duelle an</p>
        ) : (
          <Button asChild className="min-h-11 shrink-0 rounded-2xl bg-[#58CC02] font-bold text-white hover:bg-[#4CAD02]">
            <Link href={`/duell/neu?gegner=${encodeURIComponent(person.user_id)}`} aria-label={`${person.name} herausfordern`}>
              Herausfordern
            </Link>
          </Button>
        ))}
    </li>
  )
}
