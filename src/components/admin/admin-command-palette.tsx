'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  BookOpen,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderTree,
  GraduationCap,
  LayoutDashboard,
  Library,
  ListChecks,
  Loader2,
  MessagesSquare,
  Monitor,
  Moon,
  Scale,
  Search,
  Sun,
  User,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import { useAdminRole } from '@/components/admin/admin-role-provider'
import { useWorkspace } from '@/components/admin/workspace-provider'
import { TrefferZeile } from '@/components/admin/schnellsuche/treffer-zeile'
import { FEHLER_TEXT, useSchnellsuche } from '@/components/admin/schnellsuche/use-schnellsuche'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { mayNavigate } from '@/hooks/use-leave-guard'
import { handOverSearch, handOverWindowName } from '@/hooks/use-list-filters'
import { ADMIN_HOME_HREF, ADMIN_HOME_LABEL, adminCommandActionsFor, adminNavGroupsFor } from '@/lib/admin-nav'
import {
  ALLE_ZIEL,
  BEREICHS_GRUPPEN,
  GRUPPEN_NAME,
  OHNE_SUCHFELD,
  SUCH_GRUPPEN,
  SUCH_PLATZHALTER,
  SUCHE_MAX_ZEICHEN,
  TREFFER_JE_GRUPPE,
  eintragRang,
  saeubern,
  suchWoerter,
  type SuchGruppeId,
  type SuchTreffer,
} from '@/lib/schnellsuche'
import { WORKSPACE_THEME_LABEL, WORKSPACE_THEMES } from '@/lib/workspace-theme'

const THEME_ICON = { dark: Moon, light: Sun, system: Monitor } as const

const GRUPPEN_ICON: Record<SuchGruppeId, LucideIcon> = {
  faecher: FolderTree,
  fragen: BookOpen,
  nachweise: GraduationCap,
  pruefungen: ClipboardList,
  materialien: FileText,
  regal: Library,
  lehrerzimmer: MessagesSquare,
  checklisten: ListChecks,
  schulrecht: Scale,
  nutzer: User,
}

const itemClass =
  'min-h-11 cursor-pointer gap-3 rounded-lg px-3 text-ws-text data-[selected=true]:bg-ws-raised data-[selected=true]:text-ws-text'

interface Eintrag {
  key: string
  rang: number
  name: string
  anzeige: React.ReactNode
  icon: LucideIcon
  extern?: boolean
  zusatz?: string
  waehle: (neuerTab: boolean) => void
}

/** Am Handy: Höhe des sichtbaren Bereichs über der Tastatur */
function useSichtbareHoehe() {
  const [hoehe, setHoehe] = useState<number | null>(null)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return
    const messe = () => setHoehe(viewport.height)
    messe()
    viewport.addEventListener('resize', messe)
    return () => viewport.removeEventListener('resize', messe)
  }, [])
  return hoehe
}

/**
 * Schnellsuche des Lehrkräfte-Bereichs (PROJ-45, ⌘K / Strg+K). Seiten und Aktionen filtert
 * der Browser sofort; Inhalte kommen seit PROJ-141 vom Server, mit den Rechten der Person.
 * Wird erst beim ersten Öffnen geladen.
 */
export default function AdminCommandPalette() {
  const { commandOpen, setCommandOpen } = useWorkspace()
  const hoehe = useSichtbareHoehe()
  return (
    <Dialog open={commandOpen} onOpenChange={setCommandOpen}>
      <DialogContent
        style={{ '--ws-sicht': hoehe ? `${hoehe}px` : '100dvh' } as React.CSSProperties}
        className="top-[10%] flex max-h-[80vh] translate-y-0 flex-col gap-0 overflow-hidden rounded-2xl border-ws-line bg-ws-surface p-0 text-ws-text shadow-2xl max-sm:left-0 max-sm:top-0 max-sm:h-[var(--ws-sicht)] max-sm:max-h-none max-sm:max-w-none max-sm:translate-x-0 max-sm:rounded-none sm:max-w-xl [&>button]:hidden"
      >
        <DialogTitle className="sr-only">Schnellsuche</DialogTitle>
        <DialogDescription className="sr-only">
          Seiten, Aktionen und Inhalte finden. Pfeiltasten wählen, Enter öffnet, Strg oder Befehlstaste mit Enter öffnet in
          neuem Tab, Esc schließt.
        </DialogDescription>
        {/* Eigener Baustein: Beim Schließen verschwinden Suchtext, Treffer und laufende Anfragen */}
        <Suche />
      </DialogContent>
    </Dialog>
  )
}

