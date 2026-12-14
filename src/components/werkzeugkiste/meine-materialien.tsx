'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Blocks,
  CircleAlert,
  Download,
  Eye,
  FileDown,
  FilePenLine,
  Library,
  ListChecks,
  Loader2,
  MoreHorizontal,
  PencilLine,
  PencilRuler,
  Play,
  Repeat,
  Share2,
  Trash2,
  Plus,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty, AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { useListFilters } from '@/hooks/use-list-filters'
import type { ListFilterDef } from '@/lib/list-filters'
import { HAUPTAKTION, NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { TeilenDialog, type TeilenZiel } from '@/components/werkzeugkiste/teilen-dialog'
import { LoesungenDialog } from '@/components/werkzeugkiste/loesungen-dialog'
import { VorschauDialog } from '@/components/werkzeugkiste/vorschau-dialog'
import { ablaufHref, EIGENE_SEITE, WERKZEUGE } from '@/lib/werkzeugkiste'
import { menueGruppen, type MenuePunkt } from '@/lib/werkzeugkiste-materialien-menue'
import {
  antwortHref,
  benenneMaterialUm,
  downloadHref,
  ladeDatei,
  kopiereFuerAnderesWerkzeug,
  kopiereAlsSeite,
  ladeLink,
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
  HERKUNFT_FILTER,
  type HerkunftFilter,
  type MaterialListe,
  type MaterialZeile,
} from '@/lib/werkzeugkiste-materialien'
import { kannLinkHaben, LINK_TEXTE, LOESUNGSLINK_TEXTE, type LinkArt, type LinkStand } from '@/lib/werkzeugkiste-links'
import { type MaterialRegal } from '@/lib/werkzeugkiste-regal'
import { geteiltText, NICHTS_GETEILT } from '@/lib/werkzeugkiste-geteilt'
import { bearbeitenHref, istEditierbar } from '@/lib/werkzeugkiste-editor'

const MENUE = 'border-ws-line bg-ws-surface text-ws-text'
const ALLE = 'alle'

/** Filter (PROJ-139): Werkzeug ist der Hauptfilter */
const FILTER: readonly ListFilterDef[] = [
  {
    key: 'werkzeug',
    param: 'werkzeug',
    label: 'Werkzeug',
    neutral: ALLE,
    options: [
      { value: ALLE, label: 'Alle Werkzeuge' },
      ...WERKZEUGE.filter((w) => w.aktiv || w.ohneAblauf).map((w) => ({ value: w.id, label: w.name })),
    ],
    // Die Schnittstelle lehnt unbekannte Werkzeuge ab
    parse: (v) => (WERKZEUGE.some((w) => w.id === v) ? v : null),
  },
  {
    key: 'link',
    param: 'link',
    label: 'Azubi-Link',
    neutral: ALLE,
    options: [
      { value: ALLE, label: 'Alle' },
      { value: 'an', label: 'Nur mit Azubi-Link' },
    ],
    mark: () => 'Nur mit Azubi-Link',
    parse: (v) => (v === 'an' ? v : null),
  },
  {
    key: 'herkunft',
    param: 'herkunft',
    label: 'Herkunft',
    neutral: ALLE,
    options: HERKUNFT_FILTER,
    parse: (v) => (HERKUNFT_FILTER.some((o) => o.value === v) ? v : null),
  },
]

const FEHLER_ALLGEMEIN = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const meldung = (e: unknown) => (e instanceof WerkzeugFehler ? e.message : FEHLER_ALLGEMEIN)

/**
 * Reiter „Meine Materialien“ (PROJ-52, Paket 1). Zeigt Entwürfe (oben) und
 * fertige Materialien der angemeldeten Lehrkraft, mit Suche, Filtern
 * und „Mehr laden“ ab 50 Einträgen. Unter 1024 px wird jede Zeile zur Karte.
 *
 * `onLeer` meldet der Seite, ob die Ablage ganz leer ist — dann steht die
 * Hauptaktion nur im Leerzustand und nicht zusätzlich im Seitenkopf.
 */
export function MeineMaterialien({
  onLeer,
  onLeereSeite,
  onNeuesMaterial,
}: {
  onLeer?: (leer: boolean) => void
  onLeereSeite?: () => void
  /** PROJ-142: wechselt zum Reiter „Werkzeuge“ */
  onNeuesMaterial?: () => void
}) {
  const filter = useListFilters(FILTER)
  const suche = filter.searchTerm
  const werkzeug = filter.values.werkzeug
  /** „Nur mit Azubi-Link“ (PROJ-67): nur Materialien mit aktivem Link für alle */
  const nurOeffentlich = filter.values.link === 'an'
  /** PROJ-100: selbst erstellt oder Kopie aus dem Regal */
  const herkunft = filter.values.herkunft as HerkunftFilter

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
  const [alsSeite, setAlsSeite] = useState<MaterialZeile | null>(null)

  const lade = useCallback(async () => {
    if (suche === null) return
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
    if (suche === null) return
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

  const gefiltert = !!suche?.trim() || werkzeug !== ALLE || nurOeffentlich || herkunft !== 'alle'
  const komplettLeer = !laedt && !fehler && !!liste && liste.eintraege.length === 0 && !gefiltert

  useEffect(() => {
    onLeer?.(komplettLeer)
  }, [komplettLeer, onLeer])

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
  function setzeOeffentlich(id: string, stand: LinkStand | null, art: LinkArt = 'azubis') {
    if (art === 'loesungen') {
      // PROJ-151: nur der Zeilentext; der Filter „Nur öffentliche“ meint die Links für Azubis
      setListe((alt) =>
        alt ? { ...alt, eintraege: alt.eintraege.map((z) => (z.id === id ? { ...z, loesungsLink: !!stand } : z)) } : alt,
      )
      return
    }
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
            <Button onClick={onNeuesMaterial} className={HAUPTAKTION}>
              <Plus className="mr-2 size-5" aria-hidden />
              Neues Material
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

  const spalten: AdminListColumn<MaterialZeile>[] = [
    { key: 'titel', label: 'Titel', role: 'title', cell: (z) => <TitelZelle z={z} />, className: 'min-w-60' },
    { key: 'von', label: 'Von', role: 'detail', cell: (z) => (z.art === 'material' ? <VonZelle z={z} /> : null) },
    // PROJ-155: eine Spalte für alles, was geteilt ist (Regal, Azubi-Link, Lösungen-Link)
    // Nichts geteilt: in der Tabelle „—“, in der Karte fehlt die Zeile (E: Liste am Handy)
    {
      key: 'geteilt',
      label: 'Geteilt',
      role: 'detail',
      cell: (z) => (z.art === 'material' && geteiltText(z) ? <GeteiltZelle z={z} /> : null),
      emptyTable: NICHTS_GETEILT,
    },
    { key: 'erstellt', label: 'Erstellt', role: 'detail', cell: (z) => relativesDatum(z.erstelltAm) },
  ]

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

      <AdminFilterBar
        defs={FILTER}
        filters={filter}
        search={{ placeholder: 'Titel oder Skript suchen', label: 'Materialien durchsuchen' }}
        resultCount={laedt ? undefined : liste?.gesamt}
      />

      {fehler ? (
        <AdminErrorState message={fehler} onRetry={() => void lade()} />
      ) : !laedt && liste && liste.eintraege.length === 0 ? (
        <AdminFilterEmpty onReset={filter.reset} hint="Prüfe bei einer Suche auch die Schreibweise." />
      ) : (
        liste && (
          <>
            <AdminList
              label="Meine Materialien"
              columns={spalten}
              rows={liste.eintraege}
              rowKey={(z) => z.id}
              rowLabel={(z) => z.titel}
              loading={laedt}
              actions={(z) => (
                <>
                  <Hauptknopf z={z} />
                  <DownloadSymbol z={z} />
                  <BaukastenKnopf z={z} setAlsSeite={setAlsSeite} />
                  <ZeilenMenue z={z} setVorschau={setVorschau} setLoesungen={setLoesungen} setUmbenennen={setUmbenennen} setLoeschen={setLoeschen} setTeilen={setTeilen} />
                </>
              )}
            />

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
      <TeilenDialog
        ziel={teilen}
        linkGeaendert={setzeOeffentlich}
        schliessen={() => setTeilen(null)}
        regalGeaendert={(id, { regal, titel }) => {
          setzeRegal(id, regal)
          if (titel) setzeTitel(id, titel)
        }}
        neuLaden={() => void lade()}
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

/** PROJ-155: Spalte „Geteilt“ in Klartext (Regal, Azubi-Link, Lösungen-Link) */
function GeteiltZelle({ z }: { z: MaterialZeile }) {
  const text = geteiltText(z)
  const warnung = !!z.regal?.entnommen
  return (
    <span className={`line-clamp-2 text-sm [overflow-wrap:anywhere] ${warnung ? 'font-medium text-ws-orange' : 'text-ws-text'}`} title={text ?? undefined}>
      {text}
    </span>
  )
}

/** PROJ-100: wer das Material angelegt hat – „Ich“ oder der Name (bzw. die E-Mail) aus dem Regal */
function VonZelle({ z }: { z: MaterialZeile }) {
  const name = vonName(z)
  return (
    <span className={`line-clamp-2 min-w-28 max-w-40 [overflow-wrap:anywhere] ${z.ausRegal ? 'text-ws-text' : 'text-ws-muted'}`} title={z.ausRegal ? `Aus dem Regal von ${name}` : 'Von dir erstellt'}>
      {name}
    </span>
  )
}

/**
 * Titel, darunter „Werkzeug · aus Skript“ bzw. der Stand des Entwurfs. PROJ-155: Die Pille
 * „Änderungen noch nicht übernommen“ steht unter dem Titel, damit alle Zeilen gleich hoch
 * beginnen; was geteilt ist, steht in der Spalte „Geteilt“.
 */
function TitelZelle({ z }: { z: MaterialZeile }) {
  const entwurf = z.art === 'entwurf'
  const frist = entwurf ? loeschHinweis(z.laeuftAbAm) : null
  const klein = entwurf ? entwurfStand(z.schritt) : untertitel(z)
  return (
    <div className="min-w-0 max-w-sm space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        {entwurf && (
          <Badge className="rounded-full border border-ws-line bg-ws-raised px-2.5 py-0.5 text-xs font-semibold text-ws-muted hover:bg-ws-raised">
            Entwurf
          </Badge>
        )}
        {hatBaukastenAlsHaupt(z) ? (
          <Link
            href={bearbeitenHref(z.id)}
            className="line-clamp-2 min-w-0 rounded font-semibold text-ws-text [overflow-wrap:anywhere] hover:underline focus-visible:ring-2 focus-visible:ring-ws-green"
            title={z.titel}
          >
            {z.titel}
          </Link>
        ) : (
          <span className="line-clamp-2 min-w-0 font-semibold text-ws-text [overflow-wrap:anywhere]" title={z.titel}>
            {z.titel}
          </span>
        )}
      </div>
      {klein && (
        <p className="line-clamp-2 text-sm font-normal text-ws-muted [overflow-wrap:anywhere]" title={klein}>
          {klein}
        </p>
      )}
      {z.entwurfOffen && (
        <Badge
          title="Im Baukasten gibt es Änderungen, die Azubis und Kollegium noch nicht sehen"
          className="rounded-full border border-ws-orange/30 bg-ws-orange/15 px-2.5 py-0.5 text-xs font-semibold text-ws-orange hover:bg-ws-orange/15"
        >
          Änderungen noch nicht übernommen
        </Badge>
      )}
      {frist && <p className="text-sm font-medium text-ws-orange">{frist}</p>}
      {z.skriptEntfernt && !z.ausRegal && <p className="text-xs font-normal text-ws-faint">Skript entfernt</p>}
    </div>
  )
}

/** Entwurf: Fortsetzen · Material: Herunterladen (bei reinen Texten „Öffnen“) */
function Hauptknopf({ z }: { z: MaterialZeile }) {
  // Zeilenaktion: Umriss, nie gefüllt grün. Grün ist nur die Aktion im Seitenkopf (PROJ-135)
  const haupt = `${NEBENAKTION} font-semibold`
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
      <Button asChild variant="outline" className={NEBENAKTION}>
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
      <Button asChild variant="outline" className={NEBENAKTION}>
        <Link href={ablaufHref(z.id, 5)}>
          <Eye className="mr-2 size-4" aria-hidden />
          Öffnen
          <span className="sr-only">: {z.titel}</span>
        </Link>
      </Button>
    )
  }
  return (
    <Button asChild variant="outline" className={NEBENAKTION}>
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
}: {
  z: MaterialZeile
  setVorschau: (z: MaterialZeile) => void
  setLoesungen: (z: MaterialZeile) => void
  setUmbenennen: (z: MaterialZeile) => void
  setLoeschen: (z: MaterialZeile) => void
  setTeilen: (ziel: TeilenZiel) => void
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

  // PROJ-155: Ohne Skript fehlen „Mit KI neu erzeugen …“ und „Gleiches Skript, anderes Werkzeug“ ganz
  const ohneSkript = eigene || !!z.ausRegal || z.skriptEntfernt
  const gruppen = menueGruppen({ entwurf, interaktiv, format: z.format, hatVorschau: z.hatVorschau, hatAntwort: z.hatAntwort, eigene, ohneSkript })

  function eintrag(p: MenuePunkt) {
    switch (p) {
      case 'loesungen':
        return (
          <DropdownMenuItem disabled={!!loesungenGesperrt} className={`${punkt} ${loesungenGesperrt ? 'items-start' : ''}`} onSelect={() => setLoesungen(z)}>
            <ListChecks className={`size-4 ${loesungenGesperrt ? 'mt-0.5' : ''}`} aria-hidden />
            <span className="grid">
              Lösungen ansehen
              {loesungenGesperrt && <span className="text-xs text-ws-muted">{loesungenGesperrt}</span>}
            </span>
          </DropdownMenuItem>
        )
      case 'vorschau':
        return (
          <DropdownMenuItem className={punkt} onSelect={() => setVorschau(z)}>
            <Eye className="size-4" aria-hidden />
            Vorschau ansehen
          </DropdownMenuItem>
        )
      case 'umbenennen':
        return (
          <DropdownMenuItem className={punkt} onSelect={() => setUmbenennen(z)}>
            <FilePenLine className="size-4" aria-hidden />
            Umbenennen
          </DropdownMenuItem>
        )
      case 'teilen':
        return (
          <DropdownMenuItem
            disabled={erst}
            className={`${punkt} ${erst ? 'items-start' : ''}`}
            onSelect={() =>
              setTeilen({
                id: z.id,
                titel: z.titel,
                werkzeug: z.werkzeug,
                linkMoeglich: kannLinkHaben(z.format, z.hatDatei),
                linkGesperrt: z.format === 'seite' && !z.hatDatei ? 'Erst Änderungen übernehmen' : null,
                // PROJ-151: Lösungslink nach derselben Regel wie „Lösungen ansehen“
                loesungslinkGesperrt: interaktiv ? (erst ? 'Erst Änderungen übernehmen' : null) : LOESUNGSLINK_TEXTE.nurSeite,
              })
            }
          >
            <Share2 className={`size-4 ${erst ? 'mt-0.5' : ''}`} aria-hidden />
            <span className="grid">
              Teilen …
              {erst && <span className="text-xs text-ws-muted">Erst Änderungen übernehmen</span>}
            </span>
          </DropdownMenuItem>
        )
      case 'ueberarbeiten':
        return (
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
        )
      case 'anderes':
        return (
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
        )
      case 'antwort':
        return (
          <DropdownMenuItem asChild className={punkt}>
            <a href={antwortHref(z.id)} download>
              <FileDown className="size-4" aria-hidden />
              Antwort der KI herunterladen
            </a>
          </DropdownMenuItem>
        )
      case 'loeschen':
        return (
          <DropdownMenuItem className={`${punkt} text-ws-red focus:text-ws-red`} onSelect={() => setLoeschen(z)}>
            <Trash2 className="size-4" aria-hidden />
            Löschen
          </DropdownMenuItem>
        )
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
        {gruppen.map((gruppe, i) => (
          <Fragment key={gruppe[0]}>
            {i > 0 && <DropdownMenuSeparator className="bg-ws-line" />}
            {gruppe.map((p) => (
              <Fragment key={p}>{eintrag(p)}</Fragment>
            ))}
          </Fragment>
        ))}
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

/** Welche eigenen Links beim Löschen mit ausgehen (PROJ-67, PROJ-151) */
function loeschLinkHinweis(z: MaterialZeile | null): string | null {
  if (!z) return null
  if (z.oeffentlich && z.loesungsLink) return LOESUNGSLINK_TEXTE.loeschenHinweisBeide
  if (z.oeffentlich) return LINK_TEXTE.loeschenHinweis
  if (z.loesungsLink) return LOESUNGSLINK_TEXTE.loeschenHinweis
  return null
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
  /** PROJ-150: aktive Links von Kolleginnen und Kollegen aus dem Regal (nur die Zahl) */
  const [fremdeLinks, setFremdeLinks] = useState(0)
  const entwurf = zeile?.art === 'entwurf'
  const imRegal = !!zeile?.regal

  useEffect(() => {
    if (!zeile || entwurf || !imRegal) return
    let aktuell = true
    ladeLink(zeile.id)
      .then((a) => aktuell && setFremdeLinks(a.fremdeLinks ?? 0))
      .catch(() => {})
    return () => {
      aktuell = false
    }
  }, [zeile, entwurf, imRegal])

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
            {!entwurf && fremdeLinks > 0
              ? ` ${LINK_TEXTE.fremdeLinksHinweis}`
              : !entwurf && loeschLinkHinweis(zeile) && ` ${loeschLinkHinweis(zeile)}`}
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
