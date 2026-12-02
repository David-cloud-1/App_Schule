import { useState } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'

const api = vi.hoisted(() => ({ ladeAnsehen: vi.fn() }))
vi.mock('@/lib/werkzeugkiste-api', async (original) => ({ ...(await original<typeof import('@/lib/werkzeugkiste-api')>()), ...api }))

import { WerkzeugFehler } from '@/lib/werkzeugkiste-api'
import { AnsehenDialog } from './ansehen-dialog'

const dialog = (interaktiv = true, schliessen = vi.fn()) =>
  render(<AnsehenDialog freigabeId="f1" titel="Incoterms" von="von Frau Muster" interaktiv={interaktiv} schliessen={schliessen} />)

beforeEach(() => api.ladeAnsehen.mockReset())

describe('Ansehen im Regal (PROJ-143)', () => {
  it('zeigt die Seite abgeschottet, ohne eigene Herkunft', async () => {
    api.ladeAnsehen.mockResolvedValue('<p>Hallo</p>')
    const schliessen = vi.fn()
    dialog(true, schliessen)
    const rahmen = await screen.findByTitle('Ansicht: Incoterms')
    expect(rahmen.getAttribute('sandbox')).toContain('allow-scripts')
    expect(rahmen.getAttribute('sandbox')).not.toContain('allow-same-origin')
    expect(screen.getByText('von Frau Muster')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Schließen' }))
    expect(schliessen).toHaveBeenCalled()
  })
  it('Vorschauen laufen ohne Skripte', async () => {
    api.ladeAnsehen.mockResolvedValue('<p>x</p>')
    dialog(false)
    expect((await screen.findByTitle('Ansicht: Incoterms')).getAttribute('sandbox')).toBe('')
  })
  it('„gibt es nicht mehr“ ohne, andere Fehler mit „Erneut versuchen“', async () => {
    api.ladeAnsehen.mockRejectedValueOnce(new WerkzeugFehler('Dieses Material gibt es im Regal nicht mehr.', 404))
    const { unmount } = dialog()
    expect(await screen.findByText('Dieses Material gibt es im Regal nicht mehr.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Erneut versuchen' })).not.toBeInTheDocument()
    unmount()
    api.ladeAnsehen.mockRejectedValueOnce(new WerkzeugFehler('Kaputt.', 500)).mockResolvedValue('<p>ok</p>')
    dialog()
    fireEvent.click(await screen.findByRole('button', { name: 'Erneut versuchen' }))
    expect(await screen.findByTitle('Ansicht: Incoterms')).toBeInTheDocument()
  })

  it('gibt den Fokus beim Schließen an „Ansehen“ zurück', async () => {
    api.ladeAnsehen.mockResolvedValue('<p>x</p>')
    function Karte() {
      const [offen, setOffen] = useState(false)
      return (
        <>
          <button onClick={() => setOffen(true)}>Ansehen</button>
          {offen && <AnsehenDialog freigabeId="f1" titel="T" von="von dir" interaktiv schliessen={() => setOffen(false)} />}
        </>
      )
    }
    render(<Karte />)
    const knopf = screen.getByRole('button', { name: 'Ansehen' })
    knopf.focus()
    fireEvent.click(knopf)
    fireEvent.click(await screen.findByRole('button', { name: 'Schließen' }))
    await waitFor(() => expect(knopf).toHaveFocus())
  })
})
