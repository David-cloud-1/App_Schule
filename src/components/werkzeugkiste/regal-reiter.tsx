'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { GIBT_ES_NICHT_MEHR } from '@/lib/schnellsuche'
import { Copy, Download, Eye, ListChecks, Loader2, ShieldAlert, UserRoundSearch, Users } from 'lucide-react'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AdminEmptyState, AdminErrorState, AdminLoadingState } from '@/components/admin/admin-states'
import { AdminFilterBar } from '@/components/admin/liste/admin-filter-bar'
import { AdminFilterEmpty } from '@/components/admin/liste/admin-list'
import { useListFilters } from '@/hooks/use-list-filters'
import type { ListFilterDef } from '@/lib/list-filters'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import { LinkUebersicht } from '@/components/werkzeugkiste/link-uebersicht'
import { AnsehenDialog } from '@/components/werkzeugkiste/ansehen-dialog'
import { LoesungenDialog } from '@/components/werkzeugkiste/loesungen-dialog'
import { RegalModeration } from '@/components/werkzeugkiste/regal-moderation'
import { ablaufHref, findeWerkzeug, WERKZEUGE } from '@/lib/werkzeugkiste'
import { baukastenWeg, bearbeitenHref, istEditierbar } from '@/lib/werkzeugkiste-editor'
import { CODE_SCHON_KOPIERT, ladeRegal, ladeRegalDatei, passeAn, WerkzeugFehler } from '@/lib/werkzeugkiste-api'
import { formatName, relativesDatum, werkzeugName } from '@/lib/werkzeugkiste-materialien'
import {
  geladenText,
  SUCHE_MAX,
  type RegalFilterwerte,
  type RegalKarte,
  type RegalListe,
  type RegalSortierung,
} from '@/lib/werkzeugkiste-regal'
import { auswahlOptik } from '@/components/admin/auswahl-optik'
import { FachKuerzel } from '@/components/admin/content-meta'

const FELD = 'h-11 rounded-xl border-ws-line bg-ws-surface text-ws-text focus:ring-ws-green'
const MENUE = 'border-ws-line bg-ws-surface text-ws-text'
const ALLE = 'alle'
const SORT_PARAM = 'regal-sort'
const FACH_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * Filter (PROJ-139). Eigene Kürzel: „Meine Materialien“ liegt auf derselben
 * Seite, und das Regal hängt nicht am Bereichs-Umschalter. Zur Wahl steht nur,
 * was im Regal vorkommt.
 */
function regalFilter(filter: RegalFilterwerte | null): readonly ListFilterDef[] {
  return [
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
  ]
}
/** Für die Adresse zählen nur Kürzel und Prüfung, nicht die Werte */
const ADRESS_FILTER = regalFilter(null)

const FEHLER_ALLGEMEIN = 'Das hat gerade nicht geklappt. Bitte versuche es erneut.'
const meldung = (e: unknown) => (e instanceof WerkzeugFehler ? e.message : FEHLER_ALLGEMEIN)

/**
 * Reiter „Regal des Kollegiums“ (PROJ-53): alles, was die angemeldete
 * Lehrkraft sehen darf (eigener Fachbereich, alle Lehrkräfte, namentlich
 * freigegeben, dazu die eigenen geteilten Materialien). Filterleiste mit
 * Suche, Sortierung, 3 Spalten auf dem Desktop, 1 auf dem Handy, ab 30
 * Einträgen „Mehr laden“. Zu sehen sind nur schmale Karten — Skript und
 * Antwort liefert der Server nie.
 */
