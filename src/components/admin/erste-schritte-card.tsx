'use client'

import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAdminRole } from '@/components/admin/admin-role-provider'
import { fokusAufHilfeKnopf } from '@/components/admin/hilfe/hilfe-knopf'
import { useErsteSchritte } from '@/components/admin/use-erste-schritte'
import { fortschritt, schrittZeilen, type SchrittZeile } from '@/lib/erste-schritte'
import { cn } from '@/lib/utils'

const umriss =
  'min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green'

/**
 * PROJ-140: Karte „Erste Schritte“. Sie hakt sich selbst ab; alle Knöpfe sind
 * Umriss, die grüne Aktion des Starts bleibt „Neuer Leistungsnachweis“. Der
 * Super-Admin sieht sie nie.
 */
export function ErsteSchritteCard() {
  const { isSuperAdmin } = useAdminRole()
  const { stand, blendeAus } = useErsteSchritte(!isSuperAdmin)
  if (isSuperAdmin || !stand || stand.ausgeblendet) return null

  const { erledigt, gesamt, fertig } = fortschritt(stand)

  // Der Knopf verschwindet mit der Karte. Der Fokus geht dorthin, wo man sie zurückholt
  const schliesse = (mitRueckgaengig: boolean) => {
    fokusAufHilfeKnopf()
    void blendeAus(mitRueckgaengig)
  }

  return (
    <section aria-labelledby="home-erste-schritte" className="space-y-3 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 id="home-erste-schritte" className="text-base font-semibold text-ws-text">
          Erste Schritte
        </h2>
        {!fertig && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => schliesse(true)}
            className="min-h-11 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text focus-visible:ring-ws-green"
          >
            Ausblenden
          </Button>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-ws-line bg-ws-surface">
        {fertig ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ws-line px-4 py-4">
            <p className="text-sm text-ws-text">
              <span className="font-semibold">Geschafft!</span> Du hast alle {gesamt} Schritte erledigt.
            </p>
            <Button type="button" variant="outline" onClick={() => schliesse(false)} className={umriss}>
              Schließen
            </Button>
          </div>
        ) : (
          <p className="border-b border-ws-line px-4 py-3 text-sm text-ws-muted">
            Willkommen! So lernst du den Bereich kennen.{' '}
            <span className="font-semibold text-ws-text">
              {erledigt} von {gesamt} erledigt
            </span>
          </p>
        )}
        <ol className="divide-y divide-ws-line">
          {schrittZeilen(stand).map((zeile, i) => (
            <Zeile key={zeile.id} zeile={zeile} nummer={i + 1} />
          ))}
        </ol>
      </div>
    </section>
  )
}

function Zeile({ zeile, nummer }: { zeile: SchrittZeile; nummer: number }) {
  return (
    <li
      aria-current={zeile.naechster ? 'step' : undefined}
      className={cn(
        'flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center',
        // Neutral hervorgehoben, auch ohne Farbe erkennbar: Fläche, Strich, Wort.
        // Der Strich ist ein innerer Schatten, die Trennlinien-Farbe der Liste überschriebe einen Rand
        zeile.naechster && 'bg-ws-raised shadow-[inset_4px_0_0_rgb(var(--ws-muted))]',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <span
          aria-hidden
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold tabular-nums',
            zeile.erledigt ? 'border-ws-green/30 bg-ws-green/15 text-ws-green' : 'border-ws-muted text-ws-text',
          )}
        >
          {zeile.erledigt ? <Check className="size-4" /> : nummer}
        </span>
        <div className="min-w-0">
          <p className="font-semibold text-ws-text">
            {zeile.titel}
            {zeile.erledigt && <span className="sr-only"> (erledigt)</span>}
          </p>
          {zeile.naechster && <p className="text-xs font-semibold text-ws-text">Als Nächstes</p>}
          {/* Auf der hervorgehobenen Fläche in Haupttextfarbe, `ws-muted` nur auf der Karte */}
          <p className={cn('text-sm', zeile.naechster ? 'text-ws-text' : 'text-ws-muted')}>{zeile.satz}</p>
          {zeile.hinweis && <p className="text-sm font-medium text-ws-text">{zeile.hinweis}</p>}
        </div>
      </div>
      {zeile.href && (
        <Button asChild variant="outline" className={cn(umriss, 'ml-10 shrink-0 self-start sm:ml-0 sm:self-center', zeile.naechster && 'border-ws-muted font-semibold')}>
          <Link href={zeile.href} aria-label={`${zeile.knopf}: ${zeile.titel}`}>
            {zeile.knopf}
          </Link>
        </Button>
      )}
    </li>
  )
}
