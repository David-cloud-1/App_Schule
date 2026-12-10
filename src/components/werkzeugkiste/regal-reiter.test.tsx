import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { RegalKarte, RegalListe } from '@/lib/werkzeugkiste-regal'

const api = vi.hoisted(() => ({
  ladeRegal: vi.fn(),
  ladeRegalDatei: vi.fn(),
  passeAn: vi.fn(),
  ladeModeration: vi.fn(),
  entnimmAusRegal: vi.fn(),
  lasseWiederZu: vi.fn(),
  ladeRegalLink: vi.fn(),
  erzeugeRegalLink: vi.fn(),
  schalteRegalLinkAb: vi.fn(),
}))

vi.mock('@/lib/werkzeugkiste-api', async (original) => ({
  ...(await original<typeof import('@/lib/werkzeugkiste-api')>()),
  ...api,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('next/navigation', async () => (await import('@/components/admin/liste/liste-test-utils')).navigationMock)
import { toast } from 'sonner'
import { WerkzeugFehler } from '@/lib/werkzeugkiste-api'

import { openAt } from '@/components/admin/liste/liste-test-utils'
import { mockViewport, resizeViewport } from '@/components/admin/workspace-test-utils'
import { RegalReiter } from './regal-reiter'

// Radix (Auswahlliste) misst Größen per ResizeObserver, den jsdom nicht kennt
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

function karte(extra: Partial<RegalKarte> = {}): RegalKarte {
  return {
    id: 'f1',
    titel: 'Haftung im Frachtrecht',
    werkzeug: 'skript',
    format: 'h5p',
    fachId: null,
    fachName: null,
    notiz: null,
    besitzerName: 'Frau Meier',
    vonMir: false,
    mitMirGeteilt: false,
    hatDatei: true,
    anpassbar: false,
    geladen: 3,
    geteiltAm: new Date().toISOString(),
    linkMoeglich: false,
    meinLink: false,
    ...extra,
  }
}

/** Menü einer Zeile öffnen (Radix öffnet es per Tastatur zuverlässig auch in jsdom) */
function oeffneMenue(titel: string) {
  fireEvent.keyDown(screen.getByRole('button', { name: `Weitere Aktionen für ${titel}` }), { key: 'Enter' })
}

/** „Kopie bearbeiten“ über das ⋯-Menü (PROJ-149) */
async function kopieBearbeiten(titel = 'Haftung im Frachtrecht') {
  oeffneMenue(titel)
  fireEvent.click(await screen.findByRole('menuitem', { name: /Kopie bearbeiten/ }))
}

function liste(eintraege: RegalKarte[], extra: Partial<RegalListe> = {}): RegalListe {
  return { eintraege, gesamt: eintraege.length, hatMehr: false, filter: { faecher: [], werkzeuge: [] }, ...extra }
}

beforeEach(() => {
  mockViewport(1440)
  openAt('/admin/werkzeugkiste?tab=regal')
  api.ladeRegal.mockReset()
  api.ladeRegalDatei.mockReset().mockResolvedValue(undefined)
  api.passeAn.mockReset()
  api.ladeModeration.mockReset()
  api.entnimmAusRegal.mockReset().mockResolvedValue({ ok: true })
  api.lasseWiederZu.mockReset().mockResolvedValue({ ok: true })
  api.ladeRegalLink.mockReset().mockResolvedValue({ eigen: false, link: null, dateiFehlt: false })
  api.erzeugeRegalLink.mockReset()
  api.schalteRegalLinkAb.mockReset()
})
afterEach(() => vi.clearAllMocks())

describe('Regal des Kollegiums (PROJ-53)', () => {
  it('zeigt den Leerzustand mit Link zu „Meine Materialien“', async () => {
    api.ladeRegal.mockResolvedValue(liste([]))
    render(<RegalReiter />)
    expect(await screen.findByText('Noch nichts geteilt.')).toBeInTheDocument()
    expect(screen.getByText('Teile dein erstes Material aus Meine Materialien.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zu Meine Materialien' })).toHaveAttribute('href', '?tab=materialien')
  })

  it('PROJ-149: zeigt eine Tabelle mit Material, Fach, Von, Geteilt, Geladen – die Notiz steht nicht in der Liste', async () => {
    api.ladeRegal.mockResolvedValue(
      liste([karte({ notiz: 'Für die 11. Klasse, ca. 2 Doppelstunden', fachName: 'Recht', geladen: 12 })]),
    )
    render(<RegalReiter />)
    const tabelle = await screen.findByRole('table', { name: 'Regal des Kollegiums' })
    const koepfe = within(tabelle).getAllByRole('columnheader').map((h) => h.textContent?.trim())
    expect(koepfe.slice(0, 5)).toEqual(['Material', 'Fach', 'Von', 'Geteilt', 'Geladen'])
    expect(within(tabelle).getByText('Haftung im Frachtrecht')).toBeInTheDocument()
    expect(within(tabelle).getByText(/Ganzes Skript · H5P für Moodle/)).toBeInTheDocument()
    expect(within(tabelle).getByText('Recht')).toBeInTheDocument()
    expect(within(tabelle).getByText('Frau Meier')).toBeInTheDocument()
    expect(within(tabelle).getByText('12-mal')).toBeInTheDocument()
    expect(screen.queryByText('Für die 11. Klasse, ca. 2 Doppelstunden')).not.toBeInTheDocument()
  })

  it('PROJ-149: am Handy Karten statt Tabelle', async () => {
    mockViewport(375)
    api.ladeRegal.mockResolvedValue(liste([karte({ geladen: 0 })]))
    render(<RegalReiter />)
    const karten = await screen.findByRole('list', { name: 'Regal des Kollegiums' })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(within(karten).getByText('Noch nie')).toBeInTheDocument()
  })

  it('kennzeichnet eigene Zeilen mit „dir“ und persönlich geteilte mit „mit dir geteilt“ (als Text)', async () => {
    api.ladeRegal.mockResolvedValue(
      liste([karte({ id: 'a', vonMir: true, titel: 'Meins' }), karte({ id: 'b', mitMirGeteilt: true, titel: 'Für mich' })]),
    )
    render(<RegalReiter />)
    await screen.findByText('Meins')
    expect(screen.getByText('dir')).toBeInTheDocument()
    expect(screen.getByText(/· mit dir geteilt$/)).toBeInTheDocument()
    expect(screen.getByText('Frau Meier')).toBeInTheDocument()
  })

  it('PROJ-149: „Ansehen“ sichtbar, Titel öffnet das Fenster mit Notiz; der Rest steht im ⋯-Menü', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ format: 'seite', notiz: 'Für die 11. Klasse', anpassbar: true })]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(screen.getByRole('button', { name: 'Ansehen: Haftung im Frachtrecht' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Herunterladen/ })).not.toBeInTheDocument()

    oeffneMenue('Haftung im Frachtrecht')
    const punkte = (await screen.findAllByRole('menuitem')).map((m) => m.textContent)
    expect(punkte).toEqual(['Lösungen ansehen', 'Lösungen (Link) …', 'Herunterladen', 'Kopie bearbeiten'])
    fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })

    fireEvent.click(screen.getByRole('button', { name: 'Haftung im Frachtrecht' }))
    const fenster = await screen.findByRole('dialog')
    expect(within(fenster).getByText('Für die 11. Klasse')).toBeInTheDocument()
    expect(within(fenster).getByText('von Frau Meier')).toBeInTheDocument()
  })

  it('PROJ-149: Filter „Von“ ist der Hauptfilter, steht in der Adresse und wird mitgeschickt', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.not.objectContaining({ von: expect.anything() }))
    fireEvent.click(screen.getByRole('radio', { name: 'Kollegium' }))
    await waitFor(() => expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ von: 'kollegium' })))
    expect(window.location.search).toContain('regal-von=kollegium')
  })

  it('PROJ-149: „Von mir“ ohne Treffer sagt, dass noch nichts geteilt ist', async () => {
    openAt('/admin/werkzeugkiste?tab=regal&regal-von=mir')
    api.ladeRegal.mockResolvedValue(liste([]))
    render(<RegalReiter />)
    expect(await screen.findByText('Du hast noch nichts ins Regal gestellt.')).toBeInTheDocument()
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ von: 'mir' }))
  })

  it('PROJ-149: sortiert über die Spaltenüberschriften', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    fireEvent.click(screen.getByRole('button', { name: /^Material/ }))
    await waitFor(() => expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ sortierung: 'titel' })))
    expect(window.location.search).toContain('regal-sort=titel')
    fireEvent.click(screen.getByRole('button', { name: /^Geteilt/ }))
    await waitFor(() => expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ sortierung: 'neueste' })))
    expect(window.location.search).not.toContain('regal-sort')
  })

  it('PROJ-149: H5P zeigt „Herunterladen“ statt „Ansehen“, der Titel ist kein Knopf', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(screen.queryByRole('button', { name: /^Ansehen/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Haftung im Frachtrecht' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Weitere Aktionen/ })).not.toBeInTheDocument()
  })

  it('lädt die Datei herunter und meldet Fehler ruhig', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    const knopf = await screen.findByRole('button', { name: /Herunterladen/ })
    fireEvent.click(knopf)
    await waitFor(() => expect(api.ladeRegalDatei).toHaveBeenCalledWith('f1'))

    api.ladeRegalDatei.mockRejectedValueOnce(new WerkzeugFehler('Die Datei ist nicht mehr vorhanden.', 404))
    fireEvent.click(knopf)
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Die Datei ist nicht mehr vorhanden.'))
  })

  it('bietet bei reinen Texten keinen Download an, das Ansehen-Fenster sagt warum', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ hatDatei: false, werkzeug: 'arbeitsblatt', format: 'docx' })]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(screen.queryByRole('button', { name: /Herunterladen/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Weitere Aktionen/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Ansehen/ }))
    expect(await screen.findByText(/besteht nur aus Texten/)).toBeInTheDocument()
  })

  const FACH = '11111111-1111-4111-8111-111111111111'
  const marken = () => screen.queryAllByRole('button', { name: /^Filter aufheben/ }).map((b) => b.getAttribute('aria-label')!.replace('Filter aufheben: ', ''))

  it('bietet Filter nur für Werte an, die im Regal vorkommen', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()], { filter: { faecher: [{ id: FACH, name: 'Recht' }], werkzeuge: [] } }))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    // Von, Fach und „Für Azubis (Link)“ (PROJ-150): Fach steht im Filter-Fenster, Werkzeug fehlt ganz
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(screen.getByLabelText('Fach')).toBeInTheDocument()
    expect(screen.queryByLabelText('Werkzeug')).not.toBeInTheDocument()
  })

  it('liest Filter und Sortierung aus der Adresse, zeigt Marken und hebt sie auf (PROJ-139)', async () => {
    openAt(`/admin/werkzeugkiste?tab=regal&werkzeug=quiz&regal-fach=${FACH}&regal-sort=geladen`)
    api.ladeRegal.mockResolvedValue(liste([karte()], { filter: { faecher: [{ id: FACH, name: 'Recht' }], werkzeuge: ['skript'] } }))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ fach: FACH, werkzeug: '', sortierung: 'geladen' }))
    expect(marken()).toEqual(['Fach: Recht'])
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Fach: Recht' }))
    await waitFor(() => expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ fach: '' })))
    // Die Filter von „Meine Materialien“ und die Sortierung bleiben
    expect(window.location.search).toBe('?tab=regal&werkzeug=quiz&regal-sort=geladen')
  })

  it('übergeht Unsinn in der Adresse', async () => {
    openAt('/admin/werkzeugkiste?tab=regal&regal-fach=quatsch&regal-werkzeug=quatsch&regal-sort=quatsch')
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeRegal).toHaveBeenLastCalledWith({ suche: '', fach: '', werkzeug: '', sortierung: 'neueste', seite: 1 })
  })

  it('PROJ-149: übergeht einen unbekannten „Von“-Wert', async () => {
    openAt('/admin/werkzeugkiste?tab=regal&regal-von=andere')
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.not.objectContaining({ von: expect.anything() }))
  })

  it('Laptop: Fach und Werkzeug im Fenster, sortiert wird in den Spalten; Handy: Sortierung im Fenster', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()], { filter: { faecher: [{ id: FACH, name: 'Recht' }], werkzeuge: ['skript'] } }))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    // Drei Filter: nur der Hauptfilter „Von“ steht offen
    expect(screen.getByRole('radiogroup', { name: 'Von' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Werkzeug')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(screen.getByLabelText('Werkzeug')).toBeInTheDocument()
    expect(screen.queryByLabelText('Sortierung')).not.toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    resizeViewport(375)
    fireEvent.click(await screen.findByRole('button', { name: 'Filter' }))
    expect(await screen.findByLabelText('Sortierung')).toBeInTheDocument()
  })

  it('kommt mit Suchtext zurück, ohne vorher ungesucht zu laden', async () => {
    openAt('/admin/werkzeugkiste?tab=regal', { wsSuche: 'Zoll' })
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeRegal.mock.calls.every(([a]) => a.suche === 'Zoll')).toBe(true)
  })

  it('sucht nach kurzer Pause und zeigt „leer wegen Filter“ mit Zurücksetzen', async () => {
    api.ladeRegal.mockResolvedValueOnce(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')

    api.ladeRegal.mockResolvedValue(liste([]))
    fireEvent.change(screen.getByLabelText('Das Regal durchsuchen'), { target: { value: 'Zoll' } })
    expect(await screen.findByText('Keine Einträge zu diesen Filtern')).toBeInTheDocument()
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ suche: 'Zoll' }))

    api.ladeRegal.mockResolvedValue(liste([karte()]))
    fireEvent.click(screen.getByRole('button', { name: 'Filter zurücksetzen' }))
    expect(await screen.findByText('Haftung im Frachtrecht')).toBeInTheDocument()
    expect(screen.getByLabelText('Das Regal durchsuchen')).toHaveValue('')
  })

  it('lädt ab 30 Einträgen mit „Mehr laden“ die nächste Seite nach', async () => {
    api.ladeRegal.mockResolvedValueOnce(liste([karte({ id: 'a', titel: 'Erste' })], { gesamt: 31, hatMehr: true }))
    render(<RegalReiter />)
    await screen.findByText('Erste')

    api.ladeRegal.mockResolvedValueOnce(liste([karte({ id: 'b', titel: 'Zweite' })], { gesamt: 31, hatMehr: false }))
    fireEvent.click(screen.getByRole('button', { name: 'Mehr laden' }))
    expect(await screen.findByText('Zweite')).toBeInTheDocument()
    expect(screen.getByText('Erste')).toBeInTheDocument()
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ seite: 2 }))
    expect(screen.queryByRole('button', { name: 'Mehr laden' })).not.toBeInTheDocument()
  })

  it('zeigt einen Ladefehler ruhig mit „Erneut versuchen“', async () => {
    api.ladeRegal.mockRejectedValueOnce(new WerkzeugFehler('Das Regal konnte gerade nicht geladen werden.', 500))
    render(<RegalReiter />)
    expect(await screen.findByText('Das Regal konnte gerade nicht geladen werden.')).toBeInTheDocument()

    api.ladeRegal.mockResolvedValue(liste([karte()]))
    fireEvent.click(screen.getByRole('button', { name: /Erneut versuchen/ }))
    expect(await screen.findByText('Haftung im Frachtrecht')).toBeInTheDocument()
  })

  it('sortiert auf Wunsch nach der Zahl der Downloads', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ sortierung: 'neueste' }))
  })
})

