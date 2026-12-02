'use client'

import { useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { PencilRuler, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AdminTabs, AdminTabsContent, AdminTabsList, AdminTabsTrigger } from '@/components/admin/admin-tabs'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { LeereSeiteDialog } from '@/components/werkzeugkiste/leere-seite-dialog'
import { MeineMaterialien } from '@/components/werkzeugkiste/meine-materialien'
import { RegalReiter } from '@/components/werkzeugkiste/regal-reiter'
import { WerkzeugUebersicht } from '@/components/werkzeugkiste/werkzeug-uebersicht'
import {
  reiterAusParam,
  WERKZEUGKISTE_REITER,
} from '@/lib/werkzeugkiste'

export const HAUPTAKTION_KLASSE =
  'min-h-11 rounded-2xl bg-ws-green font-bold text-ws-on-accent hover:bg-ws-green-hover focus-visible:ring-ws-green'

/**
 * Seite „Werkzeugkiste“ (PROJ-51): Seitenkopf mit der Hauptaktion, darunter
 * drei Reiter. Der gewählte Reiter steht in der Adresse (?tab=) und bleibt
 * beim Neuladen erhalten.
 */
export function WerkzeugkisteSeite() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const reiter = reiterAusParam(searchParams.get('tab'))
  // Ist die Ablage ganz leer, steht „Neues Material“ nur im Leerzustand (nicht zusätzlich im Kopf)
  const [materialienLeer, setMaterialienLeer] = useState(false)
  const [leereSeiteOffen, setLeereSeiteOffen] = useState(false)
  // Im Reiter „Werkzeuge“ sind die Kacheln der Einstieg (PROJ-142)
  const hauptaktionZeigen = reiter !== 'werkzeuge' && !(reiter === 'materialien' && materialienLeer)

  function wechsle(neu: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (neu === 'werkzeuge') params.delete('tab')
    else params.set('tab', neu)
    const query = params.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
  }

  function neuesMaterial() {
    wechsle('werkzeuge')
    // Der Knopf verschwindet mit dem Reiterwechsel, der Fokus geht zum Seitentitel
    const titel = document.querySelector<HTMLHeadingElement>('h1')
    if (!titel) return
    titel.tabIndex = -1
    titel.focus()
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Werkzeugkiste"
        hilfe={reiter}
        description="Aus einem Skript Unterrichtsmaterial machen – kostenlos, mit der KI deiner Wahl."
        actions={
          hauptaktionZeigen ? (
            <>
              {/* PROJ-94: Nebenaktion nur in Meine Materialien; die grüne Hauptaktion bleibt */}
              {reiter === 'materialien' && (
                <Button variant="outline" onClick={() => setLeereSeiteOffen(true)} className="min-h-11 rounded-2xl border-ws-line px-5 font-semibold">
                  <PencilRuler className="mr-2 size-5" aria-hidden />
                  Eigene Seite bauen
                </Button>
              )}
              <Button onClick={neuesMaterial} className={HAUPTAKTION_KLASSE}>
                <Plus className="mr-2 size-5" aria-hidden />
                Neues Material
              </Button>
            </>
          ) : undefined
        }
      />

      <AdminTabs value={reiter} onValueChange={wechsle} className="space-y-6">
        <AdminTabsList>
          {WERKZEUGKISTE_REITER.map((r) => (
            <AdminTabsTrigger
              key={r.id}
              value={r.id}
            >
              {r.label}
            </AdminTabsTrigger>
          ))}
        </AdminTabsList>

        <AdminTabsContent value="werkzeuge" className="mt-0">
          <WerkzeugUebersicht onEigeneSeite={() => setLeereSeiteOffen(true)} />
        </AdminTabsContent>
        <AdminTabsContent value="materialien" className="mt-0">
          <MeineMaterialien onLeer={setMaterialienLeer} onNeuesMaterial={neuesMaterial} onLeereSeite={() => setLeereSeiteOffen(true)} />
        </AdminTabsContent>
        <AdminTabsContent value="regal" className="mt-0">
          <RegalReiter />
        </AdminTabsContent>
      </AdminTabs>
      <LeereSeiteDialog offen={leereSeiteOffen} onOpenChange={setLeereSeiteOffen} />
    </div>
  )
}
