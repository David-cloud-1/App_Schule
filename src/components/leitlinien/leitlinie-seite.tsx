'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Download, ListChecks, Pin, PinOff, Printer } from 'lucide-react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { Button } from '@/components/ui/button'
import { OriginalAnsichtView } from '@/components/checklisten/original-ansicht'
import { ladeOffene } from '@/components/checklisten/checklisten-client'
import { ladeMeine, meldeGeoeffnet, pdfHref, setzeAngeheftet } from '@/components/leitlinien/leitlinien-client'
import { GEWAEHLT } from '@/components/admin/auswahl-optik'
import { AdminTabs, AdminTabsContent, AdminTabsList, AdminTabsTrigger } from '@/components/admin/admin-tabs'
import { NotfallAnsicht } from '@/components/leitlinien/notfall-ansicht'
import { WeitergabeHilfe } from '@/components/leitlinien/weitergabe-hilfe'
import { findeAnker } from '@/lib/checklisten/setzer'
import { findeCheckliste } from '@/lib/checklisten/listen'
import { berechneFortschritt, datumDeutsch, fortschrittText } from '@/lib/checklisten/liste'
import { leitlinieCheckHref } from '@/lib/leitlinien/adressen'
import { cn } from '@/lib/utils'
import type { LeitlinieDetail } from '@/lib/leitlinien/server'

const UMRISS = 'min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised hover:text-ws-text'

