'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Globe, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { aufrufeText } from '@/components/werkzeugkiste/link-fuer-alle'
import { ladeLinkUebersicht, schalteLinkAdminAb, WerkzeugFehler } from '@/lib/werkzeugkiste-api'
import { LINK_TEXTE, LOESUNGSLINK_TEXTE, type LinkAdminListe, type LinkAdminZeile } from '@/lib/werkzeugkiste-links'
import { relativesDatum, werkzeugName } from '@/lib/werkzeugkiste-materialien'

const FEHLER_ALLGEMEIN = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const meldung = (e: unknown) => (e instanceof WerkzeugFehler ? e.message : FEHLER_ALLGEMEIN)

const SPALTEN: AdminListColumn<LinkAdminZeile>[] = [
  {
    key: 'titel',
    label: 'Titel',
    role: 'title',
    cell: (z) => (
      <div className="max-w-xs">
        <p className="line-clamp-2 font-semibold text-ws-text [overflow-wrap:anywhere]" title={z.titel}>
          {z.titel}
        </p>
        {/* PROJ-151: Art des Links als Text in der zweiten Zeile, keine Pille */}
        <p className="text-sm font-normal text-ws-muted">
          {werkzeugName(z.werkzeug)} · {z.art === 'loesungen' ? LOESUNGSLINK_TEXTE.artAdmin : LOESUNGSLINK_TEXTE.artAdminAzubis}
        </p>
      </div>
    ),
  },
  { key: 'besitzer', label: 'Besitzer', role: 'detail', cell: (z) => z.besitzerName },
  // PROJ-150: Wer den Link erzeugt hat (bei Links aus dem Regal eine andere Lehrkraft)
  {
    key: 'linkVon',
    label: 'Link von',
    role: 'detail',
    cell: (z) => (z.ausRegal ? `${z.linkVonName} (aus dem Regal)` : z.linkVonName),
  },
  { key: 'erzeugt', label: 'Erzeugt', role: 'detail', cell: (z) => relativesDatum(z.erzeugtAm) },
  {
    key: 'aufrufe',
    label: 'Aufrufe',
    role: 'detail',
    cell: (z) => `${aufrufeText(z.aufrufe)}${z.letzterAufruf ? ` · zuletzt ${relativesDatum(z.letzterAufruf)}` : ''}`,
  },
]

/**
 * Alle aktiven öffentlichen Links (PROJ-67) — nur für den Super-Admin. Er sieht
 * Material, Besitzer, Alter und Aufrufe und kann jeden Link abschalten, z. B.
 * bei Missbrauch. Den Code selbst zeigt die Übersicht nicht. Das Material
 * bleibt bei der Besitzerin oder dem Besitzer.
 */
export function LinkUebersicht() {
  const [liste, setListe] = useState<LinkAdminListe | null>(null)
  const [laedt, setLaedt] = useState(true)
  const [ladtMehr, setLadtMehr] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const [mehrFehler, setMehrFehler] = useState<string | null>(null)
  const [abschalten, setAbschalten] = useState<LinkAdminZeile | null>(null)
  const [laeuft, setLaeuft] = useState(false)
  const seite = useRef(1)

  const lade = useCallback(async () => {
    seite.current = 1
    setLaedt(true)
    setFehler(null)
    setMehrFehler(null)
    try {
      setListe(await ladeLinkUebersicht(1))
    } catch (e) {
      setFehler(meldung(e))
    } finally {
      setLaedt(false)
    }
  }, [])

  useEffect(() => {
    void lade()
  }, [lade])

  async function ladeMehr() {
    setLadtMehr(true)
    setMehrFehler(null)
    try {
      const daten = await ladeLinkUebersicht(seite.current + 1)
      seite.current += 1
      setListe((alt) => (alt ? { ...daten, eintraege: [...alt.eintraege, ...daten.eintraege] } : daten))
    } catch (e) {
      setMehrFehler(meldung(e))
    } finally {
      setLadtMehr(false)
    }
  }

  async function schalteAb() {
    if (!abschalten) return
    setLaeuft(true)
    try {
      await schalteLinkAdminAb(abschalten.id)
      toast.success('Link abgeschaltet')
      setAbschalten(null)
      void lade()
    } catch (e) {
      toast.error(meldung(e))
      setAbschalten(null)
    } finally {
      setLaeuft(false)
    }
  }

  return (
    <section aria-labelledby="wk-links-titel" className="space-y-4">
      <div className="space-y-1">
        <h2 id="wk-links-titel" className="text-lg font-semibold">
          Links ohne Anmeldung
        </h2>
        <p className="max-w-prose text-sm leading-relaxed text-ws-muted">
          Diese Materialien (Für Azubis) und Lösungsblätter (Lösungen) kann jeder mit dem Link ohne Konto öffnen. Wenn du einen Link abschaltest, bleibt das Material bei der Besitzerin oder dem Besitzer.
        </p>
      </div>

      {laedt && !liste ? (
        <AdminLoadingState variant="table" rows={3} label="Die Links werden geladen …" />
      ) : fehler && !liste ? (
        <AdminErrorState message={fehler} onRetry={() => void lade()} />
      ) : liste && liste.eintraege.length === 0 ? (
        <AdminEmptyState icon={Globe} title="Keine Links." description="Sobald eine Lehrkraft einen Link für Azubis oder zu den Lösungen erzeugt, erscheint er hier." />
      ) : (
        <>
          <AdminList
            label="Links ohne Anmeldung"
            columns={SPALTEN}
            rows={liste?.eintraege ?? []}
            rowKey={(z) => z.id}
            rowLabel={(z) => z.titel}
            actions={(z) => (
              <Button variant="outline" onClick={() => setAbschalten(z)} className={NEBENAKTION}>
                {LINK_TEXTE.abschalten}
                <span className="sr-only">: {z.titel}</span>
              </Button>
            )}
          />
          {mehrFehler && (
            <p role="alert" className="text-center text-sm text-ws-red">
              {mehrFehler}
            </p>
          )}
          {liste?.hatMehr && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => void ladeMehr()} disabled={ladtMehr} className={`${NEBENAKTION} px-6`}>
                {ladtMehr && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
                Mehr laden
              </Button>
            </div>
          )}
        </>
      )}

      <AlertDialog open={!!abschalten} onOpenChange={(offen) => !offen && !laeuft && setAbschalten(null)}>
        <AlertDialogContent className="rounded-2xl border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>{LINK_TEXTE.abschaltenTitel}</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              Der {abschalten?.art === 'loesungen' ? 'Link zu den Lösungen' : 'Link für Azubis'} zu „{abschalten?.titel ?? ''}“ von {abschalten?.linkVonName ?? ''} funktioniert danach nicht mehr.{' '}
              {abschalten?.ausRegal ? 'Wer ihn erzeugt hat, kann einen neuen erzeugen.' : 'Die Besitzerin oder der Besitzer kann einen neuen Link erzeugen.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={NEBENAKTION} disabled={laeuft}>
              Abbrechen
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void schalteAb()
              }}
              disabled={laeuft}
              className="min-h-11 rounded-xl bg-ws-red font-semibold text-ws-on-accent hover:bg-ws-red-hover"
            >
              {laeuft && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
              {LINK_TEXTE.abschalten}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
