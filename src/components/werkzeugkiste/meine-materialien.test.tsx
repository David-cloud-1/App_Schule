import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { MaterialListe, MaterialZeile } from '@/lib/werkzeugkiste-materialien'

const api = vi.hoisted(() => ({
  ladeMaterialien: vi.fn(),
  loescheAblauf: vi.fn(),
  benenneMaterialUm: vi.fn(),
  kopiereFuerAnderesWerkzeug: vi.fn(),
  ladeDatei: vi.fn(),
  ladeFreigabe: vi.fn(),
  ladeFreigabeOptionen: vi.fn(),
  speichereFreigabe: vi.fn(),
  sucheLehrkraefte: vi.fn(),
}))

vi.mock('@/lib/werkzeugkiste-api', async (original) => ({
  ...(await original<typeof import('@/lib/werkzeugkiste-api')>()),
  ...api,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('next/navigation', async () => (await import('@/components/admin/liste/liste-test-utils')).navigationMock)
import { toast } from 'sonner'
import { openAt } from '@/components/admin/liste/liste-test-utils'
import { mockViewport } from '@/components/admin/workspace-test-utils'

import { MeineMaterialien } from './meine-materialien'

// Radix (Teilen-Dialog) misst Größen per ResizeObserver, den jsdom nicht kennt
vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
)

const GB = 1024 * 1024 * 1024
const morgen = () => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()

function zeile(extra: Partial<MaterialZeile> = {}): MaterialZeile {
  return {
    id: 'm1',
    art: 'material',
    werkzeug: 'skript',
    titel: 'Haftung im Frachtrecht',
    skriptName: 'Heft 2 Haftung.pdf',
    format: 'h5p',
    schritt: 5,
    hatDatei: true,
    hatVorschau: true,
    hatAntwort: true,
    skriptEntfernt: false,
    erstelltAm: new Date().toISOString(),
    aktualisiertAm: new Date().toISOString(),
    laeuftAbAm: null,
    ...extra,
  }
}

function liste(eintraege: MaterialZeile[], extra: Partial<MaterialListe> = {}): MaterialListe {
  return { eintraege, gesamt: eintraege.length, hatMehr: false, speicher: { genutztBytes: 100 * 1024 * 1024, grenzeBytes: 2 * GB }, ...extra }
}

/** Menü einer Zeile öffnen (Radix öffnet es per Tastatur zuverlässig auch in jsdom) */
function oeffneMenue(titel: string) {
  const knopf = screen.getAllByRole('button', { name: `Weitere Aktionen für ${titel}` })[0]
  fireEvent.keyDown(knopf, { key: 'Enter' })
}

beforeEach(() => {
  // Radix-Select (Teilen-Fenster) braucht diese Browser-Funktionen
  Element.prototype.scrollIntoView = vi.fn()
  Element.prototype.hasPointerCapture = vi.fn(() => false)
  Element.prototype.releasePointerCapture = vi.fn()
  openAt('/admin/werkzeugkiste?tab=materialien')
  mockViewport(1440)
  api.ladeMaterialien.mockReset()
  api.loescheAblauf.mockReset()
  api.benenneMaterialUm.mockReset()
  api.kopiereFuerAnderesWerkzeug.mockReset()
  api.ladeDatei.mockReset()
  api.ladeFreigabe.mockReset().mockResolvedValue({ freigabe: null })
  api.ladeFreigabeOptionen.mockReset().mockResolvedValue({ bereiche: [{ id: 'd1', name: 'Spedition' }], faecher: [] })
  api.speichereFreigabe.mockReset().mockResolvedValue(undefined)
  api.sucheLehrkraefte.mockReset().mockResolvedValue([])
})
afterEach(() => vi.clearAllMocks())

describe('Meine Materialien (PROJ-52)', () => {
  it('zeigt den Leerzustand mit der Hauptaktion und meldet ihn der Seite', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([]))
    const onLeer = vi.fn()
    render(<MeineMaterialien onLeer={onLeer} />)
    expect(await screen.findByText('Noch kein Material erstellt.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Neues Material' })).toBeInTheDocument()
    await waitFor(() => expect(onLeer).toHaveBeenLastCalledWith(true))
  })

  it('zeigt Entwürfe mit Stand und Löschwarnung, Materialien mit Format und Download', async () => {
    api.ladeMaterialien.mockResolvedValue(
      liste([
        zeile({ id: 'e1', art: 'entwurf', titel: 'Außenhandel.docx', schritt: 3, format: null, hatDatei: false, laeuftAbAm: morgen() }),
        zeile({ id: 'm1' }),
      ]),
    )
    const onLeer = vi.fn()
    render(<MeineMaterialien onLeer={onLeer} />)
    await screen.findAllByText('Haftung im Frachtrecht')

    // Es wird nur eine Form gebaut (PROJ-139): jede Angabe steht einmal da
    expect(screen.getAllByText('Haftung im Frachtrecht')).toHaveLength(1)
    expect(screen.getAllByText('Entwurf').length).toBeGreaterThan(0)
    expect(screen.getAllByText('bei Schritt 3 · Auftrag kopieren').length).toBeGreaterThan(0)
    expect(screen.getAllByText('wird morgen gelöscht').length).toBeGreaterThan(0)
    // PROJ-155: Werkzeug vorne; das Format steht da, weil es nicht die Interaktive Seite ist
    expect(screen.getAllByText('Ganzes Skript · H5P für Moodle · aus Heft 2 Haftung.pdf').length).toBeGreaterThan(0)

    const fortsetzen = screen.getAllByRole('link', { name: /Fortsetzen/ })[0]
    expect(fortsetzen).toHaveAttribute('href', '/admin/werkzeugkiste/ablauf/e1?schritt=3')
    const download = screen.getAllByRole('link', { name: /Herunterladen/ })[0]
    expect(download).toHaveAttribute('href', '/api/admin/werkzeugkiste/ablaeufe/m1/download')
    expect(onLeer).toHaveBeenLastCalledWith(false)
  })

  it('meldet eine fehlende Datei beim Herunterladen ruhig als Hinweis (BUG-1)', async () => {
    const { WerkzeugFehler } = await import('@/lib/werkzeugkiste-api')
    api.ladeMaterialien.mockResolvedValue(liste([zeile({ id: 'm1' })]))
    api.ladeDatei.mockRejectedValue(new WerkzeugFehler('Die Datei ist nicht mehr vorhanden. Über „Überarbeiten“ neu erstellen.', 404))
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung im Frachtrecht')
    fireEvent.click(screen.getAllByRole('link', { name: /Herunterladen/ })[0])
    expect(api.ladeDatei).toHaveBeenCalledWith('m1')
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Die Datei ist nicht mehr vorhanden. Über „Überarbeiten“ neu erstellen.'))
  })

  it('führt bei Materialien ohne Datei (reine Texte) zur Ansicht statt zum Download', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile({ id: 'l1', titel: 'LearningApps', hatDatei: false, hatVorschau: false })]))
    render(<MeineMaterialien />)
    await screen.findAllByText('LearningApps')
    expect(screen.queryByRole('link', { name: /Herunterladen/ })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Öffnen/ })[0]).toHaveAttribute('href', '/admin/werkzeugkiste/ablauf/l1?schritt=5')
  })

  it('weist ab 90 % Speicher darauf hin', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile()], { speicher: { genutztBytes: 1.9 * GB, grenzeBytes: 2 * GB } }))
    render(<MeineMaterialien />)
    expect(await screen.findByText(/Dein Speicher ist zu 95 % voll/)).toBeInTheDocument()
  })

  it('zeigt bei einer leeren Suche „Keine Einträge zu diesen Filtern“ und setzt sie zurück', async () => {
    api.ladeMaterialien.mockImplementation(async ({ suche }: { suche: string }) => (suche ? liste([]) : liste([zeile()])))
    const onLeer = vi.fn()
    render(<MeineMaterialien onLeer={onLeer} />)
    await screen.findAllByText('Haftung im Frachtrecht')

    fireEvent.change(screen.getByRole('searchbox', { name: 'Materialien durchsuchen' }), { target: { value: 'zzz' } })
    expect(await screen.findByText('Keine Einträge zu diesen Filtern')).toBeInTheDocument()
    expect(api.ladeMaterialien).toHaveBeenLastCalledWith({ suche: 'zzz', werkzeug: '', seite: 1, nurOeffentlich: false, herkunft: 'alle' })
    // Bei einer Suche ist die Ablage nicht „leer“: Die Hauptaktion bleibt im Seitenkopf
    expect(onLeer).not.toHaveBeenLastCalledWith(true)

    fireEvent.click(screen.getByRole('button', { name: 'Filter zurücksetzen' }))
    expect((await screen.findAllByText('Haftung im Frachtrecht')).length).toBeGreaterThan(0)
  })

  it('lädt mit „Mehr laden“ die nächste Seite nach', async () => {
    api.ladeMaterialien
      .mockResolvedValueOnce(liste([zeile({ id: 'a', titel: 'Erstes' })], { gesamt: 2, hatMehr: true }))
      .mockResolvedValueOnce(liste([zeile({ id: 'b', titel: 'Zweites' })], { gesamt: 2, hatMehr: false }))
    render(<MeineMaterialien />)
    await screen.findAllByText('Erstes')
    fireEvent.click(screen.getByRole('button', { name: 'Mehr laden' }))
    await screen.findAllByText('Zweites')
    expect(api.ladeMaterialien).toHaveBeenLastCalledWith({ suche: '', werkzeug: '', seite: 2, nurOeffentlich: false, herkunft: 'alle' })
    expect(screen.getAllByText('Erstes').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Mehr laden' })).not.toBeInTheDocument()
  })

  it('zeigt einen verständlichen Fehler mit „Erneut versuchen“', async () => {
    const { WerkzeugFehler } = await import('@/lib/werkzeugkiste-api')
    api.ladeMaterialien.mockRejectedValueOnce(new WerkzeugFehler('Keine Verbindung.', 0)).mockResolvedValueOnce(liste([zeile()]))
    render(<MeineMaterialien />)
    expect(await screen.findByText('Keine Verbindung.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    expect((await screen.findAllByText('Haftung im Frachtrecht')).length).toBeGreaterThan(0)
  })

  it('löscht erst nach der Rückfrage und nimmt die Zeile dann aus der Liste', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile(), zeile({ id: 'm2', titel: 'Zweites Material' })]))
    api.loescheAblauf.mockResolvedValue({ ok: true })
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung im Frachtrecht')

    oeffneMenue('Haftung im Frachtrecht')
    fireEvent.click(await screen.findByRole('menuitem', { name: /Löschen/ }))
    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText('Material endgültig löschen?')).toBeInTheDocument()
    expect(api.loescheAblauf).not.toHaveBeenCalled()

    fireEvent.click(within(dialog).getByRole('button', { name: 'Löschen' }))
    await waitFor(() => expect(api.loescheAblauf).toHaveBeenCalledWith('m1'))
    await waitFor(() => expect(screen.queryByText('Haftung im Frachtrecht')).not.toBeInTheDocument())
    expect(screen.getAllByText('Zweites Material').length).toBeGreaterThan(0)
  })

  it('PROJ-155: Ohne Skript fehlen Überarbeiten und anderes Werkzeug ganz', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile({ skriptEntfernt: true })]))
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung im Frachtrecht')
    expect(screen.getAllByText('Skript entfernt').length).toBeGreaterThan(0)

    oeffneMenue('Haftung im Frachtrecht')
    expect(await screen.findByRole('menuitem', { name: /Umbenennen/ })).not.toHaveAttribute('aria-disabled', 'true')
    expect(screen.queryByRole('menuitem', { name: /Überarbeiten|Mit KI neu erzeugen/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /anderes Werkzeug/ })).not.toBeInTheDocument()
    // Herunterladen, Umbenennen, Antwort der KI und Löschen bleiben möglich
    expect(screen.getByRole('menuitem', { name: /Antwort der KI herunterladen/ })).toBeInTheDocument()
  })

  it('benennt um und zeigt den neuen Titel', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile()]))
    api.benenneMaterialUm.mockResolvedValue({})
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung im Frachtrecht')

    oeffneMenue('Haftung im Frachtrecht')
    fireEvent.click(await screen.findByRole('menuitem', { name: /Umbenennen/ }))
    const feld = await screen.findByLabelText('Titel')
    expect(feld).toHaveValue('Haftung im Frachtrecht')
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeDisabled()

    fireEvent.change(feld, { target: { value: '  Haftung (neu)  ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    await waitFor(() => expect(api.benenneMaterialUm).toHaveBeenCalledWith('m1', 'Haftung (neu)'))
    expect((await screen.findAllByText('Haftung (neu)')).length).toBeGreaterThan(0)
  })

  describe('Regal (PROJ-53)', () => {
    it('PROJ-155: zeigt in der Spalte „Geteilt“, wer das Material sieht, und „—“ ohne Freigabe', async () => {
      api.ladeMaterialien.mockResolvedValue(
        liste([
          zeile({ id: 'm1', titel: 'Privat' }),
          zeile({ id: 'm2', titel: 'Fachbereich', regal: { stufe: 'fachbereich', personen: 0, bereiche: 1, entnommen: false } }),
          zeile({ id: 'm3', titel: 'Alle', regal: { stufe: 'alle', personen: 0, bereiche: 0, entnommen: false } }),
          zeile({ id: 'm4', titel: 'Personen', regal: { stufe: 'ausgewaehlte', personen: 3, bereiche: 0, entnommen: false } }),
          zeile({ id: 'm5', titel: 'Entnommen', regal: { stufe: 'alle', personen: 0, bereiche: 0, entnommen: true } }),
        ]),
      )
      render(<MeineMaterialien />)
      await screen.findAllByText('Privat')
      for (const text of ['—', 'Kollegium (Bereich)', 'Kollegium (alle)', 'Kollegium (3 Personen)', 'Kollegium (vom Admin entnommen)']) {
        expect(screen.getAllByText(text).length).toBeGreaterThan(0)
      }
    })

    it('zeigt für Entwürfe keine Regal-Angabe und kein „Teilen …“', async () => {
      api.ladeMaterialien.mockResolvedValue(liste([zeile({ id: 'e1', art: 'entwurf', titel: 'Entwurf.docx', schritt: 2, format: null, hatDatei: false })]))
      render(<MeineMaterialien />)
      await screen.findAllByText('Entwurf.docx')
      expect(screen.queryByText('aus')).not.toBeInTheDocument()
      oeffneMenue('Entwurf.docx')
      await screen.findByRole('menuitem', { name: /Löschen/ })
      expect(screen.queryByRole('menuitem', { name: /Teilen/ })).not.toBeInTheDocument()
    })

    it('öffnet „Teilen …“ aus dem Menü; die neue Stufe gilt sofort und steht in der Zeile (PROJ-155)', async () => {
      api.ladeMaterialien.mockResolvedValue(liste([zeile()]))
      render(<MeineMaterialien />)
      await screen.findAllByText('Haftung im Frachtrecht')

      oeffneMenue('Haftung im Frachtrecht')
      fireEvent.click(await screen.findByRole('menuitem', { name: /Teilen/ }))
      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByText('Fürs Kollegium (Regal)')).toBeInTheDocument()
      const auswahl = await within(dialog).findByRole('combobox', { name: 'Wer sieht das Material im Regal?' })
      expect(auswahl).toHaveTextContent('Nur ich')

      fireEvent.click(auswahl)
      fireEvent.click(await screen.findByRole('option', { name: 'Alle Lehrkräfte' }))
      await waitFor(() => expect(api.speichereFreigabe).toHaveBeenCalledWith('m1', expect.objectContaining({ stufe: 'alle' })))
      await waitFor(() => expect(screen.getAllByText('Kollegium (alle)').length).toBeGreaterThan(0))
      expect(screen.getByRole('dialog')).toBeInTheDocument() // bleibt offen, bis „Fertig“
    })

    it('warnt im Löschen-Fenster, dass das Material auch aus dem Regal verschwindet', async () => {
      api.ladeMaterialien.mockResolvedValue(
        liste([
          zeile({ id: 'm1', regal: { stufe: 'alle', personen: 0, bereiche: 0, entnommen: false } }),
          zeile({ id: 'm2', titel: 'Zweites Material' }),
        ]),
      )
      render(<MeineMaterialien />)
      await screen.findAllByText('Haftung im Frachtrecht')

      oeffneMenue('Haftung im Frachtrecht')
      fireEvent.click(await screen.findByRole('menuitem', { name: /Löschen/ }))
      expect(await screen.findByText(/verschwindet auch aus dem Regal/)).toBeInTheDocument()
      fireEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Abbrechen' }))

      oeffneMenue('Zweites Material')
      fireEvent.click(await screen.findByRole('menuitem', { name: /Löschen/ }))
      await screen.findByRole('alertdialog')
      expect(screen.queryByText(/verschwindet auch aus dem Regal/)).not.toBeInTheDocument()
    })
  })

  describe('Kopie aus dem Regal (PROJ-53, Paket 2)', () => {
    it('nennt die Urheberin oder den Urheber, nicht „Skript entfernt“, und erlaubt Überarbeiten', async () => {
      api.ladeMaterialien.mockResolvedValue(
        liste([zeile({ titel: 'Haftung (Kopie)', skriptName: null, skriptEntfernt: true, ausRegal: 'Frau Meier' })]),
      )
      render(<MeineMaterialien />)
      await screen.findAllByText('Haftung (Kopie)')
      // PROJ-100: Der Name steht in der Spalte „Von“ (Tabelle und Karte), nicht mehr im Untertitel
      expect(screen.getAllByText('Frau Meier').length).toBeGreaterThan(0)
      // PROJ-155: kein „aus dem Regal“ mehr in der Unterzeile, die Herkunft steht in „Von“
      expect(screen.getAllByText('Ganzes Skript · H5P für Moodle').length).toBeGreaterThan(0)
      expect(screen.queryByText(/aus dem Regal$/)).not.toBeInTheDocument()
      expect(screen.queryByText('Skript entfernt')).not.toBeInTheDocument()

      oeffneMenue('Haftung (Kopie)')
      // PROJ-155: ohne Skript fehlen die KI-Einträge, statt ausgegraut zu sein
      expect(await screen.findByRole('menuitem', { name: /Umbenennen/ })).toBeInTheDocument()
      expect(screen.queryByRole('menuitem', { name: /Überarbeiten|Mit KI neu erzeugen/ })).not.toBeInTheDocument()
      expect(screen.queryByRole('menuitem', { name: /anderes Werkzeug/ })).not.toBeInTheDocument()
      // Teilen, Umbenennen, Löschen bleiben möglich
      expect(screen.getByRole('menuitem', { name: /Teilen/ })).not.toHaveAttribute('aria-disabled', 'true')
    })
  })
})

