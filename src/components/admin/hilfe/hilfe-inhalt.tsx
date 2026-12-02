'use client'

import { Fragment, useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { ErsteSchritteEinblenden } from '@/components/admin/erste-schritte-einblenden'
import { LEHRERZIMMER_HREF } from '@/lib/admin-nav'
import type { HilfeId } from '@/lib/hilfe-seiten'
import type { HilfeText } from '@/lib/hilfe-texte'
import { KiWegEinblenden } from '@/components/werkzeugkiste/ki-weg-einblenden'

/** Lädt den Text erst beim ersten Öffnen (T9), nie mit der Seite */
function useHilfeText(id: HilfeId) {
  const [stand, setStand] = useState<{ id: HilfeId; text: HilfeText | 'fehler' } | null>(null)
  const [versuch, setVersuch] = useState(0)

  useEffect(() => {
    let aktiv = true
    import('@/lib/hilfe-texte')
      .then((m) => aktiv && setStand({ id, text: m.HILFE_TEXTE[id] }))
      .catch(() => aktiv && setStand({ id, text: 'fehler' }))
    return () => {
      aktiv = false
    }
  }, [id, versuch])

  const nochmal = useCallback(() => {
    setStand(null)
    setVersuch((n) => n + 1)
  }, [])

  return { text: stand?.id === id ? stand.text : null, nochmal }
}

/** `**Name**` im Text ist ein Knopfname und wird fett gezeigt */
function MitKnopfnamen({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/).map((teil, i) =>
        i % 2 === 1 ? (
          <strong key={i} className="font-semibold">
            {teil}
          </strong>
        ) : (
          <Fragment key={i}>{teil}</Fragment>
        ),
      )}
    </>
  )
}

const abschnitt = 'text-sm font-semibold text-ws-muted'

/** Aufbau immer gleich: Wozu? · So geht’s · Begriffe · Weitere Hilfe */
export function HilfeInhalt({ id, onSchliessen }: { id: HilfeId; onSchliessen: () => void }) {
  const { text, nochmal } = useHilfeText(id)

  if (text === null) return <AdminLoadingState variant="list" rows={3} />
  if (text === 'fehler') return <AdminErrorState message="Die Hilfe konnte gerade nicht geladen werden." onRetry={nochmal} />

  return (
    <div className="space-y-6 text-ws-text">
      <p className="text-sm text-ws-muted">
        Zu dieser Seite: <span className="font-semibold text-ws-text">{text.titel}</span>
      </p>

      <section className="space-y-1">
        <h3 className={abschnitt}>Wozu?</h3>
        <p className="leading-relaxed">{text.wozu}</p>
      </section>

      <section>
        <h3 className={abschnitt}>So geht’s</h3>
        <Accordion type="multiple" key={id}>
          {text.aufgaben.map((aufgabe) => (
            <AccordionItem key={aufgabe.titel} value={aufgabe.titel} className="border-ws-line">
              <AccordionTrigger className="min-h-11 gap-2 rounded-lg py-3 text-left hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ws-green">
                {aufgabe.titel}
              </AccordionTrigger>
              <AccordionContent>
                <ol className="list-decimal space-y-2 pl-5 leading-relaxed marker:text-ws-muted">
                  {aufgabe.schritte.map((schritt) => (
                    <li key={schritt}>
                      <MitKnopfnamen text={schritt} />
                    </li>
                  ))}
                </ol>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {text.begriffe && text.begriffe.length > 0 && (
        <section className="space-y-2">
          <h3 className={abschnitt}>Begriffe</h3>
          <dl className="space-y-3 text-sm">
            {text.begriffe.map((begriff) => (
              <div key={begriff.wort}>
                <dt className="font-semibold">{begriff.wort}</dt>
                <dd className="leading-relaxed text-ws-muted">{begriff.bedeutung}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {id === 'start' && <ErsteSchritteEinblenden onEingeblendet={onSchliessen} />}

      {id === 'werkzeuge' && <KiWegEinblenden onEingeblendet={onSchliessen} />}

      <p className="border-t border-ws-line pt-3 text-sm text-ws-muted">
        Weitere Hilfe:{' '}
        <Link
          href={LEHRERZIMMER_HREF}
          className="inline-flex min-h-11 items-center font-semibold text-ws-blue hover:underline"
        >
          im Lehrerzimmer fragen
        </Link>
      </p>
    </div>
  )
}
