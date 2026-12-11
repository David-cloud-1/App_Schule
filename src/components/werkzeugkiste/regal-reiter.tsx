'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { GIBT_ES_NICHT_MEHR } from '@/lib/schnellsuche'
import { Copy, Download, Eye, Globe, Link2, ListChecks, Loader2, MoreHorizontal, ShieldAlert, UserRoundSearch } from 'lucide-react'
import { toast } from 'sonner'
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
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty, AdminList, type AdminListColumn } from '@/components/admin/liste/admin-list'
import { SortableTableHead } from '@/components/admin/sortable-table-head'
import { useListFilters } from '@/hooks/use-list-filters'
import { useIsNarrowList } from '@/hooks/use-list-form'
import type { ListFilterDef } from '@/lib/list-filters'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { LinkUebersicht } from '@/components/werkzeugkiste/link-uebersicht'
import { LinkDialog } from '@/components/werkzeugkiste/link-fuer-alle'
import { LINK_TEXTE, LOESUNGSLINK_TEXTE, type LinkArt } from '@/lib/werkzeugkiste-links'
import { AnsehenDialog } from '@/components/werkzeugkiste/ansehen-dialog'
import { LoesungenDialog } from '@/components/werkzeugkiste/loesungen-dialog'
import { RegalModeration } from '@/components/werkzeugkiste/regal-moderation'
import { ablaufHref, findeWerkzeug, WERKZEUGE } from '@/lib/werkzeugkiste'
import { baukastenWeg, bearbeitenHref } from '@/lib/werkzeugkiste-editor'
import { CODE_SCHON_KOPIERT, ladeRegal, ladeRegalDatei, passeAn, WerkzeugFehler } from '@/lib/werkzeugkiste-api'
import { formatName, relativesDatum, werkzeugName } from '@/lib/werkzeugkiste-materialien'
import {
  SUCHE_MAX,
  type RegalFilterwerte,
  type RegalKarte,
  type RegalLinkFilter,
  type RegalListe,
  type RegalSortierung,
  type RegalVon,
} from '@/lib/werkzeugkiste-regal'
import {
  genauesDatum,
  geladenKurz,
  hatLoesungen,
  istAnsehbar,
  leseSortierung,
  LINK_OPTIONEN,
  regalAktionen,
  regalUntertitel,
  SORT_NAME,
  SORT_RICHTUNG,
  VON_OPTIONEN,
  type RegalMenuePunkt,
} from '@/lib/werkzeugkiste-regal-liste'
import { auswahlOptik } from '@/components/admin/auswahl-optik'
import { FachKuerzel } from '@/components/admin/content-meta'

const FELD = 'h-11 rounded-xl border-ws-line bg-ws-surface text-ws-text focus:ring-ws-green'
const MENUE = 'border-ws-line bg-ws-surface text-ws-text'
const PUNKT = 'min-h-11 cursor-pointer gap-2 focus:bg-ws-raised focus:text-ws-text'
const ALLE = 'alle'
const SORT_PARAM = 'regal-sort'
const FACH_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * Filter (PROJ-139, PROJ-149). Eigene Kürzel: „Meine Materialien“ liegt auf
 * derselben Seite, und das Regal hängt nicht am Bereichs-Umschalter. „Von“ ist
 * der Hauptfilter; Fach und Werkzeug bieten nur an, was im Regal vorkommt.
 */
function regalFilter(filter: RegalFilterwerte | null): readonly ListFilterDef[] {
  return [
    {
      key: 'von',
      param: 'regal-von',
      label: 'Von',
      neutral: ALLE,
      options: VON_OPTIONEN,
      mark: (_v, label) => `Von: ${label ?? ''}`,
      parse: (v) => (v === 'kollegium' || v === 'mir' ? v : null),
    },
    {
      key: 'fach',
      param: 'regal-fach',
      label: 'Fach',
      neutral: ALLE,
      options: [{ value: ALLE, label: 'Alle Fächer' }, ...(filter?.faecher ?? []).map((f) => ({ value: f.id, label: f.name }))],
      parse: (v) => (FACH_ID.test(v) ? v : null),
    },
    {
      key: 'werkzeug',
      param: 'regal-werkzeug',
      label: 'Werkzeug',
      neutral: ALLE,
      options: [{ value: ALLE, label: 'Alle Werkzeuge' }, ...(filter?.werkzeuge ?? []).map((w) => ({ value: w, label: werkzeugName(w) }))],
      mark: (v) => `Werkzeug: ${werkzeugName(v)}`,
      parse: (v) => (WERKZEUGE.some((w) => w.id === v) ? v : null),
    },
    {
      // PROJ-150: Einträge, zu denen ich einen Link für Azubis habe
      key: 'link',
      param: 'regal-link',
      label: 'Für Azubis (Link)',
      neutral: ALLE,
      options: LINK_OPTIONEN,
      mark: () => 'Nur mit meinem Link',
      parse: (v) => (v === 'mein' ? v : null),
    },
  ]
}
/** Für die Adresse zählen nur Kürzel und Prüfung, nicht die Werte */
const ADRESS_FILTER = regalFilter(null)

