import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { LinkAdminListe, LinkStand } from '@/lib/werkzeugkiste-links'
import type { AblaufErgebnis } from '@/lib/werkzeugkiste'
import type { MaterialListe, MaterialZeile } from '@/lib/werkzeugkiste-materialien'

const api = vi.hoisted(() => ({
  ladeLink: vi.fn(),
  erzeugeLink: vi.fn(),
  schalteLinkAb: vi.fn(),
  ladeRegalLink: vi.fn(),
  erzeugeRegalLink: vi.fn(),
  schalteRegalLinkAb: vi.fn(),
  ladeLinkUebersicht: vi.fn(),
  schalteLinkAdminAb: vi.fn(),
  ladeMaterialien: vi.fn(),
  ladeFreigabe: vi.fn(),
  ladeFreigabeOptionen: vi.fn(),
}))

vi.mock('@/lib/werkzeugkiste-api', async (original) => ({
  ...(await original<typeof import('@/lib/werkzeugkiste-api')>()),
  ...api,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('next/navigation', async () => (await import('@/components/admin/liste/liste-test-utils')).navigationMock)
import { toast } from 'sonner'
import { openAt } from '@/components/admin/liste/liste-test-utils'
import { WerkzeugFehler } from '@/lib/werkzeugkiste-api'

import { LinkDialog, LinkFeld } from './link-fuer-alle'
import { LinkUebersicht } from './link-uebersicht'
import { SchrittFertig } from './schritt-fertig'
import { TeilenDialog } from './teilen-dialog'
import { MeineMaterialien } from './meine-materialien'

// Radix misst Größen per ResizeObserver, den jsdom nicht kennt
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

const CODE = 'ab12'.repeat(12)
const STAND: LinkStand = { code: CODE, erzeugtAm: new Date().toISOString(), aufrufe: 4, letzterAufruf: null }
const ADRESSE = `${window.location.origin}/s/${CODE}`
let schreiben: ReturnType<typeof vi.fn>

beforeEach(() => {
  openAt('/admin/werkzeugkiste?tab=materialien')
  Object.values(api).forEach((f) => f.mockReset())
  api.ladeLink.mockResolvedValue({ link: null })
  api.ladeFreigabe.mockResolvedValue({ freigabe: null })
  api.ladeFreigabeOptionen.mockResolvedValue({ bereiche: [{ id: 'd1', name: 'Spedition' }], faecher: [] })
  vi.mocked(toast.success).mockReset()
  vi.mocked(toast.error).mockReset()
  schreiben = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: schreiben }, configurable: true })
})
afterEach(() => vi.clearAllMocks())

