'use client'

import { useEffect, useRef, useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  AlertTriangle,
  ArrowDown,
  ArrowDownToLine,
  ArrowRightLeft,
  ArrowUpToLine,
  ArrowUp,
  BookOpen,
  Box,
  Calculator,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FileText,
  BarChart3,
  GraduationCap,
  GripVertical,
  HelpCircle,
  Image as BildIcon,
  Layers,
  ListOrdered,
  MoreHorizontal,
  Pencil,
  Plus,
  Table2,
  TextCursorInput,
  Trash2,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { VorschlaegeKasten } from '@/components/werkzeugkiste/editor/vorschlaege-kasten'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { cn } from '@/lib/utils'
import { NEBENAKTION } from '@/components/werkzeugkiste/ablauf-rahmen'
import {
  einfuegeortAusAuswahl,
  neuesThemaNach,
  themaDerAuswahl,
  type Einfuegeort,
} from '@/components/werkzeugkiste/editor/einfuege-stelle'
import { KatalogDialog } from '@/components/werkzeugkiste/editor/katalog-dialog'
import { TypWechsel } from '@/components/werkzeugkiste/editor/typ-wechsel'
import { wechselZiele } from '@/lib/werkzeugkiste-blocktyp-wechsel'
import { BildAuswahl } from '@/components/werkzeugkiste/editor/bild-dialog'
import { useMaterialBilder } from '@/components/werkzeugkiste/editor/material-bilder'
import { beispielBlock, fuegeBlockEin, katalogEintrag, merkeZuletzt } from '@/lib/werkzeugkiste-katalog'
import {
  dupliziereBlock,
  dupliziereThema,
  istBekannterTyp,
  kurzzeile,
  loescheBlock,
  loescheThema,
  neuesThema,
  setzeBlock,
  typName,
  verschiebeBlock,
  verschiebeThema,
  type Block,
  type BefundSchluessel,
  type EditorBefund,
  type Ort,
  type Struktur,
} from '@/lib/werkzeugkiste-editor'

export type Auswahl =
  | { art: 'deckblatt' }
  | { art: 'thema'; thema: number }
  | { art: 'block'; thema: number; block: number }
  | { art: 'abschluss' }
  | null

export type Aendere = (neu: (s: Struktur) => Struktur, gruppe?: string) => void

/** Stelle, an der ein neuer Block eingefügt wird (PROJ-90) */
type Einfuegestelle = Einfuegeort
/** `null` = es gibt noch kein Thema: Der Block kommt in ein neues Thema 1 (PROJ-97) */
type EinfuegenBei = (stelle: Einfuegestelle | null) => void

/**
 * Bitte des Editor-Rahmens (Tastenkürzel, „+“ in der Vorschau), den Katalog zu öffnen – `nr` zählt die Bitten durch.
 * Mit `typ` (Schnellauswahl im leeren Thema, PROJ-101) entfällt der Katalog: Der Block dieses Typs wird gleich eingefügt.
 */
export type EinfuegeAnfrage = { nr: number; ort: Einfuegeort | null; typ?: string }
/** Bitte von außen (Leiste in der Vorschau, Entf-Taste): Rückfrage „Thema löschen?“ öffnen (PROJ-101) */
export type ThemaLoeschenAnfrage = { nr: number; thema: number }

/** Ab so vielen Themen starten alle zugeklappt (Edge Case „sehr großes Material“) */
const ZUKLAPPEN_AB = 20

const ZEILE = 'flex min-h-11 items-center gap-1 rounded-xl border border-ws-line bg-ws-surface pr-1'
const GRIFF =
  'flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-ws-faint hover:bg-ws-raised hover:text-ws-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green active:cursor-grabbing'
const MENUKNOPF = 'size-11 shrink-0 rounded-xl text-ws-muted hover:bg-ws-raised hover:text-ws-text'
/**
 * PROJ-156: Elementzeile ohne Kartenrahmen, am Rechner 36 px hoch (Touch: 44 px über globals.css).
 * So passen doppelt so viele Elemente in die Gliederung, und der Titel hat die Breite des Typnamens dazu.
 */
const ELEMENT_ZEILE = 'flex min-h-8 items-center gap-0.5 rounded-lg border border-transparent pr-0.5 hover:bg-ws-raised/60 [@media(pointer:coarse)]:min-h-11'
const KLEINER_GRIFF =
  'flex h-8 w-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-ws-faint hover:bg-ws-raised hover:text-ws-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green active:cursor-grabbing [@media(pointer:coarse)]:size-11'
const KLEINER_MENUKNOPF = 'size-8 shrink-0 rounded-lg text-ws-muted hover:bg-ws-raised hover:text-ws-text [@media(pointer:coarse)]:size-11'

function TypIcon({ typ }: { typ: string }) {
  const k = 'size-4 shrink-0 text-ws-muted'
  if (typ === 'text') return <FileText className={k} aria-hidden />
  if (typ === 'image' || typ === 'bildzuordnung' || typ === 'image_sequencing') return <BildIcon className={k} aria-hidden />
  if (typ === 'tabelle') return <Table2 className={k} aria-hidden />
  if (typ === 'diagramm') return <BarChart3 className={k} aria-hidden />
  if (typ === 'einbetten') return <ExternalLink className={k} aria-hidden />
  if (typ === 'interactive_video') return <Video className={k} aria-hidden />
  if (typ.includes('calculation') || typ === 'arithmetic_quiz' || typ === 'rechenweg' || typ === 'schaetzrunde')
    return <Calculator className={k} aria-hidden />
  if (typ.includes('fill_blanks') || typ.includes('words')) return <TextCursorInput className={k} aria-hidden />
  if (typ === 'dialog_cards' || typ === 'flashcards' || typ === 'memory_game' || typ === 'accordion') return <Layers className={k} aria-hidden />
  if (typ === 'reihenfolge' || typ === 'drag_drop') return <ListOrdered className={k} aria-hidden />
  if (typ === 'question_set' || typ === 'summary') return <GraduationCap className={k} aria-hidden />
  if (istBekannterTyp(typ)) return <HelpCircle className={k} aria-hidden />
  return <Box className={k} aria-hidden />
}

function HinweisMarke({ anzahl, was }: { anzahl: number | undefined; was: string }) {
  if (!anzahl) return null
  return (
    <span
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-ws-orange/30 bg-ws-orange/15 px-2 py-0.5 text-xs font-semibold text-ws-orange"
      title={`${anzahl} ${anzahl === 1 ? 'Hinweis' : 'Hinweise'} der Prüfstelle zu ${was}`}
    >
      <AlertTriangle className="size-3" aria-hidden />
      {anzahl}
      <span className="sr-only">{anzahl === 1 ? 'Hinweis' : 'Hinweise'}</span>
    </span>
  )
}

/** Ziel einer Ziehbewegung aus der Kennung lesen */
function lies(id: string): { art: 'thema'; thema: number } | { art: 'block'; thema: number; block: number } | { art: 'ende'; thema: number } | null {
  const t = /^t-(\d+)$/.exec(id)
  if (t) return { art: 'thema', thema: Number(t[1]) }
  const b = /^b-(\d+)-(\d+)$/.exec(id)
  if (b) return { art: 'block', thema: Number(b[1]), block: Number(b[2]) }
  const e = /^ende-(\d+)$/.exec(id)
  if (e) return { art: 'ende', thema: Number(e[1]) }
  return null
}

/**
 * Gliederung des Baukasten-Editors (PROJ-89): Deckblatt, Themen mit ihren
 * Blöcken (ziehbar, auch in andere Themen) und Lernzielkontrolle. Ein Klick
 * öffnet die Stelle: Aufgaben in der Seite (PROJ-114), alles andere in der Schublade (PROJ-96).
 */
export interface GliederungProps {
  struktur: Struktur
  aendere: Aendere
  rueckgaengig: () => void
  auswahl: Auswahl
  setAuswahl: (a: Auswahl) => void
  befunde: EditorBefund[] | null
  befundKarte: Map<BefundSchluessel, number>
  /** PROJ-97: Katalog von außen öffnen (Tastenkürzel, „+ Darunter“ in der Vorschau) */
  einfuegenAnfrage?: EinfuegeAnfrage | null
  themaLoeschenAnfrage?: ThemaLoeschenAnfrage | null
  /** Tastenkürzel zum Anzeigen im Tooltip, z. B. „⌘⇧A“ */
  kuerzel?: string
  /** PROJ-102: Blöcke der Mehrfachauswahl (hervorgehoben) und Klick mit ⌘/Strg bzw. Umschalt auf einen Block */
  markiert?: Ort[]
  onMehr?: (ort: Ort, wie: 'umschalten' | 'bereich') => void
  /** PROJ-108: „Aus Material übernehmen“ aus dem Katalog; `ziel` ist die Einfügestelle (null = es gibt noch kein Thema) */
  onAusMaterial?: (ziel: Einfuegeort | null) => void
  /** Ist das Formular (die Schublade) für die gewählte Stelle offen? Nur dann hebt ein erneuter Klick die Wahl auf. */
  schubladeOffen?: boolean
  /**
   * PROJ-114 (Ein Weg zum Bearbeiten): Stelle öffnen – Klick auf eine Zeile, auf einen Hinweis der Prüfstelle und
   * ein neu eingefügter Block. Die App entscheidet, ob die Aufgabe in der Seite oder in der Schublade aufgeht.
   * `typ` kennt nur das Einfügen (der Block steht dann noch nicht in der Struktur). Ohne: wie `setAuswahl`.
   */
  oeffne?: (a: Auswahl, typ?: string) => void
  /** PROJ-156: Klick auf einen Verbesserungsvorschlag (Sprung in die Seite) und „Passt so“ */
  onVorschlag?: (b: EditorBefund) => void
  onPasstSo?: (b: EditorBefund) => void
}

export function EditorGliederung({
  struktur,
  aendere,
  rueckgaengig,
  auswahl,
  setAuswahl,
  markiert = [],
  onMehr,
  onAusMaterial,
  schubladeOffen = true,
  oeffne,
  befunde,
  befundKarte,
  einfuegenAnfrage,
  themaLoeschenAnfrage,
  kuerzel,
  onVorschlag,
  onPasstSo,
}: GliederungProps) {
  const [zu, setZu] = useState<Set<number>>(
    () => new Set(struktur.chapters.length >= ZUKLAPPEN_AB ? struktur.chapters.map((_, i) => i) : []),
  )
  const [themaLoeschen, setThemaLoeschen] = useState<number | null>(null)
  const sensoren = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const themen = struktur.chapters

  // ── Neuen Block einfügen (PROJ-90) ──────────────────────────────────────
  const bilder = useMaterialBilder()
  const [ziel, setZiel] = useState<Einfuegestelle | null>(null)
  // Es gibt noch kein Thema: Das Thema 1 entsteht erst mit dem gewählten Block, nicht schon beim Öffnen des Katalogs
  const [zielNeuesThema, setZielNeuesThema] = useState(false)
  const [katalogOffen, setKatalogOffen] = useState(false)
  const [bildFuer, setBildFuer] = useState<string | null>(null)

  // PROJ-101: Schnellauswahl – der Typ steht schon fest, der Katalog bleibt zu; eingefügt wird, sobald die Stelle gesetzt ist
  const [direktTyp, setDirektTyp] = useState<string | null>(null)

  const einfuegenBei = (stelle: Einfuegestelle | null, typ?: string) => {
    if (katalogOffen) return // zwei Wege gleichzeitig (Kürzel während eines Klicks): der Dialog steht schon
    setZiel(stelle ?? { thema: 0, index: 0 })
    setZielNeuesThema(stelle === null)
    bilder.anfordern()
    if (typ) setDirektTyp(typ)
    else setKatalogOffen(true)
  }

  // Bitte von außen: jede neue Nummer öffnet den Katalog genau einmal (PROJ-97)
  const letzteAnfrage = useRef(einfuegenAnfrage?.nr ?? 0)
  useEffect(() => {
    if (!einfuegenAnfrage || einfuegenAnfrage.nr === letzteAnfrage.current) return
    letzteAnfrage.current = einfuegenAnfrage.nr
    einfuegenBei(einfuegenAnfrage.ort, einfuegenAnfrage.typ)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [einfuegenAnfrage])

  // Bitte von außen: Rückfrage zum Löschen eines Themas (jede neue Nummer genau einmal)
  const letzteLoeschAnfrage = useRef(themaLoeschenAnfrage?.nr ?? 0)
  useEffect(() => {
    if (!themaLoeschenAnfrage || themaLoeschenAnfrage.nr === letzteLoeschAnfrage.current) return
    letzteLoeschAnfrage.current = themaLoeschenAnfrage.nr
    if (themen[themaLoeschenAnfrage.thema]) setThemaLoeschen(themaLoeschenAnfrage.thema)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themaLoeschenAnfrage])

  /** Leiste „+ Block“: dieselbe Regel wie das Kürzel, gelesen im Moment des Klicks */
  function blockHinzu() {
    einfuegenBei(einfuegeortAusAuswahl(auswahl, struktur))
  }

  /** Leiste „+ Thema“ und Menü „Thema darunter einfügen“: hinter dem gewählten Thema, sonst am Ende */
  function themaHinzu(nach: number | null) {
    const { index } = neuesThemaNach(struktur, nach)
    aendere((s) => neuesThemaNach(s, nach).struktur)
    setZu((z) => {
      const n = new Set(z)
      n.delete(index)
      return n
    })
    setAuswahl({ art: 'thema', thema: index })
  }

  function einfuegen(typ: string, bild?: string, alt?: string) {
    if (!ziel) return
    const { thema, index } = ziel
    const neu = zielNeuesThema
    const laenge = neu ? 0 : (themen[thema]?.elements.length ?? 0)
    const block = beispielBlock(typ, bild)
    if (alt && typ === 'image') block.alt = alt // eigener Alternativtext aus dem Bild-Fenster
    aendere((s) => fuegeBlockEin(neu && s.chapters.length === 0 ? neuesThema(s) : s, thema, index, block))
    setZielNeuesThema(false)
    setZu((z) => {
      const n = new Set(z)
      n.delete(thema)
      return n
    })
    const neuerOrt: Auswahl = { art: 'block', thema, block: Math.max(0, Math.min(index, laenge)) }
    if (oeffne) oeffne(neuerOrt, typ)
    else setAuswahl(neuerOrt)
    setZiel(null)
    // Gliederung scrollt zum neuen Block (sobald er gezeichnet ist)
    requestAnimationFrame(() =>
      document.getElementById(`block-${thema}-${Math.max(0, Math.min(index, laenge))}`)?.scrollIntoView?.({ block: "center", behavior: "smooth" }),
    )
  }

  function typGewaehlt(typ: string) {
    merkeZuletzt(typ)
    setKatalogOffen(false)
    if (katalogEintrag(typ)?.brauchtBild) setBildFuer(typ)
    else einfuegen(typ)
  }

  // Schnellauswahl: Die Stelle ist gesetzt (`ziel`), jetzt wie im Katalog den Typ wählen (Bild fragt nach dem Bild)
  useEffect(() => {
    if (!direktTyp || !ziel) return
    const typ = direktTyp
    setDirektTyp(null)
    typGewaehlt(typ)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direktTyp, ziel])

  function bewegeBlock(von: Ort, nach: Ort) {
    aendere((s) => verschiebeBlock(s, von, nach))
    // Die Auswahl wandert mit dem bewegten Block
    if (auswahl?.art === 'block' && auswahl.thema === von.thema && auswahl.block === von.block) {
      const index = von.thema === nach.thema && nach.block > von.block ? nach.block - 1 : nach.block
      const laenge = themen[nach.thema]?.elements.length ?? 0
      setAuswahl({ art: 'block', thema: nach.thema, block: Math.max(0, Math.min(index, von.thema === nach.thema ? laenge - 1 : laenge)) })
    } else if (auswahl?.art === 'block') {
      setAuswahl(null)
    }
  }

  function bewegeThema(von: number, nach: number) {
    aendere((s) => verschiebeThema(s, von, nach))
    setZu(new Set())
    setAuswahl(auswahl?.art === 'thema' && auswahl.thema === von ? { art: 'thema', thema: nach } : null)
  }

  function ziehEnde({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    const a = lies(String(active.id))
    const o = lies(String(over.id))
    if (!a || !o) return
    if (a.art === 'thema') {
      if (o.thema !== a.thema) bewegeThema(a.thema, o.thema)
      return
    }
    if (a.art !== 'block') return
    const von = { thema: a.thema, block: a.block }
    if (o.art === 'block') {
      const nach = o.thema === a.thema && o.block > a.block ? o.block + 1 : o.block
      bewegeBlock(von, { thema: o.thema, block: nach })
    } else {
      bewegeBlock(von, { thema: o.thema, block: themen[o.thema]?.elements.length ?? 0 })
    }
  }

  function blockLoeschen(ort: Ort) {
    aendere((s) => loescheBlock(s, ort))
    setAuswahl(null)
    toast.success('Element gelöscht', { action: { label: 'Rückgängig', onClick: rueckgaengig } })
  }

  const istGewaehlt = (a: Auswahl) => JSON.stringify(a) === JSON.stringify(auswahl)
  const oeffneStelle = (a: Auswahl) => (oeffne ? oeffne(a) : setAuswahl(a))
  /** Ohne Sprung-Ziel der App: wie früher die Stelle öffnen */
  const springeAlt = (b: EditorBefund) => {
    const st = b.stellen[0]
    if (!st) return
    oeffneStelle('abschluss' in st ? { art: 'abschluss' } : st.element === undefined ? { art: 'thema', thema: st.kapitel } : { art: 'block', thema: st.kapitel, block: st.element })
  }
  // Ein zweiter Klick auf die Zeile mit offener Schublade schließt sie. Ist die Zeile nur gewählt (Klick in der Vorschau,
  // Aufgabe in der Seite offen), öffnet der Klick die Stelle (Commit 3167999); eine schon offene Aufgabe bleibt, wie sie ist.
  const waehle = (a: Auswahl) => (istGewaehlt(a) && schubladeOffen ? setAuswahl(null) : oeffneStelle(a))

  return (
    <div className="space-y-3">
      {/* PROJ-97: Hinzufügen immer in Reichweite – die Leiste bleibt beim Scrollen stehen */}
      <div
        role="toolbar"
        aria-label="Hinzufügen"
        className="sticky top-[4.5rem] z-10 -mx-1 flex gap-2 bg-ws-bg px-1 py-1.5"
      >
        <Button
          type="button"
          variant="outline"
          className={cn(NEBENAKTION, 'min-w-0 flex-1 justify-center')}
          onClick={blockHinzu}
          title={kuerzel ? `Element hinzufügen (${kuerzel})` : 'Element hinzufügen'}
        >
          <Plus className="mr-2 size-4 shrink-0" aria-hidden />
          Element
        </Button>
        <Button
          type="button"
          variant="outline"
          className={cn(NEBENAKTION, 'min-w-0 flex-1 justify-center')}
          onClick={() => themaHinzu(themaDerAuswahl(auswahl))}
          title="Kapitel hinzufügen"
        >
          <Plus className="mr-2 size-4 shrink-0" aria-hidden />
          Kapitel
        </Button>
      </div>

      <VorschlaegeKasten befunde={befunde} struktur={struktur} onSpringe={(b) => (onVorschlag ? onVorschlag(b) : springeAlt(b))} onPasstSo={onPasstSo} />

      {/* Deckblatt */}
      <div>
        <div className={cn(ZEILE, 'pl-3', istGewaehlt({ art: 'deckblatt' }) && 'border-ws-muted bg-ws-raised')}>
          <BookOpen className="size-4 shrink-0 text-ws-muted" aria-hidden />
          <button
            type="button"
            onClick={() => waehle({ art: 'deckblatt' })}
            aria-current={istGewaehlt({ art: 'deckblatt' }) ? 'true' : undefined}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
          >
            <span className="text-sm font-semibold">Deckblatt</span>
            <span className="truncate text-sm text-ws-muted">{String(struktur.cover?.title ?? '')}</span>
          </button>
        </div>
      </div>

      <DndContext sensors={sensoren} collisionDetection={closestCenter} onDragEnd={ziehEnde}>
        <SortableContext items={themen.map((_, i) => `t-${i}`)} strategy={verticalListSortingStrategy}>
          <ol className="space-y-3" aria-label="Kapitel">
            {themen.map((thema, ti) => (
              <ThemaKarte
                key={`t-${ti}`}
                index={ti}
                titel={String(thema.title ?? '')}
                bloecke={thema.elements}
                anzahlThemen={themen.length}
                alleThemen={themen.map((t) => String(t.title ?? ''))}
                zu={zu.has(ti)}
                umschalten={() => setZu((z) => {
                  const n = new Set(z)
                  if (n.has(ti)) n.delete(ti)
                  else n.add(ti)
                  return n
                })}
                gewaehlt={istGewaehlt({ art: 'thema', thema: ti })}
                waehleThema={() => waehle({ art: 'thema', thema: ti })}
                gewaehlterBlock={auswahl?.art === 'block' && auswahl.thema === ti ? auswahl.block : null}
                waehleBlock={(bi) => waehle({ art: 'block', thema: ti, block: bi })}
                inMehr={(bi) => markiert.some((o) => o.thema === ti && o.block === bi)}
                mehrKlick={(bi, wie) => onMehr?.({ thema: ti, block: bi }, wie)}
                befundKarte={befundKarte}
                aendere={aendere}
                bewegeBlock={bewegeBlock}
                bewegeThema={bewegeThema}
                blockLoeschen={blockLoeschen}
                themaLoeschen={() => setThemaLoeschen(ti)}
                einfuegenBei={einfuegenBei}
                themaDarunter={() => themaHinzu(ti)}
                rueckgaengig={rueckgaengig}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>

      <Button
        variant="outline"
        className={cn(NEBENAKTION, 'w-full justify-center')}
        onClick={() => {
          aendere((s) => neuesThema(s))
          setAuswahl({ art: 'thema', thema: themen.length })
        }}
      >
        <Plus className="mr-2 size-4" aria-hidden />
        Kapitel hinzufügen
      </Button>

      {/* Lernzielkontrolle */}
      <div>
        <div className={cn(ZEILE, 'pl-3', istGewaehlt({ art: 'abschluss' }) && 'border-ws-muted bg-ws-raised')}>
          <GraduationCap className="size-4 shrink-0 text-ws-muted" aria-hidden />
          <button
            type="button"
            onClick={() => waehle({ art: 'abschluss' })}
            aria-current={istGewaehlt({ art: 'abschluss' }) ? 'true' : undefined}
            className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
          >
            <span className="text-sm font-semibold">{String(struktur.final_chapter?.title ?? 'Lernzielkontrolle')}</span>
            {!struktur.final_chapter && <span className="text-sm text-ws-muted">leer</span>}
          </button>
          <HinweisMarke anzahl={befundKarte.get('abschluss')} was="der Lernzielkontrolle" />
        </div>
      </div>

      <KatalogDialog
        offen={katalogOffen}
        onOpenChange={(o) => {
          setKatalogOffen(o)
          if (!o && !bildFuer) setZiel(null)
        }}
        onWaehle={typGewaehlt}
        onAusMaterial={
          onAusMaterial
            ? () => {
                const stelle = zielNeuesThema ? null : ziel
                setKatalogOffen(false)
                setZiel(null)
                setZielNeuesThema(false)
                onAusMaterial(stelle)
              }
            : undefined
        }
      />
      <BildAuswahl
        offen={bildFuer !== null}
        onOpenChange={(o) => {
          if (!o) {
            setBildFuer(null)
            setZiel(null)
          }
        }}
        mitAlt={bildFuer === 'image'}
        onWaehle={(pfad, alt) => {
          const typ = bildFuer
          setBildFuer(null)
          if (typ) einfuegen(typ, pfad, alt)
        }}
      />

      <AlertDialog open={themaLoeschen !== null} onOpenChange={(o) => !o && setThemaLoeschen(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Kapitel „{String(themaLoeschen !== null ? (themen[themaLoeschen]?.title ?? '') : '')}“ löschen?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {themaLoeschen !== null && themen[themaLoeschen]
                ? `Das Kapitel und seine ${themen[themaLoeschen].elements.length} Elemente werden aus dem Entwurf entfernt. Mit „Rückgängig“ holst du es zurück.`
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 rounded-xl">Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              className="min-h-11 rounded-xl bg-ws-red text-ws-on-accent hover:bg-ws-red-hover"
              onClick={() => {
                if (themaLoeschen === null) return
                const i = themaLoeschen
                aendere((s) => loescheThema(s, i))
                setAuswahl(null)
                setZu(new Set())
                setThemaLoeschen(null)
              }}
            >
              Kapitel löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

// ── Thema ─────────────────────────────────────────────────────────────────

function ThemaKarte({
  index,
  titel,
  bloecke,
  anzahlThemen,
  alleThemen,
  zu,
  umschalten,
  gewaehlt,
  waehleThema,
  gewaehlterBlock,
  waehleBlock,
  inMehr,
  mehrKlick,
  befundKarte,
  aendere,
  bewegeBlock,
  bewegeThema,
  blockLoeschen,
  themaLoeschen,
  einfuegenBei,
  themaDarunter,
  rueckgaengig,
}: {
  index: number
  titel: string
  bloecke: Block[]
  anzahlThemen: number
  alleThemen: string[]
  zu: boolean
  umschalten: () => void
  gewaehlt: boolean
  waehleThema: () => void
  gewaehlterBlock: number | null
  waehleBlock: (b: number) => void
  inMehr: (b: number) => boolean
  mehrKlick: (b: number, wie: 'umschalten' | 'bereich') => void
  befundKarte: Map<BefundSchluessel, number>
  aendere: Aendere
  bewegeBlock: (von: Ort, nach: Ort) => void
  bewegeThema: (von: number, nach: number) => void
  blockLoeschen: (ort: Ort) => void
  themaLoeschen: () => void
  einfuegenBei: EinfuegenBei
  themaDarunter: () => void
  rueckgaengig: () => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: `t-${index}`,
  })
  const ende = useDroppable({ id: `ende-${index}` })
  const name = titel || `Kapitel ${index + 1}`
  const hinweiseImThema =
    (befundKarte.get(`k${index}`) ?? 0) +
    bloecke.reduce((n, _, bi) => n + (befundKarte.get(`k${index}-e${bi}`) ?? 0), 0)

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('rounded-2xl border border-ws-line bg-ws-bg p-2', isDragging && 'z-10 opacity-80 shadow-lg')}
    >
      <div className={cn(ZEILE, gewaehlt && 'border-ws-muted bg-ws-raised')}>
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={GRIFF}
          aria-label={`Kapitel „${name}“ verschieben`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={umschalten}
          aria-expanded={!zu}
          aria-label={zu ? `Kapitel „${name}“ aufklappen` : `Kapitel „${name}“ zuklappen`}
          className="flex size-11 shrink-0 items-center justify-center rounded-xl text-ws-muted hover:bg-ws-raised"
        >
          {zu ? <ChevronRight className="size-4" aria-hidden /> : <ChevronDown className="size-4" aria-hidden />}
        </button>
        <button type="button" onClick={waehleThema} aria-current={gewaehlt ? 'true' : undefined} className="flex min-h-11 min-w-0 flex-1 flex-col justify-center py-1 text-left" title={name}>
          <span className="line-clamp-2 break-words font-semibold">{name}</span>
          <span className="shrink-0 text-xs text-ws-muted">
            {bloecke.length} {bloecke.length === 1 ? 'Element' : 'Elemente'}
          </span>
        </button>
        <HinweisMarke anzahl={hinweiseImThema} was={`Kapitel „${name}“`} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className={MENUKNOPF} aria-label={`Weitere Aktionen für Kapitel „${name}“`}>
              <MoreHorizontal className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={waehleThema}>
              <Pencil className="mr-2 size-4" aria-hidden /> Umbenennen
            </DropdownMenuItem>
            <DropdownMenuItem disabled={index === 0} onSelect={() => bewegeThema(index, index - 1)}>
              <ArrowUp className="mr-2 size-4" aria-hidden /> Nach oben
            </DropdownMenuItem>
            <DropdownMenuItem disabled={index === anzahlThemen - 1} onSelect={() => bewegeThema(index, index + 1)}>
              <ArrowDown className="mr-2 size-4" aria-hidden /> Nach unten
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => einfuegenBei({ thema: index, index: bloecke.length })}>
              <Plus className="mr-2 size-4" aria-hidden /> Element hinzufügen …
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={themaDarunter}>
              <Plus className="mr-2 size-4" aria-hidden /> Kapitel darunter einfügen
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => aendere((s) => dupliziereThema(s, index))}>
              <Copy className="mr-2 size-4" aria-hidden /> Duplizieren
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={themaLoeschen} className="text-ws-red focus:text-ws-red">
              <Trash2 className="mr-2 size-4" aria-hidden /> Löschen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {!zu && (
        <SortableContext items={bloecke.map((_, bi) => `b-${index}-${bi}`)} strategy={verticalListSortingStrategy}>
          <ol className="mt-1 pl-1 sm:pl-3" aria-label={`Elemente in „${name}“`}>
            {bloecke.map((block, bi) => [
              bi > 0 && <Einfuegestelle key={`plus-${index}-${bi}`} onClick={() => einfuegenBei({ thema: index, index: bi })} />,
              <BlockZeile
                key={`b-${index}-${bi}`}
                thema={index}
                index={bi}
                block={block}
                anzahl={bloecke.length}
                alleThemen={alleThemen}
                gewaehlt={gewaehlterBlock === bi}
                waehlen={() => waehleBlock(bi)}
                inMehr={inMehr(bi)}
                mehrKlick={(wie) => mehrKlick(bi, wie)}
                hinweise={befundKarte.get(`k${index}-e${bi}`)}
                aendere={aendere}
                bewegeBlock={bewegeBlock}
                loeschen={() => blockLoeschen({ thema: index, block: bi })}
                einfuegenBei={einfuegenBei}
                rueckgaengig={rueckgaengig}
              />,
            ])}
            <li
              ref={ende.setNodeRef}
              className={cn(
                'rounded-xl border border-dashed border-transparent px-3 text-sm text-ws-faint',
                bloecke.length === 0 ? 'border-ws-line py-3' : 'py-1',
                ende.isOver && 'border-ws-blue bg-ws-blue/10',
              )}
            >
              {bloecke.length === 0 ? 'Noch keine Elemente' : <span className="sr-only">Ende des Kapitels</span>}
            </li>
          </ol>
          <div className="mt-1 pl-1 sm:pl-3">
            <Button
              variant="ghost"
              className="min-h-9 w-full justify-start rounded-lg px-2 text-sm text-ws-muted hover:bg-ws-raised hover:text-ws-text [@media(pointer:coarse)]:min-h-11"
              onClick={() => einfuegenBei({ thema: index, index: bloecke.length })}
              aria-label={`Element hinzufügen in „${name}“`}
            >
              <Plus className="mr-2 size-4" aria-hidden />
              Element hinzufügen
            </Button>
          </div>
        </SortableContext>
      )}
    </li>
  )
}

/**
 * Einfügestelle „+“ zwischen zwei Blöcken (PROJ-90): mit der Maus beim
 * Überfahren, per Tastatur beim Fokus sichtbar; auf Touch-Geräten immer und 44 px hoch.
 */
function Einfuegestelle({ onClick }: { onClick: () => void }) {
  return (
    // PROJ-156: Am Desktop ist der Spalt 4 px, der Knopf 12 px hoch: Er ragt nur 4 px in die Nachbarzeilen
    <li className="relative flex h-1 items-center [@media(pointer:coarse)]:h-11">
      <button
        type="button"
        onClick={onClick}
        aria-label="Element hier einfügen"
        className={cn(
          'absolute inset-x-0 top-1/2 z-10 flex h-3 -translate-y-1/2 [@media(pointer:coarse)]:h-11 items-center justify-center gap-2 rounded-xl text-xs font-semibold text-ws-text',
          'opacity-0 transition-opacity duration-200 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ws-green',
          '[@media(pointer:coarse)]:opacity-100',
        )}
      >
        <span className="h-px flex-1 bg-ws-muted" aria-hidden />
        <span className="flex size-5 items-center justify-center rounded-full border border-ws-muted bg-ws-surface [@media(pointer:coarse)]:size-6">
          <Plus className="size-3" aria-hidden />
        </span>
        <span className="h-px flex-1 bg-ws-muted" aria-hidden />
      </button>
    </li>
  )
}

// ── Block ─────────────────────────────────────────────────────────────────

function BlockZeile({
  thema,
  index,
  block,
  anzahl,
  alleThemen,
  gewaehlt,
  waehlen,
  inMehr,
  mehrKlick,
  hinweise,
  aendere,
  bewegeBlock,
  loeschen,
  einfuegenBei,
  rueckgaengig,
}: {
  thema: number
  index: number
  block: Block
  anzahl: number
  alleThemen: string[]
  gewaehlt: boolean
  waehlen: () => void
  inMehr: boolean
  mehrKlick: (wie: 'umschalten' | 'bereich') => void
  hinweise: number | undefined
  aendere: Aendere
  bewegeBlock: (von: Ort, nach: Ort) => void
  loeschen: () => void
  einfuegenBei: EinfuegenBei
  rueckgaengig: () => void
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: `b-${thema}-${index}`,
  })
  const typ = String(block.type ?? '')
  const name = typName(typ)
  const kurz = kurzzeile(block, 120)
  const voll = kurzzeile(block, 400)
  const ort = { thema, block: index }
  // Aufgabentyp ändern (PROJ-95): nur Blöcke mit verwandten Typen
  const [wechselOffen, setWechselOffen] = useState(false)
  const kannWechseln = wechselZiele(typ).length > 0

  return (
    <li
      ref={setNodeRef}
      id={`block-${thema}-${index}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn('scroll-mt-24', isDragging && 'z-10 opacity-80')}
    >
      <div className={cn(ELEMENT_ZEILE, (gewaehlt || inMehr) && 'border-ws-muted bg-ws-raised hover:bg-ws-raised', !istBekannterTyp(typ) && 'border-ws-orange/50')}>
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={KLEINER_GRIFF}
          aria-label={`${name} verschieben`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="size-4" aria-hidden />
        </button>
        <button
          type="button"
          onClick={(e) => (e.metaKey || e.ctrlKey || e.shiftKey ? mehrKlick(e.shiftKey ? 'bereich' : 'umschalten') : waehlen())}
          aria-current={gewaehlt ? 'true' : undefined}
          aria-pressed={inMehr ? true : undefined}
          title={voll ? `${name}: ${voll}` : name}
          className="flex min-h-8 min-w-0 flex-1 items-center gap-2 text-left [@media(pointer:coarse)]:min-h-11"
        >
          <span className="flex shrink-0" title={name}>
            <TypIcon typ={typ} />
          </span>
          {/* Der Typname steht nur noch für Screenreader da, sichtbar ist der Titel */}
          {kurz ? (
            <>
              <span className="sr-only">{name}</span>
              <span className={cn('truncate text-sm', gewaehlt ? 'font-semibold text-ws-text' : 'text-ws-text')}>{kurz}</span>
            </>
          ) : (
            <span className="truncate text-sm font-semibold">{name}</span>
          )}
        </button>
        <HinweisMarke anzahl={hinweise} was={name} />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className={KLEINER_MENUKNOPF} aria-label={`Weitere Aktionen für ${name}`}>
              <MoreHorizontal className="size-4" aria-hidden />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled={index === 0} onSelect={() => bewegeBlock(ort, { thema, block: index - 1 })}>
              <ArrowUp className="mr-2 size-4" aria-hidden /> Nach oben
            </DropdownMenuItem>
            <DropdownMenuItem disabled={index === anzahl - 1} onSelect={() => bewegeBlock(ort, { thema, block: index + 2 })}>
              <ArrowDown className="mr-2 size-4" aria-hidden /> Nach unten
            </DropdownMenuItem>
            {alleThemen.length > 1 && (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <ArrowRightLeft className="mr-2 size-4" aria-hidden /> In anderes Kapitel …
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="max-h-80 overflow-y-auto">
                  {alleThemen.map((t, ti) =>
                    ti === thema ? null : (
                      <DropdownMenuItem key={ti} onSelect={() => bewegeBlock(ort, { thema: ti, block: Number.MAX_SAFE_INTEGER })}>
                        <span className="line-clamp-2 max-w-64 break-words" title={t || `Kapitel ${ti + 1}`}>{t || `Kapitel ${ti + 1}`}</span>
                      </DropdownMenuItem>
                    ),
                  )}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            <DropdownMenuItem onSelect={() => aendere((s) => dupliziereBlock(s, ort))}>
              <Copy className="mr-2 size-4" aria-hidden /> Duplizieren
            </DropdownMenuItem>
            {kannWechseln && (
              <DropdownMenuItem onSelect={() => setWechselOffen(true)}>
                <ArrowRightLeft className="mr-2 size-4" aria-hidden /> Aufgabentyp ändern …
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => einfuegenBei({ thema, index })}>
              <ArrowUpToLine className="mr-2 size-4" aria-hidden /> Element darüber einfügen …
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => einfuegenBei({ thema, index: index + 1 })}>
              <ArrowDownToLine className="mr-2 size-4" aria-hidden /> Element darunter einfügen …
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={loeschen} className="text-ws-red focus:text-ws-red">
              <Trash2 className="mr-2 size-4" aria-hidden /> Löschen
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {kannWechseln && (
        <TypWechsel
          offen={wechselOffen}
          onOpenChange={setWechselOffen}
          block={block}
          rueckgaengig={rueckgaengig}
          onWechsel={(neu) => aendere((s) => setzeBlock(s, ort, neu))}
        />
      )}
    </li>
  )
}