export function RegalReiter() {
  const filters = useListFilters(ADRESS_FILTER)
  // PROJ-141: Treffer der Schnellsuche — nur dieser Eintrag, bis „Ganzes Regal anzeigen“
  const einzeln = useSearchParams()?.get('material') ?? null
  const suche = filters.searchTerm
  const fach = filters.values.fach === ALLE ? '' : filters.values.fach
  const werkzeug = filters.values.werkzeug === ALLE ? '' : filters.values.werkzeug
  const sortierung: RegalSortierung =
    new URLSearchParams(filters.paramString).get(SORT_PARAM) === 'geladen' ? 'geladen' : 'neueste'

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

  const lade = useCallback(async () => {
    if (suche === null) return
    const nr = ++abfrageNr.current
    seite.current = 1
    setLaedt(true)
    setFehler(null)
    setMehrFehler(null)
    try {
      const antwort = await ladeRegal({ suche, fach, werkzeug, sortierung, seite: 1, ...(einzeln ? { id: einzeln } : {}) })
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
  }, [suche, fach, werkzeug, sortierung, einzeln])

  useEffect(() => {
    void lade()
  }, [lade])

  async function ladeMehr() {
    if (suche === null) return
    const nr = abfrageNr.current
    setLadtMehr(true)
    setMehrFehler(null)
    try {
      const daten = await ladeRegal({ suche, fach, werkzeug, sortierung, seite: seite.current + 1 })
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

  // Ein Filter ohne Werte fehlt; ein gesetzter bleibt sichtbar und aufhebbar
  const leisteFilter = useMemo(
    () => regalFilter(filter).filter((d) => d.options.length > 1 || filters.values[d.key] !== ALLE),
    [filter, filters.values],
  )

  const gefiltert = !!suche?.trim() || fach !== '' || werkzeug !== ''
  const komplettLeer = !laedt && !fehler && !!liste && liste.eintraege.length === 0 && !gefiltert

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

  if (!liste && laedt) return <AdminLoadingState variant="cards" rows={3} label="Das Regal wird geladen …" />
  if (!liste && fehler) return <AdminErrorState message={fehler} onRetry={() => void lade()} />

  if (einzeln) {
    return (
      <div className="space-y-4">
        {laedt ? (
          <AdminLoadingState variant="cards" rows={1} label="Das Regal wird geladen …" />
        ) : fehler ? (
          <AdminErrorState message={fehler} onRetry={() => void lade()} />
        ) : liste && liste.eintraege.length > 0 ? (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {liste.eintraege.map((k) => (
              <li key={k.id} className="flex">
                <Karte karte={k} />
              </li>
            ))}
          </ul>
        ) : (
          <p role="status" className="text-ws-muted">
            {GIBT_ES_NICHT_MEHR}
          </p>
        )}
        <Button asChild variant="outline" className={`${NEBENAKTION} px-5`}>
          <Link href="?tab=regal">Ganzes Regal anzeigen</Link>
        </Button>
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
        sort={
          <Select value={sortierung} onValueChange={(s) => sortiere(s as RegalSortierung)}>
            <SelectTrigger aria-label="Sortierung" className={FELD}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className={MENUE}>
              <SelectItem value="neueste" className="min-h-11">
                Neueste zuerst
              </SelectItem>
              <SelectItem value="geladen" className="min-h-11">
                Am häufigsten geladen
              </SelectItem>
            </SelectContent>
          </Select>
        }
      />

      {fehler ? (
        <AdminErrorState message={fehler} onRetry={() => void lade()} />
      ) : laedt ? (
        <AdminLoadingState variant="cards" rows={3} label="Das Regal wird geladen …" />
      ) : liste && liste.eintraege.length === 0 ? (
        <AdminFilterEmpty onReset={filters.reset} hint="Prüfe bei einer Suche auch die Schreibweise." />
      ) : (
        liste && (
          <>
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {liste.eintraege.map((k) => (
                <li key={k.id} className="flex">
                  <Karte karte={k} />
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
    </div>
  )
}

function Karte({ karte: k }: { karte: RegalKarte }) {
  const [laedt, setLaedt] = useState(false)
  const [kopiert, setKopiert] = useState(false)
  const [frage, setFrage] = useState(false)
  const [loesungen, setLoesungen] = useState(false)
  const [ansehen, setAnsehen] = useState(false)
  // PROJ-143: H5P hat keine Vorschau
  const ansehbar = k.format !== 'h5p'
  // PROJ-136: gleiche Regel wie der Server
  const interaktiv = istEditierbar({ werkzeug: k.werkzeug, status: 'fertig', format: k.format })
  const format = formatName(k.format)
  const kopf = [findeWerkzeug(k.werkzeug)?.name ?? k.werkzeug, format].filter(Boolean).join(' · ')

  async function herunterladen() {
    setLaedt(true)
    try {
      await ladeRegalDatei(k.id)
    } catch (e) {
      toast.error(meldung(e))
    } finally {
      setLaedt(false)
    }
  }

  /** Legt eine Kopie in „Meine Materialien“ an und öffnet sie bei Schritt 4 (das Original bleibt unverändert) */
  async function anpassen(trotzdem = false) {
    setFrage(false)
    setKopiert(true)
    try {
      const { ablauf } = await passeAn(k.id, trotzdem)
      // PROJ-89: Eine Interaktive Seite öffnet direkt im Baukasten, alles andere wie bisher bei Schritt 4
      window.location.href =
        baukastenWeg({ werkzeug: ablauf.werkzeug, status: ablauf.status, format: ablauf.ergebnis?.format ?? null }) === 'bearbeiten'
          ? bearbeitenHref(ablauf.id)
          : ablaufHref(ablauf.id, 4)
    } catch (e) {
      // PROJ-100: Schon eine Kopie da – erst fragen, statt still eine weitere anzulegen
      if (e instanceof WerkzeugFehler && e.code === CODE_SCHON_KOPIERT) setFrage(true)
      else toast.error(meldung(e))
      setKopiert(false)
    }
  }

  return (
    <article className="flex w-full flex-col gap-3 rounded-2xl border border-ws-line bg-ws-surface p-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-ws-muted">
        <span>{kopf}</span>
        {k.fachName && (
          <>
            <span aria-hidden>·</span>
            <FachKuerzel code={k.fachCode} name={k.fachName} />
          </>
        )}
        {k.mitMirGeteilt && (
          <Badge className="rounded-full border border-ws-line bg-ws-raised px-2.5 py-0.5 text-xs font-semibold text-ws-text hover:bg-ws-raised">
            <Users className="mr-1 size-3" aria-hidden />
            mit dir geteilt
          </Badge>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <h3 className="line-clamp-2 break-words font-semibold text-ws-text" title={k.titel}>
          {k.titel}
        </h3>
        {k.notiz && <p className="line-clamp-3 break-words text-sm leading-relaxed text-ws-muted">{k.notiz}</p>}
      </div>

      <p className="text-sm text-ws-text">
        {k.vonMir ? 'von dir' : `von ${k.besitzerName}`} · {relativesDatum(k.geteiltAm)} · {geladenText(k.geladen)}
      </p>

      {ansehbar ? (
        <Button variant="outline" onClick={() => setAnsehen(true)} className={`${NEBENAKTION} w-full`}>
          <Eye className="mr-2 size-4" aria-hidden />
          Ansehen
          <span className="sr-only">: {k.titel}</span>
        </Button>
      ) : (
        <p className="text-sm text-ws-muted">Für dieses Format gibt es keine Vorschau. Lade es herunter, um es anzusehen.</p>
      )}

      {interaktiv ? (
        <Button variant="outline" onClick={() => setLoesungen(true)} className={`${NEBENAKTION} w-full`}>
          <ListChecks className="mr-2 size-4" aria-hidden />
          Lösungen ansehen
          <span className="sr-only">: {k.titel}</span>
        </Button>
      ) : (
        k.format === 'h5p' && <p className="text-xs text-ws-faint">Lösungen ansehen: Nur bei Interaktiver Seite</p>
      )}

      {ansehen && (
        <AnsehenDialog
          freigabeId={k.id}
          titel={k.titel}
          von={k.vonMir ? 'von dir' : `von ${k.besitzerName}`}
          interaktiv={interaktiv}
          schliessen={() => setAnsehen(false)}
          aktionen={
            <>
              {k.anpassbar && !k.vonMir && (
                <Button variant="outline" onClick={() => void anpassen(false)} disabled={laedt || kopiert} className={NEBENAKTION}>
                  {kopiert ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Copy className="mr-2 size-4" aria-hidden />}
                  Kopie bearbeiten
                </Button>
              )}
              {k.hatDatei && (
                <Button variant="outline" onClick={() => void herunterladen()} disabled={laedt || kopiert} className={NEBENAKTION}>
                  {laedt ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Download className="mr-2 size-4" aria-hidden />}
                  Herunterladen
                </Button>
              )}
            </>
          }
        />
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {k.hatDatei ? (
          <Button variant="outline" onClick={() => void herunterladen()} disabled={laedt || kopiert} className={`${NEBENAKTION} flex-1`}>
            {laedt ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Download className="mr-2 size-4" aria-hidden />}
            Herunterladen
            <span className="sr-only">: {k.titel}</span>
          </Button>
        ) : (
          <p className="text-sm text-ws-muted">Dieses Material besteht nur aus Texten, es gibt keine Datei zum Herunterladen.</p>
        )}
        {k.anpassbar && !k.vonMir && (
          <Button variant="outline" onClick={() => void anpassen(false)} disabled={laedt || kopiert} className={`${NEBENAKTION} flex-1`}>
            {kopiert ? <Loader2 className="mr-2 size-4 animate-spin" aria-hidden /> : <Copy className="mr-2 size-4" aria-hidden />}
            Kopie bearbeiten
            <span className="sr-only">: {k.titel}</span>
          </Button>
        )}
      </div>

      {loesungen && (
        <LoesungenDialog quelle={{ art: 'regal', id: k.id }} titel={k.titel} eigenes={k.vonMir} schliessen={() => setLoesungen(false)} />
      )}

      <AlertDialog open={frage} onOpenChange={setFrage}>
        <AlertDialogContent className="border-ws-line bg-ws-surface text-ws-text">
          <AlertDialogHeader>
            <AlertDialogTitle>Du hast davon schon eine Kopie</AlertDialogTitle>
            <AlertDialogDescription className="text-ws-muted">
              „{k.titel}“ liegt bereits in „Meine Materialien“. Noch eine Kopie anzulegen macht die Liste unübersichtlicher.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 rounded-xl border-ws-line bg-transparent text-ws-text hover:bg-ws-raised">Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void anpassen(true)}
              className="min-h-11 rounded-xl bg-ws-green font-semibold text-ws-on-accent hover:bg-ws-green-hover"
            >
              Trotzdem weitere Kopie
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  )
}
