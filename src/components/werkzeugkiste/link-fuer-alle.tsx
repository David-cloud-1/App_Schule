'use client'

import { useCallback, useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, ClipboardCopy, FileX, Globe, Loader2, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
import { AdminErrorState } from '@/components/admin/admin-states'
import { HAUPTAKTION, NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import {
  erzeugeLink,
  erzeugeRegalLink,
  ladeLink,
  ladeRegalLink,
  schalteLinkAb,
  schalteRegalLinkAb,
  WerkzeugFehler,
} from '@/lib/werkzeugkiste-api'
import { LINK_TEXTE, linkAdresse, regalLinkHinweis, type LinkStand } from '@/lib/werkzeugkiste-links'
import { relativesDatum } from '@/lib/werkzeugkiste-materialien'

const FEHLER_ALLGEMEIN = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const meldung = (e: unknown) => (e instanceof WerkzeugFehler ? e.message : FEHLER_ALLGEMEIN)

/** Kopiert die volle Adresse in die Zwischenablage; `false`, wenn der Browser es nicht erlaubt */
export async function kopiereLinkAdresse(code: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(linkAdresse(window.location.origin, code))
    return true
  } catch {
    return false
  }
}

export function aufrufeText(n: number): string {
  return `${n} ${n === 1 ? 'Aufruf' : 'Aufrufe'}`
}

/**
 * Woher der Link kommt (PROJ-150): ein eigenes Material (Kennung des Materials)
 * oder ein Eintrag im Regal (Kennung der Freigabe). Beim Regal entscheidet die
 * Schnittstelle, ob es das eigene Material ist; dann ist es derselbe Link.
 */
export type LinkQuelle =
  | { art: 'eigen'; ablaufId: string }
  | { art: 'regal'; freigabeId: string; besitzerName: string }

/** QR-Code zum Link (E4): Papier-Fläche, damit Handys ihn in beiden Modi lesen */
function LinkQr({ adresse }: { adresse: string }) {
  if (!adresse) return null
  return (
    <figure className="flex items-center gap-4">
      <div className="shrink-0 rounded-xl bg-white p-2">
        <QRCodeSVG value={adresse} size={112} role="img" aria-label="QR-Code zum Link für Azubis" />
      </div>
      <figcaption className="text-sm leading-relaxed text-ws-muted">
        Zum Abscannen mit dem Handy, z. B. am Beamer.
      </figcaption>
    </figure>
  )
}

/**
 * „Für Azubis (Link)“ (PROJ-67, PROJ-150): eine Stelle für Erzeugen, Kopieren
 * und Abschalten, die Schritt „Fertig“, „Meine Materialien“, der Teilen-Dialog
 * und das Regal gemeinsam nutzen. Lädt den eigenen Stand selbst. Ohne Link
 * steht der Hinweis, mit Link das Feld zum Kopieren, der QR-Code und
 * „Link abschalten“.
 */
export function LinkFeld({
  ablaufId,
  quelle: quelleRoh,
  geaendert,
  autoKopieren = true,
  abbrechen,
}: {
  /** Kurzform für `quelle: { art: 'eigen', ablaufId }` */
  ablaufId?: string
  quelle?: LinkQuelle
  /** Meldet der Liste den neuen Stand (`null` = kein aktiver Link) */
  geaendert?: (stand: LinkStand | null) => void
  /** Beim Erzeugen die Adresse gleich in die Zwischenablage legen */
  autoKopieren?: boolean
  /** Zeigt vor dem Erzeugen „Abbrechen“ (im Fenster aus dem Regal) */
  abbrechen?: () => void
}) {
  const quelle: LinkQuelle = quelleRoh ?? { art: 'eigen', ablaufId: ablaufId ?? '' }
  const schluessel = quelle.art === 'eigen' ? quelle.ablaufId : quelle.freigabeId
  const [stand, setStand] = useState<LinkStand | null | undefined>(undefined)
  /** Material einer Kollegin oder eines Kollegen (nur aus dem Regal) */
  const [fremd, setFremd] = useState(false)
  const [dateiFehlt, setDateiFehlt] = useState(false)
  const [ladeFehler, setLadeFehler] = useState<string | null>(null)
  const [arbeitet, setArbeitet] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const [abschaltenOffen, setAbschaltenOffen] = useState(false)
  const [kopiert, setKopiert] = useState(false)
  const [herkunft, setHerkunft] = useState('')

  const lade = useCallback(async () => {
    setLadeFehler(null)
    try {
      if (quelle.art === 'eigen') {
        setStand((await ladeLink(schluessel)).link)
      } else {
        const antwort = await ladeRegalLink(schluessel)
        setFremd(!antwort.eigen)
        setDateiFehlt(!!antwort.dateiFehlt)
        setStand(antwort.link)
      }
    } catch (e) {
      setLadeFehler(meldung(e))
    }
  }, [quelle.art, schluessel])

  useEffect(() => {
    setHerkunft(window.location.origin)
    void lade()
  }, [lade])

  async function kopieren(code: string, erzeugt = false) {
    if (await kopiereLinkAdresse(code)) {
      setKopiert(true)
      toast.success(LINK_TEXTE.kopiert)
      setTimeout(() => setKopiert(false), 2000)
    } else if (!erzeugt) {
      toast.error('Kopieren hat nicht geklappt. Markiere den Link und kopiere ihn selbst.')
    } else {
      toast.success('Link erzeugt. Markiere ihn zum Kopieren.')
    }
  }

  async function erzeugen() {
    setArbeitet(true)
    setFehler(null)
    try {
      const { link } = quelle.art === 'eigen' ? await erzeugeLink(schluessel) : await erzeugeRegalLink(schluessel)
      setStand(link)
      geaendert?.(link)
      if (autoKopieren) await kopieren(link.code, true)
    } catch (e) {
      setFehler(meldung(e))
    } finally {
      setArbeitet(false)
    }
  }

  async function abschalten() {
    setArbeitet(true)
    setFehler(null)
    try {
      if (quelle.art === 'eigen') await schalteLinkAb(schluessel)
      else await schalteRegalLinkAb(schluessel)
      setStand(null)
      geaendert?.(null)
      setAbschaltenOffen(false)
      toast.success('Link abgeschaltet')
    } catch (e) {
      setFehler(meldung(e))
      setAbschaltenOffen(false)
    } finally {
      setArbeitet(false)
    }
  }

  if (ladeFehler) return <AdminErrorState message={ladeFehler} onRetry={() => void lade()} />
  if (stand === undefined) {
    return (
      <p role="status" className="flex items-center gap-2 text-sm text-ws-muted">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        Wird geladen …
      </p>
    )
  }

  const hinweis = fremd && quelle.art === 'regal' ? regalLinkHinweis(quelle.besitzerName) : LINK_TEXTE.hinweis
  const adresse = stand && herkunft ? linkAdresse(herkunft, stand.code) : ''

  if (dateiFehlt) {
    return (
      <div className="space-y-4">
        <p role="status" className="flex items-start gap-2 rounded-xl border border-ws-orange/30 bg-ws-orange/15 p-3 text-sm leading-relaxed text-ws-orange">
          <FileX className="mt-0.5 size-4 shrink-0" aria-hidden />
          {LINK_TEXTE.dateiFehlt}
        </p>
        {abbrechen && (
          <Button type="button" variant="outline" onClick={abbrechen} className={NEBENAKTION}>
            Schließen
          </Button>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {stand === null ? (
        <>
          <div className="space-y-2 rounded-xl border border-ws-blue/30 bg-ws-blue/15 p-3 text-sm leading-relaxed text-ws-blue">
            <p className="flex items-start gap-2">
              <Globe className="mt-0.5 size-4 shrink-0" aria-hidden />
              {hinweis}
            </p>
            <p className="pl-6">{LINK_TEXTE.hinweisFortschritt}</p>
          </div>
          <p className="flex items-start gap-2 text-sm leading-relaxed text-ws-muted">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {LINK_TEXTE.hinweisDatenschutz}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {abbrechen && (
              <Button type="button" variant="outline" onClick={abbrechen} disabled={arbeitet} className={NEBENAKTION}>
                Abbrechen
              </Button>
            )}
            <Button type="button" onClick={() => void erzeugen()} disabled={arbeitet} className={HAUPTAKTION}>
              {arbeitet ? <Loader2 className="mr-2 size-5 animate-spin" aria-hidden /> : <Globe className="mr-2 size-5" aria-hidden />}
              {abbrechen ? LINK_TEXTE.regalErzeugen : 'Link erzeugen und kopieren'}
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="space-y-2">
            <label htmlFor="wk-link-adresse" className="text-sm font-medium">
              Dein Link für Azubis
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="wk-link-adresse"
                readOnly
                value={adresse}
                onFocus={(e) => e.currentTarget.select()}
                className="min-h-11 flex-1 rounded-xl border-ws-line bg-ws-bg text-ws-text focus-visible:ring-ws-green"
              />
              <Button type="button" variant="outline" onClick={() => void kopieren(stand.code)} className={`${NEBENAKTION} px-4`}>
                {kopiert ? <Check className="mr-2 size-4" aria-hidden /> : <ClipboardCopy className="mr-2 size-4" aria-hidden />}
                {kopiert ? 'Kopiert' : LINK_TEXTE.kopieren}
              </Button>
            </div>
            <p className="text-sm text-ws-muted" aria-live="polite">
              {aufrufeText(stand.aufrufe)}
              {stand.letzterAufruf ? ` · zuletzt ${relativesDatum(stand.letzterAufruf)}` : ''}
            </p>
          </div>
          <LinkQr adresse={adresse} />
          {fremd && quelle.art === 'regal' && <p className="text-sm leading-relaxed text-ws-muted">{hinweis}</p>}
          <p className="text-sm leading-relaxed text-ws-muted">{LINK_TEXTE.hinweisFortschritt}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => setAbschaltenOffen(true)}
            disabled={arbeitet}
            className="min-h-11 rounded-xl border-ws-red/30 bg-transparent text-ws-red hover:bg-ws-red/15 hover:text-ws-red"
          >
            {LINK_TEXTE.abschalten}
          </Button>
        </>
      )}

      {fehler && (
        <p role="alert" className="text-sm text-ws-red">
          {fehler}
        </p>
      )}

      <AlertDialog open={abschaltenOffen} onOpenChange={(offen) => !offen && !arbeitet && setAbschaltenOffen(false)}>
        <AlertDialogContent className="rounded-2xl border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>{LINK_TEXTE.abschaltenTitel}</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">{LINK_TEXTE.abschaltenText}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={NEBENAKTION} disabled={arbeitet}>
              Abbrechen
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                void abschalten()
              }}
              disabled={arbeitet}
              className="min-h-11 rounded-xl bg-ws-red font-semibold text-ws-on-accent hover:bg-ws-red-hover"
            >
              {arbeitet && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
              {LINK_TEXTE.abschalten}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export interface LinkZiel {
  id: string
  titel: string
  /** PROJ-150: Eintrag aus dem Regal (`id` = Kennung der Freigabe) */
  regal?: { besitzerName: string }
}

/** Dialog um das Link-Feld; wird je Material neu eingehängt, damit nie ein alter Stand gezeigt wird */
export function LinkDialog({
  ziel,
  schliessen,
  geaendert,
}: {
  ziel: LinkZiel | null
  schliessen: () => void
  geaendert?: (id: string, stand: LinkStand | null) => void
}) {
  return (
    <Dialog open={!!ziel} onOpenChange={(offen) => !offen && schliessen()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-2xl border-ws-line bg-ws-surface text-ws-text sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Für Azubis (Link)</DialogTitle>
          <DialogDescription className="break-words text-ws-muted" title={ziel?.titel}>
            {ziel ? `„${ziel.titel}“` : ''}
          </DialogDescription>
        </DialogHeader>
        {ziel && (
          <LinkFeld
            key={ziel.id}
            quelle={ziel.regal ? { art: 'regal', freigabeId: ziel.id, besitzerName: ziel.regal.besitzerName } : { art: 'eigen', ablaufId: ziel.id }}
            geaendert={(s) => geaendert?.(ziel.id, s)}
            abbrechen={ziel.regal ? schliessen : undefined}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