describe('Link-Feld (PROJ-67)', () => {
  it('zeigt ohne Link den Hinweis, den Fortschritts-Hinweis und den Datenschutz-Satz', async () => {
    render(<LinkFeld ablaufId="a1" />)
    expect(await screen.findByText(/Jeder, der diesen Link hat, kann das Material öffnen/)).toBeInTheDocument()
    expect(screen.getByText(/merkt sich die Seite deinen Lernfortschritt nicht/)).toBeInTheDocument()
    expect(screen.getByText(/keine Namen oder Noten/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Link erzeugen und kopieren/ })).toBeEnabled()
  })

  it('erzeugt den Link, legt ihn in die Zwischenablage und zeigt ihn an', async () => {
    api.erzeugeLink.mockResolvedValue({ link: STAND })
    const geaendert = vi.fn()
    render(<LinkFeld ablaufId="a1" geaendert={geaendert} />)
    fireEvent.click(await screen.findByRole('button', { name: /Link erzeugen und kopieren/ }))
    expect(await screen.findByDisplayValue(ADRESSE)).toBeInTheDocument()
    expect(api.erzeugeLink).toHaveBeenCalledWith('a1', 'azubis')
    expect(schreiben).toHaveBeenCalledWith(ADRESSE)
    expect(toast.success).toHaveBeenCalledWith('Link kopiert')
    expect(geaendert).toHaveBeenCalledWith(STAND)
    expect(screen.getByText('4 Aufrufe')).toBeInTheDocument()
  })

  it('zeigt bei verbotener Zwischenablage trotzdem den Link zum Markieren', async () => {
    schreiben.mockRejectedValue(new Error('verboten'))
    api.erzeugeLink.mockResolvedValue({ link: STAND })
    render(<LinkFeld ablaufId="a1" />)
    fireEvent.click(await screen.findByRole('button', { name: /Link erzeugen und kopieren/ }))
    expect(await screen.findByDisplayValue(ADRESSE)).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith('Link erzeugt. Markiere ihn zum Kopieren.')
  })

  it('nennt den Satz der Schnittstelle, wenn das Erzeugen scheitert', async () => {
    api.erzeugeLink.mockRejectedValue(new WerkzeugFehler('Einen Link für alle gibt es nur bei der Interaktiven Seite.', 409))
    render(<LinkFeld ablaufId="a1" />)
    fireEvent.click(await screen.findByRole('button', { name: /Link erzeugen und kopieren/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('nur bei der Interaktiven Seite')
    expect(screen.getByRole('button', { name: /Link erzeugen und kopieren/ })).toBeEnabled()
  })

  it('zeigt einen vorhandenen Link mit Aufrufen, kopiert ihn und fragt vor dem Abschalten nach', async () => {
    api.ladeLink.mockResolvedValue({ link: STAND })
    api.schalteLinkAb.mockResolvedValue({ ok: true })
    const geaendert = vi.fn()
    render(<LinkFeld ablaufId="a1" geaendert={geaendert} />)
    expect(await screen.findByDisplayValue(ADRESSE)).toHaveAttribute('readonly')

    fireEvent.click(screen.getByRole('button', { name: 'Link kopieren' }))
    await waitFor(() => expect(schreiben).toHaveBeenCalledWith(ADRESSE))

    fireEvent.click(screen.getByRole('button', { name: 'Link abschalten' }))
    expect(await screen.findByText('Link abschalten?')).toBeInTheDocument()
    expect(api.schalteLinkAb).not.toHaveBeenCalled()
    const buttons = screen.getAllByRole('button', { name: 'Link abschalten' })
    fireEvent.click(buttons[buttons.length - 1])
    await waitFor(() => expect(api.schalteLinkAb).toHaveBeenCalledWith('a1', 'azubis'))
    expect(geaendert).toHaveBeenCalledWith(null)
    expect(await screen.findByRole('button', { name: /Link erzeugen und kopieren/ })).toBeInTheDocument()
  })

  it('bricht das Abschalten ab, ohne etwas zu ändern', async () => {
    api.ladeLink.mockResolvedValue({ link: STAND })
    render(<LinkFeld ablaufId="a1" />)
    await screen.findByDisplayValue(ADRESSE)
    fireEvent.click(screen.getByRole('button', { name: 'Link abschalten' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Abbrechen' }))
    expect(api.schalteLinkAb).not.toHaveBeenCalled()
  })

  it('bietet bei einem Ladefehler „Erneut versuchen“ an', async () => {
    api.ladeLink.mockRejectedValueOnce(new WerkzeugFehler('Keine Verbindung.', 0)).mockResolvedValueOnce({ link: null })
    render(<LinkFeld ablaufId="a1" />)
    expect(await screen.findByText('Keine Verbindung.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Erneut versuchen/ }))
    expect(await screen.findByRole('button', { name: /Link erzeugen und kopieren/ })).toBeInTheDocument()
  })

  it('der Dialog nennt das Material und lädt je Material neu', async () => {
    render(<LinkDialog ziel={{ id: 'a1', titel: 'Haftung' }} schliessen={() => undefined} />)
    expect(await screen.findByText('„Haftung“')).toBeInTheDocument()
    expect(api.ladeLink).toHaveBeenCalledWith('a1', 'azubis')
  })
})

describe('Link aus dem Regal (PROJ-150)', () => {
  const quelle = { art: 'regal' as const, freigabeId: 'f1', besitzerName: 'Frau Meier' }

  it('nennt die Besitzerin, fragt mit „Link erzeugen“ und „Abbrechen“', async () => {
    api.ladeRegalLink.mockResolvedValue({ eigen: false, link: null, dateiFehlt: false })
    const abbrechen = vi.fn()
    render(<LinkFeld quelle={quelle} abbrechen={abbrechen} />)
    expect(await screen.findByText(/zeigt immer die aktuelle Fassung von Frau Meier\. Nimmt Frau Meier das Material aus dem Regal, ist der Link aus\./)).toBeInTheDocument()
    expect(api.ladeRegalLink).toHaveBeenCalledWith('f1', 'azubis')
    expect(api.ladeLink).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Abbrechen' }))
    expect(abbrechen).toHaveBeenCalled()
    expect(api.erzeugeRegalLink).not.toHaveBeenCalled()
  })

  it('erzeugt den Link, kopiert ihn und zeigt QR-Code und Abschalten', async () => {
    api.ladeRegalLink.mockResolvedValue({ eigen: false, link: null, dateiFehlt: false })
    api.erzeugeRegalLink.mockResolvedValue({ eigen: false, link: STAND })
    api.schalteRegalLinkAb.mockResolvedValue({ ok: true })
    render(<LinkFeld quelle={quelle} abbrechen={() => undefined} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Link erzeugen' }))
    expect(await screen.findByDisplayValue(ADRESSE)).toBeInTheDocument()
    expect(api.erzeugeRegalLink).toHaveBeenCalledWith('f1', 'azubis')
    expect(schreiben).toHaveBeenCalledWith(ADRESSE)
    expect(toast.success).toHaveBeenCalledWith('Link kopiert')
    expect(screen.getByRole('img', { name: 'QR-Code zum Link für Azubis' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Link abschalten' }))
    const knoepfe = await screen.findAllByRole('button', { name: 'Link abschalten' })
    fireEvent.click(knoepfe[knoepfe.length - 1])
    await waitFor(() => expect(api.schalteRegalLinkAb).toHaveBeenCalledWith('f1', 'azubis'))
  })

  it('zeigt bei eigenem Material denselben Link ohne Hinweis auf eine andere Person', async () => {
    api.ladeRegalLink.mockResolvedValue({ eigen: true, link: STAND, dateiFehlt: false })
    render(<LinkFeld quelle={quelle} abbrechen={() => undefined} />)
    expect(await screen.findByDisplayValue(ADRESSE)).toBeInTheDocument()
    expect(screen.queryByText(/Frau Meier/)).not.toBeInTheDocument()
  })

  it('sagt, wenn die Datei fehlt, und bietet kein Erzeugen an', async () => {
    api.ladeRegalLink.mockResolvedValue({ eigen: false, link: null, dateiFehlt: true })
    render(<LinkFeld quelle={quelle} abbrechen={() => undefined} />)
    expect(await screen.findByText('Die Datei fehlt, der Link ist nicht aktiv.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Link erzeugen' })).not.toBeInTheDocument()
  })

  it('eigene Links haben jetzt auch einen QR-Code (E4)', async () => {
    api.ladeLink.mockResolvedValue({ link: STAND })
    render(<LinkFeld ablaufId="a1" />)
    expect(await screen.findByRole('img', { name: 'QR-Code zum Link für Azubis' })).toBeInTheDocument()
  })

  it('der Dialog aus dem Regal nutzt die Freigabe', async () => {
    api.ladeRegalLink.mockResolvedValue({ eigen: false, link: null, dateiFehlt: false })
    render(<LinkDialog ziel={{ id: 'f1', titel: 'Haftung', regal: { besitzerName: 'Frau Meier' } }} schliessen={() => undefined} />)
    expect(await screen.findByRole('button', { name: 'Abbrechen' })).toBeInTheDocument()
    expect(api.ladeRegalLink).toHaveBeenCalledWith('f1', 'azubis')
  })
})

describe('Schritt „Fertig“ (PROJ-67)', () => {
  const ergebnis = (extra: Partial<AblaufErgebnis> = {}): AblaufErgebnis => ({
    titel: 'Haftung', dateiname: 'haftung.html', format: 'seite', kapitel: 2, aufgaben: 12, ...extra,
  })

  it('zeigt bei der Interaktiven Seite „Link für Azubis erzeugen“ als Nebenaktion und lässt „Herunterladen“ die Hauptaktion sein', async () => {
    render(<SchrittFertig ablaufId="a1" ergebnis={ergebnis()} />)
    expect(await screen.findByRole('button', { name: 'Link für Azubis erzeugen' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Herunterladen/ })).toBeInTheDocument()
  })

  it('öffnet beim ersten Mal den Hinweis-Dialog statt gleich zu erzeugen', async () => {
    render(<SchrittFertig ablaufId="a1" ergebnis={ergebnis()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Link für Azubis erzeugen' }))
    expect(await screen.findByText(/Jeder, der diesen Link hat/)).toBeInTheDocument()
    expect(api.erzeugeLink).not.toHaveBeenCalled()
  })

  it('kopiert mit vorhandenem Link mit einem Klick und zeigt Aufrufe und „Link verwalten“', async () => {
    api.ladeLink.mockResolvedValue({ link: STAND })
    render(<SchrittFertig ablaufId="a1" ergebnis={ergebnis()} />)
    const knopf = await screen.findByRole('button', { name: 'Link kopieren' })
    expect(screen.getByText(/Für Azubis \(Link\): an · 4 Aufrufe/)).toBeInTheDocument()
    fireEvent.click(knopf)
    await waitFor(() => expect(schreiben).toHaveBeenCalledWith(ADRESSE))
    expect(toast.success).toHaveBeenCalledWith('Link kopiert')
    expect(screen.getByRole('button', { name: 'Link verwalten' })).toBeInTheDocument()
  })

  it('zeigt bei H5P nur den Hinweis und fragt den Link gar nicht ab', () => {
    render(<SchrittFertig ablaufId="a1" ergebnis={ergebnis({ format: 'h5p', dateiname: 'x.h5p' })} />)
    expect(screen.queryByRole('button', { name: 'Link für Azubis erzeugen' })).not.toBeInTheDocument()
    expect(screen.getByText(/nur bei interaktiver seite/i)).toBeInTheDocument()
    expect(api.ladeLink).not.toHaveBeenCalled()
  })

  it('zeigt bei reinen Texten zum Kopieren weder Knopf noch Hinweis', () => {
    render(<SchrittFertig ablaufId="a1" ergebnis={ergebnis({ format: 'texte', texte: [{ titel: 'T', text: 'x' }] })} />)
    expect(screen.queryByRole('button', { name: 'Link für Azubis erzeugen' })).not.toBeInTheDocument()
    expect(screen.queryByText(/nur bei interaktiver seite/i)).not.toBeInTheDocument()
  })
})

describe('Teilen-Dialog (PROJ-67)', () => {
  it('zeigt den Link für Azubis nur bei einer Interaktiven Seite', async () => {
    const { rerender } = render(<TeilenDialog ziel={{ id: 'm1', titel: 'T', linkMoeglich: true }} schliessen={() => undefined} gespeichert={() => undefined} />)
    expect(await screen.findByRole('heading', { name: 'Für Azubis (Link)' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: /Link erzeugen und kopieren/ })).toHaveAttribute('type', 'button')
    rerender(<TeilenDialog ziel={{ id: 'm2', titel: 'T', linkMoeglich: false }} schliessen={() => undefined} gespeichert={() => undefined} />)
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Für Azubis (Link)' })).not.toBeInTheDocument())
  })

  it('meldet den neuen Link-Stand der Liste, ohne das Regal zu speichern', async () => {
    api.erzeugeLink.mockResolvedValue({ link: STAND })
    const linkGeaendert = vi.fn()
    const gespeichert = vi.fn()
    render(<TeilenDialog ziel={{ id: 'm1', titel: 'T', linkMoeglich: true }} schliessen={() => undefined} gespeichert={gespeichert} linkGeaendert={linkGeaendert} />)
    fireEvent.click(await screen.findByRole('button', { name: /Link erzeugen und kopieren/ }))
    await waitFor(() => expect(linkGeaendert).toHaveBeenCalledWith('m1', STAND, 'azubis'))
    expect(gespeichert).not.toHaveBeenCalled()
  })
})

describe('Teilen-Dialog: Links von Kolleg:innen (PROJ-150)', () => {
  const freigabe = { stufe: 'alle', fachId: null, notiz: null, bereiche: [], personen: [], entnommenAm: null, entnommenGrund: null }

  it('erklärt unter „Fürs Kollegium (Regal)“, dass andere Links erzeugen können', async () => {
    render(<TeilenDialog ziel={{ id: 'm1', titel: 'T' }} schliessen={() => undefined} gespeichert={() => undefined} />)
    expect(await screen.findByText('Wer das Material im Regal sieht, kann dazu einen Link für Azubis erzeugen.')).toBeInTheDocument()
  })

  it('warnt bei „Nur ich“ nur, wenn es fremde Links gibt', async () => {
    api.ladeFreigabe.mockResolvedValue({ freigabe })
    api.ladeLink.mockResolvedValue({ link: null, fremdeLinks: 2 })
    render(<TeilenDialog ziel={{ id: 'm1', titel: 'T' }} schliessen={() => undefined} gespeichert={() => undefined} />)
    fireEvent.click(await screen.findByRole('radio', { name: /Nur ich/ }))
    expect(await screen.findByText(/auch die von Kolleginnen und Kollegen/)).toBeInTheDocument()
  })

  it('schweigt bei „Nur ich“ ohne fremde Links', async () => {
    api.ladeFreigabe.mockResolvedValue({ freigabe })
    api.ladeLink.mockResolvedValue({ link: null, fremdeLinks: 0 })
    render(<TeilenDialog ziel={{ id: 'm1', titel: 'T' }} schliessen={() => undefined} gespeichert={() => undefined} />)
    fireEvent.click(await screen.findByRole('radio', { name: /Nur ich/ }))
    expect(screen.queryByText(/auch die von Kolleginnen und Kollegen/)).not.toBeInTheDocument()
  })
})

describe('Meine Materialien (PROJ-67)', () => {
  const zeile = (extra: Partial<MaterialZeile> = {}): MaterialZeile => ({
    id: 'm1', art: 'material', werkzeug: 'skript', titel: 'Haftung', skriptName: 'h.pdf', format: 'seite', schritt: 5,
    hatDatei: true, hatVorschau: true, hatAntwort: true, skriptEntfernt: false,
    erstelltAm: new Date().toISOString(), aktualisiertAm: new Date().toISOString(), laeuftAbAm: null, ...extra,
  })
  const liste = (eintraege: MaterialZeile[]): MaterialListe => ({
    eintraege, gesamt: eintraege.length, hatMehr: false, speicher: { genutztBytes: 1, grenzeBytes: 2 * 1024 ** 3 },
  })
  const menue = (titel: string) => fireEvent.keyDown(screen.getAllByRole('button', { name: `Weitere Aktionen für ${titel}` })[0], { key: 'Enter' })

  it('kennzeichnet öffentliche Materialien mit „Für Azubis (Link): an“', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile({ oeffentlich: { aufrufe: 3 } }), zeile({ id: 'm2', titel: 'Privat' })]))
    render(<MeineMaterialien />)
    expect((await screen.findAllByText('Für Azubis (Link): an')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Für Azubis (Link): an')).toHaveLength(1) // nur die erste Zeile
  })

  it('führt über „Teilen …“ zum Link, ohne eigenen Menüpunkt (PROJ-143)', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile()]))
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung')
    menue('Haftung')
    expect(await screen.findByRole('menuitem', { name: /Teilen/ })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /Link für Azubis|Für Azubis \(Link\)/ })).not.toBeInTheDocument()
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' })
  })

  it('filtert mit „Nur mit Azubi-Link“ über die Schnittstelle', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile({ oeffentlich: { aufrufe: 0 } })]))
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung')
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    fireEvent.click(await screen.findByRole('radio', { name: 'Nur mit Azubi-Link' }))
    await waitFor(() => expect(api.ladeMaterialien).toHaveBeenLastCalledWith({ suche: '', werkzeug: '', seite: 1, nurOeffentlich: true, herkunft: 'alle' }))
  })

  it('warnt beim Löschen eines öffentlichen Materials vor dem Abschalten des Links', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile({ oeffentlich: { aufrufe: 1 } })]))
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung')
    menue('Haftung')
    fireEvent.click(await screen.findByRole('menuitem', { name: /Löschen/ }))
    expect(await screen.findByText(/Der Link für Azubis wird dabei ebenfalls abgeschaltet/)).toBeInTheDocument()
  })

  it('PROJ-150: nennt beim Löschen auch die Links von Kolleg:innen, wenn es welche gibt', async () => {
    api.ladeLink.mockResolvedValue({ link: null, fremdeLinks: 1 })
    api.ladeMaterialien.mockResolvedValue(liste([zeile({ regal: { stufe: 'alle', personen: 0, bereiche: 0, entnommen: false } })]))
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung')
    menue('Haftung')
    fireEvent.click(await screen.findByRole('menuitem', { name: /Löschen/ }))
    expect(await screen.findByText(/auch die von Kolleginnen und Kollegen/)).toBeInTheDocument()
  })
})

