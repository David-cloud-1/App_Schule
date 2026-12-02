import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { vergissAusgeblendeteHinweise } from '@/components/admin/use-hinweis'
import { AblaufRahmen } from './ablauf-rahmen'
import { AblaufNeu } from './ablauf-neu'
import { WerkzeugUebersicht } from './werkzeug-uebersicht'
import { WerkzeugkisteSeite } from './werkzeugkiste-seite'

const nav = vi.hoisted(() => ({ replace: vi.fn(), tab: '' }))
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: nav.replace, push: vi.fn() }),
  usePathname: () => '/admin/werkzeugkiste',
  useSearchParams: () => new URLSearchParams(nav.tab),
}))
vi.mock('./meine-materialien', () => ({ MeineMaterialien: () => null }))
vi.mock('./regal-reiter', () => ({ RegalReiter: () => null }))

const KARTE = 'So funktioniert die Werkzeugkiste'
const antwort = (ausgeblendet: boolean) => new Response(JSON.stringify({ schluessel: 'werkzeugkiste-ki-weg', ausgeblendet }))
const abfrage = vi.fn()

beforeEach(() => {
  nav.replace.mockReset()
  nav.tab = ''
  abfrage.mockReset().mockImplementation(async () => antwort(false))
  vi.stubGlobal('fetch', abfrage)
  window.scrollTo = vi.fn()
  vergissAusgeblendeteHinweise()
})
afterEach(() => vi.unstubAllGlobals())

describe('Karte zum KI-Weg (PROJ-142)', () => {
  it('erscheint erst nach der Abfrage; Ausblenden meldet es und setzt den Fokus auf die erste Gruppe', async () => {
    const { unmount } = render(<WerkzeugUebersicht />)
    expect(screen.queryByText(KARTE)).toBeNull()
    expect(await screen.findByText(KARTE)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ausblenden' }))
    expect(screen.queryByText(KARTE)).toBeNull()
    expect(screen.getByRole('heading', { name: 'Selbstlernen' })).toHaveFocus()
    expect(abfrage).toHaveBeenLastCalledWith('/api/admin/hinweise', expect.objectContaining({ method: 'PUT' }))
    // Bleibt in der Sitzung weg, auch nach einem Reiterwechsel
    unmount()
    render(<WerkzeugUebersicht />)
    expect(screen.queryByText(KARTE)).toBeNull()
  })

  it('bleibt weg, wenn das Konto sie ausgeblendet hat', async () => {
    abfrage.mockImplementation(async () => antwort(true))
    render(<WerkzeugUebersicht />)
    await waitFor(() => expect(abfrage).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByText(KARTE)).toBeNull()
  })

  it('erscheint, wenn die Abfrage scheitert', async () => {
    abfrage.mockRejectedValue(new Error('offline'))
    render(<WerkzeugUebersicht />)
    expect(await screen.findByText(KARTE)).toBeInTheDocument()
  })
})

describe('Einstieg (PROJ-142)', () => {
  it('Reiter „Werkzeuge“ hat keine Hauptaktion im Kopf', () => {
    render(<WerkzeugkisteSeite />)
    expect(screen.queryByRole('button', { name: 'Neues Material' })).toBeNull()
  })

  it.each(['tab=materialien', 'tab=regal'])('%s: „Neues Material“ wechselt zu den Werkzeugen', (tab) => {
    nav.tab = tab
    render(<WerkzeugkisteSeite />)
    fireEvent.click(screen.getByRole('button', { name: 'Neues Material' }))
    expect(nav.replace).toHaveBeenCalledWith('/admin/werkzeugkiste', { scroll: false })
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus()
  })

  it.each([null, 'gibtsnicht', 'podcast', 'eigen'])('/neu mit Werkzeug %s leitet zur Auswahl weiter', (werkzeug) => {
    const { container } = render(<AblaufNeu werkzeugParam={werkzeug} />)
    expect(nav.replace).toHaveBeenCalledWith('/admin/werkzeugkiste')
    expect(container).toBeEmptyDOMElement()
  })

  it('ein fertiges Werkzeug startet und bietet den Weg zurück', () => {
    render(<AblaufNeu werkzeugParam="kahoot" />)
    expect(nav.replace).not.toHaveBeenCalled()
    expect(screen.getByRole('link', { name: 'Anderes Werkzeug wählen' })).toHaveAttribute('href', '/admin/werkzeugkiste')
  })
})

describe('Hilfe im Ablauf (PROJ-142)', () => {
  it('steht im Dokument nach dem Inhalt und dem Fuß des Schritts', () => {
    render(
      <AblaufRahmen
        schritt={1}
        erreicht={1}
        titel="Skript hochladen"
        schliessen={null}
        fuss={<button>Weiter</button>}
        hilfe={{
          steuerung: {
            verfuegbar: true,
            offen: true,
            setOffen: vi.fn(),
            eingeklappt: false,
            setEingeklappt: vi.fn(),
            angebot: 'beantwortet',
            beantworteAngebot: vi.fn(),
          },
          kontext: { werkzeug: 'skript', variante: 'skript', folge: ['skript'], erledigt: false, problem: null },
        }}
      >
        <div>Upload-Feld</div>
      </AblaufRahmen>,
    )
    const hilfe = screen.getByRole('complementary', { name: 'Hilfe: Schritt für Schritt' })
    const folgt = (el: Element) => el.compareDocumentPosition(hilfe) & Node.DOCUMENT_POSITION_FOLLOWING
    expect(folgt(screen.getByText('Upload-Feld'))).toBeTruthy()
    expect(folgt(screen.getByRole('button', { name: 'Weiter' }))).toBeTruthy()
  })
})
