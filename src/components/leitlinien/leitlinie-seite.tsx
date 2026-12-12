'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Download, ListChecks, Pin, PinOff, Printer, ShieldAlert } from 'lucide-react'
import { AdminRowActions } from '@/components/admin/admin-row-actions'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { Button } from '@/components/ui/button'
import { OriginalAnsichtView } from '@/components/checklisten/original-ansicht'
import { ladeOffene } from '@/components/checklisten/checklisten-client'
import { ladeMeine, meldeGeoeffnet, pdfHref, setzeAngeheftet } from '@/components/leitlinien/leitlinien-client'
import { AdminTabs, AdminTabsContent, AdminTabsList, AdminTabsTrigger } from '@/components/admin/admin-tabs'
import { NotfallAnsicht } from '@/components/leitlinien/notfall-ansicht'
import { WeitergabeHilfe } from '@/components/leitlinien/weitergabe-hilfe'
import { findeAnker } from '@/lib/checklisten/setzer'
import { findeCheckliste } from '@/lib/checklisten/listen'
import { berechneFortschritt, datumDeutsch, fortschrittText } from '@/lib/checklisten/liste'
import { leitlinieCheckHref } from '@/lib/leitlinien/adressen'
import { cn } from '@/lib/utils'
import { LEITLINIEN_HINWEIS } from '@/components/leitlinien/leitlinien-hinweis'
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

  const original = <OriginalAnsichtView originale={[detail.original]} markiert={markiert} mitKopf={false} mitHinweis={false} />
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
  const gliederung = detail.original.bloecke.flatMap((b) => (b.art === 'ueberschrift' ? [{ id: b.id, text: b.text }] : []))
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
      <AdminRowActions
        subject={detail.titel}
        items={[
          {
            key: 'anheften',
            label: angeheftet ? 'Nicht mehr anheften' : 'Anheften',
            icon: angeheftet ? <PinOff className="size-4" aria-hidden /> : <Pin className="size-4" aria-hidden />,
            onSelect: umschalten,
            disabled: angeheftet === null || laeuft,
          },
          { key: 'drucken', label: 'Drucken', icon: <Printer className="size-4" aria-hidden />, onSelect: () => window.print() },
        ]}
      />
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

      <p className="-mt-3 flex items-center gap-1.5 text-sm text-ws-muted print:hidden">
        <ShieldAlert className="size-4 shrink-0" aria-hidden />
        {LEITLINIEN_HINWEIS}
      </p>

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
        <div className="grid gap-10 xl:grid-cols-[minmax(0,48rem)_16rem]">
          <div>{original}</div>
          {gliederung.length >= 3 && (
            <nav aria-label="Gliederung" className="hidden xl:block print:hidden">
              <div className="sticky top-24 space-y-2">
                <p className="text-xs font-medium uppercase tracking-wide text-ws-faint">Auf dieser Seite</p>
                <ul className="space-y-1 border-l border-ws-line">
                  {gliederung.map((g) => (
                    <li key={g.id}>
                      <a
                        href={`#original-${detail.slug}-${g.id}`}
                        className="-ml-px block border-l border-transparent py-1 pl-3 text-sm text-ws-muted hover:border-ws-muted hover:text-ws-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
                      >
                        {g.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          )}
        </div>
      )}

      {notfall && <div className="flex flex-wrap gap-2 border-t border-ws-line pt-6 print:hidden">{aktionen}</div>}
    </div>
  )
}
