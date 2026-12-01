import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { AdminPageHeader } from '@/components/admin/admin-page-header'
import { HilfeFeld } from '@/components/admin/hilfe/hilfe-feld'
import { mockViewport, renderInWorkspace } from '@/components/admin/workspace-test-utils'

let pfad = '/admin'
vi.mock('next/navigation', () => ({
  usePathname: () => pfad,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))

function Seite() {
  return (
    <>
      <AdminPageHeader title="Hallo" actions={<button type="button">Neuer Leistungsnachweis</button>} />
      <HilfeFeld />
    </>
  )
}

/** Ein Seitenwechsel: neue Adresse und neues Zeichnen, der Rahmen bleibt stehen */
function wechsleNach(neu: string) {
  pfad = neu
  fireEvent.click(screen.getByTestId('neu-zeichnen'))
}

/** Zeichnet Seite und Feld neu, so wie es der Rahmen beim Seitenwechsel tut */
function Wechsel() {
  const [n, setN] = useState(0)
  return (
    <>
      <button type="button" data-testid="neu-zeichnen" onClick={() => setN(n + 1)}>
        weiter
      </button>
      <Seite key="seite" />
    </>
  )
}

const knopf = () => screen.getByRole('button', { name: 'Hilfe' })

describe('Hilfe „?“ (PROJ-140)', () => {
  beforeEach(() => {
    pfad = '/admin'
    mockViewport(1440)
  })
  afterEach(cleanup)

  it('zeigt ohne Text keinen Knopf', () => {
    pfad = '/admin/departments'
    renderInWorkspace(<Seite />)
    expect(screen.queryByRole('button', { name: 'Hilfe' })).toBeNull()
  })

  it('öffnet sich nie von selbst', () => {
    renderInWorkspace(<Seite />)
    expect(knopf()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('heading', { name: 'Hilfe' })).toBeNull()
  })

  it('zeigt am Laptop ein Feld, das kein Dialog ist, mit dem immer gleichen Aufbau', async () => {
    renderInWorkspace(<Seite />)
    fireEvent.click(knopf())
    expect(screen.getByRole('complementary', { name: 'Hilfe' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Hilfe' })).toHaveFocus()
    expect(await screen.findByRole('heading', { name: 'Wozu?' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'So geht’s' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'im Lehrerzimmer fragen' })).toHaveAttribute('href', '/admin/lehrerzimmer')
    expect(knopf()).toHaveAttribute('aria-expanded', 'true')
  })

  it('klappt eine Aufgabe auf und zeigt Knopfnamen fett ohne Sternchen', async () => {
    renderInWorkspace(<Seite />)
    fireEvent.click(knopf())
    fireEvent.click(await screen.findByRole('button', { name: 'Einen Leistungsnachweis anlegen' }))
    expect(screen.getByText('Neuer Leistungsnachweis', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByRole('complementary').textContent).not.toContain('**')
  })

  it.each(['×', 'Esc'])('schließt mit %s und gibt den Fokus an den Knopf zurück', async (weg) => {
    renderInWorkspace(<Seite />)
    fireEvent.click(knopf())
    if (weg === '×') fireEvent.click(screen.getByRole('button', { name: 'Hilfe schließen' }))
    else fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('complementary')).toBeNull()
    expect(knopf()).toHaveFocus()
  })

  it('lässt bei Esc einem offenen Dialog den Vortritt', () => {
    renderInWorkspace(<Seite />)
    fireEvent.click(knopf())
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'alertdialog')
    document.body.appendChild(dialog)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.getByRole('complementary')).toBeInTheDocument()
    dialog.remove()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('complementary')).toBeNull()
  })

  it('schließt beim Seitenwechsel und bleibt beim Zurückkommen zu', async () => {
    renderInWorkspace(<Wechsel />)
    fireEvent.click(knopf())
    wechsleNach('/admin/leistungsnachweise/abc')
    expect(screen.queryByRole('complementary')).toBeNull()
    wechsleNach('/admin')
    expect(screen.queryByRole('complementary')).toBeNull()
    expect(knopf()).toHaveAttribute('aria-expanded', 'false')
  })

  it('zeigt am Handy eine Schublade von unten, die mit Wischen schließt', async () => {
    mockViewport(375)
    renderInWorkspace(<Seite />)
    fireEvent.click(knopf())
    const dialog = screen.getByRole('dialog')
    expect(dialog.className).toContain('bottom-0')
    /** Wischen nach unten; die Schubladen-Bibliothek erwartet vollständige Berührungen */
    const wische = (von: number, bis: number) => {
      const punkt = (clientY: number) => ({ clientX: 0, clientY })
      fireEvent.touchStart(dialog, { touches: [punkt(von)], changedTouches: [punkt(von)] })
      fireEvent.touchEnd(dialog, { touches: [], changedTouches: [punkt(bis)] })
    }
    wische(100, 130)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    wische(100, 220)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('folgt in der Werkzeugkiste dem Reiter, auch wenn das Feld schon offen ist', async () => {
    pfad = '/admin/werkzeugkiste'
    function Reiter() {
      const [reiter, setReiter] = useState<'werkzeuge' | 'regal'>('werkzeuge')
      return (
        <>
          <AdminPageHeader title="Werkzeugkiste" hilfe={reiter} />
          <button type="button" onClick={() => setReiter('regal')}>
            zum Regal
          </button>
          <HilfeFeld />
        </>
      )
    }
    renderInWorkspace(<Reiter />)
    fireEvent.click(knopf())
    expect(await screen.findByText('Werkzeugkiste: Werkzeuge')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'zum Regal' }))
    expect(await screen.findByText('Werkzeugkiste: Regal des Kollegiums')).toBeInTheDocument()
  })
})
