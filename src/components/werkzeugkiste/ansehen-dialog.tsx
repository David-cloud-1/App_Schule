'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { ladeAnsehen, WerkzeugFehler } from '@/lib/werkzeugkiste-api'

/** Interaktive Seite: Skripte ja, aber ohne eigene Herkunft (nie `allow-same-origin`) */
export const SANDBOX_SEITE = 'allow-scripts allow-modals allow-popups allow-popups-to-escape-sandbox'

/**
 * „Ansehen“ im Regal (PROJ-143): großes Fenster, am Handy Vollbild. Geladen
 * wird beim Öffnen, abgeschottet gezeigt und nichts gespeichert. Für ein
 * anderes Material neu einhängen.
 */
export function AnsehenDialog({
  freigabeId,
  titel,
  von,
  notiz,
  interaktiv,
  aktionen,
  schliessen,
}: {
  freigabeId: string
  titel: string
  von: string
  /** PROJ-149: Notiz zum Material (steht nicht mehr in der Liste) */
  notiz?: string | null
  interaktiv: boolean
  /** Aktionen der Karte (Umriss-Knöpfe) */
  aktionen?: React.ReactNode
  schliessen: () => void
}) {
  const [html, setHtml] = useState<string | null>(null)
  const [fehler, setFehler] = useState<{ text: string; nochmal: boolean } | null>(null)

  // Ohne DialogTrigger gibt Radix den Fokus nicht zurück: Auslöser beim Einhängen merken
  const [ausloeser] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)))

  const lade = useCallback(() => {
    setFehler(null)
    ladeAnsehen(freigabeId).then(setHtml, (e) => {
      const status = e instanceof WerkzeugFehler ? e.status : 0
      setFehler({
        text: e instanceof WerkzeugFehler ? e.message : 'Das hat gerade nicht geklappt.',
        // 404 und 422 ändern sich durch Wiederholen nicht
        nochmal: status !== 404 && status !== 422,
      })
    })
  }, [freigabeId])

  useEffect(() => {
    lade()
  }, [lade])

  return (
    <Dialog open onOpenChange={(offen) => !offen && schliessen()}>
      <DialogContent
        onCloseAutoFocus={(e) => {
          e.preventDefault()
          ausloeser?.focus()
        }}
        className="flex h-dvh max-h-dvh w-full max-w-none flex-col gap-3 rounded-none border-ws-line bg-ws-surface p-4 text-ws-text sm:h-[92dvh] sm:max-w-[min(96vw,80rem)] sm:rounded-2xl sm:p-6">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="line-clamp-2 break-words" title={titel}>
            {titel}
          </DialogTitle>
          <DialogDescription className="text-ws-muted">{von}</DialogDescription>
          {notiz && <p className="line-clamp-3 max-w-prose break-words text-sm leading-relaxed text-ws-text">{notiz}</p>}
        </DialogHeader>
        {html !== null ? (
          <iframe
            srcDoc={html}
            sandbox={interaktiv ? SANDBOX_SEITE : ''}
            title={`Ansicht: ${titel}`}
            className="min-h-0 w-full flex-1 rounded-xl border border-ws-line bg-white"
          />
        ) : fehler ? (
          <div role="alert" className="flex-1 space-y-3 text-sm">
            <p>{fehler.text}</p>
            {fehler.nochmal && (
              <Button variant="outline" onClick={lade} className={`${NEBENAKTION} px-5`}>
                Erneut versuchen
              </Button>
            )}
          </div>
        ) : (
          <p role="status" className="flex flex-1 items-start gap-2 text-sm text-ws-muted">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Wird geladen …
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          {aktionen}
          <Button variant="outline" onClick={schliessen} className={`${NEBENAKTION} px-5`}>
            Schließen
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