describe('Eigene Seite (PROJ-94)', () => {
  it('nie veröffentlicht: „Bearbeiten“ statt „Öffnen“, Teilen und Link erst nach dem Veröffentlichen', async () => {
    api.ladeMaterialien.mockResolvedValue(
      liste([
        zeile({
          id: 'e1',
          werkzeug: 'eigen',
          titel: 'Meine Seite',
          skriptName: null,
          format: 'seite',
          hatDatei: false,
          hatVorschau: false,
          hatAntwort: false,
          nochNichtVeroeffentlicht: true,
          entwurfOffen: true,
          baukasten: 'bearbeiten',
        }),
      ]),
    )
    render(<MeineMaterialien />)
    const bearbeiten = await screen.findAllByRole('link', { name: /Bearbeiten/ })
    expect(bearbeiten[0]).toHaveAttribute('href', expect.stringContaining('e1'))
    expect(screen.queryByRole('link', { name: /Öffnen/ })).toBeNull()
  })

  describe('Bearbeiten als Hauptknopf (PROJ-119)', () => {
    const seite = () => zeile({ id: 's1', titel: 'Meine Seite', format: 'seite', baukasten: 'bearbeiten' })

    it('zeigt bei Seiten mit Baukasten „Bearbeiten“ als sichtbaren Hauptknopf und Herunterladen als Symbol', async () => {
      api.ladeMaterialien.mockResolvedValue(liste([seite()]))
      render(<MeineMaterialien />)
      await screen.findAllByText('Meine Seite')
      const bearbeiten = screen.getAllByRole('link', { name: /^Bearbeiten/ })[0]
      expect(bearbeiten).toHaveAttribute('href', expect.stringContaining('s1'))
      expect(bearbeiten).toHaveTextContent('Bearbeiten')
      // Herunterladen nur noch als Symbol (ohne sichtbares Wort)
      const download = screen.getAllByRole('link', { name: /Herunterladen/ })[0]
      expect(download).toHaveAttribute('href', '/api/admin/werkzeugkiste/ablaeufe/s1/download')
      expect(download).not.toHaveTextContent('Herunterladen')
      // das alte unbeschriftete Baukasten-Symbol gibt es nicht mehr zusätzlich
      expect(screen.queryByRole('link', { name: /Im Baukasten bearbeiten/ })).toBeNull()
    })

    it('führt auch ein Klick auf den Titel in den Baukasten', async () => {
      api.ladeMaterialien.mockResolvedValue(liste([seite()]))
      render(<MeineMaterialien />)
      const titel = (await screen.findAllByRole('link', { name: 'Meine Seite' }))[0]
      expect(titel).toHaveAttribute('href', expect.stringContaining('s1'))
    })

    it('nennt den Generator im Menü „Mit KI neu erzeugen …“', async () => {
      api.ladeMaterialien.mockResolvedValue(liste([seite()]))
      render(<MeineMaterialien />)
      await screen.findAllByText('Meine Seite')
      oeffneMenue('Meine Seite')
      const punkt = await screen.findByRole('menuitem', { name: /Mit KI neu erzeugen/ })
      expect(punkt).toHaveTextContent('Baut die Seite aus dem Skript neu auf')
      expect(screen.queryByRole('menuitem', { name: /^Überarbeiten/ })).toBeNull()
    })

    it('lässt Materialien ohne Baukasten unverändert: Herunterladen bleibt Hauptknopf, Menü heißt „Überarbeiten“', async () => {
      api.ladeMaterialien.mockResolvedValue(liste([zeile({ id: 'm1' })]))
      render(<MeineMaterialien />)
      await screen.findAllByText('Haftung im Frachtrecht')
      expect(screen.getAllByRole('link', { name: /Herunterladen/ })[0]).toHaveTextContent('Herunterladen')
      expect(screen.queryByRole('link', { name: /^Bearbeiten/ })).toBeNull()
      oeffneMenue('Haftung im Frachtrecht')
      expect(await screen.findByRole('menuitem', { name: /Überarbeiten/ })).toBeInTheDocument()
    })
  })
})