export function LeitlinieSeite({ detail }: { detail: LeitlinieDetail }) {
  // null = noch nicht geladen
  const [angeheftet, setAngeheftet] = useState<boolean | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const [fortschritt, setFortschritt] = useState<Record<string, string>>({})
  // PROJ-124: Reiter und Stelle im Originaltext, zu der die Entscheidungshilfe springt
  const [reiter, setReiter] = useState<'hilfe' | 'original'>('hilfe')
  const [markiert, setMarkiert] = useState<string | null>(null)

  useEffect(() => {
    meldeGeoeffnet(detail.slug)
    ladeMeine()
      .then((m) => setAngeheftet(m.angeheftet.includes(detail.slug)))
      // Stand unbekannt: der Knopf bleibt benutzbar; die Anfrage nennt den gewünschten Zustand und meldet Fehler selbst
      .catch(() => setAngeheftet(false))
    if (detail.checklisten.length === 0) return
    ladeOffene()
      .then((r) => {
        const stand: Record<string, string> = {}
        for (const d of r.offen) {
          const liste = findeCheckliste(d.checkliste)
          if (!liste) continue
          const f = berechneFortschritt(liste, d.variante, d.haken)
          if (f.gesamt > 0 && f.erledigt > 0 && !f.fertig) stand[liste.id] = `${fortschrittText(f)} erledigt`
        }
        setFortschritt(stand)
      })
      .catch(() => undefined)
  }, [detail.slug, detail.checklisten.length])

  async function umschalten() {
    if (angeheftet === null) return
    const neu = !angeheftet
    setLaeuft(true)
    try {
      await setzeAngeheftet(detail.slug, neu)
      setAngeheftet(neu)
      toast.success(neu ? 'Leitlinie angeheftet.' : 'Leitlinie nicht mehr angeheftet.')
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Das hat nicht geklappt. Bitte versuche es erneut.')
    } finally {
      setLaeuft(false)
    }
  }

  function zumOriginal(zitat: string) {
    const block = findeAnker(detail.original.bloecke, zitat)
    setMarkiert(block ? `${detail.slug}:${block}` : null)
    setReiter('original')
    if (block) {
      // Erst nach dem Wechsel des Reiters existiert die Stelle
      window.setTimeout(
        () => document.getElementById(`original-${detail.slug}-${block}`)?.scrollIntoView({ block: 'center' }),
        50,
      )
    }
  }

  const original = <OriginalAnsichtView originale={[detail.original]} markiert={markiert} mitKopf={false} />
  const hilfeAnsicht =
    detail.art === 'entscheidung' ? (
      <WeitergabeHilfe onZumOriginal={zumOriginal} />
    ) : detail.art === 'notfall' && detail.notfall ? (
      <NotfallAnsicht
        inhalt={detail.notfall}
        stand={detail.stand}
        geaendert={detail.original.geaendert}
        slug={detail.slug}
      />
    ) : null

  const notfall = detail.art === 'notfall' && detail.notfall !== null
  const aktionen = (
    <>
      {detail.checklisten.map((c, i) => (
        <Button
          key={c.id}
          asChild
          variant={i === 0 && !notfall ? 'default' : 'outline'}
          className={cn(
            i === 0 && !notfall ? 'min-h-11 rounded-xl bg-ws-green text-ws-on-accent hover:bg-ws-green-hover' : UMRISS,
          )}
        >
          <Link href={leitlinieCheckHref(detail.slug, c.id)}>
            <ListChecks className="mr-2 size-4" aria-hidden />
            {detail.checklisten.length > 1 ? `Checkliste öffnen: ${c.titel}` : 'Checkliste öffnen'}
            {fortschritt[c.id] && <span className="ml-2 font-normal">· {fortschritt[c.id]}</span>}
          </Link>
        </Button>
      ))}
      <Button
        type="button"
        variant="outline"
        aria-pressed={angeheftet === true}
        disabled={angeheftet === null || laeuft}
        onClick={umschalten}
        className={cn(UMRISS, angeheftet && GEWAEHLT)}
      >
        {angeheftet ? <PinOff className="mr-2 size-4" aria-hidden /> : <Pin className="mr-2 size-4" aria-hidden />}
        {angeheftet ? 'Angeheftet' : 'Anheften'}
      </Button>
      {detail.pdf && (
        <Button asChild variant="outline" className={UMRISS}>
          <a href={pdfHref(detail.slug, 'original')} download>
            <Download className="mr-2 size-4" aria-hidden />
            Original als PDF
          </a>
        </Button>
      )}
      {detail.formulare.map((titel, i) => (
        <Button key={titel} asChild variant="outline" className={UMRISS}>
          <a href={pdfHref(detail.slug, `formular-${i}`)} download>
            <Download className="mr-2 size-4" aria-hidden />
            {titel}
          </a>
        </Button>
      ))}
      <Button type="button" variant="outline" className={UMRISS} onClick={() => window.print()}>
        <Printer className="mr-2 size-4" aria-hidden />
        Drucken
      </Button>
    </>
  )

  return (
    <div className="mx-auto max-w-screen-2xl space-y-6">
      <AdminPageHeader
        title={detail.titel}
        description={`${detail.bereich} · Stand: ${datumDeutsch(detail.stand) ?? 'nicht angegeben'}`}
        breadcrumb={detail.titel}
        actions={notfall ? undefined : aktionen}
      />

      {detail.original.geaendert && !(notfall && reiter === 'hilfe') && (
        <div role="alert" className="rounded-xl border border-ws-orange/30 bg-ws-orange/15 p-3 text-sm text-ws-orange">
          Der Text dieser Leitlinie hat sich seit der letzten Prüfung geändert. Verbindlich ist das PDF der
          Schulleitung.
        </div>
      )}

      {hilfeAnsicht ? (
        <AdminTabs value={reiter} onValueChange={(v) => setReiter(v as 'hilfe' | 'original')} className="space-y-6">
          <AdminTabsList aria-label="Darstellung" className="print:hidden">
            <AdminTabsTrigger value="hilfe">
              {detail.art === 'notfall' ? 'Notfall' : 'Darf ich weitergeben?'}
            </AdminTabsTrigger>
            <AdminTabsTrigger value="original">Originaltext</AdminTabsTrigger>
          </AdminTabsList>
          <AdminTabsContent value="hilfe" className="mt-0">
            {hilfeAnsicht}
          </AdminTabsContent>
          <AdminTabsContent value="original" className="mt-0 max-w-3xl">
            {original}
          </AdminTabsContent>
        </AdminTabs>
      ) : (
        <div className="max-w-3xl">{original}</div>
      )}

      {notfall && <div className="flex flex-wrap gap-2 border-t border-ws-line pt-6 print:hidden">{aktionen}</div>}
    </div>
  )
}
