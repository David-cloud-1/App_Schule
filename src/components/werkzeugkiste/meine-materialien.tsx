'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Blocks,
  CircleAlert,
  Download,
  Eye,
  FileDown,
  FilePenLine,
  Globe,
  Library,
  ListChecks,
  Loader2,
  MoreHorizontal,
  PencilLine,
  PencilRuler,
  Play,
  Repeat,
  Search,
  SearchX,
  Share2,
  Trash2,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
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
import { AdminSegmented } from '@/components/admin/admin-segmented'
import { HAUPTAKTION, NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { LinkDialog, type LinkZiel } from '@/components/werkzeugkiste/link-fuer-alle'
import { TeilenDialog, type TeilenZiel } from '@/components/werkzeugkiste/teilen-dialog'
import { LoesungenDialog } from '@/components/werkzeugkiste/loesungen-dialog'
import { VorschauDialog } from '@/components/werkzeugkiste/vorschau-dialog'
import { ablaufHref, EIGENE_SEITE, neuerAblaufHref, WERKZEUGE } from '@/lib/werkzeugkiste'
import {
  antwortHref,
  benenneMaterialUm,
  downloadHref,
  ladeDatei,
  kopiereFuerAnderesWerkzeug,
  kopiereAlsSeite,
  ladeMaterialien,
  loescheAblauf,
  WerkzeugFehler,
} from '@/lib/werkzeugkiste-api'
import {
  anderesWerkzeugErlaubt,
  entwurfStand,
  formatiereSpeicher,
  loeschHinweis,
  relativesDatum,
  speicherStand,
  TITEL_MAX,
  ueberarbeitenErlaubt,
  untertitel,
  vonName,
  werkzeugName,
  HERKUNFT_FILTER,
  type HerkunftFilter,
  type MaterialListe,
  type MaterialZeile,
} from '@/lib/werkzeugkiste-materialien'
import { kannLinkHaben, LINK_TEXTE, type LinkStand } from '@/lib/werkzeugkiste-links'
import { regalPill, type MaterialRegal } from '@/lib/werkzeugkiste-regal'
import { bearbeitenHref, istEditierbar } from '@/lib/werkzeugkiste-editor'

const FELD = 'min-h-11 rounded-xl border-ws-line bg-ws-surface text-ws-text focus:ring-ws-green'
const MENUE = 'border-ws-line bg-ws-surface text-ws-text'
/** Wartezeit nach dem letzten Tippen im Suchfeld */
const SUCH_PAUSE_MS = 300
const ALLE = 'alle'

const FEHLER_ALLGEMEIN = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const meldung = (e: unknown) => (e instanceof WerkzeugFehler ? e.message : FEHLER_ALLGEMEIN)

/**
 * Reiter „Meine Materialien“ (PROJ-52, Paket 1). Zeigt Entwürfe (oben) und
 * fertige Materialien der angemeldeten Lehrkraft, mit Suche, Werkzeug-Filter
 * und „Mehr laden“ ab 50 Einträgen. Auf dem Handy wird jede Zeile zur Karte.
 *
 * `onLeer` meldet der Seite, ob die Ablage ganz leer ist — dann steht die
 * Hauptaktion nur im Leerzustand und nicht zusätzlich im Seitenkopf.
 */
export function MeineMaterialien({ onLeer, onLeereSeite }: { onLeer?: (leer: boolean) => void; onLeereSeite?: () => void }) {
  const [eingabe, setEingabe] = useState('')
  const [suche, setSuche] = useState('')
  const [werkzeug, setWerkzeug] = useState(ALLE)
  /** „Nur öffentliche“ (PROJ-67): nur Materialien mit aktivem Link für alle */
  const [nurOeffentlich, setNurOeffentlich] = useState(false)
  /** PROJ-100: selbst erstellt oder Kopie aus dem Regal */
  const [herkunft, setHerkunft] = useState<HerkunftFilter>('alle')

  const [liste, setListe] = useState<MaterialListe | null>(null)
  const [laedt, setLaedt] = useState(true)
  const [ladtMehr, setLadtMehr] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const [mehrFehler, setMehrFehler] = useState<string | null>(null)
  const seite = useRef(1)
  /** Verwirft Antworten veralteter Abfragen (schnelles Tippen, Filterwechsel) */
  const abfrageNr = useRef(0)

  const [vorschau, setVorschau] = useState<MaterialZeile | null>(null)
  /** PROJ-136: Material, dessen Lösungen gerade offen sind */
  const [loesungen, setLoesungen] = useState<MaterialZeile | null>(null)
  const [umbenennen, setUmbenennen] = useState<MaterialZeile | null>(null)
  const [loeschen, setLoeschen] = useState<MaterialZeile | null>(null)
  const [teilen, setTeilen] = useState<TeilenZiel | null>(null)
  const [linkZiel, setLinkZiel] = useState<LinkZiel | null>(null)
  const [alsSeite, setAlsSeite] = useState<MaterialZeile | null>(null)

  // Suchfeld: erst nach kurzer Pause abfragen
  useEffect(() => {
    const t = setTimeout(() => setSuche(eingabe), SUCH_PAUSE_MS)
    return () => clearTimeout(t)
  }, [eingabe])

  const lade = useCallback(async () => {
    const nr = ++abfrageNr.current
    seite.current = 1
    setLaedt(true)
    setFehler(null)
    setMehrFehler(null)
    try {
      const daten = await ladeMaterialien({ suche, werkzeug: werkzeug === ALLE ? '' : werkzeug, seite: 1, nurOeffentlich, herkunft })
      if (nr !== abfrageNr.current) return
      setListe(daten)
    } catch (e) {
      if (nr !== abfrageNr.current) return
      setFehler(meldung(e))
    } finally {
      if (nr === abfrageNr.current) setLaedt(false)
    }
  }, [suche, werkzeug, nurOeffentlich, herkunft])

  useEffect(() => {
    void lade()
  }, [lade])

  async function ladeMehr() {
    const nr = abfrageNr.current
    setLadtMehr(true)
    setMehrFehler(null)
    try {
      const daten = await ladeMaterialien({ suche, werkzeug: werkzeug === ALLE ? '' : werkzeug, seite: seite.current + 1, nurOeffentlich, herkunft })
      if (nr !== abfrageNr.current) return
      seite.current += 1
      setListe((alt) => (alt ? { ...daten, eintraege: [...alt.eintraege, ...daten.eintraege] } : daten))
    } catch (e) {
      if (nr === abfrageNr.current) setMehrFehler(meldung(e))
    } finally {
      setLadtMehr(false)
    }
  }

  const gefiltert = suche.trim() !== '' || werkzeug !== ALLE || nurOeffentlich || herkunft !== 'alle'
  const komplettLeer = !laedt && !fehler && !!liste && liste.eintraege.length === 0 && !gefiltert

  useEffect(() => {
    onLeer?.(komplettLeer)
  }, [komplettLeer, onLeer])

  function zuruecksetzen() {
    setEingabe('')
    setSuche('')
    setWerkzeug(ALLE)
    setNurOeffentlich(false)
    setHerkunft('alle')
  }

  function entferne(id: string) {
    setListe((alt) => (alt ? { ...alt, eintraege: alt.eintraege.filter((z) => z.id !== id), gesamt: Math.max(0, alt.gesamt - 1) } : alt))
  }

  function setzeTitel(id: string, titel: string) {
    setListe((alt) => (alt ? { ...alt, eintraege: alt.eintraege.map((z) => (z.id === id ? { ...z, titel } : z)) } : alt))
  }

  function setzeRegal(id: string, regal: MaterialRegal | null) {
    setListe((alt) => (alt ? { ...alt, eintraege: alt.eintraege.map((z) => (z.id === id ? { ...z, regal } : z)) } : alt))
  }

  /** Link für alle wurde erzeugt oder abgeschaltet: Kennzeichen in der Liste nachziehen */
  function setzeOeffentlich(id: string, stand: LinkStand | null) {
    setListe((alt) => {
      if (!alt) return alt
      // Im Filter „Nur öffentliche“ verschwindet ein abgeschalteter Link aus der Liste
      if (stand === null && nurOeffentlich) {
        return { ...alt, eintraege: alt.eintraege.filter((z) => z.id !== id), gesamt: Math.max(0, alt.gesamt - 1) }
      }
      return {
        ...alt,
        eintraege: alt.eintraege.map((z) => (z.id === id ? { ...z, oeffentlich: stand ? { aufrufe: stand.aufrufe } : null } : z)),
      }
    })
  }

  const speicher = liste ? speicherStand(liste.speicher) : null

  if (!liste && laedt) return <AdminLoadingState variant="list" rows={5} label="Materialien werden geladen …" />
  if (!liste && fehler) return <AdminErrorState message={fehler} onRetry={() => void lade()} />

  if (komplettLeer) {
    return (
      <AdminEmptyState
        icon={Library}
        title="Noch kein Material erstellt."
        description="Lade ein Skript hoch oder baue eine Seite selbst. Dein fertiges Material landet danach automatisch hier."
        action={
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Button asChild className={HAUPTAKTION}>
              <Link href={neuerAblaufHref()}>
                <Upload className="mr-2 size-5" aria-hidden />
                Skript hochladen
              </Link>
            </Button>
            {onLeereSeite && (
              <Button variant="outline" onClick={onLeereSeite} className={`${NEBENAKTION} px-5`}>
                <PencilRuler className="mr-2 size-5" aria-hidden />
                Eigene Seite bauen
              </Button>
            )}
          </div>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      {speicher?.hinweis && liste && (
        <div role="status" className="flex items-start gap-3 rounded-2xl border border-ws-orange/30 bg-ws-orange/10 p-4 text-sm">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-ws-orange" aria-hidden />
          <p className="leading-relaxed">
            {speicher.voll
              ? 'Dein Speicher ist voll. Neue Materialien kannst du erst wieder erstellen, wenn du Altes löschst.'
              : `Dein Speicher ist zu ${speicher.prozent} % voll (${formatiereSpeicher(liste.speicher.genutztBytes)} von ${formatiereSpeicher(liste.speicher.grenzeBytes)}). Lösche Altes, damit du weiter Material erstellen kannst.`}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ws-faint" aria-hidden />
          <Input
            type="search"
            value={eingabe}
            onChange={(e) => setEingabe(e.target.value)}
            placeholder="Titel oder Skript suchen"
            aria-label="Materialien durchsuchen"
            maxLength={100}
            className="min-h-11 rounded-xl border-ws-line bg-ws-surface pl-9 text-ws-text placeholder:text-ws-faint focus-visible:ring-ws-green"
          />
        </div>
        <Select value={werkzeug} onValueChange={setWerkzeug}>
          <SelectTrigger aria-label="Nach Werkzeug filtern" className={`${FELD} sm:w-56`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={MENUE}>
            <SelectItem value={ALLE} className="min-h-11">
              Alle Werkzeuge
            </SelectItem>
            {WERKZEUGE.filter((w) => w.aktiv || w.ohneAblauf).map((w) => (
              <SelectItem key={w.id} value={w.id} className="min-h-11">
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label
          htmlFor="wk-nur-oeffentlich"
          className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-ws-line bg-ws-surface px-3 text-sm font-normal"
        >
          <Checkbox id="wk-nur-oeffentlich" checked={nurOeffentlich} onCheckedChange={(an) => setNurOeffentlich(an === true)} />
          Nur mit Azubi-Link
        </Label>
        <AdminSegmented value={herkunft} onChange={setHerkunft} options={HERKUNFT_FILTER} ariaLabel="Nach Herkunft filtern" />
      </div>

      {fehler ? (
        <AdminErrorState message={fehler} onRetry={() => void lade()} />
      ) : laedt ? (
        <AdminLoadingState variant="list" rows={4} label="Materialien werden geladen …" />
      ) : liste && liste.eintraege.length === 0 ? (
        <AdminEmptyState
          icon={SearchX}
          title="Nichts gefunden"
          description="Zu deiner Suche gibt es kein Material. Prüfe die Schreibweise oder setze die Suche zurück."
          action={
            <Button variant="outline" onClick={zuruecksetzen} className={`${NEBENAKTION} px-5`}>
              Suche zurücksetzen
            </Button>
          }
        />
      ) : (
        liste && (
          <>
            <p className="sr-only" aria-live="polite">
              {liste.gesamt} {liste.gesamt === 1 ? 'Eintrag' : 'Einträge'}
            </p>

            {/* Desktop und Tablet: Tabelle im Rahmen, erste Spalte steht */}
            <div className="ws-table-scroll ws-table-sticky hidden overflow-hidden rounded-2xl border border-ws-line bg-ws-surface md:block">
              <Table>
                <TableHeader>
                  <TableRow className="border-ws-line bg-ws-bg hover:bg-ws-bg">
                    <TableHead className="text-ws-muted">Titel</TableHead>
                    <TableHead className="text-ws-muted">Werkzeug</TableHead>
                    <TableHead className="text-ws-muted">Von</TableHead>
                    <TableHead className="text-ws-muted">Fürs Kollegium (Regal)</TableHead>
                    <TableHead className="text-ws-muted">Erstellt</TableHead>
                    <TableHead className="text-right text-ws-muted">Aktionen</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {liste.eintraege.map((z) => (
                    <TableRow key={z.id} className="border-ws-line hover:bg-ws-bg/40">
                      <TableCell className="max-w-xs align-top">
                        <TitelZelle z={z} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap align-top text-ws-muted">{werkzeugName(z.werkzeug)}</TableCell>
                      <TableCell className="max-w-48 align-top">
                        <VonZelle z={z} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap align-top">
                        {z.art === 'material' && <RegalText regal={z.regal} />}
                      </TableCell>
                      <TableCell className="whitespace-nowrap align-top text-ws-text">{relativesDatum(z.erstelltAm)}</TableCell>
                      <TableCell className="align-top">
                        <div className="flex items-center justify-end gap-2">
                          <Hauptknopf z={z} />
                          <DownloadSymbol z={z} />
                          <BaukastenKnopf z={z} setAlsSeite={setAlsSeite} />
                          <ZeilenMenue z={z} setVorschau={setVorschau} setLoesungen={setLoesungen} setUmbenennen={setUmbenennen} setLoeschen={setLoeschen} setTeilen={setTeilen} setLink={setLinkZiel} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Handy: jede Zeile eine Karte */}
            <ul className="space-y-3 md:hidden">
              {liste.eintraege.map((z) => (
                <li key={z.id} className="space-y-3 rounded-2xl border border-ws-line bg-ws-surface p-4">
                  <TitelZelle z={z} />
                  <p className="text-sm text-ws-muted">
                    {werkzeugName(z.werkzeug)} · <span className="text-ws-text">{relativesDatum(z.erstelltAm)}</span>
                  </p>
                  {z.art === 'material' && (
                    <p className="flex min-w-0 gap-1 text-sm text-ws-muted">
                      <span className="shrink-0">Von:</span>
                      <VonZelle z={z} />
                    </p>
                  )}
                  {z.art === 'material' && (
                    <p className="flex min-w-0 gap-1 text-sm text-ws-muted">
                      <span className="shrink-0">Fürs Kollegium (Regal):</span>
                      <RegalText regal={z.regal} />
                    </p>
                  )}
                  <div className="flex items-center gap-2">
                    <Hauptknopf z={z} voll />
                    <DownloadSymbol z={z} />
                    <BaukastenKnopf z={z} setAlsSeite={setAlsSeite} />
                    <ZeilenMenue z={z} setVorschau={setVorschau} setLoesungen={setLoesungen} setUmbenennen={setUmbenennen} setLoeschen={setLoeschen} setTeilen={setTeilen} setLink={setLinkZiel} />
                  </div>
                </li>
              ))}
            </ul>

            {mehrFehler && (
              <p role="alert" className="text-center text-sm text-ws-red">
                {mehrFehler}
              </p>
            )}
            {liste.hatMehr && (
              <div className="flex justify-center">
                <Button variant="outline" onClick={() => void ladeMehr()} disabled={ladtMehr} className={`${NEBENAKTION} px-6`}>
                  {ladtMehr && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
                  Mehr laden
                </Button>
              </div>
            )}
          </>
        )
      )}

      {vorschau && (
        <VorschauDialog key={vorschau.id} ablaufId={vorschau.id} titel={vorschau.titel} offen onOpenChange={(offen) => !offen && setVorschau(null)} />
      )}
      {loesungen && (
        <LoesungenDialog
          key={loesungen.id}
          quelle={{ art: 'eigen', id: loesungen.id }}
          titel={loesungen.titel}
          eigenes
          schliessen={() => setLoesungen(null)}
        />
      )}
      <UmbenennenDialog
        key={umbenennen?.id ?? 'umbenennen'}
        zeile={umbenennen}
        schliessen={() => setUmbenennen(null)}
        gespeichert={(id, titel) => {
          setzeTitel(id, titel)
          setUmbenennen(null)
          toast.success('Titel geändert')
        }}
      />
      <AlsSeiteDialog zeile={alsSeite} schliessen={() => setAlsSeite(null)} />
      <LinkDialog ziel={linkZiel} schliessen={() => setLinkZiel(null)} geaendert={setzeOeffentlich} />
      <TeilenDialog
        ziel={teilen}
        linkGeaendert={setzeOeffentlich}
        schliessen={() => setTeilen(null)}
        gespeichert={(id, regal) => {
          setzeRegal(id, regal)
          setTeilen(null)
        }}
      />
      <LoeschenDialog
        key={loeschen?.id ?? 'loeschen'}
        zeile={loeschen}
        schliessen={() => setLoeschen(null)}
        geloescht={(id) => {
          entferne(id)
          setLoeschen(null)
          toast.success('Material gelöscht')
        }}
      />
    </div>
  )
}

/** Spalte „Regal“: wer das Material sieht (privat · Fachbereich · alle · N Personen) */
function RegalText({ regal }: { regal: MaterialRegal | null | undefined }) {
  // Text statt Pille: höchstens zwei Pillen je Zeile (PROJ-135)
  const p = regalPill(regal)
  const ton = { still: 'text-ws-muted', an: 'text-ws-text', warnung: 'font-medium text-ws-orange' }[p.ton]
  return <span className={`text-sm ${ton}`}>{p.text}</span>
}

/** PROJ-100: wer das Material angelegt hat – „Ich“ oder der Name (bzw. die E-Mail) aus dem Regal */
function VonZelle({ z }: { z: MaterialZeile }) {
  if (z.art === 'entwurf') return <span className="text-ws-faint">–</span>
  const name = vonName(z)
  return (
    <span className={`block truncate ${z.ausRegal ? 'text-ws-text' : 'text-ws-muted'}`} title={z.ausRegal ? `Aus dem Regal von ${name}` : 'Von dir erstellt'}>
      {name}
    </span>
  )
}

/** Titel, darunter Format · aus Skript bzw. Stand des Entwurfs */
function TitelZelle({ z }: { z: MaterialZeile }) {
  const entwurf = z.art === 'entwurf'
  const frist = entwurf ? loeschHinweis(z.laeuftAbAm) : null
  const klein = entwurf ? entwurfStand(z.schritt) : untertitel(z)
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        {entwurf && (
          <Badge className="rounded-full border border-ws-line bg-ws-raised px-2.5 py-0.5 text-xs font-semibold text-ws-muted hover:bg-ws-raised">
            Entwurf
          </Badge>
        )}
        {z.entwurfOffen && (
          <Badge
            title="Im Baukasten gibt es Änderungen, die Azubis und Kollegium noch nicht sehen"
            className="rounded-full border border-ws-orange/30 bg-ws-orange/15 px-2.5 py-0.5 text-xs font-semibold text-ws-orange hover:bg-ws-orange/15"
          >
            Änderungen noch nicht übernommen
          </Badge>
        )}
        {z.oeffentlich && (
          <Badge
            title={`Für Azubis (Link): an · ${z.oeffentlich.aufrufe} ${z.oeffentlich.aufrufe === 1 ? 'Aufruf' : 'Aufrufe'}`}
            className="rounded-full border border-ws-green/30 bg-ws-green/15 px-2.5 py-0.5 text-xs font-semibold text-ws-green hover:bg-ws-green/15"
          >
            <Globe className="mr-1 size-3" aria-hidden />
            Für Azubis (Link): an
          </Badge>
        )}
        {hatBaukastenAlsHaupt(z) ? (
          <Link
            href={bearbeitenHref(z.id)}
            className="min-w-0 truncate rounded font-semibold text-ws-text hover:underline focus-visible:ring-2 focus-visible:ring-ws-green"
            title={z.titel}
          >
            {z.titel}
          </Link>
        ) : (
          <span className="min-w-0 truncate font-semibold text-ws-text" title={z.titel}>
            {z.titel}
          </span>
        )}
      </div>
      {klein && (
        <p className="truncate text-sm text-ws-muted" title={klein}>
          {klein}
        </p>
      )}
      {frist && <p className="text-sm font-medium text-ws-orange">{frist}</p>}
      {z.skriptEntfernt && !z.ausRegal && <p className="text-xs text-ws-faint">Skript entfernt</p>}
    </div>
  )
}

/** Entwurf: Fortsetzen · Material: Herunterladen (bei reinen Texten „Öffnen“) */
function Hauptknopf({ z, voll }: { z: MaterialZeile; voll?: boolean }) {
  const breite = voll ? 'flex-1' : ''
  // Zeilenaktion: Umriss, nie gefüllt grün. Grün ist nur die Aktion im Seitenkopf (PROJ-135)
  const haupt = `${NEBENAKTION} font-semibold ${breite}`
  if (z.art === 'entwurf') {
    return (
      <Button asChild variant="outline" className={haupt}>
        <Link href={ablaufHref(z.id, z.schritt)}>
          <Play className="mr-2 size-4" aria-hidden />
          Fortsetzen
          <span className="sr-only">: {z.titel}</span>
        </Link>
      </Button>
    )
  }
  if (hatBaukastenAlsHaupt(z)) {
    // PROJ-119: Der Baukasten ist die Hauptüberarbeitung – sichtbar, mit Wort, wie „Fortsetzen“
    return (
      <Button asChild variant="outline" className={haupt}>
        <Link href={bearbeitenHref(z.id)}>
          <Blocks className="mr-2 size-4" aria-hidden />
          Bearbeiten
          <span className="sr-only">: {z.titel}</span>
        </Link>
      </Button>
    )
  }
  if (z.nochNichtVeroeffentlicht) {
    // PROJ-94: Eine eigene Seite hat keinen Ablauf – statt „Öffnen“ steht nur „Bearbeiten“
    return (
      <Button asChild variant="outline" className={`${NEBENAKTION} ${breite}`}>
        <Link href={bearbeitenHref(z.id)}>
          <Blocks className="mr-2 size-4" aria-hidden />
          Bearbeiten
          <span className="sr-only">: {z.titel}</span>
        </Link>
      </Button>
    )
  }
  if (!z.hatDatei) {
    return (
      <Button asChild variant="outline" className={`${NEBENAKTION} ${breite}`}>
        <Link href={ablaufHref(z.id, 5)}>
          <Eye className="mr-2 size-4" aria-hidden />
          Öffnen
          <span className="sr-only">: {z.titel}</span>
        </Link>
      </Button>
    )
  }
  return (
    <Button asChild variant="outline" className={`${NEBENAKTION} ${breite}`}>
      <a
        href={downloadHref(z.id)}
        download
        onClick={(e) => {
          e.preventDefault()
          ladeDatei(z.id).catch((err) => toast.error(meldung(err)))
        }}
      >
        <Download className="mr-2 size-4" aria-hidden />
        Herunterladen
        <span className="sr-only">: {z.titel}</span>
      </a>
    </Button>
  )
}

/** PROJ-119: Bei Seiten mit Baukasten ist „Bearbeiten“ der Hauptknopf (Eintrag im Baukasten, keine KI-Neuerzeugung) */
function hatBaukastenAlsHaupt(z: MaterialZeile): boolean {
  return z.art === 'material' && z.baukasten === 'bearbeiten'
}

/** PROJ-119: Herunterladen als stilles Symbol neben „Bearbeiten“ – nur wenn es eine Datei gibt */
function DownloadSymbol({ z }: { z: MaterialZeile }) {
  if (!hatBaukastenAlsHaupt(z) || !z.hatDatei || z.nochNichtVeroeffentlicht) return null
  const label = `Herunterladen: ${z.titel}`
  return (
    <Button asChild variant="outline" size="icon" className="size-11 shrink-0 rounded-xl border-ws-line text-ws-muted hover:bg-ws-raised hover:text-ws-text">
      <a
        href={downloadHref(z.id)}
        download
        aria-label={label}
        title="Herunterladen"
        onClick={(e) => {
          e.preventDefault()
          ladeDatei(z.id).catch((err) => toast.error(meldung(err)))
        }}
      >
        <Download className="size-5" aria-hidden />
      </a>
    </Button>
  )
}

/**
 * Baukasten (PROJ-89): sichtbares Symbol neben der Hauptaktion. Bei einer
 * Interaktiven Seite öffnet es den Editor, bei H5P fragt es nach einer Kopie als Seite.
 */
function BaukastenKnopf({ z, setAlsSeite }: { z: MaterialZeile; setAlsSeite: (z: MaterialZeile) => void }) {
  if (z.art !== 'material' || !z.baukasten) return null
  if (hatBaukastenAlsHaupt(z)) return null // PROJ-119: steht schon als „Bearbeiten“ da
  const knopf = 'size-11 shrink-0 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text'
  const label = `Im Baukasten bearbeiten: ${z.titel}`
  if (z.baukasten === 'bearbeiten') {
    return (
      <Button asChild variant="ghost" size="icon" className={knopf}>
        <Link href={bearbeitenHref(z.id)} aria-label={label} title="Im Baukasten bearbeiten">
          <Blocks className="size-5" aria-hidden />
        </Link>
      </Button>
    )
  }
  return (
    <Button variant="ghost" size="icon" className={knopf} aria-label={label} title="Im Baukasten bearbeiten" onClick={() => setAlsSeite(z)}>
      <Blocks className="size-5" aria-hidden />
    </Button>
  )
}

/** H5P im Baukasten (E12): erst eine Kopie als Interaktive Seite, das Original bleibt */
function AlsSeiteDialog({ zeile, schliessen }: { zeile: MaterialZeile | null; schliessen: () => void }) {
  const [laeuft, setLaeuft] = useState(false)
  const [fehlertext, setFehlertext] = useState<string | null>(null)

  async function anlegen() {
    if (!zeile) return
    setLaeuft(true)
    setFehlertext(null)
    try {
      const { id } = await kopiereAlsSeite(zeile.id)
      window.location.href = bearbeitenHref(id)
    } catch (e) {
      setFehlertext(meldung(e))
      setLaeuft(false)
    }
  }

  return (
    <Dialog
      open={!!zeile}
      onOpenChange={(offen) => {
        if (!offen && !laeuft) {
          setFehlertext(null)
          schliessen()
        }
      }}
    >
      <DialogContent className="border-ws-line bg-ws-surface text-ws-text sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Als Interaktive Seite bearbeiten?</DialogTitle>
          <DialogDescription className="text-ws-muted">
            Der Editor arbeitet mit der Interaktiven Seite. Soll eine Kopie als Interaktive Seite angelegt werden? Dein
            H5P-Material bleibt unverändert.
          </DialogDescription>
        </DialogHeader>
        {fehlertext && (
          <p role="alert" className="text-sm text-ws-red">
            {fehlertext}
          </p>
        )}
        <DialogFooter className="gap-2 sm:gap-2">
          <Button variant="outline" className={NEBENAKTION} onClick={schliessen} disabled={laeuft}>
            Abbrechen
          </Button>
          <Button className={`${HAUPTAKTION} min-h-11 w-auto`} onClick={() => void anlegen()} disabled={laeuft}>
            {laeuft && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
            Kopie anlegen
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ZeilenMenue({
  z,
  setVorschau,
  setLoesungen,
  setUmbenennen,
  setLoeschen,
  setTeilen,
  setLink,
}: {
  z: MaterialZeile
  setVorschau: (z: MaterialZeile) => void
  setLoesungen: (z: MaterialZeile) => void
  setUmbenennen: (z: MaterialZeile) => void
  setLoeschen: (z: MaterialZeile) => void
  setTeilen: (ziel: TeilenZiel) => void
  setLink: (ziel: LinkZiel) => void
}) {
  const [kopiert, setKopiert] = useState(false)
  const entwurf = z.art === 'entwurf'
  const ueberarbeiten = ueberarbeitenErlaubt(z)
  const mitBaukasten = hatBaukastenAlsHaupt(z)
  const anderes = anderesWerkzeugErlaubt(z)
  // PROJ-94: Eigene Seiten haben weder Skript noch KI-Antwort, und bis zur ersten Veröffentlichung keine Datei
  const eigene = z.werkzeug === EIGENE_SEITE
  const erst = !!z.nochNichtVeroeffentlicht
  // PROJ-136: Bei Interaktiven Seiten ersetzt „Lösungen ansehen“ die Vorschau (gleiche Regel wie der Server)
  const interaktiv = !entwurf && istEditierbar({ werkzeug: z.werkzeug, status: 'fertig', format: z.format })
  const loesungenGesperrt = interaktiv ? (erst ? 'Erst Änderungen übernehmen' : null) : z.format === 'h5p' ? 'Nur bei Interaktiver Seite' : null
  const punkt = 'min-h-11 cursor-pointer gap-2 focus:bg-ws-raised focus:text-ws-text'

  async function anderesWerkzeugStarten() {
    setKopiert(true)
    try {
      const { ablauf } = await kopiereFuerAnderesWerkzeug(z.id)
      window.location.href = ablaufHref(ablauf.id, 2)
    } catch (e) {
      toast.error(meldung(e))
      setKopiert(false)
    }
  }

  return (
    // modal={false}: Sonst bleibt nach dem Öffnen eines Dialogs aus dem Menü die Seite gesperrt
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          disabled={kopiert}
          aria-label={`Weitere Aktionen für ${z.titel}`}
          className="size-11 shrink-0 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text"
        >
          {kopiert ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <MoreHorizontal className="size-5" aria-hidden />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={`${MENUE} min-w-64`}>
        {!entwurf && (interaktiv || z.format === 'h5p') && (
          <DropdownMenuItem
            disabled={!!loesungenGesperrt}
            className={`${punkt} ${loesungenGesperrt ? 'items-start' : ''}`}
            onSelect={() => setLoesungen(z)}
          >
            <ListChecks className={`size-4 ${loesungenGesperrt ? 'mt-0.5' : ''}`} aria-hidden />
            <span className="grid">
              Lösungen ansehen
              {loesungenGesperrt && <span className="text-xs text-ws-muted">{loesungenGesperrt}</span>}
            </span>
          </DropdownMenuItem>
        )}
        {!entwurf && !interaktiv && z.hatVorschau && (
          <DropdownMenuItem className={punkt} onSelect={() => setVorschau(z)}>
            <Eye className="size-4" aria-hidden />
            Vorschau ansehen
          </DropdownMenuItem>
        )}
        {!entwurf && !eigene && (
          <DropdownMenuItem asChild={ueberarbeiten.erlaubt} disabled={!ueberarbeiten.erlaubt} className={`${punkt} items-start`}>
            {ueberarbeiten.erlaubt ? (
              <Link href={ablaufHref(z.id, 4)}>
                <PencilLine className="size-4" aria-hidden />
                {mitBaukasten ? (
                  <span className="grid">
                    Mit KI neu erzeugen …
                    <span className="text-xs text-ws-muted">Baut die Seite aus dem Skript neu auf</span>
                  </span>
                ) : (
                  'Überarbeiten'
                )}
              </Link>
            ) : (
              <>
                <PencilLine className="mt-0.5 size-4" aria-hidden />
                <span className="grid">
                  {mitBaukasten ? 'Mit KI neu erzeugen …' : 'Überarbeiten'}
                  <span className="text-xs text-ws-muted">{ueberarbeiten.grund}</span>
                </span>
              </>
            )}
          </DropdownMenuItem>
        )}
        {!entwurf && !eigene && (
          <DropdownMenuItem
            disabled={!anderes.erlaubt}
            className={`${punkt} items-start`}
            onSelect={() => void anderesWerkzeugStarten()}
          >
            <Repeat className="mt-0.5 size-4" aria-hidden />
            <span className="grid">
              Gleiches Skript, anderes Werkzeug
              {!anderes.erlaubt && <span className="text-xs text-ws-muted">{anderes.grund}</span>}
            </span>
          </DropdownMenuItem>
        )}
        {!entwurf && erst && (
          <>
            <DropdownMenuItem disabled className={`${punkt} items-start`}>
              <Share2 className="mt-0.5 size-4" aria-hidden />
              <span className="grid">
                Fürs Kollegium (Regal) …
                <span className="text-xs text-ws-muted">Erst Änderungen übernehmen</span>
              </span>
            </DropdownMenuItem>
            <DropdownMenuItem disabled className={`${punkt} items-start`}>
              <Globe className="mt-0.5 size-4" aria-hidden />
              <span className="grid">
                {LINK_TEXTE.erzeugen} …
                <span className="text-xs text-ws-muted">Erst Änderungen übernehmen</span>
              </span>
            </DropdownMenuItem>
          </>
        )}
        {!entwurf && !erst && (
          <DropdownMenuItem className={punkt} onSelect={() => setTeilen({ id: z.id, titel: z.titel, linkMoeglich: kannLinkHaben(z.format, z.hatDatei) })}>
            <Share2 className="size-4" aria-hidden />
            Fürs Kollegium (Regal) …
          </DropdownMenuItem>
        )}
        {!entwurf && !erst && kannLinkHaben(z.format, z.hatDatei) && (
          <DropdownMenuItem className={punkt} onSelect={() => setLink({ id: z.id, titel: z.titel })}>
            <Globe className="size-4" aria-hidden />
            {z.oeffentlich ? 'Für Azubis (Link) …' : `${LINK_TEXTE.erzeugen} …`}
          </DropdownMenuItem>
        )}
        {!entwurf && (
          <DropdownMenuItem className={punkt} onSelect={() => setUmbenennen(z)}>
            <FilePenLine className="size-4" aria-hidden />
            Umbenennen
          </DropdownMenuItem>
        )}
        {!entwurf && z.hatAntwort && (
          <DropdownMenuItem asChild className={punkt}>
            <a href={antwortHref(z.id)} download>
              <FileDown className="size-4" aria-hidden />
              KI-Antwort herunterladen
            </a>
          </DropdownMenuItem>
        )}
        {!entwurf && <DropdownMenuSeparator className="bg-ws-line" />}
        <DropdownMenuItem className={`${punkt} text-ws-red focus:text-ws-red`} onSelect={() => setLoeschen(z)}>
          <Trash2 className="size-4" aria-hidden />
          Löschen
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function UmbenennenDialog({
  zeile,
  schliessen,
  gespeichert,
}: {
  zeile: MaterialZeile | null
  schliessen: () => void
  gespeichert: (id: string, titel: string) => void
}) {
  // Der Dialog wird je Material neu eingehängt (key), startet also immer mit dem bisherigen Titel
  const [titel, setTitel] = useState(zeile?.titel ?? '')
  const [speichert, setSpeichert] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)

  const sauber = titel.trim()
  const gesperrt = speichert || sauber.length === 0 || sauber === zeile?.titel

  async function speichern(e: React.FormEvent) {
    e.preventDefault()
    if (!zeile || gesperrt) return
    setSpeichert(true)
    setFehler(null)
    try {
      await benenneMaterialUm(zeile.id, sauber)
      gespeichert(zeile.id, sauber)
    } catch (err) {
      setFehler(meldung(err))
      setSpeichert(false)
    }
  }

  return (
    <Dialog open={!!zeile} onOpenChange={(offen) => !offen && schliessen()}>
      <DialogContent className="rounded-2xl border-ws-line bg-ws-surface text-ws-text">
        <form onSubmit={speichern} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Material umbenennen</DialogTitle>
            <DialogDescription className="text-ws-muted">Der neue Titel erscheint in deiner Liste. Die Datei bleibt gleich.</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="wk-material-titel">Titel</Label>
            <Input
              id="wk-material-titel"
              value={titel}
              onChange={(e) => setTitel(e.target.value)}
              maxLength={TITEL_MAX}
              autoComplete="off"
              className="min-h-11 rounded-xl border-ws-line bg-ws-bg text-ws-text focus-visible:ring-ws-green"
            />
            {fehler && (
              <p role="alert" className="text-sm text-ws-red">
                {fehler}
              </p>
            )}
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button type="button" variant="outline" onClick={schliessen} className={`${NEBENAKTION} px-5`}>
              Abbrechen
            </Button>
            <Button type="submit" disabled={gesperrt} className={HAUPTAKTION}>
              {speichert && <Loader2 className="mr-2 size-5 animate-spin" aria-hidden />}
              Speichern
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function LoeschenDialog({
  zeile,
  schliessen,
  geloescht,
}: {
  zeile: MaterialZeile | null
  schliessen: () => void
  geloescht: (id: string) => void
}) {
  const [laeuft, setLaeuft] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const entwurf = zeile?.art === 'entwurf'

  async function loesche() {
    if (!zeile) return
    setLaeuft(true)
    setFehler(null)
    try {
      await loescheAblauf(zeile.id)
      geloescht(zeile.id)
    } catch (e) {
      setFehler(meldung(e))
      setLaeuft(false)
    }
  }

  return (
    <AlertDialog open={!!zeile} onOpenChange={(offen) => !offen && !laeuft && schliessen()}>
      <AlertDialogContent className="rounded-2xl border-ws-line bg-ws-surface text-ws-text">
        <AlertDialogHeader>
          <AlertDialogTitle>{entwurf ? 'Entwurf löschen?' : 'Material endgültig löschen?'}</AlertDialogTitle>
          <AlertDialogDescription className="text-ws-muted">
            {entwurf
              ? 'Das hochgeladene Skript und alle Eingaben werden gelöscht.'
              : `„${zeile?.titel ?? ''}“ wird mit allen Dateien gelöscht. Das lässt sich nicht rückgängig machen.`}
            {!entwurf && zeile?.regal && !zeile.regal.entnommen && ' Das Material verschwindet auch aus dem Regal. Kopien, die andere schon angelegt haben, bleiben bestehen.'}
            {!entwurf && zeile?.oeffentlich && ` ${LINK_TEXTE.loeschenHinweis}`}
          </AlertDialogDescription>
          {fehler && (
            <p role="alert" className="text-sm text-ws-red">
              {fehler}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className={NEBENAKTION} disabled={laeuft}>
            Abbrechen
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              void loesche()
            }}
            disabled={laeuft}
            className="min-h-11 rounded-xl bg-ws-red font-semibold text-ws-on-accent hover:bg-ws-red-hover"
          >
            {laeuft && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
            Löschen
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