describe('Meine Materialien – Lösungen ansehen (PROJ-136)', () => {
  async function menue(extra: Partial<MaterialZeile>) {
    api.ladeMaterialien.mockResolvedValue(liste([zeile(extra)]))
    render(<MeineMaterialien />)
    await screen.findAllByText('Haftung im Frachtrecht')
    oeffneMenue('Haftung im Frachtrecht')
  }

  it('ersetzt bei einer Interaktiven Seite die Vorschau', async () => {
    await menue({ format: 'seite' })
    expect(screen.getByRole('menuitem', { name: 'Lösungen ansehen' })).not.toHaveAttribute('aria-disabled')
    expect(screen.queryByRole('menuitem', { name: 'Vorschau ansehen' })).not.toBeInTheDocument()
  })

  it('zeigt bei H5P nur die Vorschau (PROJ-143: höchstens 7 Einträge)', async () => {
    await menue({ format: 'h5p' })
    expect(screen.queryByRole('menuitem', { name: /Lösungen ansehen/ })).not.toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Vorschau ansehen' })).toBeInTheDocument()
    expect(screen.getAllByRole('menuitem')).toHaveLength(7)
  })

  it('nennt bei H5P ohne Vorschau den Grund', async () => {
    await menue({ format: 'h5p', hatVorschau: false })
    expect(screen.getByRole('menuitem', { name: /Lösungen ansehen.*Nur bei Interaktiver Seite/ })).toHaveAttribute('aria-disabled', 'true')
  })

  it('ist bei einer nie übernommenen eigenen Seite gesperrt', async () => {
    await menue({ werkzeug: 'eigen', format: null, nochNichtVeroeffentlicht: true, hatDatei: false, hatVorschau: false })
    expect(screen.getByRole('menuitem', { name: /Lösungen ansehen.*Erst Änderungen übernehmen/ })).toHaveAttribute('aria-disabled', 'true')
  })

  it('fehlt bei anderen Formaten', async () => {
    await menue({ format: 'docx' })
    expect(screen.queryByRole('menuitem', { name: /Lösungen ansehen/ })).not.toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: 'Vorschau ansehen' })).toBeInTheDocument()
  })
})