const FEHLER_ALLGEMEIN = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const meldung = (e: unknown) => (e instanceof WerkzeugFehler ? e.message : FEHLER_ALLGEMEIN)

const vonText = (k: RegalKarte) => (k.vonMir ? 'von dir' : `von ${k.besitzerName}`)

/**
 * Reiter „Regal des Kollegiums“ (PROJ-53, als Liste seit PROJ-149): alles,
 * was die angemeldete Lehrkraft sehen darf. Ab 1024 px Tabelle mit
 * sortierbaren Spalten, darunter Karten. Je Zeile ein sichtbarer Knopf
 * („Ansehen“), der Rest im ⋯-Menü. Ab 30 Einträgen „Mehr laden“. Skript und
 * Antwort liefert der Server nie.
 */
export function RegalReiter() {
  const filters = useListFilters(ADRESS_FILTER)
  const narrow = useIsNarrowList()
  // PROJ-141: Treffer der Schnellsuche — nur dieser Eintrag, bis „Ganzes Regal anzeigen“
  const einzeln = useSearchParams()?.get('material') ?? null
  const suche = filters.searchTerm
  const von = filters.values.von as RegalVon
  const fach = filters.values.fach === ALLE ? '' : filters.values.fach
  const werkzeug = filters.values.werkzeug === ALLE ? '' : filters.values.werkzeug
  const linkFilter = filters.values.link as RegalLinkFilter
  const sortierung = leseSortierung(new URLSearchParams(filters.paramString).get(SORT_PARAM))

  const [liste, setListe] = useState<RegalListe | null>(null)
  const [filter, setFilter] = useState<RegalFilterwerte | null>(null)
  const [istModerator, setIstModerator] = useState(false)
  const [ansicht, setAnsicht] = useState<'regal' | 'moderation'>('regal')
  const [laedt, setLaedt] = useState(true)
  const [ladtMehr, setLadtMehr] = useState(false)
  const [fehler, setFehler] = useState<string | null>(null)
  const [mehrFehler, setMehrFehler] = useState<string | null>(null)
  const seite = useRef(1)
  /** Verwirft Antworten veralteter Abfragen (schnelles Tippen, Filterwechsel) */
  const abfrageNr = useRef(0)

  // Fenster und laufende Aktionen gehören der Liste, nicht der Zeile (eine Form, zwei Darstellungen)
  const [ansehen, setAnsehen] = useState<RegalKarte | null>(null)
  const [loesungen, setLoesungen] = useState<RegalKarte | null>(null)
  const [frage, setFrage] = useState<RegalKarte | null>(null)
  const [laedtDatei, setLaedtDatei] = useState<string | null>(null)
  const [kopiert, setKopiert] = useState<string | null>(null)
  /** PROJ-150: Fenster „Für Azubis (Link)“ zu diesem Eintrag; PROJ-151: oder „Lösungen (Link)“ */
  const [linkZiel, setLinkZiel] = useState<{ k: RegalKarte; art: LinkArt } | null>(null)

  const abfrage = useMemo(
    () => ({
      suche: suche ?? '',
      fach,
      werkzeug,
      sortierung,
      ...(von !== ALLE ? { von } : {}),
      ...(linkFilter === 'mein' ? { link: linkFilter } : {}),
    }),
    [suche, fach, werkzeug, sortierung, von, linkFilter],
  )

  const lade = useCallback(async () => {
    if (suche === null) return
    const nr = ++abfrageNr.current
    seite.current = 1
    setLaedt(true)
    setFehler(null)
    setMehrFehler(null)
    try {
      const antwort = await ladeRegal({ ...abfrage, seite: 1, ...(einzeln ? { id: einzeln } : {}) })
      if (nr !== abfrageNr.current) return
      let daten = antwort
      if (einzeln) {
        const eintraege = antwort.eintraege.filter((k) => k.id === einzeln)
        daten = { ...antwort, eintraege, gesamt: eintraege.length, hatMehr: false }
      }
      setListe(daten)
      if (daten.filter) setFilter(daten.filter)
      if (daten.moderation) setIstModerator(true)
    } catch (e) {
      if (nr !== abfrageNr.current) return
      setFehler(meldung(e))
    } finally {
      if (nr === abfrageNr.current) setLaedt(false)
    }
  }, [suche, abfrage, einzeln])

  useEffect(() => {
    void lade()
  }, [lade])

  async function ladeMehr() {
    if (suche === null) return
    const nr = abfrageNr.current
    setLadtMehr(true)
    setMehrFehler(null)
    try {
      const daten = await ladeRegal({ ...abfrage, seite: seite.current + 1 })
      if (nr !== abfrageNr.current) return
      seite.current += 1
      setListe((alt) => (alt ? { ...daten, eintraege: [...alt.eintraege, ...daten.eintraege] } : daten))
    } catch (e) {
      if (nr === abfrageNr.current) setMehrFehler(meldung(e))
    } finally {
      setLadtMehr(false)
    }
  }

  function sortiere(neu: RegalSortierung) {
    filters.setParams((params) => {
      if (neu === 'neueste') params.delete(SORT_PARAM)
      else params.set(SORT_PARAM, neu)
      return params
    })
  }

  async function herunterladen(k: RegalKarte) {
    setLaedtDatei(k.id)
    try {
      await ladeRegalDatei(k.id)
    } catch (e) {
      toast.error(meldung(e))
    } finally {
      setLaedtDatei(null)
    }
  }

  /** Legt eine Kopie in „Meine Materialien“ an und öffnet sie (das Original bleibt unverändert) */
  async function anpassen(k: RegalKarte, trotzdem = false) {
    setFrage(null)
    // Nie Dialog im Dialog: das Ansehen-Fenster schließt vorher
    setAnsehen(null)
    setKopiert(k.id)
    try {
      const { ablauf } = await passeAn(k.id, trotzdem)
      // PROJ-89: Eine Interaktive Seite öffnet direkt im Baukasten, alles andere wie bisher bei Schritt 4
      window.location.href =
        baukastenWeg({ werkzeug: ablauf.werkzeug, status: ablauf.status, format: ablauf.ergebnis?.format ?? null }) === 'bearbeiten'
          ? bearbeitenHref(ablauf.id)
          : ablaufHref(ablauf.id, 4)
    } catch (e) {
      // PROJ-100: Schon eine Kopie da – erst fragen, statt still eine weitere anzulegen
      if (e instanceof WerkzeugFehler && e.code === CODE_SCHON_KOPIERT) setFrage(k)
      else toast.error(meldung(e))
      setKopiert(null)
    }
  }

  /** Link-Fenster öffnen; nie Dialog im Dialog: das Ansehen-Fenster schließt vorher */
  function oeffneLink(k: RegalKarte, art: LinkArt = 'azubis') {
    setAnsehen(null)
    setLinkZiel({ k, art })
  }

  /** Neuer Link-Stand: nur die betroffene Zeile ändert sich */
  function linkGeaendert(id: string, an: boolean, art: LinkArt) {
    const feld = art === 'loesungen' ? 'meinLoesungslink' : 'meinLink'
    setListe((alt) => (alt ? { ...alt, eintraege: alt.eintraege.map((k) => (k.id === id ? { ...k, [feld]: an } : k)) } : alt))
  }

  // Ein Filter ohne Werte fehlt; ein gesetzter bleibt sichtbar und aufhebbar
  const leisteFilter = useMemo(
    () => regalFilter(filter).filter((d) => d.options.length > 1 || filters.values[d.key] !== ALLE),
    [filter, filters.values],
  )

  const gefiltert = !!suche?.trim() || fach !== '' || werkzeug !== '' || von !== ALLE || linkFilter === 'mein'
  const komplettLeer = !laedt && !fehler && !!liste && liste.eintraege.length === 0 && !gefiltert

  const besetzt = (k: RegalKarte) => laedtDatei === k.id || kopiert === k.id

  const spalten = useMemo<AdminListColumn<RegalKarte>[]>(() => {
    const kopf = (key: RegalSortierung, label: string) =>
      narrow ? undefined : (
        <SortableTableHead sorts={[{ key, label }]} activeKey={sortierung} dir={SORT_RICHTUNG[sortierung]} onSort={sortiere} />
      )
    return [
      {
        key: 'material',
        label: 'Material',
        role: 'title',
        head: kopf('titel', 'Material'),
        cell: (k) => <TitelZelle k={k} oeffnen={() => setAnsehen(k)} />,
        className: 'min-w-60',
      },
      {
        key: 'fach',
        label: 'Fach',
        role: 'detail',
        head: kopf('fach', 'Fach'),
        cell: (k) => (k.fachName ? <FachKuerzel code={k.fachCode} name={k.fachName} /> : '–'),
      },
      {
        key: 'von',
        label: 'Von',
        role: 'detail',
        cell: (k) => (
          <span className="line-clamp-2 max-w-40 [overflow-wrap:anywhere]" title={k.vonMir ? 'Von dir geteilt' : k.besitzerName}>
            {k.vonMir ? 'dir' : k.besitzerName}
          </span>
        ),
      },
      {
        key: 'geteilt',
        label: 'Geteilt',
        role: 'detail',
        head: kopf('neueste', 'Geteilt'),
        cell: (k) => <span title={genauesDatum(k.geteiltAm)}>{relativesDatum(k.geteiltAm)}</span>,
        className: 'whitespace-nowrap',
      },
      {
        key: 'geladen',
        label: 'Geladen',
        role: 'detail',
        head: kopf('geladen', 'Geladen'),
        cell: (k) => geladenKurz(k.geladen),
        className: 'whitespace-nowrap',
      },
    ]
    // sortiere hängt nur an filters.setParams; die Spalten ändern sich mit Form und Sortierung
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [narrow, sortierung])

  const aktionen = (k: RegalKarte) => (
    <ZeilenAktionen
      k={k}
      besetzt={besetzt(k)}
      laedtDatei={laedtDatei === k.id}
      kopiert={kopiert === k.id}
      ansehen={() => setAnsehen(k)}
      herunterladen={() => void herunterladen(k)}
      loesungen={() => setLoesungen(k)}
      kopie={() => void anpassen(k)}
      link={() => oeffneLink(k)}
      loesungslink={() => oeffneLink(k, 'loesungen')}
    />
  )

  const liste_ = (eintraege: RegalKarte[], ladend: boolean) => (
    <AdminList
      label="Regal des Kollegiums"
      columns={spalten}
      rows={eintraege}
      rowKey={(k) => k.id}
      rowLabel={(k) => k.titel}
      loading={ladend}
      loadingRows={3}
      actions={aktionen}
    />
  )

  const fenster = (
    <>
      {ansehen && (
        <AnsehenDialog
          key={ansehen.id}
          freigabeId={ansehen.id}
          titel={ansehen.titel}
          von={vonText(ansehen)}
          notiz={ansehen.notiz}
          interaktiv={hatLoesungen(ansehen)}
          schliessen={() => setAnsehen(null)}
          aktionen={
            <>
              {ansehen.anpassbar && !ansehen.vonMir && (
                <Button variant="outline" onClick={() => void anpassen(ansehen)} disabled={besetzt(ansehen)} className={NEBENAKTION}>
                  {kopiert === ansehen.id ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Copy className="mr-2 size-4" aria-hidden />}
                  Kopie bearbeiten
                </Button>
              )}
              {!ansehen.hatDatei && (
                <p className="mr-auto self-center text-sm text-ws-muted">Dieses Material besteht nur aus Texten, es gibt keine Datei zum Herunterladen.</p>
              )}
              {ansehen.hatDatei && (
                <Button variant="outline" onClick={() => void herunterladen(ansehen)} disabled={besetzt(ansehen)} className={NEBENAKTION}>
                  {laedtDatei === ansehen.id ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Download className="mr-2 size-4" aria-hidden />}
                  Herunterladen
                </Button>
              )}
              {ansehen.linkMoeglich && (
                <Button variant="outline" onClick={() => oeffneLink(ansehen)} disabled={besetzt(ansehen)} className={NEBENAKTION}>
                  <Globe className="mr-2 size-4" aria-hidden />
                  {LINK_TEXTE.regalMenue}
                </Button>
              )}
            </>
          }
        />
      )}
      <LinkDialog
        ziel={
          linkZiel
            ? { id: linkZiel.k.id, titel: linkZiel.k.titel, regal: { besitzerName: linkZiel.k.besitzerName }, art: linkZiel.art }
            : null
        }
        schliessen={() => setLinkZiel(null)}
        geaendert={(id, stand) => linkZiel && linkGeaendert(id, !!stand, linkZiel.art)}
      />
      {loesungen && (
        <LoesungenDialog
          key={loesungen.id}
          quelle={{ art: 'regal', id: loesungen.id }}
          titel={loesungen.titel}
          eigenes={loesungen.vonMir}
          schliessen={() => setLoesungen(null)}
        />
      )}
      <AlertDialog open={!!frage} onOpenChange={(offen) => !offen && setFrage(null)}>
        <AlertDialogContent className="border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>Du hast davon schon eine Kopie</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              „{frage?.titel}“ liegt bereits in „Meine Materialien“. Noch eine Kopie anzulegen macht die Liste unübersichtlicher.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised">Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => frage && void anpassen(frage, true)}
              className="min-h-11 rounded-xl bg-ws-green font-semibold text-ws-on-accent hover:bg-ws-green-hover"
            >
              Trotzdem weitere Kopie
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  const umschalter = istModerator && (
    <div role="group" aria-label="Ansicht" className="flex gap-2">
      {(
        [
          ['regal', 'Regal', UserRoundSearch],
          ['moderation', 'Moderation', ShieldAlert],
        ] as const
      ).map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          aria-pressed={ansicht === id}
          onClick={() => setAnsicht(id)}
          className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green ${
            auswahlOptik(ansicht === id)
          }`}
        >
          <Icon className="size-4" aria-hidden />
          {label}
        </button>
      ))}
    </div>
  )

  if (istModerator && ansicht === 'moderation') {
    return (
      <div className="space-y-4">
        {umschalter}
        <RegalModeration />
        <div className="pt-4">
          <LinkUebersicht />
        </div>
      </div>
    )
  }

  if (!liste && laedt) return <AdminLoadingState variant={narrow ? 'list' : 'table'} rows={3} label="Das Regal wird geladen …" />
  if (!liste && fehler) return <AdminErrorState message={fehler} onRetry={() => void lade()} />

  if (einzeln) {
    return (
      <div className="space-y-4">
        {fehler ? (
          <AdminErrorState message={fehler} onRetry={() => void lade()} />
        ) : liste && (laedt || liste.eintraege.length > 0) ? (
          liste_(liste.eintraege, laedt)
        ) : (
          <p role="status" className="text-ws-muted">
            {GIBT_ES_NICHT_MEHR}
          </p>
        )}
        <Button asChild variant="outline" className={`${NEBENAKTION} px-5`}>
          <Link href="?tab=regal">Ganzes Regal anzeigen</Link>
        </Button>
        {fenster}
      </div>
    )
  }

  if (komplettLeer) {
    return (
      <AdminEmptyState
        icon={UserRoundSearch}
        title="Noch nichts geteilt."
        description="Teile dein erstes Material aus Meine Materialien."
        action={
          <Button asChild variant="outline" className={`${NEBENAKTION} px-5`}>
            <Link href="?tab=materialien">Zu Meine Materialien</Link>
          </Button>
        }
      />
    )
  }

  return (
    <div className="space-y-4">
      {umschalter}
      <AdminFilterBar
        defs={leisteFilter}
        filters={filters}
        search={{ placeholder: 'Titel oder Notiz suchen', label: 'Das Regal durchsuchen', maxLength: SUCHE_MAX }}
        resultCount={laedt ? undefined : liste?.gesamt}
        resultNoun={['Material im Regal', 'Materialien im Regal']}
        // Am Laptop sortieren die Spaltenüberschriften, am Handy dieses Feld im Filter-Fenster
        sort={
          narrow ? (
            <Select value={sortierung} onValueChange={(s) => sortiere(s as RegalSortierung)}>
              <SelectTrigger aria-label="Sortierung" className={FELD}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className={MENUE}>
                {(Object.keys(SORT_NAME) as RegalSortierung[]).map((s) => (
                  <SelectItem key={s} value={s} className="min-h-11">
                    {SORT_NAME[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : undefined
        }
      />

      {fehler ? (
        <AdminErrorState message={fehler} onRetry={() => void lade()} />
      ) : !laedt && liste && liste.eintraege.length === 0 ? (
        <AdminFilterEmpty
          onReset={filters.reset}
          hint={
            von === 'mir' && !suche?.trim() && !fach && !werkzeug && linkFilter !== 'mein'
              ? 'Du hast noch nichts ins Regal gestellt.'
              : linkFilter === 'mein' && !suche?.trim()
                ? 'Einen Link erzeugst du im Menü ⋯ einer Zeile mit „Für Azubis (Link) …“.'
                : 'Prüfe bei einer Suche auch die Schreibweise.'
          }
        />
      ) : (
        liste && (
          <>
            {liste_(liste.eintraege, laedt)}
            {mehrFehler && (
              <p role="alert" className="text-center text-sm text-ws-red">
                {mehrFehler}
              </p>
            )}
            {liste.hatMehr && !laedt && (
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
      {fenster}
    </div>
  )
}

/** Titel (öffnet „Ansehen“, außer bei H5P), darunter Werkzeug · Format · „mit dir geteilt“ */
function TitelZelle({ k, oeffnen }: { k: RegalKarte; oeffnen: () => void }) {
  const untertitel = regalUntertitel(k.titel, findeWerkzeug(k.werkzeug)?.name ?? k.werkzeug, formatName(k.format), k.mitMirGeteilt, k.meinLink, k.meinLoesungslink)
  return (
    <div className="min-w-0 max-w-md space-y-0.5">
      {istAnsehbar(k) ? (
        <button
          type="button"
          onClick={oeffnen}
          title={k.titel}
          className="line-clamp-2 break-words rounded text-left font-medium text-ws-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green"
        >
          {k.titel}
        </button>
      ) : (
        <span className="line-clamp-2 break-words font-medium text-ws-text" title={k.titel}>
          {k.titel}
        </span>
      )}
      {untertitel && <p className="text-sm text-ws-muted">{untertitel}</p>}
    </div>
  )
}

const MENUE_ICON: Record<RegalMenuePunkt, typeof Eye> = {
  loesungen: ListChecks,
  loesungslink: Link2,
  herunterladen: Download,
  kopie: Copy,
  link: Globe,
}
const MENUE_TEXT: Record<RegalMenuePunkt, string> = {
  loesungen: 'Lösungen ansehen',
  loesungslink: LOESUNGSLINK_TEXTE.menue,
  herunterladen: 'Herunterladen',
  kopie: 'Kopie bearbeiten',
  link: LINK_TEXTE.regalMenue,
}

/** Ein sichtbarer Umriss-Knopf plus ⋯-Menü mit allem, was bei diesem Material geht (PROJ-83/149) */
function ZeilenAktionen({
  k,
  besetzt,
  laedtDatei,
  kopiert,
  ansehen,
  herunterladen,
  loesungen,
  kopie,
  link,
  loesungslink,
}: {
  k: RegalKarte
  besetzt: boolean
  laedtDatei: boolean
  kopiert: boolean
  ansehen: () => void
  herunterladen: () => void
  loesungen: () => void
  kopie: () => void
  link: () => void
  loesungslink: () => void
}) {
  const { sichtbar, menue } = regalAktionen(k)
  const tun: Record<RegalMenuePunkt, () => void> = { loesungen, loesungslink, herunterladen, kopie, link }

  return (
    <div className="flex items-center justify-end gap-1">
      {sichtbar === 'ansehen' && (
        <Button variant="outline" onClick={ansehen} className={`${NEBENAKTION} px-4`}>
          <Eye className="mr-2 size-4" aria-hidden />
          Ansehen
          <span className="sr-only">: {k.titel}</span>
        </Button>
      )}
      {sichtbar === 'herunterladen' && (
        <Button variant="outline" onClick={herunterladen} disabled={besetzt} className={`${NEBENAKTION} px-4`}>
          {laedtDatei ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Download className="mr-2 size-4" aria-hidden />}
          Herunterladen
          <span className="sr-only">: {k.titel}</span>
        </Button>
      )}
      {menue.length > 0 && (
        // modal={false}: Sonst bleibt nach dem Öffnen eines Dialogs aus dem Menü die Seite gesperrt
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              disabled={besetzt}
              aria-label={`Weitere Aktionen für ${k.titel}`}
              className="size-11 shrink-0 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text"
            >
              {besetzt && sichtbar !== 'herunterladen' ? (
                <Loader2 className="size-5 animate-spin" aria-hidden />
              ) : (
                <MoreHorizontal className="size-5" aria-hidden />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className={`${MENUE} min-w-56`}>
            {menue.map((p) => {
              const Icon = MENUE_ICON[p]
              return (
                <DropdownMenuItem key={p} className={PUNKT} onSelect={tun[p]}>
                  <Icon className="size-4" aria-hidden />
                  {MENUE_TEXT[p]}
                  {kopiert && p === 'kopie' && <Loader2 className="ml-auto size-4 animate-spin" aria-hidden />}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  )
}
