'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Lock, QrCode, Search, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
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
import { AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { aufrufeText, kopiereLinkAdresse } from '@/components/werkzeugkiste/link-fuer-alle'
import { useIsMobile } from '@/hooks/use-mobile'
import {
  erzeugeLink,
  ladeFreigabe,
  ladeFreigabeOptionen,
  ladeLink,
  schalteLinkAb,
  schalteLinkWiederAn,
  speichereFreigabe,
  sucheLehrkraefte,
  WerkzeugFehler,
} from '@/lib/werkzeugkiste-api'
import { LINK_TEXTE, linkAdresse, LOESUNGSLINK_TEXTE, TEILEN_TEXTE, type LinkArt, type LinkStand } from '@/lib/werkzeugkiste-links'
import {
  HINWEIS_TITEL_REGAL,
  MAX_PERSONEN,
  NOTIZ_MAX,
  nurWerkzeugname,
  STUFEN,
  teilenToast,
  TITEL_REGAL_MIN,
  type FreigabeBereich,
  type FreigabeOptionen,
  type FreigabePerson,
  type MaterialRegal,
  type SichtbarkeitWahl,
} from '@/lib/werkzeugkiste-regal'
import { TITEL_MAX } from '@/lib/werkzeugkiste-materialien'

const FELD = 'min-h-11 rounded-xl border-ws-line bg-ws-bg text-ws-text focus-visible:ring-ws-green'
const MENUE = 'border-ws-line bg-ws-surface text-ws-text'
const KEIN_FACH = 'kein'
const SUCH_PAUSE_MS = 300
/** E2: So lange bietet der Toast „Rückgängig“ an (die Datenbank lässt etwas mehr Luft) */
export const RUECKGAENGIG_MS = 10_000

const FEHLER_ALLGEMEIN = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const meldung = (e: unknown) => (e instanceof WerkzeugFehler ? e.message : FEHLER_ALLGEMEIN)
/** Material gelöscht oder fremd geworden: Fenster zu, Liste neu laden */
const materialWeg = (e: unknown) => e instanceof WerkzeugFehler && e.status === 404

export interface TeilenZiel {
  id: string
  titel: string
  /** PROJ-143: für die Prüfung, ob der neue Titel mehr als der Werkzeugname ist */
  werkzeug?: string
  /** Interaktive Seite mit Datei: „Für Azubis (Link)“ ist bedienbar (PROJ-67) */
  linkMoeglich?: boolean
  /** PROJ-155: Grund, warum der Azubi-Link nicht geht (sonst „Nur bei Interaktiver Seite“) */
  linkGesperrt?: string | null
  /**
   * PROJ-151: „Lösungen (Link)“. `null` = möglich, Text = gesperrt mit diesem Grund.
   * Fehlt das Feld, gilt „Nur bei Interaktiver Seite“.
   */
  loesungslinkGesperrt?: string | null
}

type Aenderung = { regal: MaterialRegal | null; titel?: string }

/**
 * „Teilen …“ (PROJ-53, PROJ-143, PROJ-155): drei Zeilen auf einen Blick, Fürs Kollegium
 * (Regal), Für Azubis (Link), Lösungen (Link). Jede Änderung gilt sofort und kommt mit
 * Toast; Abschalten und der Wechsel „Nur ich“ ↔ geteilt bieten 10 Sekunden „Rückgängig“.
 * Laptop: Dialog. Handy: Schublade von unten, mit demselben Inhalt.
 */
export function TeilenDialog({
  ziel,
  schliessen,
  regalGeaendert,
  linkGeaendert,
  neuLaden,
}: {
  ziel: TeilenZiel | null
  schliessen: () => void
  /** Neuer Vermerk für die Liste (leer = „Nur ich“), `titel` nur, wenn er neu vergeben wurde */
  regalGeaendert?: (id: string, aenderung: Aenderung) => void
  /** Ein Link wurde erzeugt, abgeschaltet oder wieder angeschaltet (`null` = keiner aktiv) */
  linkGeaendert?: (id: string, stand: LinkStand | null, art: LinkArt) => void
  /** Das Material ist weg oder wurde geändert: Die Liste soll neu laden */
  neuLaden?: () => void
}) {
  const handy = useIsMobile()
  const offen = !!ziel
  const zu = (o: boolean) => !o && schliessen()
  /** Alle drei Zeilen können „weg“ melden; Toast und Neuladen nur einmal je Material */
  const wegGemeldet = useRef<string | null>(null)

  function weg() {
    if (!ziel || wegGemeldet.current === ziel.id) return
    wegGemeldet.current = ziel.id
    toast.error(TEILEN_TEXTE.materialWeg)
    schliessen()
    neuLaden?.()
  }

  const inhalt = ziel && (
    <TeilenInhalt
      key={ziel.id}
      ziel={ziel}
      regalGeaendert={(a) => regalGeaendert?.(ziel.id, a)}
      linkGeaendert={(s, art) => linkGeaendert?.(ziel.id, s, art)}
      weg={weg}
    />
  )
  const fuss = (
    <div className="flex justify-end pt-2">
      <Button type="button" variant="outline" onClick={schliessen} className={`${NEBENAKTION} px-6`}>
        {TEILEN_TEXTE.fertig}
      </Button>
    </div>
  )

  if (handy) {
    return (
      <Sheet open={offen} onOpenChange={zu}>
        <SheetContent side="bottom" className="flex max-h-[90dvh] flex-col gap-4 overflow-y-auto rounded-t-2xl border-ws-line bg-ws-surface p-4 text-ws-text">
          <SheetHeader className="text-left">
            <SheetTitle className="text-ws-text">{TEILEN_TEXTE.titel}</SheetTitle>
            <SheetDescription className="truncate text-ws-muted" title={ziel?.titel}>
              {ziel ? `„${ziel.titel}“` : ''}
            </SheetDescription>
          </SheetHeader>
          {inhalt}
          {fuss}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Dialog open={offen} onOpenChange={zu}>
      <DialogContent className="max-h-[90dvh] grid-cols-[minmax(0,1fr)] overflow-y-auto rounded-2xl border-ws-line bg-ws-surface text-ws-text sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{TEILEN_TEXTE.titel}</DialogTitle>
          <DialogDescription className="truncate text-ws-muted" title={ziel?.titel}>
            {ziel ? `„${ziel.titel}“` : ''}
          </DialogDescription>
        </DialogHeader>
        {inhalt}
        {fuss}
      </DialogContent>
    </Dialog>
  )
}

function TeilenInhalt({
  ziel,
  regalGeaendert,
  linkGeaendert,
  weg,
}: {
  ziel: TeilenZiel
  regalGeaendert: (a: Aenderung) => void
  linkGeaendert: (s: LinkStand | null, art: LinkArt) => void
  weg: () => void
}) {
  const azubisGrund = ziel.linkMoeglich ? null : (ziel.linkGesperrt ?? LINK_TEXTE.nurSeite)
  const loesungenGrund = ziel.loesungslinkGesperrt === undefined ? LOESUNGSLINK_TEXTE.nurSeite : ziel.loesungslinkGesperrt
  return (
    <div className="divide-y divide-ws-line">
      <RegalZeile ziel={ziel} geaendert={regalGeaendert} weg={weg} />
      <LinkZeile ablaufId={ziel.id} art="azubis" gesperrt={azubisGrund} geaendert={(s) => linkGeaendert(s, 'azubis')} weg={weg} />
      <LinkZeile ablaufId={ziel.id} art="loesungen" gesperrt={loesungenGrund} geaendert={(s) => linkGeaendert(s, 'loesungen')} weg={weg} />
    </div>
  )
}

/** Eine Zeile: links Name und Kurzhinweis, rechts das Bedienelement, darunter, was aufklappt */
function Zeile({
  id,
  name,
  hinweis,
  bedienung,
  children,
}: {
  id: string
  name: string
  hinweis: React.ReactNode
  bedienung: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <section aria-labelledby={id} className="space-y-3 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-48">
          <h3 id={id} className="text-base font-semibold">
            {name}
          </h3>
          <div className="text-sm text-ws-muted">{hinweis}</div>
        </div>
        <div className="shrink-0">{bedienung}</div>
      </div>
      {children}
    </section>
  )
}

// ── Fürs Kollegium (Regal) ──────────────────────────────────────────────────

interface RegalSoll {
  stufe: SichtbarkeitWahl
  bereiche: FreigabeBereich[]
  personen: FreigabePerson[]
  fachId: string | null
  notiz: string
}

const NUR_ICH: RegalSoll = { stufe: 'privat', bereiche: [], personen: [], fachId: null, notiz: '' }

function vermerk(s: RegalSoll): MaterialRegal | null {
  return s.stufe === 'privat' ? null : { stufe: s.stufe, personen: s.personen.length, bereiche: s.bereiche.length, entnommen: false }
}

function RegalZeile({ ziel, geaendert, weg }: { ziel: TeilenZiel; geaendert: (a: Aenderung) => void; weg: () => void }) {
  const [optionen, setOptionen] = useState<FreigabeOptionen | null>(null)
  const [laedt, setLaedt] = useState(true)
  const [ladeFehler, setLadeFehler] = useState<string | null>(null)
  const [entnommen, setEntnommen] = useState<{ grund: string | null } | null>(null)
  const [fremdeLinks, setFremdeLinks] = useState(0)
  /** Der Stand, den der Server zuletzt bestätigt hat */
  const [ist, setIst] = useState<RegalSoll>(NUR_ICH)
  /** Was die Auswahl zeigt (kann vorauseilen, z. B. „Ausgewählte …“ ohne Person) */
  const [wahl, setWahl] = useState<SichtbarkeitWahl>('privat')
  const [bereiche, setBereiche] = useState<FreigabeBereich[]>([])
  const [personen, setPersonen] = useState<FreigabePerson[]>([])
  const [notiz, setNotiz] = useState('')
  const [titelNoetig, setTitelNoetig] = useState(false)
  const [titel, setTitel] = useState('')
  const [nurIchFrage, setNurIchFrage] = useState(false)
  /** Die Rückfrage wurde mit „Auf Nur ich stellen“ geschlossen (sonst zurück zum alten Stand) */
  const nurIchBestaetigt = useRef(false)
  const [mehrOffen, setMehrOffen] = useState(false)
  /** Änderungen laufen nacheinander, es gilt immer die letzte */
  const kette = useRef<Promise<unknown>>(Promise.resolve())
  const istRef = useRef<RegalSoll>(NUR_ICH)

  function setzeIst(s: RegalSoll) {
    istRef.current = s
    setIst(s)
  }

  function zeige(s: RegalSoll) {
    setWahl(s.stufe)
    setBereiche(s.bereiche)
    setPersonen(s.personen)
    setNotiz(s.notiz)
  }

  async function lade() {
    setLaedt(true)
    setLadeFehler(null)
    try {
      const [o, f, l] = await Promise.all([
        ladeFreigabeOptionen(),
        ladeFreigabe(ziel.id),
        // Nur für die Rückfrage bei „Nur ich“ (E7); schlägt das fehl, fragt das Fenster vorsichtshalber
        ladeLink(ziel.id).catch(() => ({ link: null, fremdeLinks: 1 })),
      ])
      setOptionen(o)
      setFremdeLinks(l?.fremdeLinks ?? 0)
      setTitelNoetig(!!f.titelNoetig)
      setTitel(f.titelVorschlag ?? '')
      const s: RegalSoll = f.freigabe
        ? { stufe: f.freigabe.stufe, bereiche: f.freigabe.bereiche, personen: f.freigabe.personen, fachId: f.freigabe.fachId, notiz: f.freigabe.notiz ?? '' }
        : NUR_ICH
      setEntnommen(f.freigabe?.entnommenAm ? { grund: f.freigabe.entnommenGrund } : null)
      setzeIst(s)
      zeige(s)
    } catch (e) {
      if (materialWeg(e)) return weg()
      setLadeFehler(meldung(e))
    } finally {
      setLaedt(false)
    }
  }

  useEffect(() => {
    void lade()
    // Beim Öffnen einmal laden; das Fenster wird je Material neu eingehängt
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const ohneBereich = !!optionen && optionen.bereiche.length === 0
  const einBereich = optionen?.bereiche.length === 1 ? optionen.bereiche[0] : null
  const titelFehlt = titelNoetig && wahl !== 'privat'
  const neuerTitel = titel.trim()
  const titelOk = neuerTitel.length >= TITEL_REGAL_MIN && !(ziel.werkzeug && nurWerkzeugname(neuerTitel, ziel.werkzeug))

  /** Schickt einen Stand an den Server; `rueckgaengig` = Toast mit „Rückgängig“ zum vorherigen Stand */
  function anwenden(soll: RegalSoll, { mitTitel = false, rueckgaengig = false } = {}) {
    const lauf = kette.current.then(async () => {
      const vorher = istRef.current
      try {
        await speichereFreigabe(ziel.id, {
          stufe: soll.stufe,
          ...(mitTitel ? { titel: neuerTitel } : {}),
          fachId: soll.stufe === 'privat' ? null : soll.fachId,
          notiz: soll.stufe === 'privat' ? '' : soll.notiz.trim(),
          bereiche: soll.bereiche.map((b) => b.id),
          personen: soll.personen.map((p) => p.id),
        })
        setzeIst(soll)
        if (mitTitel) setTitelNoetig(false)
        geaendert({ regal: vermerk(soll), ...(mitTitel ? { titel: neuerTitel } : {}) })
        // Nach „Nur ich“ sind fremde Links aus (der Server schaltet sie ab)
        if (soll.stufe === 'privat') setFremdeLinks(0)
        const text = teilenToast(soll.stufe, soll.personen.length)
        if (rueckgaengig) {
          toast.success(text, {
            duration: RUECKGAENGIG_MS,
            action: { label: TEILEN_TEXTE.rueckgaengig, onClick: () => anwenden(vorher) },
          })
        } else {
          toast.success(text)
        }
      } catch (e) {
        if (materialWeg(e)) return weg()
        toast.error(meldung(e))
        zeige(istRef.current)
      }
    })
    kette.current = lauf
    return lauf
  }

  function waehle(neu: SichtbarkeitWahl) {
    setWahl(neu)
    if (neu === 'privat') {
      if (ist.stufe === 'privat') return
      if (fremdeLinks > 0) return setNurIchFrage(true)
      void anwenden(NUR_ICH, { rueckgaengig: true })
      return
    }
    const wechsel = ist.stufe === 'privat'
    let b = bereiche
    if (neu === 'fachbereich') {
      // Bisher gewählte Bereiche behalten; sonst alle eigenen (einer = genau der)
      b = b.length ? b : (optionen?.bereiche ?? [])
      setBereiche(b)
    }
    const soll: RegalSoll = { ...ist, stufe: neu, bereiche: neu === 'fachbereich' ? b : [], personen: neu === 'ausgewaehlte' ? personen : [] }
    if (titelNoetig) return // erst Titel, dann „Teilen“ (E6)
    if (neu === 'ausgewaehlte' && soll.personen.length === 0) return
    if (neu === 'fachbereich' && soll.bereiche.length === 0) return
    void anwenden(soll, { rueckgaengig: wechsel })
  }

  function mitTitelTeilen() {
    if (!titelOk) return
    const soll: RegalSoll = { ...ist, stufe: wahl, bereiche: wahl === 'fachbereich' ? bereiche : [], personen: wahl === 'ausgewaehlte' ? personen : [] }
    if (wahl === 'ausgewaehlte' && soll.personen.length === 0) return
    if (wahl === 'fachbereich' && soll.bereiche.length === 0) return
    void anwenden(soll, { mitTitel: true, rueckgaengig: true })
  }

  function aenderePersonen(neu: FreigabePerson[]) {
    setPersonen(neu)
    if (wahl !== 'ausgewaehlte' || titelNoetig || neu.length === 0 || neu.length > MAX_PERSONEN) return
    void anwenden({ ...ist, stufe: 'ausgewaehlte', bereiche: [], personen: neu }, { rueckgaengig: ist.stufe === 'privat' })
  }

  function waehleBereich(b: FreigabeBereich, an: boolean) {
    const neu = an ? [...bereiche.filter((x) => x.id !== b.id), b] : bereiche.filter((x) => x.id !== b.id)
    setBereiche(neu)
    if (neu.length === 0 || titelNoetig) return
    void anwenden({ ...ist, stufe: 'fachbereich', bereiche: neu, personen: [] }, { rueckgaengig: ist.stufe === 'privat' })
  }

  const geteilt = ist.stufe !== 'privat'
  const stufen = STUFEN.filter((s) => !(s.id === 'fachbereich' && ohneBereich))
  const label = (s: (typeof STUFEN)[number]) => (s.id === 'fachbereich' && einBereich ? `${s.label} (${einBereich.name})` : s.label)

  const bedienung = laedt ? null : (
    <Select value={wahl} onValueChange={(w) => waehle(w as SichtbarkeitWahl)} disabled={!!entnommen || !!ladeFehler}>
      <SelectTrigger aria-label="Wer sieht das Material im Regal?" className={`${FELD} w-64 max-w-full`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className={MENUE}>
        {stufen.map((s) => (
          <SelectItem key={s.id} value={s.id} className="min-h-11">
            {label(s)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  return (
    <Zeile id="teilen-regal" name={TEILEN_TEXTE.regal} hinweis={TEILEN_TEXTE.regalHinweis} bedienung={bedienung}>
      {laedt ? (
        <AdminLoadingState variant="form" label="Wird geladen …" />
      ) : ladeFehler ? (
        <AdminErrorState message={ladeFehler} onRetry={() => void lade()} />
      ) : entnommen ? (
        <p role="status" className="flex items-start gap-2 text-sm text-ws-orange">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          Vom Admin aus dem Regal genommen{entnommen.grund ? `: ${entnommen.grund}` : ''}. Erneut teilen geht nicht.
        </p>
      ) : (
        <>
          {wahl === 'fachbereich' && optionen && optionen.bereiche.length > 1 && (
            <fieldset className="space-y-1">
              <legend className="sr-only">Bereiche</legend>
              {optionen.bereiche.map((b) => (
                <Label key={b.id} htmlFor={`teilen-bereich-${b.id}`} className="flex min-h-11 cursor-pointer items-center gap-3 font-normal">
                  <Checkbox id={`teilen-bereich-${b.id}`} checked={bereiche.some((x) => x.id === b.id)} onCheckedChange={(an) => waehleBereich(b, an === true)} />
                  {b.name}
                </Label>
              ))}
              {bereiche.length === 0 && <p className="text-sm text-ws-orange">{TEILEN_TEXTE.bereichFehlt}</p>}
            </fieldset>
          )}

          {wahl === 'ausgewaehlte' && (
            <div className="space-y-2">
              <PersonenWahl personen={personen} setPersonen={aenderePersonen} />
              {personen.length === 0 && <p className="text-sm text-ws-orange">{TEILEN_TEXTE.personFehlt}</p>}
            </div>
          )}

          {titelFehlt && (
            <div className="space-y-2">
              <Label htmlFor="teilen-titel">Titel fürs Regal</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="teilen-titel"
                  value={titel}
                  onChange={(e) => setTitel(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && mitTitelTeilen()}
                  maxLength={TITEL_MAX}
                  aria-describedby="teilen-titel-hinweis"
                  aria-invalid={!titelOk}
                  className={`${FELD} flex-1`}
                />
                <Button type="button" variant="outline" onClick={mitTitelTeilen} disabled={!titelOk} className={`${NEBENAKTION} px-5`}>
                  {TEILEN_TEXTE.titelTeilen}
                </Button>
              </div>
              <p id="teilen-titel-hinweis" className="text-sm text-ws-muted">
                {HINWEIS_TITEL_REGAL}
              </p>
            </div>
          )}

          {geteilt && optionen && (
            <Collapsible open={mehrOffen} onOpenChange={setMehrOffen}>
              <CollapsibleTrigger className="flex min-h-11 items-center gap-1 rounded-lg text-sm font-medium text-ws-muted hover:text-ws-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green">
                <ChevronDown className={`size-4 transition-transform ${mehrOffen ? 'rotate-180' : ''}`} aria-hidden />
                {TEILEN_TEXTE.mehrZumRegal}
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-4 pt-2">
                <div className="space-y-2">
                  <Label htmlFor="teilen-fach">Fach (freiwillig)</Label>
                  <Select
                    value={ist.fachId ?? KEIN_FACH}
                    onValueChange={(f) => void anwenden({ ...ist, fachId: f === KEIN_FACH ? null : f })}
                  >
                    <SelectTrigger id="teilen-fach" className={FELD}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className={MENUE}>
                      <SelectItem value={KEIN_FACH} className="min-h-11">
                        Kein Fach
                      </SelectItem>
                      {optionen.faecher.map((f) => (
                        <SelectItem key={f.id} value={f.id} className="min-h-11">
                          {f.name}
                          {f.eigen ? ' · dein Fach' : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teilen-notiz">Notiz (freiwillig)</Label>
                  <Textarea
                    id="teilen-notiz"
                    value={notiz}
                    onChange={(e) => setNotiz(e.target.value)}
                    onBlur={() => notiz.trim() !== ist.notiz.trim() && void anwenden({ ...ist, notiz })}
                    maxLength={NOTIZ_MAX}
                    rows={2}
                    placeholder="z. B. Für Stufe 11, ca. 2 Doppelstunden"
                    className="rounded-xl border-ws-line bg-ws-bg text-ws-text placeholder:text-ws-faint focus-visible:ring-ws-green"
                  />
                  <p className="text-right text-xs text-ws-faint" aria-live="polite">
                    {notiz.length} / {NOTIZ_MAX}
                  </p>
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}
        </>
      )}

      <AlertDialog
        open={nurIchFrage}
        onOpenChange={(o) => {
          if (o) return
          setNurIchFrage(false)
          if (!nurIchBestaetigt.current) zeige(istRef.current)
          nurIchBestaetigt.current = false
        }}
      >
        <AlertDialogContent className="rounded-2xl border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>{TEILEN_TEXTE.nurIchTitel}</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">{LINK_TEXTE.fremdeLinksHinweis}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={NEBENAKTION}>
              Abbrechen
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                nurIchBestaetigt.current = true
                void anwenden(NUR_ICH, { rueckgaengig: true })
              }}
              className="min-h-11 rounded-xl bg-ws-red font-semibold text-ws-on-accent hover:bg-ws-red-hover"
            >
              {TEILEN_TEXTE.nurIchAktion}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Zeile>
  )
}

// ── Für Azubis (Link) und Lösungen (Link) ───────────────────────────────────

/**
 * Schalter für einen Link. Der Schalter zeigt sofort den gewünschten Stand; die Aufrufe
 * laufen nacheinander, bis der Server ihn erreicht hat. So gilt bei an–aus–an am Ende
 * der letzte Stand, und weil „wieder an“ denselben Code nimmt, entsteht kein zweiter Link.
 */
export function LinkZeile({
  ablaufId,
  art,
  gesperrt,
  geaendert,
  weg,
}: {
  ablaufId: string
  art: LinkArt
  /** Text = Zeile nicht bedienbar, mit diesem Grund */
  gesperrt: string | null
  geaendert: (s: LinkStand | null) => void
  weg: () => void
}) {
  const azubis = art === 'azubis'
  const [stand, setStand] = useState<LinkStand | null | undefined>(gesperrt ? null : undefined)
  const [soll, setSoll] = useState(false)
  const [ladeFehler, setLadeFehler] = useState<string | null>(null)
  const [herkunft, setHerkunft] = useState('')
  const sollRef = useRef(false)
  const istRef = useRef<LinkStand | null>(null)
  /** Zuletzt abgeschalteter Code: An-Schalten nimmt ihn zurück statt einen neuen zu erzeugen */
  const letzterCode = useRef<string | null>(null)
  const laeuft = useRef(false)

  function setzeStand(s: LinkStand | null) {
    istRef.current = s
    setStand(s)
  }

  async function lade() {
    setLadeFehler(null)
    try {
      const s = (await ladeLink(ablaufId, art)).link
      setzeStand(s)
      sollRef.current = !!s
      setSoll(!!s)
    } catch (e) {
      if (materialWeg(e)) return weg()
      setLadeFehler(meldung(e))
    }
  }

  useEffect(() => {
    setHerkunft(window.location.origin)
    if (!gesperrt) void lade()
    // Beim Öffnen einmal laden
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function anschalten(): Promise<LinkStand> {
    const code = letzterCode.current
    if (code) {
      try {
        return (await schalteLinkWiederAn(ablaufId, code, art)).link
      } catch (e) {
        // Zu spät oder schon ein neuer: dann eben ein neuer Link
        if (!(e instanceof WerkzeugFehler) || e.status !== 409) throw e
      }
    }
    return (await erzeugeLink(ablaufId, art)).link
  }

  async function rueckgaengig(code: string) {
    try {
      const { link } = await schalteLinkWiederAn(ablaufId, code, art)
      letzterCode.current = null
      sollRef.current = true
      setSoll(true)
      setzeStand(link)
      geaendert(link)
      toast.success(TEILEN_TEXTE.zurueck)
    } catch (e) {
      toast.error(meldung(e))
    }
  }

  /** Arbeitet, bis der Server den gewünschten Stand hat */
  async function abgleichen() {
    if (laeuft.current) return
    laeuft.current = true
    try {
      while (sollRef.current !== !!istRef.current) {
        if (sollRef.current) {
          const link = await anschalten()
          letzterCode.current = null
          setzeStand(link)
          geaendert(link)
          if (sollRef.current) {
            if (await kopiereLinkAdresse(link.code, art)) toast.success(LINK_TEXTE.kopiert)
            else toast.success('Link an. Markiere ihn zum Kopieren.')
          }
        } else {
          const code = istRef.current!.code
          await schalteLinkAb(ablaufId, art)
          letzterCode.current = code
          setzeStand(null)
          geaendert(null)
          if (!sollRef.current) {
            toast.success(TEILEN_TEXTE.abgeschaltet, {
              duration: RUECKGAENGIG_MS,
              action: { label: TEILEN_TEXTE.rueckgaengig, onClick: () => void rueckgaengig(code) },
            })
          }
        }
      }
    } catch (e) {
      if (materialWeg(e)) return weg()
      toast.error(meldung(e))
      sollRef.current = !!istRef.current
      setSoll(!!istRef.current)
    } finally {
      laeuft.current = false
    }
  }

  function schalte(an: boolean) {
    sollRef.current = an
    setSoll(an)
    void abgleichen()
  }

  const name = azubis ? TEILEN_TEXTE.azubis : TEILEN_TEXTE.loesungen
  const hinweis = azubis ? (
    <span>
      {TEILEN_TEXTE.azubisHinweis}{' '}
      <Popover>
        <PopoverTrigger className="rounded font-medium text-ws-blue underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green">
          {TEILEN_TEXTE.mehrDazu}
        </PopoverTrigger>
        <PopoverContent className={`${MENUE} max-w-xs text-sm leading-relaxed`}>{LINK_TEXTE.hinweisFortschritt}</PopoverContent>
      </Popover>
    </span>
  ) : (
    TEILEN_TEXTE.loesungenHinweis
  )

  const bedienung = (
    <Switch
      checked={gesperrt ? false : soll}
      onCheckedChange={schalte}
      disabled={!!gesperrt || stand === undefined || !!ladeFehler}
      aria-label={name}
      aria-describedby={gesperrt ? `teilen-${art}-grund` : undefined}
    />
  )

  const adresse = stand && herkunft ? linkAdresse(herkunft, stand.code, art) : ''

  return (
    <Zeile id={`teilen-${art}`} name={name} hinweis={hinweis} bedienung={bedienung}>
      {gesperrt ? (
        <p id={`teilen-${art}-grund`} className="flex items-start gap-2 text-sm text-ws-muted">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
          {gesperrt}
        </p>
      ) : ladeFehler ? (
        <AdminErrorState message={ladeFehler} onRetry={() => void lade()} />
      ) : stand && soll ? (
        <div className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              readOnly
              value={adresse}
              aria-label={azubis ? 'Dein Link für Azubis' : 'Dein Link zu den Lösungen'}
              onFocus={(e) => e.currentTarget.select()}
              className={`${FELD} flex-1 text-sm`}
            />
            <Button
              type="button"
              variant="outline"
              onClick={async () =>
                (await kopiereLinkAdresse(stand.code, art))
                  ? toast.success(LINK_TEXTE.kopiert)
                  : toast.error('Kopieren hat nicht geklappt. Markiere den Link und kopiere ihn selbst.')
              }
              className={`${NEBENAKTION} px-4`}
            >
              {LINK_TEXTE.kopieren}
              <span className="sr-only">: {name}</span>
            </Button>
            {azubis && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" size="icon" aria-label={TEILEN_TEXTE.qrZeigen} className={`${NEBENAKTION} size-11 shrink-0`}>
                    <QrCode className="size-5" aria-hidden />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className={`${MENUE} w-auto`}>
                  <div className="rounded-xl bg-white p-2">
                    <QRCodeSVG value={adresse} size={160} role="img" aria-label="QR-Code zum Link für Azubis" />
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
          <p className="text-sm text-ws-muted" aria-live="polite">
            {aufrufeText(stand.aufrufe)}
          </p>
        </div>
      ) : null}
    </Zeile>
  )
}

// ── Personenwahl ────────────────────────────────────────────────────────────

/** Suchfeld für Kolleginnen und Kollegen; die Ausgewählten stehen als Chips mit ✕ darunter */
function PersonenWahl({ personen, setPersonen }: { personen: FreigabePerson[]; setPersonen: (neu: FreigabePerson[]) => void }) {
  const [eingabe, setEingabe] = useState('')
  const [treffer, setTreffer] = useState<{ id: string; name: string }[]>([])
  /** Zu welchem Suchbegriff die Treffer gehören (sonst zeigen wir „nichts gefunden“ zu früh) */
  const [gesuchtFuer, setGesuchtFuer] = useState('')
  const [sucheFehler, setSucheFehler] = useState<string | null>(null)

  const begriff = eingabe.trim()

  // Erst nach kurzer Pause fragen; die Abfrage startet im Zeitgeber, nicht im Effekt selbst
  useEffect(() => {
    if (begriff.length < 2) return
    let aktuell = true
    const t = setTimeout(() => {
      sucheLehrkraefte(begriff)
        .then((l) => {
          if (!aktuell) return
          setTreffer(l)
          setSucheFehler(null)
          setGesuchtFuer(begriff)
        })
        .catch((e) => {
          if (!aktuell) return
          setSucheFehler(meldung(e))
          setGesuchtFuer(begriff)
        })
    }, SUCH_PAUSE_MS)
    return () => {
      aktuell = false
      clearTimeout(t)
    }
  }, [begriff])

  const gewaehlt = new Set(personen.map((p) => p.id))
  // Treffer und Fehler zählen nur zum Begriff, zu dem sie gehören
  const aktuellGesucht = begriff.length >= 2 && gesuchtFuer === begriff
  const frei = aktuellGesucht ? treffer.filter((t) => !gewaehlt.has(t.id)) : []
  const voll = personen.length >= MAX_PERSONEN

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ws-faint" aria-hidden />
        <Input
          type="search"
          value={eingabe}
          onChange={(e) => setEingabe(e.target.value)}
          placeholder={voll ? `Höchstens ${MAX_PERSONEN} Personen` : 'Name der Kollegin oder des Kollegen'}
          aria-label="Lehrkräfte suchen"
          disabled={voll}
          maxLength={60}
          className={`${FELD} pl-9`}
        />
      </div>

      {aktuellGesucht && sucheFehler && (
        <p role="alert" className="text-sm text-ws-red">
          {sucheFehler}
        </p>
      )}
      {aktuellGesucht && !sucheFehler && frei.length === 0 && <p className="text-sm text-ws-muted">Keine passende Lehrkraft gefunden.</p>}
      {frei.length > 0 && (
        <ul className="max-h-44 overflow-y-auto rounded-xl border border-ws-line" aria-label="Suchergebnisse">
          {frei.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => {
                  setPersonen([...personen, { id: t.id, name: t.name, aktiv: true }])
                  setEingabe('')
                  setTreffer([])
                }}
                className="min-h-11 w-full px-3 text-left text-sm hover:bg-ws-raised focus-visible:bg-ws-raised focus-visible:outline-none"
              >
                {t.name}
              </button>
            </li>
          ))}
        </ul>
      )}

      {personen.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Ausgewählte Personen">
          {personen.map((p) => (
            <li
              key={p.id}
              className={`flex min-h-11 items-center gap-1 rounded-full border py-1 pl-3 pr-1 text-sm ${
                p.aktiv ? 'border-ws-line bg-ws-bg' : 'border-ws-orange/30 bg-ws-orange/15 text-ws-orange'
              }`}
            >
              <span className="max-w-48 truncate" title={p.name}>
                {p.name}
              </span>
              {!p.aktiv && <span className="text-xs">kein Zugang mehr</span>}
              <button
                type="button"
                onClick={() => setPersonen(personen.filter((x) => x.id !== p.id))}
                aria-label={`${p.name} entfernen`}
                className="flex size-9 items-center justify-center rounded-full hover:bg-ws-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-ws-faint">
        {personen.length} von {MAX_PERSONEN} Personen
      </p>
    </div>
  )
}