describe('Regal – Anpassen (PROJ-53, Paket 2)', () => {
  const orig = window.location
  beforeEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: { ...orig, href: 'http://localhost/' } })
  })
  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: orig })
  })

  it('zeigt „Kopie bearbeiten“ nur bei anpassbaren Karten anderer Lehrkräfte', async () => {
    api.ladeRegal.mockResolvedValue(
      liste([
        karte({ id: 'a', titel: 'Anpassbar', anpassbar: true, format: 'seite' }),
        karte({ id: 'b', titel: 'Ohne Auszug', anpassbar: false, format: 'seite' }),
        karte({ id: 'c', titel: 'Eigenes', anpassbar: true, vonMir: true, format: 'seite' }),
      ]),
    )
    render(<RegalReiter />)
    await screen.findByText('Anpassbar')
    for (const [titel, erwartet] of [['Anpassbar', true], ['Ohne Auszug', false], ['Eigenes', false]] as const) {
      oeffneMenue(titel)
      await screen.findAllByRole('menuitem')
      expect(!!screen.queryByRole('menuitem', { name: /Kopie bearbeiten/ })).toBe(erwartet)
      fireEvent.keyDown(screen.getByRole('menu'), { key: 'Escape' })
      await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument())
    }
  })

  it('legt eine Kopie an und öffnet sie bei Schritt 4', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ id: 'f1', anpassbar: true })]))
    api.passeAn.mockResolvedValue({ ablauf: { id: 'neu1' } })
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    await kopieBearbeiten()
    await waitFor(() => expect(api.passeAn).toHaveBeenCalledWith('f1', false))
    await waitFor(() => expect(window.location.href).toBe('/admin/werkzeugkiste/ablauf/neu1?schritt=4'))
  })

  it('öffnet eine angepasste Interaktive Seite direkt im Baukasten (PROJ-89)', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ id: 'f1', anpassbar: true })]))
    api.passeAn.mockResolvedValue({ ablauf: { id: 'neu1', werkzeug: 'skript', status: 'fertig', ergebnis: { format: 'seite' } } })
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    await kopieBearbeiten()
    await waitFor(() => expect(window.location.href).toBe('/admin/werkzeugkiste/bearbeiten/neu1'))
  })

  it('fragt nach, wenn schon eine Kopie da ist, und legt erst nach „Trotzdem“ eine weitere an (PROJ-100)', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ id: 'f1', anpassbar: true })]))
    api.passeAn.mockRejectedValueOnce(new WerkzeugFehler('Schon eine Kopie.', 409, undefined, 'schon_kopiert'))
    api.passeAn.mockResolvedValueOnce({ ablauf: { id: 'neu2' } })
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    await kopieBearbeiten()
    expect(await screen.findByText('Du hast davon schon eine Kopie')).toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
    expect(window.location.href).toBe('http://localhost/')
    fireEvent.click(screen.getByRole('button', { name: 'Trotzdem weitere Kopie' }))
    await waitFor(() => expect(api.passeAn).toHaveBeenLastCalledWith('f1', true))
    await waitFor(() => expect(window.location.href).toBe('/admin/werkzeugkiste/ablauf/neu2?schritt=4'))
  })

  it('meldet Fehler ruhig und bleibt im Regal', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ anpassbar: true })]))
    api.passeAn.mockRejectedValue(new WerkzeugFehler('Dein Speicher ist voll.', 409))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    await kopieBearbeiten()
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Dein Speicher ist voll.'))
    expect(window.location.href).toBe('http://localhost/')
    expect(screen.getByRole('button', { name: 'Weitere Aktionen für Haftung im Frachtrecht' })).toBeEnabled()
  })
})

