import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'

const toastFehler = vi.hoisted(() => vi.fn())
vi.mock('sonner', () => ({ toast: { error: toastFehler } }))

import { useHinweis, vergissAusgeblendeteHinweise } from './use-hinweis'
import { KiWegEinblenden } from '@/components/werkzeugkiste/ki-weg-einblenden'
import { FERTIGE_WERKZEUGE, WERKZEUG_GRUPPEN, werkzeugeDerGruppe } from '@/lib/werkzeugkiste'

const KEY = 'werkzeugkiste-ki-weg' as const
const stand = (ausgeblendet: boolean) => new Response(JSON.stringify({ schluessel: KEY, ausgeblendet }))
const abfrage = vi.fn()

beforeEach(() => {
  abfrage.mockReset()
  toastFehler.mockReset()
  vi.stubGlobal('fetch', abfrage)
  vergissAusgeblendeteHinweise()
})
afterEach(() => vi.unstubAllGlobals())

describe('useHinweis (PROJ-142)', () => {
  it('ist null, solange die Abfrage läuft', async () => {
    let antworte: (r: Response) => void = () => {}
    abfrage.mockImplementation(() => new Promise<Response>((r) => (antworte = r)))
    const { result } = renderHook(() => useHinweis(KEY))
    expect(result.current.ausgeblendet).toBeNull()
    await act(async () => antworte(stand(false)))
    expect(result.current.ausgeblendet).toBe(false)
  })

  it('Server-Fehler (500) bei der Abfrage → sichtbar', async () => {
    abfrage.mockResolvedValue(new Response('{}', { status: 500 }))
    const { result } = renderHook(() => useHinweis(KEY))
    await waitFor(() => expect(result.current.ausgeblendet).toBe(false))
  })

  it('Ausblenden wirkt sofort, auch wenn das Speichern scheitert, und ohne Fehler-Toast', async () => {
    abfrage.mockResolvedValueOnce(stand(false)).mockRejectedValueOnce(new Error('offline'))
    const { result } = renderHook(() => useHinweis(KEY))
    await waitFor(() => expect(result.current.ausgeblendet).toBe(false))
    act(() => result.current.blendeAus())
    expect(result.current.ausgeblendet).toBe(true)
    await waitFor(() => expect(abfrage).toHaveBeenCalledTimes(2))
    expect(toastFehler).not.toHaveBeenCalled()
    // Zweite Stelle in derselben Sitzung fragt gar nicht erst nach
    const zweite = renderHook(() => useHinweis(KEY))
    expect(zweite.result.current.ausgeblendet).toBe(true)
    expect(abfrage).toHaveBeenCalledTimes(2)
  })

  it('eine Abfrage, die nach dem Ausblenden ankommt, überschreibt es nicht', async () => {
    let antworte: (r: Response) => void = () => {}
    abfrage.mockImplementationOnce(() => new Promise<Response>((r) => (antworte = r))).mockResolvedValue(stand(true))
    const { result } = renderHook(() => useHinweis(KEY))
    act(() => result.current.blendeAus())
    await act(async () => antworte(stand(false)))
    expect(result.current.ausgeblendet).toBe(true)
  })

  it('Wieder einblenden scheitert → Toast, bleibt ausgeblendet', async () => {
    abfrage.mockResolvedValueOnce(stand(true)).mockResolvedValueOnce(new Response('{}', { status: 500 }))
    const { result } = renderHook(() => useHinweis(KEY))
    await waitFor(() => expect(result.current.ausgeblendet).toBe(true))
    let ok = true
    await act(async () => {
      ok = await result.current.blendeEin()
    })
    expect(ok).toBe(false)
    expect(result.current.ausgeblendet).toBe(true)
    expect(toastFehler).toHaveBeenCalledOnce()
  })
})

describe('KiWegEinblenden im Hilfe-Feld (PROJ-142)', () => {
  it('fehlt, solange die Karte sichtbar ist', async () => {
    abfrage.mockResolvedValue(stand(false))
    const { container } = render(<KiWegEinblenden onEingeblendet={vi.fn()} />)
    await waitFor(() => expect(abfrage).toHaveBeenCalled())
    expect(container).toBeEmptyDOMElement()
  })

  it('holt die Karte zurück und schließt die Hilfe', async () => {
    abfrage.mockResolvedValueOnce(stand(true)).mockResolvedValueOnce(stand(false))
    const fertig = vi.fn()
    render(<KiWegEinblenden onEingeblendet={fertig} />)
    fireEvent.click(await screen.findByRole('button', { name: 'So funktioniert die Werkzeugkiste wieder anzeigen' }))
    await waitFor(() => expect(fertig).toHaveBeenCalledOnce())
    expect(abfrage).toHaveBeenLastCalledWith(
      '/api/admin/hinweise',
      expect.objectContaining({ method: 'PUT', body: JSON.stringify({ schluessel: KEY, ausgeblendet: false }) }),
    )
  })
})

describe('Unfertige Werkzeuge (PROJ-142)', () => {
  it('keine Gruppe bietet ein unfertiges Werkzeug an', () => {
    for (const g of WERKZEUG_GRUPPEN) for (const w of werkzeugeDerGruppe(g.id)) expect(w.aktiv).toBe(true)
    expect(FERTIGE_WERKZEUGE.some((w) => w.id === 'podcast')).toBe(false)
  })
})
