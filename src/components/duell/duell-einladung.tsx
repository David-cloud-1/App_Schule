'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Ban, Hourglass, Loader2, Lock, Swords, UserX } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { acceptDuelInvite, loadDuelInvite } from '@/lib/duell-api'
import type { DuelInvite } from '@/lib/duell'
import { currencyWord } from '@/lib/stat-format'
import { DuellKopf, FachPille } from './duell-kopf'
import { EinsatzBanner } from './einsatz-wahl'
import { Restzeit } from './restzeit'

const primaryBtn =
  'min-h-14 w-full rounded-2xl bg-[#58CC02] text-base font-bold text-white shadow-lg transition-all duration-200 hover:bg-[#4CAD02] active:scale-95'
const outlineBtn =
  'min-h-11 w-full rounded-2xl border-[#4B5563] bg-transparent font-semibold text-[#F9FAFB] transition-all duration-200 hover:bg-[#374151] hover:text-[#F9FAFB] active:scale-95'

/** Freundliche Meldung statt Fehlerseite: Icon, Überschrift, Satz, Knöpfe */
function Meldung({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode
  title: string
  text: string
  children?: React.ReactNode
}) {
  return (
    <section className="flex flex-col items-center gap-4 pt-10 text-center">
      <div aria-hidden="true">{icon}</div>
      <h2 className="text-2xl font-bold tracking-tight text-[#F9FAFB]">{title}</h2>
      <p className="text-sm leading-relaxed text-[#9CA3AF]">{text}</p>
      <div className="flex w-full flex-col gap-2 pt-2">{children}</div>
    </section>
  )
}

interface DuellEinladungProps {
  code: string
  /** false = Lehrkraft in der Schüleransicht: ansehen, aber nicht annehmen */
  istAzubi: boolean
  currencyName?: string
}

/**
 * /duell/einladung/[code] (PROJ-159): was hinter dem Link steckt – annehmen
 * oder eine freundliche Meldung (verbraucht, anderer Bereich, eigenes Duell).
 * Ohne Konto leitet der Rahmen zur Anmeldung und danach hierher zurück.
 */
