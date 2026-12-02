'use client'

import { ClipboardCopy, ClipboardPaste, MessageSquare, X } from 'lucide-react'
import { Button } from '@/components/ui/button'

const SCHRITTE = [
  { icon: ClipboardCopy, titel: 'Auftrag kopieren', satz: 'Die App schreibt den Auftrag für die KI.' },
  { icon: MessageSquare, titel: 'In deine KI einfügen', satz: 'Füge ihn dort ein und schicke ihn ab.' },
  { icon: ClipboardPaste, titel: 'Antwort zurück in die App', satz: 'Daraus baut die App dein Material.' },
]

/** PROJ-142: erklärt den KI-Weg. Neutrale Karte, nie ein Fenster, je Konto ausblendbar. */
export function KiWegKarte({ onAusblenden }: { onAusblenden: () => void }) {
  return (
    <section aria-labelledby="wk-ki-weg" className="space-y-4 rounded-2xl border border-ws-line bg-ws-surface p-4 print:hidden">
      <div className="flex items-start justify-between gap-2">
        <h2 id="wk-ki-weg" className="pt-2 text-base font-semibold text-ws-text">
          So funktioniert die Werkzeugkiste
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onAusblenden}
          aria-label="Ausblenden"
          title="Ausblenden"
          className="size-11 shrink-0 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green"
        >
          <X className="size-5" aria-hidden />
        </Button>
      </div>
      <ol className="grid gap-4 sm:grid-cols-3">
        {SCHRITTE.map(({ icon: Icon, titel, satz }, i) => (
          <li key={titel} className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ws-raised text-ws-text">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="grid min-w-0 gap-0.5">
              <span className="font-semibold text-ws-text">
                {i + 1}. {titel}
              </span>
              <span className="text-sm text-ws-muted">{satz}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-sm text-ws-muted">Das ist kostenlos und geht mit jeder gängigen KI, zum Beispiel ChatGPT, Copilot oder Claude.</p>
    </section>
  )
}