describe('Regal – Moderationsschalter (PROJ-53, Paket 2)', () => {
  it('zeigt Lehrkräften keinen Schalter', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(screen.queryByRole('group', { name: 'Ansicht' })).not.toBeInTheDocument()
  })

  it('wechselt für den Super-Admin zwischen Regal und Moderation', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()], { moderation: true }))
    api.ladeModeration.mockResolvedValue({
      eintraege: [{ id: 'f1', titel: 'Geteiltes Material', werkzeug: 'skript', besitzerName: 'Frau Meier', stufe: 'alle', geladen: 2, geteiltAm: new Date().toISOString(), entnommenAm: null, entnommenGrund: null }],
      gesamt: 1,
      hatMehr: false,
    })
    render(<RegalReiter />)
    const gruppe = await screen.findByRole('group', { name: 'Ansicht' })
    expect(within(gruppe).getByRole('button', { name: 'Regal' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(within(gruppe).getByRole('button', { name: 'Moderation' }))
    expect(await screen.findByText('Geteiltes Material')).toBeInTheDocument()
    expect(screen.queryByLabelText('Das Regal durchsuchen')).not.toBeInTheDocument()

    fireEvent.click(within(screen.getByRole('group', { name: 'Ansicht' })).getByRole('button', { name: 'Regal' }))
    expect(await screen.findByLabelText('Das Regal durchsuchen')).toBeInTheDocument()
  })
})