describe('Link-Übersicht für den Super-Admin (PROJ-67)', () => {
  const liste = (n: number): LinkAdminListe => ({
    eintraege: Array.from({ length: n }, (_, i) => ({
      id: `l${i}`, titel: `Material ${i}`, werkzeug: 'skript', besitzerName: 'Frau Muster', linkVonName: 'Herr Kollege', ausRegal: true, art: 'azubis' as const,
      erzeugtAm: new Date().toISOString(), aufrufe: 7, letzterAufruf: null,
    })),
    gesamt: n, hatMehr: false,
  })

  it('zeigt Titel, Besitzer und Aufrufe, nie den Code', async () => {
    api.ladeLinkUebersicht.mockResolvedValue(liste(1))
    const { container } = render(<LinkUebersicht />)
    expect(await screen.findByText('Material 0')).toBeInTheDocument()
    expect(screen.getByText('Frau Muster')).toBeInTheDocument()
    // PROJ-150: Wer den Link erzeugt hat
    expect(screen.getByText('Herr Kollege (aus dem Regal)')).toBeInTheDocument()
    expect(screen.getByText(/7 Aufrufe/)).toBeInTheDocument()
    expect(container.innerHTML).not.toMatch(/[0-9a-f]{48}/)
  })

  it('zeigt einen ruhigen Leerzustand', async () => {
    api.ladeLinkUebersicht.mockResolvedValue(liste(0))
    render(<LinkUebersicht />)
    expect(await screen.findByText('Keine Links.')).toBeInTheDocument()
  })

  it('schaltet nach Bestätigung ab und lädt die Liste neu', async () => {
    api.ladeLinkUebersicht.mockResolvedValueOnce(liste(1)).mockResolvedValueOnce(liste(0))
    api.schalteLinkAdminAb.mockResolvedValue({ ok: true })
    render(<LinkUebersicht />)
    fireEvent.click(await screen.findByRole('button', { name: /Link abschalten: Material 0/ }))
    expect(api.schalteLinkAdminAb).not.toHaveBeenCalled()
    const knoepfe = await screen.findAllByRole('button', { name: 'Link abschalten' })
    fireEvent.click(knoepfe[knoepfe.length - 1])
    await waitFor(() => expect(api.schalteLinkAdminAb).toHaveBeenCalledWith('l0'))
    expect(await screen.findByText('Keine Links.')).toBeInTheDocument()
    expect(toast.success).toHaveBeenCalledWith('Link abgeschaltet')
  })

  it('zeigt bei einem Ladefehler einen Satz und „Erneut versuchen“', async () => {
    api.ladeLinkUebersicht.mockRejectedValue(new WerkzeugFehler('Die Übersicht konnte gerade nicht geladen werden.', 500))
    render(<LinkUebersicht />)
    expect(await screen.findByText('Die Übersicht konnte gerade nicht geladen werden.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Erneut versuchen/ })).toBeInTheDocument()
  })
})

describe('Lösungslink (PROJ-151)', () => {
  const LOESUNGS_ADRESSE = `${window.location.origin}/l/${CODE}`
  const materialZeile = (extra: Partial<MaterialZeile> = {}): MaterialZeile => ({
    id: 'm1', art: 'material', werkzeug: 'skript', titel: 'Haftung', skriptName: 'h.pdf', format: 'seite', schritt: 5,
    hatDatei: true, hatVorschau: true, hatAntwort: true, skriptEntfernt: false,
    erstelltAm: new Date().toISOString(), aktualisiertAm: new Date().toISOString(), laeuftAbAm: null, ...extra,
  })
  const liste = (eintraege: MaterialZeile[]): MaterialListe => ({
    eintraege, gesamt: eintraege.length, hatMehr: false, speicher: { genutztBytes: 1, grenzeBytes: 2 * 1024 ** 3 },
  })
  const menue = (titel: string) => fireEvent.keyDown(screen.getAllByRole('button', { name: `Weitere Aktionen für ${titel}` })[0], { key: 'Enter' })

  it('erklärt den Lösungslink und bietet „Link erzeugen“ als Umriss, ohne Azubi-Hinweise', async () => {
    render(<LinkFeld ablaufId="a1" art="loesungen" />)
    expect(await screen.findByText(/sieht alle Lösungen dieser Seite ohne Anmeldung\. Gib ihn nur an Lehrkräfte weiter\./)).toBeInTheDocument()
    expect(api.ladeLink).toHaveBeenCalledWith('a1', 'loesungen')
    expect(screen.queryByText(/Lernfortschritt/)).not.toBeInTheDocument()
    expect(screen.queryByText(/keine Namen oder Noten/)).not.toBeInTheDocument()
    const knopf = screen.getByRole('button', { name: 'Link erzeugen' })
    expect(knopf.className).not.toMatch(/bg-ws-green/)
  })

  it('erzeugt einen Link unter /l/, kopiert ihn und zeigt keinen QR-Code', async () => {
    api.erzeugeLink.mockResolvedValue({ link: STAND })
    render(<LinkFeld ablaufId="a1" art="loesungen" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Link erzeugen' }))
    expect(await screen.findByDisplayValue(LOESUNGS_ADRESSE)).toBeInTheDocument()
    expect(api.erzeugeLink).toHaveBeenCalledWith('a1', 'loesungen')
    expect(schreiben).toHaveBeenCalledWith(LOESUNGS_ADRESSE)
    expect(screen.getByLabelText('Dein Lösungslink')).toBeInTheDocument()
    expect(screen.queryByRole('img', { name: /QR-Code/ })).not.toBeInTheDocument()
  })

  it('schaltet nur den Lösungslink ab und warnt, dass Gedrucktes bleibt', async () => {
    api.ladeLink.mockResolvedValue({ link: STAND })
    api.schalteLinkAb.mockResolvedValue({ ok: true })
    render(<LinkFeld ablaufId="a1" art="loesungen" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Link abschalten: Lösungslink' }))
    expect(await screen.findByText(/gedruckt oder gespeichert wurde, lässt sich nicht zurückholen/)).toBeInTheDocument()
    const knoepfe = await screen.findAllByRole('button', { name: 'Link abschalten' })
    fireEvent.click(knoepfe[knoepfe.length - 1])
    await waitFor(() => expect(api.schalteLinkAb).toHaveBeenCalledWith('a1', 'loesungen'))
  })

  it('aus dem Regal: Fenster „Lösungen (Link)“ nennt die Besitzerin und fragt grün mit „Abbrechen“', async () => {
    api.ladeRegalLink.mockResolvedValue({ eigen: false, link: null, dateiFehlt: false })
    render(
      <LinkDialog ziel={{ id: 'f1', titel: 'Haftung', regal: { besitzerName: 'Frau Meier' }, art: 'loesungen' }} schliessen={() => undefined} />,
    )
    expect(await screen.findByRole('heading', { name: 'Lösungen (Link)' })).toBeInTheDocument()
    expect(screen.getByText(/sieht alle Lösungen ohne Anmeldung\. Der Link zeigt immer die aktuelle Fassung von Frau Meier\./)).toBeInTheDocument()
    expect(api.ladeRegalLink).toHaveBeenCalledWith('f1', 'loesungen')
    expect(screen.getByRole('button', { name: 'Link erzeugen' }).className).toMatch(/bg-ws-green/)
    expect(screen.getByRole('button', { name: 'Abbrechen' })).toBeInTheDocument()
  })

  it('Teilen-Fenster: Abschnitt „Lösungen (Link)“ unter „Für Azubis (Link)“ samt Satz unter „Fürs Kollegium (Regal)“', async () => {
    const geaendert = vi.fn()
    api.erzeugeLink.mockResolvedValue({ link: STAND })
    render(
      <TeilenDialog
        ziel={{ id: 'm1', titel: 'T', linkMoeglich: true, loesungslinkGesperrt: null }}
        schliessen={() => undefined}
        gespeichert={() => undefined}
        linkGeaendert={geaendert}
      />,
    )
    const ueberschriften = await screen.findAllByRole('heading', { level: 3 })
    const namen = ueberschriften.map((h) => h.textContent)
    expect(namen.indexOf('Lösungen (Link)')).toBeGreaterThan(namen.indexOf('Für Azubis (Link)'))
    expect(await screen.findByText(/kann dazu auch einen Lösungslink erzeugen\./)).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Link erzeugen' }))
    await waitFor(() => expect(api.erzeugeLink).toHaveBeenCalledWith('m1', 'loesungen'))
    expect(geaendert).toHaveBeenCalledWith('m1', STAND, 'loesungen')
  })

  it('BUG-1: Mit beiden Links haben die Knöpfe unterscheidbare Namen', async () => {
    api.ladeLink.mockResolvedValue({ link: STAND })
    render(
      <TeilenDialog ziel={{ id: 'm1', titel: 'T', linkMoeglich: true, loesungslinkGesperrt: null }} schliessen={() => undefined} gespeichert={() => undefined} />,
    )
    expect(await screen.findByRole('button', { name: 'Link kopieren: Lösungslink' })).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Link kopieren' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Link abschalten' })).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Link abschalten: Lösungslink' })).toHaveLength(1)
  })

  it('Teilen-Fenster: gesperrt mit Grund und ohne Knopf', async () => {
    render(
      <TeilenDialog
        ziel={{ id: 'm1', titel: 'T', loesungslinkGesperrt: 'Nur bei Interaktiver Seite' }}
        schliessen={() => undefined}
        gespeichert={() => undefined}
      />,
    )
    expect(await screen.findByRole('heading', { name: 'Lösungen (Link)' })).toBeInTheDocument()
    expect(screen.getByText('Nur bei Interaktiver Seite')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Link erzeugen' })).not.toBeInTheDocument()
    expect(screen.queryByText(/kann dazu auch einen Lösungslink erzeugen/)).not.toBeInTheDocument()
  })

  it('Meine Materialien: Zeilentext „Lösungen per Link an“ und Hinweis beim Löschen', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([materialZeile({ loesungsLink: true })]))
    render(<MeineMaterialien />)
    expect((await screen.findAllByText('Lösungen per Link an')).length).toBeGreaterThan(0)
    menue('Haftung')
    fireEvent.click(await screen.findByRole('menuitem', { name: /Löschen/ }))
    expect(await screen.findByText(/Der Lösungslink wird dabei ebenfalls abgeschaltet\./)).toBeInTheDocument()
  })

  it('Link-Übersicht: zeigt die Art „Lösungen“', async () => {
    api.ladeLinkUebersicht.mockResolvedValue({
      eintraege: [
        {
          id: 'l1', titel: 'Material L', werkzeug: 'skript', besitzerName: 'Frau Muster', linkVonName: 'Frau Muster', ausRegal: false,
          art: 'loesungen' as const, erzeugtAm: new Date().toISOString(), aufrufe: 1, letzterAufruf: null,
        },
      ],
      gesamt: 1,
      hatMehr: false,
    })
    render(<LinkUebersicht />)
    expect((await screen.findAllByText(/· Lösungen$/)).length).toBeGreaterThan(0)
  })
})
