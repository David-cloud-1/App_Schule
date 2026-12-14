import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { FreigabeOptionen, FreigabeStand } from '@/lib/werkzeugkiste-regal'
import type { LinkStand } from '@/lib/werkzeugkiste-links'

const api = vi.hoisted(() => ({
  ladeFreigabe: vi.fn(),
  ladeFreigabeOptionen: vi.fn(),
  speichereFreigabe: vi.fn(),
  sucheLehrkraefte: vi.fn(),
  ladeLink: vi.fn(),
  erzeugeLink: vi.fn(),
  schalteLinkAb: vi.fn(),
  schalteLinkWiederAn: vi.fn(),
}))

vi.mock('@/lib/werkzeugkiste-api', async (original) => ({
  ...(await original<typeof import('@/lib/werkzeugkiste-api')>()),
  ...api,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
import { toast } from 'sonner'
import { WerkzeugFehler } from '@/lib/werkzeugkiste-api'

import { RUECKGAENGIG_MS, TeilenDialog, type TeilenZiel } from './teilen-dialog'

// Radix (Auswahl, Kontrollkästchen) misst Größen per ResizeObserver, den jsdom nicht kennt
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

const ZIEL: TeilenZiel = { id: 'm1', titel: 'Haftung im Frachtrecht', linkMoeglich: true, loesungslinkGesperrt: null }
const SPED = { id: 'd1', name: 'Spedition' }
const TOUR = { id: 'd2', name: 'Tourismus' }
const CODE = 'ab12'.repeat(12)
const LINK: LinkStand = { code: CODE, erzeugtAm: '2026-12-14T10:00:00Z', aufrufe: 12, letzterAufruf: null }
const LINK2: LinkStand = { ...LINK, code: 'cd34'.repeat(12), aufrufe: 0 }

function optionen(extra: Partial<FreigabeOptionen> = {}): FreigabeOptionen {
  return { bereiche: [SPED], faecher: [{ id: 'f1', name: 'KSK', eigen: true }], ...extra }
}

function stand(extra: Partial<FreigabeStand> = {}): FreigabeStand {
  return { stufe: 'alle', fachId: null, notiz: null, bereiche: [], personen: [], entnommenAm: null, entnommenGrund: null, ...extra }
}

function oeffne(ziel: TeilenZiel = ZIEL) {
  const p = { schliessen: vi.fn(), regalGeaendert: vi.fn(), linkGeaendert: vi.fn(), neuLaden: vi.fn() }
  render(<TeilenDialog ziel={ziel} {...p} />)
  return p
}

const auswahl = () => screen.findByRole('combobox', { name: 'Wer sieht das Material im Regal?' })
async function waehle(name: string | RegExp) {
  fireEvent.click(await auswahl())
  fireEvent.click(await screen.findByRole('option', { name }))
}
const schalter = (name: string) => screen.findByRole('switch', { name })

/** Der letzte Erfolgs-Toast mit „Rückgängig“: Text und Klick auf die Aktion */
function letzterRueckgaengigToast() {
  const aufruf = [...vi.mocked(toast.success).mock.calls].reverse().find(([, o]) => (o as { action?: unknown })?.action)
  if (!aufruf) throw new Error('Kein Toast mit „Rückgängig“')
  const optionen = aufruf[1] as { duration: number; action: { label: string; onClick: () => void } }
  return { text: aufruf[0], ...optionen }
}

let zwischenablage: ReturnType<typeof vi.fn>

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  Element.prototype.hasPointerCapture = vi.fn(() => false)
  Element.prototype.releasePointerCapture = vi.fn()
  zwischenablage = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: zwischenablage }, configurable: true })
  api.ladeFreigabe.mockReset().mockResolvedValue({ freigabe: null })
  api.ladeFreigabeOptionen.mockReset().mockResolvedValue(optionen())
  api.speichereFreigabe.mockReset().mockResolvedValue(undefined)
  api.sucheLehrkraefte.mockReset().mockResolvedValue([])
  api.ladeLink.mockReset().mockResolvedValue({ link: null, fremdeLinks: 0 })
  api.erzeugeLink.mockReset().mockResolvedValue({ link: LINK })
  api.schalteLinkAb.mockReset().mockResolvedValue({ ok: true })
  api.schalteLinkWiederAn.mockReset().mockResolvedValue({ link: LINK })
})
afterEach(() => vi.clearAllMocks())