describe('Regal – Lösungen ansehen (PROJ-136)', () => {
  it('bietet die Lösungen nur bei Interaktiven Seiten an (im ⋯-Menü), bei H5P fehlt der Eintrag', async () => {
    api.ladeRegal.mockResolvedValue(
      liste([karte({ id: 'f1', titel: 'Als Seite', format: 'seite' }), karte({ id: 'f2', titel: 'Als H5P', format: 'h5p' })]),
    )
    render(<RegalReiter />)
    await screen.findByText('Als Seite')
    oeffneMenue('Als Seite')
    expect(await screen.findByRole('menuitem', { name: 'Lösungen ansehen' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Weitere Aktionen für Als H5P' })).not.toBeInTheDocument()
  })
})

describe('Für Azubis (Link) aus dem Regal (PROJ-150)', () => {
  const seite = (extra: Partial<RegalKarte> = {}) =>
    karte({ format: 'seite', hatDatei: true, linkMoeglich: true, ...extra })
  const STAND = { code: 'ab12'.repeat(12), erzeugtAm: new Date().toISOString(), aufrufe: 0, letzterAufruf: null }

  beforeEach(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue(undefined) }, configurable: true })
  })

  it('öffnet das Fenster aus dem ⋯-Menü und markiert die Zeile nach dem Erzeugen', async () => {
    api.ladeRegal.mockResolvedValue(liste([seite()]))
    api.erzeugeRegalLink.mockResolvedValue({ eigen: false, link: STAND })
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(screen.queryByText(/Link für Azubis an/)).not.toBeInTheDocument()
    oeffneMenue('Haftung im Frachtrecht')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Für Azubis (Link) …' }))
    expect(await screen.findByText(/aktuelle Fassung von Frau Meier/)).toBeInTheDocument()
    expect(api.ladeRegalLink).toHaveBeenCalledWith('f1', 'azubis')
    fireEvent.click(screen.getByRole('button', { name: 'Link erzeugen' }))
    await waitFor(() => expect(api.erzeugeRegalLink).toHaveBeenCalledWith('f1', 'azubis'))
    expect(await screen.findByText(/Link für Azubis an/)).toBeInTheDocument()
  })

  it('PROJ-151: „Lösungen (Link) …“ öffnet das Fenster mit Art „Lösungen“ und markiert die Zeile', async () => {
    api.ladeRegal.mockResolvedValue(liste([seite()]))
    api.erzeugeRegalLink.mockResolvedValue({ eigen: false, link: STAND })
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    oeffneMenue('Haftung im Frachtrecht')
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Lösungen (Link) …' }))
    expect(await screen.findByText(/sieht alle Lösungen ohne Anmeldung/)).toBeInTheDocument()
    expect(api.ladeRegalLink).toHaveBeenCalledWith('f1', 'loesungen')
    fireEvent.click(screen.getByRole('button', { name: 'Link erzeugen' }))
    await waitFor(() => expect(api.erzeugeRegalLink).toHaveBeenCalledWith('f1', 'loesungen'))
    expect(await screen.findByText(/Lösungen per Link an/)).toBeInTheDocument()
    expect(screen.queryByText(/Link für Azubis an/)).not.toBeInTheDocument()
  })

  it('zeigt „Link für Azubis an“ als Text in der zweiten Titelzeile', async () => {
    api.ladeRegal.mockResolvedValue(liste([seite({ meinLink: true })]))
    render(<RegalReiter />)
    expect(await screen.findByText(/· Link für Azubis an/)).toBeInTheDocument()
  })

  it('hat keinen Menüpunkt, wenn kein Link möglich ist', async () => {
    api.ladeRegal.mockResolvedValue(liste([seite({ linkMoeglich: false })]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    oeffneMenue('Haftung im Frachtrecht')
    await screen.findByRole('menuitem', { name: /Herunterladen/ })
    expect(screen.queryByRole('menuitem', { name: 'Für Azubis (Link) …' })).not.toBeInTheDocument()
  })

  it('bietet den Link im Ansehen-Fenster an und schließt es vorher (nie Dialog im Dialog)', async () => {
    api.ladeRegal.mockResolvedValue(liste([seite()]))
    render(<RegalReiter />)
    fireEvent.click(await screen.findByRole('button', { name: 'Haftung im Frachtrecht' }))
    const knopf = await screen.findByRole('button', { name: 'Für Azubis (Link) …' })
    fireEvent.click(knopf)
    expect(await screen.findByRole('button', { name: 'Link erzeugen' })).toBeInTheDocument()
    expect(screen.getAllByRole('dialog')).toHaveLength(1)
  })

  it('liest den Filter „Nur mit meinem Link“ aus der Adresse und zeigt die Marke', async () => {
    openAt('/admin/werkzeugkiste?tab=regal&regal-link=mein')
    api.ladeRegal.mockResolvedValue(liste([seite({ meinLink: true })]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeRegal).toHaveBeenLastCalledWith(expect.objectContaining({ link: 'mein' }))
    expect(screen.getByRole('button', { name: 'Filter aufheben: Nur mit meinem Link' })).toBeInTheDocument()
  })
})
