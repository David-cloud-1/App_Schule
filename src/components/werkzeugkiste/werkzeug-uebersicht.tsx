'use client'

import Link from 'next/link'
import { PencilRuler } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
  neuerAblaufHref,
  WERKZEUG_GRUPPEN,
  werkzeugeDerGruppe,
  type Werkzeug,
  type WerkzeugGruppe,
} from '@/lib/werkzeugkiste'
import { useHinweis } from '@/components/admin/use-hinweis'
import { KiWegKarte } from '@/components/werkzeugkiste/ki-weg-karte'

/** Ausgeschriebene Klassen je Gruppenfarbe — Tailwind findet nur vollständige Namen */
const KACHEL_FARBE: Record<WerkzeugGruppe['farbe'], string> = {
  green: 'bg-ws-green/15 text-ws-green',
  blue: 'bg-ws-blue/15 text-ws-blue',
  orange: 'bg-ws-orange/15 text-ws-orange',
  gold: 'bg-ws-gold/15 text-ws-gold',
}

/**
 * Reiter „Werkzeuge“ (PROJ-51, PROJ-142): die Erklärung zum KI-Weg, darunter die
 * fertigen Werkzeuge in Gruppen. Ein Klick startet den Ablauf mit diesem Werkzeug.
 */
export function WerkzeugUebersicht({ onEigeneSeite }: { onEigeneSeite?: () => void }) {
  const kiWeg = useHinweis('werkzeugkiste-ki-weg')
  const gruppen = WERKZEUG_GRUPPEN.filter((g) => werkzeugeDerGruppe(g.id).length > 0)

  function blendeAus() {
    kiWeg.blendeAus()
    // Der Knopf verschwindet mit der Karte, der Fokus geht zur ersten Gruppe
    document.getElementById(`gruppe-${gruppen[0].id}`)?.focus()
  }

  return (
    <div className="space-y-8">
      {kiWeg.ausgeblendet === false && <KiWegKarte onAusblenden={blendeAus} />}
      <p className="text-ws-text">Wähle, was du machen willst. Danach lädst du dein Skript hoch.</p>
      {gruppen.map((gruppe) => (
        <section key={gruppe.id} aria-labelledby={`gruppe-${gruppe.id}`} className="space-y-3">
          <h2
            id={`gruppe-${gruppe.id}`}
            tabIndex={-1}
            className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ws-green text-xs font-semibold uppercase tracking-wider text-ws-faint"
          >
            {gruppe.label}
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {werkzeugeDerGruppe(gruppe.id).map((werkzeug) => (
              <li key={werkzeug.id}>
                <WerkzeugKarte werkzeug={werkzeug} farbe={KACHEL_FARBE[gruppe.farbe]} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {onEigeneSeite && (
        <section aria-labelledby="gruppe-selbst-bauen" className="space-y-3">
          <h2 id="gruppe-selbst-bauen" className="text-xs font-semibold uppercase tracking-wider text-ws-faint">
            Selbst bauen
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            <li>
              {/* PROJ-94: kein Werkzeug mit Ablauf, sondern ein Dialog zum Anlegen */}
              <button
                type="button"
                onClick={onEigeneSeite}
                className="flex min-h-11 w-full items-start gap-3 rounded-2xl border border-ws-line bg-ws-surface p-4 text-left transition-colors duration-200 hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-ws-raised text-ws-text">
                  <PencilRuler className="size-5" aria-hidden />
                </span>
                <span className="grid min-w-0 gap-0.5">
                  <span className="font-semibold text-ws-text">Eigene Seite bauen</span>
                  <span className="text-sm text-ws-muted">Ohne Skript und ohne KI: Baue eine Interaktive Seite selbst aus Blöcken.</span>
                </span>
              </button>
            </li>
          </ul>
        </section>
      )}
    </div>
  )
}

function WerkzeugKarte({ werkzeug, farbe }: { werkzeug: Werkzeug; farbe: string }) {
  const Icon = werkzeug.icon
  return (
    <Link
      href={neuerAblaufHref(werkzeug.id)}
      className="flex min-h-11 w-full items-start gap-3 rounded-2xl border border-ws-line bg-ws-surface p-4 text-left transition-colors duration-200 hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
    >
      <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', farbe)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="grid min-w-0 gap-0.5">
        <span className="font-semibold text-ws-text">{werkzeug.name}</span>
        <span className="text-sm text-ws-muted">{werkzeug.beschreibung}</span>
      </span>
    </Link>
  )
}