describe('Teilen-Fenster: Aufbau (PROJ-155)', () => {
  it('zeigt drei Zeilen in fester Reihenfolge, je mit kurzem Hinweis', async () => {
    oeffne()
    const namen = (await screen.findAllByRole('heading', { level: 3 })).map((h) => h.textContent)
    expect(namen).toEqual(['Fürs Kollegium (Regal)', 'Für Azubis (Link)', 'Lösungen (Link)'])
    expect(screen.getByText('Dein Skript bleibt privat.')).toBeInTheDocument()
    expect(screen.getByText(/Ohne Konto\. Keine Namen oder Noten von Schülerinnen und Schülern ins Material\./)).toBeInTheDocument()
    expect(screen.getByText('Nur an Lehrkräfte weitergeben.')).toBeInTheDocument()
  })

  it('hat nur „Fertig“ (Umriss), weder „Speichern“ noch „Abbrechen“ und keine grüne Fläche', async () => {
    const { schliessen } = oeffne()
    await auswahl()
    expect(screen.queryByRole('button', { name: 'Speichern' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abbrechen' })).not.toBeInTheDocument()
    expect(screen.getByRole('dialog').innerHTML).not.toMatch(/bg-ws-green(?!\/)/)
    fireEvent.click(screen.getByRole('button', { name: 'Fertig' }))
    expect(schliessen).toHaveBeenCalled()
  })

  it('versteckt den Satz zum Lernfortschritt hinter „Mehr dazu“', async () => {
    oeffne()
    await auswahl()
    expect(screen.queryByText(/merkt sich die Seite deinen Lernfortschritt nicht/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mehr dazu' }))
    expect(await screen.findByText(/merkt sich die Seite deinen Lernfortschritt nicht/)).toBeInTheDocument()
  })

  it('sagt nirgends „Lösungslink“ und hat den doppelten Regal-Satz nicht mehr', async () => {
    api.ladeLink.mockResolvedValue({ link: LINK, fremdeLinks: 0 })
    oeffne()
    await screen.findAllByRole('button', { name: /Link kopieren/ })
    expect(screen.getByRole('dialog').textContent).not.toMatch(/Lösungslink/)
    expect(screen.queryByText(/Wer das Material im Regal sieht, kann dazu/)).not.toBeInTheDocument()
  })

  it('kürzt einen langen Titel, der volle steht im title', async () => {
    const titel = 'Ein sehr langer Titel '.repeat(10).trim()
    oeffne({ ...ZIEL, titel })
    expect(await screen.findByTitle(titel)).toHaveClass('truncate')
  })
})

describe('Fürs Kollegium (Regal): sofort wirksam', () => {
  it('bietet die vier Stufen an, „Mein Bereich“ mit dem Namen', async () => {
    oeffne()
    expect(await auswahl()).toHaveTextContent('Nur ich')
    fireEvent.click(await auswahl())
    const namen = (await screen.findAllByRole('option')).map((o) => o.textContent)
    expect(namen).toEqual(['Nur ich', 'Mein Bereich (Spedition)', 'Alle Lehrkräfte', 'Ausgewählte Kolleginnen und Kollegen'])
  })

  it('ohne Bereich fehlt „Mein Bereich“', async () => {
    api.ladeFreigabeOptionen.mockResolvedValue(optionen({ bereiche: [] }))
    oeffne()
    fireEvent.click(await auswahl())
    await screen.findAllByRole('option')
    expect(screen.queryByRole('option', { name: /Mein Bereich/ })).not.toBeInTheDocument()
  })

  it('teilt sofort mit allen, meldet es der Liste und bietet 10 s „Rückgängig“', async () => {
    const { regalGeaendert } = oeffne()
    await waehle('Alle Lehrkräfte')
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'alle' })))
    expect(regalGeaendert).toHaveBeenCalledWith('m1', { regal: { stufe: 'alle', personen: 0, bereiche: 0, entnommen: false } })
    const t = letzterRueckgaengigToast()
    expect(t.text).toBe('Mit allen Lehrkräften geteilt')
    expect(t.duration).toBe(RUECKGAENGIG_MS)
    expect(t.action.label).toBe('Rückgängig')

    await act(async () => t.action.onClick())
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenLastCalledWith('m1', expect.objectContaining({ stufe: 'privat' })))
    expect(regalGeaendert).toHaveBeenLastCalledWith('m1', { regal: null })
  })

  it('teilt mit dem einzigen Bereich und schickt ihn mit', async () => {
    oeffne()
    await waehle(/Mein Bereich/)
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'fachbereich', bereiche: ['d1'] })))
  })

  it('bei mehreren Bereichen: Häkchen je Bereich, ohne Häkchen gilt der alte Stand', async () => {
    api.ladeFreigabeOptionen.mockResolvedValue(optionen({ bereiche: [SPED, TOUR] }))
    oeffne()
    await waehle(/Mein Bereich/)
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ bereiche: ['d1', 'd2'] })))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Tourismus' }))
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenLastCalledWith('m1', expect.objectContaining({ bereiche: ['d1'] })))
    const vorher = api.speichereFreigabe.mock.calls.length
    fireEvent.click(screen.getByRole('checkbox', { name: 'Spedition' }))
    expect(await screen.findByText('Wähle mindestens einen Bereich.')).toBeInTheDocument()
    expect(api.speichereFreigabe).toHaveBeenCalledTimes(vorher)
  })

  it('„Ausgewählte …“ gilt erst mit einer Person; jede weitere gilt sofort', async () => {
    api.sucheLehrkraefte.mockResolvedValue([{ id: 'p1', name: 'Frau Meier' }])
    oeffne()
    await waehle('Ausgewählte Kolleginnen und Kollegen')
    expect(await screen.findByText('Wähle mindestens eine Person.')).toBeInTheDocument()
    expect(api.speichereFreigabe).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Lehrkräfte suchen' }), { target: { value: 'Mei' } })
    fireEvent.click(await screen.findByRole('button', { name: 'Frau Meier' }, { timeout: 2000 }))
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'ausgewaehlte', personen: ['p1'] })))
    expect(letzterRueckgaengigToast().text).toBe('Mit 1 Person geteilt')
  })

  it('„Nur ich“ ohne fremde Links: sofort, mit „Rückgängig“ zum alten Stand', async () => {
    api.ladeFreigabe.mockResolvedValue({ freigabe: stand({ stufe: 'alle', fachId: 'f1', notiz: 'Stufe 11' }) })
    oeffne()
    expect(await auswahl()).toHaveTextContent('Alle Lehrkräfte')
    await waehle('Nur ich')
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'privat' })))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await act(async () => letzterRueckgaengigToast().action.onClick())
    await waitFor(() =>
      expect(api.speichereFreigabe).toHaveBeenLastCalledWith('m1', expect.objectContaining({ stufe: 'alle', fachId: 'f1', notiz: 'Stufe 11' })),
    )
  })

  it('E7: „Nur ich“ mit fremden Links fragt vorher; „Abbrechen“ lässt alles, wie es war', async () => {
    api.ladeFreigabe.mockResolvedValue({ freigabe: stand() })
    api.ladeLink.mockResolvedValue({ link: null, fremdeLinks: 2 })
    oeffne()
    await auswahl()
    await waehle('Nur ich')
    const frage = await screen.findByRole('alertdialog')
    expect(within(frage).getByText(/auch die von Kolleginnen und Kollegen/)).toBeInTheDocument()
    fireEvent.click(within(frage).getByRole('button', { name: 'Abbrechen' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(await auswahl()).toHaveTextContent('Alle Lehrkräfte')
    expect(api.speichereFreigabe).not.toHaveBeenCalled()

    await waehle('Nur ich')
    fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Auf „Nur ich“ stellen' }))
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'privat' })))
  })

  it('E6: Ist der Titel nur der Werkzeugname, kommt erst das Titelfeld; geteilt wird mit „Teilen“', async () => {
    api.ladeFreigabe.mockResolvedValue({ freigabe: null, titelNoetig: true, titelVorschlag: 'Kahoot-Quiz: Incoterms' })
    const { regalGeaendert } = oeffne({ ...ZIEL, werkzeug: 'kahoot' })
    await waehle('Alle Lehrkräfte')
    const feld = await screen.findByLabelText('Titel fürs Regal')
    expect(feld).toHaveValue('Kahoot-Quiz: Incoterms')
    expect(api.speichereFreigabe).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Teilen' }))
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'alle', titel: 'Kahoot-Quiz: Incoterms' })))
    expect(regalGeaendert).toHaveBeenCalledWith('m1', expect.objectContaining({ titel: 'Kahoot-Quiz: Incoterms' }))
    await waitFor(() => expect(screen.queryByLabelText('Titel fürs Regal')).not.toBeInTheDocument())
  })

  it('E6: Fach und Notiz unter „Mehr zum Regal“; die Notiz gilt beim Verlassen des Feldes', async () => {
    api.ladeFreigabe.mockResolvedValue({ freigabe: stand() })
    oeffne()
    await auswahl()
    expect(screen.queryByLabelText('Notiz (freiwillig)')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mehr zum Regal' }))
    const notiz = await screen.findByLabelText('Notiz (freiwillig)')
    fireEvent.change(notiz, { target: { value: 'Für Stufe 11' } })
    expect(api.speichereFreigabe).not.toHaveBeenCalled()
    fireEvent.blur(notiz)
    await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'alle', notiz: 'Für Stufe 11' })))
  })

  it('schlägt das Speichern fehl, springt die Auswahl zurück und es kommt ein Fehler-Toast', async () => {
    api.speichereFreigabe.mockRejectedValue(new WerkzeugFehler('Das ging gerade nicht.', 500))
    const { regalGeaendert } = oeffne()
    await waehle('Alle Lehrkräfte')
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Das ging gerade nicht.'))
    expect(await auswahl()).toHaveTextContent('Nur ich')
    expect(regalGeaendert).not.toHaveBeenCalled()
  })

  it('vom Admin entnommen: Auswahl gesperrt, Grund in einer Zeile', async () => {
    api.ladeFreigabe.mockResolvedValue({ freigabe: stand({ entnommenAm: '2026-12-01', entnommenGrund: 'Urheberrecht' }) })
    oeffne()
    expect(await screen.findByText(/Vom Admin aus dem Regal genommen: Urheberrecht/)).toBeInTheDocument()
    expect(await auswahl()).toBeDisabled()
  })

  it('zeigt einen Ladefehler mit „Erneut versuchen“', async () => {
    api.ladeFreigabeOptionen.mockRejectedValueOnce(new WerkzeugFehler('Laden ging nicht.', 500))
    oeffne()
    fireEvent.click(await screen.findByRole('button', { name: /Erneut versuchen/ }))
    expect(await auswahl()).toBeInTheDocument()
  })
})

