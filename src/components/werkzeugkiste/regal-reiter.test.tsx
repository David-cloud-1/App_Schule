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
    ...extra,
  }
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

  it('zeigt auf jeder Karte Werkzeug · Format, Titel, Notiz, Absender und Zähler', async () => {
    api.ladeRegal.mockResolvedValue(
      liste([karte({ notiz: 'Für die 11. Klasse, ca. 2 Doppelstunden', fachName: 'Recht', geladen: 12 })]),
    )
    render(<RegalReiter />)
    expect(await screen.findByText('Haftung im Frachtrecht')).toBeInTheDocument()
    expect(screen.getByText(/H5P für Moodle/)).toBeInTheDocument()
    expect(screen.getByText('Recht')).toBeInTheDocument()
    expect(screen.getByText('Für die 11. Klasse, ca. 2 Doppelstunden')).toBeInTheDocument()
    expect(screen.getByText(/von Frau Meier/)).toBeInTheDocument()
    expect(screen.getByText(/12× geladen/)).toBeInTheDocument()
  })

  it('kennzeichnet eigene Karten mit „von dir“ und persönlich geteilte mit „mit dir geteilt“', async () => {
    api.ladeRegal.mockResolvedValue(
      liste([karte({ id: 'a', vonMir: true, titel: 'Meins' }), karte({ id: 'b', mitMirGeteilt: true, titel: 'Für mich' })]),
    )
    render(<RegalReiter />)
    await screen.findByText('Meins')
    expect(screen.getByText(/von dir/)).toBeInTheDocument()
    expect(screen.getByText('mit dir geteilt')).toBeInTheDocument()
    expect(screen.queryByText(/von Frau Meier/)).toBeInTheDocument()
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

  it('bietet bei reinen Texten keinen Download an', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ hatDatei: false })]))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(screen.queryByRole('button', { name: /Herunterladen/ })).not.toBeInTheDocument()
    expect(screen.getByText(/besteht nur aus Texten/)).toBeInTheDocument()
  })

  const FACH = '11111111-1111-4111-8111-111111111111'
  const marken = () => screen.queryAllByRole('button', { name: /^Filter aufheben/ }).map((b) => b.getAttribute('aria-label')!.replace('Filter aufheben: ', ''))

  it('bietet Filter nur für Werte an, die im Regal vorkommen', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()], { filter: { faecher: [{ id: FACH, name: 'Recht' }], werkzeuge: [] } }))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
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

  it('Laptop: Sortieren im Fenster; Handy: auch das Werkzeug in der Schublade', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte()], { filter: { faecher: [{ id: FACH, name: 'Recht' }], werkzeuge: ['skript'] } }))
    render(<RegalReiter />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(screen.getByLabelText('Werkzeug')).toBeInTheDocument()
    expect(screen.queryByLabelText('Sortierung')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(screen.getByLabelText('Sortierung')).toBeInTheDocument()
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    resizeViewport(375)
    expect(screen.queryByLabelText('Werkzeug')).not.toBeInTheDocument()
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
        karte({ id: 'a', titel: 'Anpassbar', anpassbar: true }),
        karte({ id: 'b', titel: 'Ohne Auszug', anpassbar: false }),
        karte({ id: 'c', titel: 'Eigenes', anpassbar: true, vonMir: true }),
      ]),
    )
    render(<RegalReiter />)
    await screen.findByText('Anpassbar')
    expect(screen.getAllByRole('button', { name: /^Kopie bearbeiten/ })).toHaveLength(1)
    expect(screen.getByRole('button', { name: /^Kopie bearbeiten.*Anpassbar/ })).toBeInTheDocument()
  })

  it('legt eine Kopie an und öffnet sie bei Schritt 4', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ id: 'f1', anpassbar: true })]))
    api.passeAn.mockResolvedValue({ ablauf: { id: 'neu1' } })
    render(<RegalReiter />)
    fireEvent.click(await screen.findByRole('button', { name: /^Kopie bearbeiten/ }))
    await waitFor(() => expect(api.passeAn).toHaveBeenCalledWith('f1', false))
    await waitFor(() => expect(window.location.href).toBe('/admin/werkzeugkiste/ablauf/neu1?schritt=4'))
  })

  it('öffnet eine angepasste Interaktive Seite direkt im Baukasten (PROJ-89)', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ id: 'f1', anpassbar: true })]))
    api.passeAn.mockResolvedValue({ ablauf: { id: 'neu1', werkzeug: 'skript', status: 'fertig', ergebnis: { format: 'seite' } } })
    render(<RegalReiter />)
    fireEvent.click(await screen.findByRole('button', { name: /^Kopie bearbeiten/ }))
    await waitFor(() => expect(window.location.href).toBe('/admin/werkzeugkiste/bearbeiten/neu1'))
  })

  it('fragt nach, wenn schon eine Kopie da ist, und legt erst nach „Trotzdem“ eine weitere an (PROJ-100)', async () => {
    api.ladeRegal.mockResolvedValue(liste([karte({ id: 'f1', anpassbar: true })]))
    api.passeAn.mockRejectedValueOnce(new WerkzeugFehler('Schon eine Kopie.', 409, undefined, 'schon_kopiert'))
    api.passeAn.mockResolvedValueOnce({ ablauf: { id: 'neu2' } })
    render(<RegalReiter />)
    fireEvent.click(await screen.findByRole('button', { name: /^Kopie bearbeiten/ }))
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
    fireEvent.click(await screen.findByRole('button', { name: /^Kopie bearbeiten/ }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Dein Speicher ist voll.'))
    expect(window.location.href).toBe('http://localhost/')
    expect(screen.getByRole('button', { name: /^Kopie bearbeiten/ })).toBeEnabled()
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
  it('bietet die Lösungen nur bei Interaktiven Seiten an, bei H5P steht der Grund', async () => {
    api.ladeRegal.mockResolvedValue(
      liste([karte({ id: 'f1', titel: 'Als Seite', format: 'seite' }), karte({ id: 'f2', titel: 'Als H5P', format: 'h5p' })]),
    )
    render(<RegalReiter />)
    await screen.findByText('Als Seite')
    expect(screen.getAllByRole('button', { name: /Lösungen ansehen/ })).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Lösungen ansehen: Als Seite' })).toBeInTheDocument()
    expect(screen.getByText('Lösungen ansehen: Nur bei Interaktiver Seite')).toBeInTheDocument()
  })
})