function Suche() {
  const router = useRouter()
  const { role, scope } = useAdminRole()
  const { setCommandOpen, theme, setTheme } = useWorkspace()
  const [eingabe, setEingabe] = useState('')
  const [bereich, setBereich] = useState<string | null>(null)
  const neuerTabRef = useRef(false)
  // Gruppen, die in der Suche aufgeklappt sind; neuer Suchtext klappt wieder zu
  const [offen, setOffen] = useState<Set<SuchGruppeId>>(new Set())
  const text = saeubern(eingabe)
  const { antwort, antwortText, fehler, laedt, erneut } = useSchnellsuche(eingabe, bereich)
  const bereichName = scope?.departments.find((d) => d.id === bereich)?.name
  const hatUmschalter = (scope?.departments.length ?? 0) > 1

  /** Bereich des Umschalters stellen (Treffer aus einem anderen Bereich) */
  async function bereichWechseln() {
    const res = await fetch('/api/admin/context/bereich', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bereich }),
    })
    if (!res.ok) throw new Error('switch failed')
    toast.success(`Bereich gewechselt: ${bereichName}`)
  }

  /**
   * ⌘/Strg+Enter: neuer Tab. Er wird sofort geöffnet (sonst blockt der Browser ihn nach dem
   * Warten), bekommt den Suchtext über seinen Fensternamen und lädt die Seite erst, wenn der
   * Bereich umgestellt ist.
   */
  async function neuerTab(href: string, { suche, wechseln = false }: { suche?: string; wechseln?: boolean } = {}) {
    setCommandOpen(false)
    const fenster = window.open('about:blank', '_blank')
    if (!fenster) {
      toast.error('Der Browser hat den neuen Tab blockiert.')
      return
    }
    fenster.opener = null
    if (suche) fenster.name = handOverWindowName(href, suche)
    if (wechseln) {
      try {
        await bereichWechseln()
        router.refresh()
      } catch {
        fenster.close()
        toast.error('Der Bereich konnte nicht gewechselt werden.')
        return
      }
    }
    fenster.location.href = href
  }

  function oeffne(href: string, { tab = false, suche, extern = false }: { tab?: boolean; suche?: string; extern?: boolean } = {}) {
    if (extern) {
      window.open(href, '_blank', 'noopener,noreferrer')
      setCommandOpen(false)
      return
    }
    if (tab) return void neuerTab(href, { suche })
    setCommandOpen(false)
    if (!mayNavigate(href)) return
    if (suche) handOverSearch(href, suche)
    router.push(href)
  }

  /** Treffer aus einem anderen Bereich: erst den Umschalter stellen, dann dorthin (nur bei Bereichs-Inhalten) */
  async function oeffneTreffer(treffer: SuchTreffer, gruppe: SuchGruppeId, tab: boolean) {
    const wechseln = !!bereich && bereich !== scope?.current && BEREICHS_GRUPPEN.includes(gruppe)
    if (tab) return neuerTab(treffer.ziel, { suche: treffer.suche, wechseln })
    if (!wechseln) return oeffne(treffer.ziel, { suche: treffer.suche })
    if (!mayNavigate(treffer.ziel)) return setCommandOpen(false)
    try {
      await bereichWechseln()
      setCommandOpen(false)
      if (treffer.suche) handOverSearch(treffer.ziel, treffer.suche)
      router.push(treffer.ziel)
      router.refresh()
    } catch {
      toast.error('Der Bereich konnte nicht gewechselt werden.')
    }
  }

  // ── Seiten und Aktionen (sofort, im Browser) ──────────────────────────────
  const seiten: Eintrag[] = []
  const start = eintragRang(text, { name: ADMIN_HOME_LABEL, woerter: ['Übersicht', 'Startseite'] })
  if (start !== null) {
    seiten.push({
      key: 'start',
      rang: start,
      name: ADMIN_HOME_LABEL,
      anzeige: ADMIN_HOME_LABEL,
      icon: LayoutDashboard,
      waehle: (tab) => oeffne(ADMIN_HOME_HREF, { tab }),
    })
  }
  // Alle Seiten mit dem Namen ihrer Gruppe bzw. ihres Eintrags davor (PROJ-130)
  for (const group of adminNavGroupsFor(role)) {
    const pages = group.items.flatMap((item) => [
      { item, parent: group.collapsible ? group.label : null },
      ...(item.subPages ?? []).map((sub) => ({ item: sub, parent: item.label })),
    ])
    for (const { item, parent } of pages) {
      const rang = eintragRang(text, {
        name: item.label,
        woerter: [...(item.suchwoerter ?? []), ...(item.aliases ?? [])],
        // Die Beschreibung eines Eintrags mit Unterseiten nennt deren Namen — sie soll nicht vor ihnen stehen
        beschreibung: [parent, item.subPages ? '' : item.description].join(' '),
      })
      if (rang === null) continue
      seiten.push({
        key: item.href,
        rang,
        name: parent ? `${parent} › ${item.label}` : item.label,
        anzeige: (
          <>
            {parent && <span className="text-ws-muted">{parent} › </span>}
            {item.label}
          </>
        ),
        icon: item.icon,
        extern: item.external,
        waehle: (tab) => oeffne(item.href, { tab, extern: item.external }),
      })
    }
  }

  const aktionen: Eintrag[] = []
  for (const action of adminCommandActionsFor(role)) {
    const varianten =
      action.kind === 'link'
        ? [
            {
              key: action.id,
              name: action.label,
              icon: Zap,
              extern: action.external,
              zusatz: undefined,
              waehle: (tab: boolean) => oeffne(action.href, { tab, extern: action.external }),
            },
          ]
        : WORKSPACE_THEMES.map((option) => ({
            key: `${action.id}-${option}`,
            name: `Darstellung: ${WORKSPACE_THEME_LABEL[option]}`,
            icon: THEME_ICON[option],
            extern: false,
            zusatz: theme === option ? 'aktiv' : undefined,
            waehle: () => {
              setTheme(option)
              setCommandOpen(false)
            },
          }))
    for (const v of varianten) {
      const rang = eintragRang(text, { name: v.name, woerter: action.keywords })
      if (rang !== null) aktionen.push({ ...v, rang, anzeige: v.name })
    }
  }

  // Stabil sortiert: bei gleichem Rang bleibt die Menü-Reihenfolge
  const nachRang = (a: Eintrag, b: Eintrag) => a.rang - b.rang
  seiten.sort(nachRang)
  aktionen.sort(nachRang)
  // Treffer nur in der Beschreibung stehen hinter den Inhalten
  const passend = (e: Eintrag) => e.rang < 3

  // ── Inhalte vom Server ────────────────────────────────────────────────────
  const gruppen = SUCH_GRUPPEN.flatMap((id) => {
    const gruppe = antwort?.gruppen.find((g) => g.id === id)
    return gruppe && gruppe.treffer.length > 0 ? [gruppe] : []
  })
  const andere = hatUmschalter && !bereich ? (antwort?.andereBereiche ?? []).filter((b) => b.anzahl > 0) : []
  const schulrechtZeile =
    !!antwort && !laedt && suchWoerter(text).length > 1 && !gruppen.some((g) => g.id === 'schulrecht')
  const anzahl = seiten.length + aktionen.length + gruppen.reduce((n, g) => n + g.gesamt, 0)
  const nichts = !!text && !laedt && !fehler && anzahl === 0
  const teilausfall = !laedt && (antwort?.ausgefallen.length ?? 0) > 0
  const status = !text
    ? ''
    : laedt
      ? 'Sucht …'
      : nichts
        ? ''
        : `${anzahl.toLocaleString('de-DE')} Treffer${bereichName ? ` · Inhalte aus ${bereichName}` : ''}`

  const lokale = (ueberschrift: string, eintraege: Eintrag[], suffix = '') =>
    eintraege.length > 0 && (
      <CommandGroup key={ueberschrift + suffix} heading={ueberschrift}>
        {eintraege.map((e) => (
          <CommandItem
            key={e.key}
            value={e.key}
            onSelect={() => {
              e.waehle(neuerTabRef.current)
              neuerTabRef.current = false
            }}
            className={itemClass}
          >
            <e.icon className="!size-5 text-ws-muted" aria-hidden />
            <span className="flex-1 truncate">{e.anzeige}</span>
            {e.zusatz && <span className="text-xs text-ws-muted">{e.zusatz}</span>}
            {e.extern && <ExternalLink className="!size-4 text-ws-faint" aria-label="öffnet in neuem Tab" />}
          </CommandItem>
        ))}
      </CommandGroup>
    )

  const inhaltsGruppe = (gruppe: (typeof gruppen)[number]) => {
    // Gruppen ohne Suchfeld auf ihrer Seite klappen „Alle n anzeigen“ hier in der Suche auf
    const inSuche = OHNE_SUCHFELD.includes(gruppe.id)
    const aufgeklappt = inSuche && offen.has(gruppe.id)
    const sichtbar = aufgeklappt ? gruppe.treffer : gruppe.treffer.slice(0, TREFFER_JE_GRUPPE)
    return (
    <CommandGroup key={gruppe.id} heading={GRUPPEN_NAME[gruppe.id]}>
      {sichtbar.map((t) => (
        <CommandItem
          key={t.id}
          value={`${gruppe.id}:${t.id}`}
          onSelect={() => {
            void oeffneTreffer(t, gruppe.id, neuerTabRef.current)
            neuerTabRef.current = false
          }}
          className={itemClass}
        >
          <TrefferZeile treffer={t} suche={antwortText} icon={GRUPPEN_ICON[gruppe.id]} />
        </CommandItem>
      ))}
      {inSuche && !aufgeklappt && gruppe.gesamt > sichtbar.length && (
        <CommandItem
          value={`${gruppe.id}:aufklappen`}
          onSelect={() => setOffen((alt) => new Set(alt).add(gruppe.id))}
          className={`${itemClass} text-sm text-ws-blue data-[selected=true]:text-ws-blue`}
        >
          <Search className="!size-5" aria-hidden />
          Alle {gruppe.gesamt.toLocaleString('de-DE')} anzeigen
          <span className="sr-only">: {GRUPPEN_NAME[gruppe.id]}</span>
        </CommandItem>
      )}
      {aufgeklappt && gruppe.gesamt > gruppe.treffer.length && (
        <p className="px-3 py-2 text-xs text-ws-muted">
          Die ersten {gruppe.treffer.length} von {gruppe.gesamt.toLocaleString('de-DE')}. Ein genaueres Wort zeigt den Rest.
        </p>
      )}
      {!inSuche && gruppe.gesamt > gruppe.treffer.length && !bereich && (
        <CommandItem
          value={`${gruppe.id}:alle`}
          onSelect={() => {
            oeffne(ALLE_ZIEL[gruppe.id], { tab: neuerTabRef.current, suche: antwortText })
            neuerTabRef.current = false
          }}
          className={`${itemClass} text-sm text-ws-blue data-[selected=true]:text-ws-blue`}
        >
          <Search className="!size-5" aria-hidden />
          Alle {gruppe.gesamt.toLocaleString('de-DE')} anzeigen
          <span className="sr-only">: {GRUPPEN_NAME[gruppe.id]}</span>
        </CommandItem>
      )}
    </CommandGroup>
    )
  }

  return (
    <Command
      loop
      shouldFilter={false}
      label="Schnellsuche"
      onKeyDown={(e) => {
        // ⌘/Strg+Enter: gewählten Eintrag in neuem Tab öffnen
        if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey)) return
        e.preventDefault()
        const gewaehlt = e.currentTarget.querySelector<HTMLElement>('[cmdk-item][aria-selected="true"]')
        if (!gewaehlt) return
        neuerTabRef.current = true
        gewaehlt.click()
      }}
      className="min-h-0 flex-1 bg-transparent text-ws-text [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ws-faint [&_[cmdk-input-wrapper]]:border-ws-line [&_[cmdk-input-wrapper]_svg]:text-ws-muted"
    >
      <div className="flex items-center [&>[cmdk-input-wrapper]]:min-w-0 [&>[cmdk-input-wrapper]]:flex-1">
        <CommandInput
          value={eingabe}
          onValueChange={(v) => {
            setEingabe(v.slice(0, SUCHE_MAX_ZEICHEN))
            setBereich(null)
            setOffen(new Set())
          }}
          maxLength={SUCHE_MAX_ZEICHEN}
          placeholder={SUCH_PLATZHALTER}
          className="h-12 text-base text-ws-text placeholder:text-ws-faint"
        />
        <button
          type="button"
          onClick={() => setCommandOpen(false)}
          className="min-h-12 shrink-0 border-b border-ws-line px-3 text-sm font-medium text-ws-text sm:hidden"
        >
          Schließen
        </button>
      </div>

      <p role="status" className={status ? 'flex items-center gap-2 px-4 pt-2 text-xs text-ws-muted' : 'sr-only'}>
        {laedt && <Loader2 className="size-3 animate-spin" aria-hidden />}
        {status}
      </p>

      <CommandList className="max-h-none min-h-0 flex-1 p-1">
        {nichts && (
          <div className="px-4 py-8 text-center text-sm text-ws-muted">
            <p className="break-words font-medium text-ws-text">Nichts gefunden für „{text}“</p>
            <p>Versuch es mit einem anderen Wort.</p>
          </div>
        )}
        {lokale('Seiten', seiten.filter(passend))}
        {lokale('Aktionen', aktionen.filter(passend))}
        {gruppen.filter((g) => g.id !== 'nutzer').map(inhaltsGruppe)}
        {schulrechtZeile && (
          <CommandGroup heading={GRUPPEN_NAME.schulrecht}>
            <CommandItem
              value="schulrecht:suchen"
              onSelect={() => {
                oeffne(ALLE_ZIEL.schulrecht, { tab: neuerTabRef.current, suche: antwortText })
                neuerTabRef.current = false
              }}
              className={itemClass}
            >
              <Scale className="!size-5 text-ws-muted" aria-hidden />
              <span className="line-clamp-1 break-all">Im Schulrecht nach „{antwortText}“ suchen</span>
            </CommandItem>
          </CommandGroup>
        )}
        {lokale('Weitere Seiten', seiten.filter((e) => !passend(e)))}
        {lokale('Weitere Aktionen', aktionen.filter((e) => !passend(e)))}
        {andere.length > 0 && (
          <CommandGroup heading="Andere Bereiche">
            {andere.map((b) => (
              <CommandItem key={b.id} value={`bereich:${b.id}`} onSelect={() => {
                  setBereich(b.id)
                  setOffen(new Set())
                }} className={itemClass}>
                <Search className="!size-5 text-ws-muted" aria-hidden />
                {b.anzahl.toLocaleString('de-DE')} Treffer in {b.name} anzeigen
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {gruppen.filter((g) => g.id === 'nutzer').map(inhaltsGruppe)}
        {fehler && (
          <CommandGroup heading="Inhalte">
            <p role="alert" className="px-3 py-2 text-sm text-ws-muted">
              {FEHLER_TEXT[fehler]}
            </p>
            {fehler !== 'abgemeldet' && (
              <CommandItem value="erneut" onSelect={erneut} className={itemClass}>
                <Search className="!size-5 text-ws-muted" aria-hidden />
                Erneut versuchen
              </CommandItem>
            )}
          </CommandGroup>
        )}
      </CommandList>

      {teilausfall && (
        <p className="border-t border-ws-line px-4 py-2 text-xs text-ws-orange">Nicht alles konnte durchsucht werden</p>
      )}
    </Command>
  )
}