describe('Meine Materialien – Liste und Filter (PROJ-139)', () => {
  it('zeigt am Laptop eine Tabelle mit fünf Spalten, Aktionen rechts', async () => {
    api.ladeMaterialien.mockResolvedValue(liste([zeile()]))
    render(<MeineMaterialien />)
    await screen.findByRole('table', { name: 'Meine Materialien' })
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Titel', 'Von', 'Geteilt', 'Erstellt', 'Aktionen',
    ])
  })

  it('zeigt am Handy Karten mit beschrifteten Angaben', async () => {
    mockViewport(375)
    api.ladeMaterialien.mockResolvedValue(liste([zeile()]))
    render(<MeineMaterialien />)
    const karte = await screen.findByRole('listitem', { name: 'Haftung im Frachtrecht' })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    for (const text of ['Von', 'Erstellt']) expect(within(karte).getByText(text)).toBeInTheDocument()
    // Nichts geteilt: In der Karte fehlt die Zeile „Geteilt“ statt „—“ zu zeigen
    expect(within(karte).queryByText('Geteilt')).not.toBeInTheDocument()
    expect(within(karte).queryByText('—')).not.toBeInTheDocument()
    expect(within(karte).getByRole('button', { name: 'Weitere Aktionen für Haftung im Frachtrecht' })).toBeInTheDocument()
  })

  it('übernimmt Filter aus der Adresse, zeigt sie als Marke und hebt sie wieder auf', async () => {
    openAt('/admin/werkzeugkiste?tab=materialien&herkunft=regal&link=an')
    api.ladeMaterialien.mockResolvedValue(liste([zeile()]))
    render(<MeineMaterialien />)
    await screen.findByText('Haftung im Frachtrecht')
    expect(api.ladeMaterialien).toHaveBeenLastCalledWith({ suche: '', werkzeug: '', seite: 1, nurOeffentlich: true, herkunft: 'regal' })
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Herkunft: Aus dem Regal' }))
    await waitFor(() => expect(window.location.search).toBe('?tab=materialien&link=an'))
  })
})