describe('Für Azubis (Link) und Lösungen (Link): Schalter', () => {
  it('Einschalten erzeugt den Link, kopiert ihn und zeigt Adresse, „Link kopieren“ und Aufrufe in Worten', async () => {
    const { linkGeaendert } = oeffne()
    fireEvent.click(await schalter('Für Azubis (Link)'))
    await waitFor(() => expect(api.erzeugeLink).toHaveBeenCalledWith('m1', 'azubis'))
    expect(zwischenablage).toHaveBeenCalledWith(expect.stringContaining(`/s/${CODE}`))
    expect(toast.success).toHaveBeenCalledWith('Link kopiert')
    expect(linkGeaendert).toHaveBeenCalledWith('m1', LINK, 'azubis')
    expect(((await screen.findByLabelText('Dein Link für Azubis')) as HTMLInputElement).value).toContain(`/s/${CODE}`)
    expect(screen.getByText('12 Aufrufe')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'QR-Code zeigen' })).toBeInTheDocument()
  })

  it('E2: Ausschalten wirkt sofort, „Rückgängig“ schaltet denselben Link wieder an', async () => {
    api.ladeLink.mockImplementation((_id: string, art: string) => Promise.resolve({ link: art === 'azubis' ? LINK : null, fremdeLinks: 0 }))
    const { linkGeaendert } = oeffne()
    const s = await schalter('Für Azubis (Link)')
    await waitFor(() => expect(s).toBeChecked())
    fireEvent.click(s)
    await waitFor(() => expect(api.schalteLinkAb).toHaveBeenCalledWith('m1', 'azubis'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(linkGeaendert).toHaveBeenCalledWith('m1', null, 'azubis')
    const t = letzterRueckgaengigToast()
    expect(t.text).toBe('Link abgeschaltet')
    expect(t.duration).toBe(10_000)

    await act(async () => t.action.onClick())
    expect(api.schalteLinkWiederAn).toHaveBeenCalledWith('m1', CODE, 'azubis')
    expect(api.erzeugeLink).not.toHaveBeenCalled()
    await waitFor(() => expect(linkGeaendert).toHaveBeenLastCalledWith('m1', LINK, 'azubis'))
    expect(await schalter('Für Azubis (Link)')).toBeChecked()
    expect(screen.getByText('12 Aufrufe')).toBeInTheDocument()
  })

  it('an–aus–an schnell hintereinander: am Ende an, mit demselben Link, nie ein zweiter', async () => {
    api.ladeLink.mockImplementation((_id: string, art: string) => Promise.resolve({ link: art === 'azubis' ? LINK : null, fremdeLinks: 0 }))
    oeffne()
    const s = await schalter('Für Azubis (Link)')
    await waitFor(() => expect(s).toBeChecked())
    fireEvent.click(s) // aus
    fireEvent.click(s) // gleich wieder an
    await waitFor(() => expect(api.schalteLinkWiederAn).toHaveBeenCalledWith('m1', CODE, 'azubis'))
    expect(api.erzeugeLink).not.toHaveBeenCalled()
    expect(await schalter('Für Azubis (Link)')).toBeChecked()
  })

  it('geht „wieder an“ nicht mehr (409), entsteht ein neuer Link', async () => {
    api.ladeLink.mockImplementation((_id: string, art: string) => Promise.resolve({ link: art === 'azubis' ? LINK : null, fremdeLinks: 0 }))
    api.schalteLinkWiederAn.mockRejectedValue(new WerkzeugFehler('Dieser Link lässt sich nicht mehr zurückholen.', 409))
    api.erzeugeLink.mockResolvedValue({ link: LINK2 })
    oeffne()
    const s = await schalter('Für Azubis (Link)')
    await waitFor(() => expect(s).toBeChecked())
    fireEvent.click(s)
    await waitFor(() => expect(api.schalteLinkAb).toHaveBeenCalled())
    fireEvent.click(s)
    await waitFor(() => expect(api.erzeugeLink).toHaveBeenCalledWith('m1', 'azubis'))
  })

  it('Lösungen (Link): eigener Schalter unter /l/, ohne QR-Code', async () => {
    const { linkGeaendert } = oeffne()
    fireEvent.click(await schalter('Lösungen (Link)'))
    await waitFor(() => expect(api.erzeugeLink).toHaveBeenCalledWith('m1', 'loesungen'))
    expect(zwischenablage).toHaveBeenCalledWith(expect.stringContaining(`/l/${CODE}`))
    expect(linkGeaendert).toHaveBeenCalledWith('m1', LINK, 'loesungen')
    expect(await screen.findByLabelText('Dein Link zu den Lösungen')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'QR-Code zeigen' })).not.toBeInTheDocument()
  })

  it('Knöpfe beider Links sind für Screenreader unterscheidbar', async () => {
    api.ladeLink.mockResolvedValue({ link: LINK, fremdeLinks: 0 })
    oeffne()
    expect(await screen.findByRole('button', { name: 'Link kopieren: Für Azubis (Link)' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Link kopieren: Lösungen (Link)' })).toBeInTheDocument()
  })

  it('geht eine Zeile nicht, ist der Schalter aus, gesperrt, und der Grund steht darunter', async () => {
    oeffne({ id: 'm1', titel: 'H5P-Material', linkMoeglich: false, loesungslinkGesperrt: 'Nur bei Interaktiver Seite' })
    const azubis = await schalter('Für Azubis (Link)')
    const loesungen = await schalter('Lösungen (Link)')
    expect(azubis).toBeDisabled()
    expect(azubis).not.toBeChecked()
    expect(loesungen).toBeDisabled()
    expect(screen.getAllByText('Nur bei Interaktiver Seite')).toHaveLength(2)
    expect(api.ladeLink).not.toHaveBeenCalledWith('m1', 'loesungen')
  })

  it('vor dem ersten Übernehmen: Lösungen gesperrt mit „Erst Änderungen übernehmen“', async () => {
    oeffne({ ...ZIEL, loesungslinkGesperrt: 'Erst Änderungen übernehmen' })
    expect(await schalter('Lösungen (Link)')).toBeDisabled()
    expect(screen.getByText('Erst Änderungen übernehmen')).toBeInTheDocument()
  })

  it('schlägt das Einschalten fehl, springt der Schalter zurück und es kommt ein Fehler-Toast', async () => {
    api.erzeugeLink.mockRejectedValue(new WerkzeugFehler('Das ging gerade nicht.', 500))
    const { linkGeaendert } = oeffne()
    const s = await schalter('Für Azubis (Link)')
    fireEvent.click(s)
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Das ging gerade nicht.'))
    expect(s).not.toBeChecked()
    expect(linkGeaendert).not.toHaveBeenCalled()
  })
})

describe('Material weg oder geändert', () => {
  it('Fehler-Toast, Fenster zu, Liste lädt neu (nur einmal, auch wenn alle Zeilen es merken)', async () => {
    const weg = new WerkzeugFehler('Dieses Material gibt es nicht mehr.', 404)
    api.ladeFreigabe.mockRejectedValue(weg)
    api.ladeLink.mockRejectedValue(weg)
    const { schliessen, neuLaden } = oeffne()
    await waitFor(() => expect(neuLaden).toHaveBeenCalled())
    expect(schliessen).toHaveBeenCalledTimes(1)
    expect(neuLaden).toHaveBeenCalledTimes(1)
    expect(toast.error).toHaveBeenCalledTimes(1)
  })
})
