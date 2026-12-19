'use client'

import { useEffect, useRef, useState } from 'react'
import { CircleAlert, Download, Loader2, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { HAUPTAKTION, NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { ladeLoesungen, WerkzeugFehler } from '@/lib/werkzeugkiste-api'
import { hinweisText, type Loesungsblatt } from '@/lib/werkzeugkiste-loesungen'

const FEHLER_ALLGEMEIN = 'Die Lösungen konnten nicht geladen werden.'

/** Speichert genau das angezeigte Blatt als Datei, ohne zweiten Abruf */
function speichereBlatt(blatt: Loesungsblatt) {
  const url = URL.createObjectURL(new Blob([blatt.html], { type: 'text/html;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = blatt.dateiname
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Erst später freigeben: Manche Browser lesen die Datei erst nach dem Klick
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/**
 * „Lösungen ansehen“ (PROJ-136): reine Leseansicht aus „Meine Materialien“ und dem Regal.
 * Großer Dialog, auf dem Handy Vollbild. Das Blatt ist zugleich Ansicht, Druckvorlage und
 * Lösungsdatei. Die Hinweise stehen nur hier im Fenster, nie im Blatt.
 * Eingehängt wird nur, solange das Fenster offen ist – so ist der Stand immer frisch.
 */
export function LoesungenDialog({
  quelle,
  titel,
  eigenes,
  schliessen,
}: {
  quelle: { art: 'eigen' | 'regal'; id: string }
  titel: string
  eigenes: boolean
  schliessen: () => void
}) {
  const [blatt, setBlatt] = useState<Loesungsblatt | null>(null)
  const [fehler, setFehler] = useState<{ text: string; hinweis?: string } | null>(null)
  const [versuch, setVersuch] = useState(0)
  /** Der Rahmen hat das Blatt fertig geladen – erst dann lässt es sich drucken */
  const [bereit, setBereit] = useState(false)
  const rahmen = useRef<HTMLIFrameElement>(null)
  const { art, id } = quelle

  useEffect(() => {
    let aktiv = true
    ladeLoesungen({ art, id })
      .then((b) => aktiv && setBlatt(b))
      .catch((e) => {
        if (!aktiv) return
        setFehler(e instanceof WerkzeugFehler ? { text: e.message, hinweis: e.hinweis } : { text: FEHLER_ALLGEMEIN })
      })
    return () => {
      aktiv = false
    }
  }, [art, id, versuch])

  function drucken() {
    const fenster = rahmen.current?.contentWindow
    if (!fenster) return
    fenster.focus()
    fenster.print()
  }

  return (
    <Dialog open onOpenChange={(offen) => !offen && schliessen()}>
      <DialogContent className="flex h-svh max-h-svh w-full max-w-none flex-col gap-3 rounded-none border-ws-line bg-ws-surface p-4 text-ws-text sm:h-[90svh] sm:max-w-5xl sm:rounded-2xl sm:p-6">
        <DialogHeader className="pr-8">
          <DialogTitle className="line-clamp-2 break-words leading-snug" title={titel}>
            Lösungen: {titel}
          </DialogTitle>
          <DialogDescription className="text-ws-muted">Alle Aufgaben mit Lösung, nur zum Lesen.</DialogDescription>
        </DialogHeader>

        {blatt ? (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button className={`${HAUPTAKTION} min-h-11 sm:w-auto`} onClick={() => speichereBlatt(blatt)}>
                <Download className="mr-2 size-4" aria-hidden />
                Lösungsdatei herunterladen
              </Button>
              <Button variant="outline" className={`${NEBENAKTION} px-5`} onClick={drucken} disabled={!bereit}>
                <Printer className="mr-2 size-4" aria-hidden />
                Lösungen drucken
              </Button>
            </div>

            {blatt.hinweise.length > 0 && (
              <ul
                role="status"
                aria-label="Hinweise"
                className="max-h-32 shrink-0 space-y-1 overflow-y-auto rounded-xl border border-ws-orange/30 bg-ws-orange/10 p-3 text-sm"
              >
                {blatt.hinweise.map((h) => (
                  <li key={h} className="flex items-start gap-2 leading-relaxed">
                    <CircleAlert className="mt-0.5 size-4 shrink-0 text-ws-orange" aria-hidden />
                    {hinweisText(h, eigenes, blatt.unfertig)}
                  </li>
                ))}
              </ul>
            )}

            {/* Abgeschottet und ohne Skript-Recht. `allow-same-origin` und `allow-modals` braucht nur „Drucken“. */}
            <iframe
              ref={rahmen}
              srcDoc={blatt.html}
              sandbox="allow-same-origin allow-modals"
              title={`Lösungsblatt: ${titel}`}
              onLoad={() => setBereit(true)}
              className="min-h-0 w-full flex-1 rounded-xl border border-ws-line bg-white"
            />
          </>
        ) : fehler ? (
          <div role="alert" className="space-y-3 text-sm">
            <p className="text-ws-red">{fehler.text}</p>
            {fehler.hinweis && <p className="text-ws-muted">{fehler.hinweis}</p>}
            <Button
              variant="outline"
              onClick={() => {
                setFehler(null)
                setVersuch((n) => n + 1)
              }}
              className={`${NEBENAKTION} px-5`}
            >
              Erneut versuchen
            </Button>
          </div>
        ) : (
          <p role="status" className="flex items-center gap-2 text-sm text-ws-muted">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Lösungen werden zusammengestellt …
          </p>
        )}
      </DialogContent>
    </Dialog>
  )
}
