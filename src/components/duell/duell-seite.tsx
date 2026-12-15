'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { Loader2, XCircle } from 'lucide-react'
import { BadgeUnlockModal } from '@/components/badge-unlock-modal'
import { Button } from '@/components/ui/button'
import type { BadgeDisplay } from '@/lib/badges'
import { loadDuel } from '@/lib/duell-api'
import type { DuelFinishResponse, DuelView } from '@/lib/duell'
import { DuelErgebnis, DuelWartet } from './duell-ergebnis'
import { DuelSpiel } from './duell-spiel'
import { DuellKopf } from './duell-kopf'

interface DuelSeiteProps {
  id: string
  /** false = Lehrkraft in der Schüleransicht: ansehen, aber nicht spielen */
  istAzubi: boolean
  currencyName?: string
}

/**
 * /duell/[id] (PROJ-159): eine Seite, drei Zustände – vor und während des
 * Spielens, Warten auf den Gegner, Ergebnis. Was jemand sehen darf, entscheidet
 * der Server; diese Seite zeigt nur, was er liefert.
 */
export function DuelSeite({ id, istAzubi, currencyName }: DuelSeiteProps) {
  const router = useRouter()
  const [view, setView] = useState<DuelView | null>(null)
  const [error, setError] = useState<{ status: number; message: string } | null>(null)
  const [badges, setBadges] = useState<BadgeDisplay[]>([])
  const [geradeGespielt, setGeradeGespielt] = useState(false)

  const laden = useCallback(async () => {
    setError(null)
    const res = await loadDuel(id)
    if (res.ok) setView(res.data)
    else setError({ status: res.status, message: res.message })
  }, [id])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- einmal beim Öffnen laden
    void laden()
  }, [laden])

  // Beim Zurückkehren in die App nachsehen, ob der Gegner inzwischen gespielt hat
  useEffect(() => {
    if (!view || view.status !== 'open' || view.can_play || view.stake?.needs_accept) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void laden()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [view, laden])

  const onFinished = useCallback((result: DuelFinishResponse) => {
    setView(result.view)
    setBadges(result.new_badge_details)
    setGeradeGespielt(true)
  }, [])

  if (error) {
    return (
      <div className="min-h-screen bg-[#111827]">
        <DuellKopf title="Duell" backHref="/duell" backLabel="Zurück zu den Duellen" />
        <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 pt-16 text-center" role="alert">
          <XCircle size={56} className="text-[#FF4B4B]" aria-hidden="true" />
          <h2 className="text-xl font-bold text-[#F9FAFB]">{error.status === 404 ? 'Dieses Duell gibt es nicht' : 'Das Duell lädt nicht'}</h2>
          <p className="text-sm text-[#9CA3AF]">
            {error.status === 404 ? 'Vielleicht ist es abgelaufen oder gehört jemand anderem.' : error.message}
          </p>
          {error.status !== 404 && (
            <Button
              type="button"
              onClick={() => void laden()}
              className="min-h-11 w-full rounded-2xl bg-[#58CC02] font-bold text-white hover:bg-[#4CAD02]"
            >
              Erneut versuchen
            </Button>
          )}
          <Button
            asChild
            variant="outline"
            className="min-h-11 w-full rounded-2xl border-[#4B5563] bg-transparent text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
          >
            <Link href="/duell">Zu den Duellen</Link>
          </Button>
        </main>
      </div>
    )
  }

  if (!view) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#111827]">
        <Loader2 className="size-8 animate-spin text-[#58CC02]" aria-label="Duell wird geladen" />
      </div>
    )
  }

  // PROJ-161: Wer erst annehmen muss, sieht den Startbildschirm mit „Annehmen und spielen“
  const spielen = (view.can_play || !!view.stake?.needs_accept) && view.me.phase !== 'finished' && istAzubi
  const beendet = view.status === 'finished'

  return (
    <>
      {spielen ? (
        <DuelSpiel view={view} onFinished={onFinished} onDeclined={() => router.push('/duell')} currencyName={currencyName} />
      ) : beendet ? (
        <DuelErgebnis view={view} geradeGespielt={geradeGespielt} currencyName={currencyName} darfHerausfordern={istAzubi} />
      ) : view.me.phase === 'finished' ? (
        <DuelWartet view={view} currencyName={currencyName} />
      ) : (
        <Verpasst view={view} istAzubi={istAzubi} />
      )}
      {badges.length > 0 && (
        <BadgeUnlockModal open badge={badges[0]} onClose={() => setBadges((b) => b.slice(1))} />
      )}
    </>
  )
}

/** Das Duell läuft noch, aber diese Person kann nicht (mehr) spielen. */
function Verpasst({ view, istAzubi }: { view: DuelView; istAzubi: boolean }) {
  return (
    <div className="min-h-screen bg-[#111827]">
      <DuellKopf title="Duell" backHref="/duell" backLabel="Zurück zu den Duellen" />
      <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 pt-16 text-center">
        <h2 className="text-xl font-bold text-[#F9FAFB]">
          {istAzubi ? 'Du kannst dieses Duell nicht mehr spielen' : 'Zuschauen geht, spielen nicht'}
        </h2>
        <p className="text-sm text-[#9CA3AF]">
          {istAzubi
            ? `Die Zeit ist vorbei. ${view.other.name ?? 'Dein Gegner'} gewinnt kampflos, sobald das Duell abgerechnet ist.`
            : 'Du siehst die Seite wie die Azubis. Spielen können nur Azubis.'}
        </p>
        <Button
          asChild
          variant="outline"
          className="min-h-11 w-full rounded-2xl border-[#4B5563] bg-transparent text-[#F9FAFB] hover:bg-[#374151] hover:text-[#F9FAFB]"
        >
          <Link href="/duell">Zu den Duellen</Link>
        </Button>
      </main>
    </div>
  )
}