export function DuellEinladung({ code, istAzubi, currencyName }: DuellEinladungProps) {
  const muenzen = currencyWord(currencyName)
  const router = useRouter()
  const [invite, setInvite] = useState<DuelInvite | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [accepting, setAccepting] = useState(false)
  const [acceptError, setAcceptError] = useState<{ status: number; message: string } | null>(null)
  const acceptingRef = useRef(false)

  const laden = useCallback(async () => {
    setLoadError(null)
    const res = await loadDuelInvite(code)
    if (res.ok) setInvite(res.data)
    else setLoadError(res.message)
  }, [code])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmal beim Öffnen laden
    void laden()
  }, [laden])

  async function annehmen() {
    // Doppeltippen nimmt genau einmal an
    if (acceptingRef.current) return
    acceptingRef.current = true
    setAccepting(true)
    setAcceptError(null)
    const res = await acceptDuelInvite(code)
    if (!res.ok) {
      acceptingRef.current = false
      setAccepting(false)
      setAcceptError({ status: res.status, message: res.message })
      // Hat jemand anderes schneller angenommen, zeigt die Seite jetzt den neuen Stand
      if (res.status === 409 || res.status === 410 || res.status === 403) void laden()
      return
    }
    router.push(`/duell/${encodeURIComponent(res.data.duel_id)}`)
  }

  const stake = invite?.stake ?? 0
  // Grund vom Server (zu wenige Münzen, Grenze festgehaltener Münzen)
  const sperrgrund = stake > 0 ? invite?.accept_blocked_reason ?? null : null

  return (
    <div className="min-h-screen bg-[#111827]">
      <DuellKopf title="Duell-Einladung" backHref="/duell" backLabel="Zu den Duellen" />
      <main className="mx-auto max-w-md px-4 pb-8">
        {!invite && !loadError && (
          <div className="flex justify-center pt-20" role="status">
            <Loader2 className="size-8 animate-spin text-[#58CC02]" aria-label="Einladung wird geladen" />
          </div>
        )}

        {loadError && (
          <Alert role="alert" className="mt-6 rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
            <AlertDescription className="flex flex-col gap-3 text-[#F9FAFB]">
              <span>{loadError}</span>
              <Button type="button" variant="outline" onClick={() => void laden()} className={outlineBtn}>
                Erneut versuchen
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {invite?.state === 'available' && (
          <section className="space-y-5 pt-8">
            <div className="space-y-3 rounded-2xl border border-[#4B5563] bg-[#1F2937] p-5 text-center shadow-lg">
              <Swords className="mx-auto size-10 text-[#58CC02]" aria-hidden="true" />
              <h2 className="text-2xl font-bold tracking-tight text-[#F9FAFB]">
                {invite.challenger_name ? `${invite.challenger_name} fordert dich heraus` : 'Du wurdest herausgefordert'}
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <FachPille code={invite.subject?.code ?? null} name={invite.subject?.name} />
                {invite.subject && <span className="text-sm text-[#9CA3AF]">{invite.subject.name}</span>}
              </div>
              <p className="text-sm leading-relaxed text-[#9CA3AF]">
                5 Fragen, 20 Sekunden je Frage. Du hast 24 Stunden Zeit, die Punkte siehst du erst nach deiner Runde.
              </p>
              <Restzeit deadlineAt={invite.deadline_at} />
            </div>

            {stake > 0 && <EinsatzBanner stake={stake} currencyWord={muenzen} />}
            {sperrgrund && (
              <Alert role="status" className="rounded-2xl border-[#FF9600]/50 bg-[#FF9600]/10 text-[#F9FAFB]">
                <AlertDescription className="text-[#F9FAFB]">
                  {sperrgrund}
                </AlertDescription>
              </Alert>
            )}

            {acceptError && (
              <Alert role="alert" className="rounded-2xl border-[#FF4B4B]/50 bg-[#FF4B4B]/10 text-[#F9FAFB]">
                <AlertDescription className="text-[#F9FAFB]">{acceptError.message}</AlertDescription>
              </Alert>
            )}

            {istAzubi ? (
              <Button type="button" onClick={() => void annehmen()} disabled={accepting || !!sperrgrund} className={primaryBtn}>
                {accepting && <Loader2 className="size-5 animate-spin" aria-hidden="true" />}
                {stake > 0 ? 'Annehmen und spielen' : 'Duell annehmen'}
              </Button>
            ) : (
              <Alert className="rounded-2xl border-[#1CB0F6]/40 bg-[#1CB0F6]/10 text-[#F9FAFB]">
                <AlertDescription className="text-[#F9FAFB]">
                  Du siehst die Seite wie die Azubis. Annehmen können nur Azubis.
                </AlertDescription>
              </Alert>
            )}
          </section>
        )}

        {invite?.state === 'mine' && (
          <Meldung
            icon={<Swords className="size-14 text-[#58CC02]" />}
            title="Du bist schon dabei"
            text="Diese Einladung hast du schon angenommen."
          >
            <Button asChild className={primaryBtn}>
              <Link href={`/duell/${encodeURIComponent(invite.duel_id ?? '')}`}>Zum Duell</Link>
            </Button>
          </Meldung>
        )}

        {invite?.state === 'own' && (
          <Meldung
            icon={<Ban className="size-14 text-[#9CA3AF]" />}
            title="Das ist dein eigenes Duell"
            text="Schick den Link an jemand anderen, damit die Person gegen dich spielt."
          >
            <Button asChild className={primaryBtn}>
              <Link href={`/duell/${encodeURIComponent(invite.duel_id ?? '')}`}>Zu meinem Duell</Link>
            </Button>
          </Meldung>
        )}

        {invite?.state === 'taken' && (
          <Meldung
            icon={<UserX className="size-14 text-[#FF9600]" />}
            title="Dieses Duell hat schon einen Gegner"
            text="Der Link gilt nur für die erste Person, die ihn annimmt. Du kannst aber selbst jemanden herausfordern."
          >
            {istAzubi && (
              <Button asChild className={primaryBtn}>
                <Link href="/duell/neu">Selbst herausfordern</Link>
              </Button>
            )}
            <Button asChild variant="outline" className={outlineBtn}>
              <Link href="/duell">Zu den Duellen</Link>
            </Button>
          </Meldung>
        )}

        {invite?.state === 'expired' && (
          <Meldung
            icon={<Hourglass className="size-14 text-[#FF9600]" />}
            title="Diese Einladung ist abgelaufen"
            text="Niemand hat sie in 24 Stunden angenommen. Du kannst selbst ein Duell starten."
          >
            {istAzubi && (
              <Button asChild className={primaryBtn}>
                <Link href="/duell/neu">Selbst herausfordern</Link>
              </Button>
            )}
            <Button asChild variant="outline" className={outlineBtn}>
              <Link href="/duell">Zu den Duellen</Link>
            </Button>
          </Meldung>
        )}

        {invite?.state === 'other_department' && (
          <Meldung
            icon={<Lock className="size-14 text-[#FF9600]" />}
            title="Dieses Duell ist für einen anderen Bereich"
            text={`Dieses Duell ist für Azubis aus ${invite.department_name ?? 'einem anderen Bereich'}. Fordere jemanden aus deinem Bereich heraus.`}
          >
            {istAzubi && (
              <Button asChild className={primaryBtn}>
                <Link href="/duell/neu">Selbst herausfordern</Link>
              </Button>
            )}
            <Button asChild variant="outline" className={outlineBtn}>
              <Link href="/duell">Zu den Duellen</Link>
            </Button>
          </Meldung>
        )}

        {invite?.state === 'not_found' && (
          <Meldung
            icon={<Ban className="size-14 text-[#9CA3AF]" />}
            title="Diese Einladung finde ich nicht"
            text="Der Link ist vielleicht unvollständig kopiert oder das Duell gibt es nicht mehr."
          >
            <Button asChild variant="outline" className={outlineBtn}>
              <Link href="/duell">Zu den Duellen</Link>
            </Button>
          </Meldung>
        )}
      </main>
    </div>
  )
}
