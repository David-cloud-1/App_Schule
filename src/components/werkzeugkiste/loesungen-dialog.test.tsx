import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Loesungsblatt } from '@/lib/werkzeugkiste-loesungen'

const api = vi.hoisted(() => ({ ladeLoesungen: vi.fn() }))
vi.mock('@/lib/werkzeugkiste-api', async (original) => ({
  ...(await original<typeof import('@/lib/werkzeugkiste-api')>()),
  ...api,
}))

import { WerkzeugFehler } from '@/lib/werkzeugkiste-api'
import { LoesungenDialog } from './loesungen-dialog'

const BLATT: Loesungsblatt = {
  html: '<!doctype html><h1>Lösungen: Haftung</h1>',
  titel: 'Haftung',
  dateiname: 'Haftung – Lösungen.html',
  aufgaben: 3,
  hinweise: [],
  unfertig: 0,
}

function zeige(eigenes = true) {
  render(<LoesungenDialog quelle={{ art: 'eigen', id: 'm1' }} titel="Haftung" eigenes={eigenes} schliessen={() => {}} />)
}

beforeEach(() => api.ladeLoesungen.mockReset())

describe('Lösungsfenster (PROJ-136)', () => {
  it('zeigt das Blatt abgeschottet ohne Skript-Recht', async () => {
    api.ladeLoesungen.mockResolvedValue(BLATT)
    zeige()
    expect(screen.getByRole('status')).toHaveTextContent('Lösungen werden zusammengestellt')
    const rahmen = await screen.findByTitle('Lösungsblatt: Haftung')
    expect(rahmen).toHaveAttribute('srcdoc', BLATT.html)
    expect(rahmen.getAttribute('sandbox')).not.toContain('allow-scripts')
    expect(api.ladeLoesungen).toHaveBeenCalledWith({ art: 'eigen', id: 'm1' })
  })

  it('speichert genau das angezeigte Blatt unter dem Lösungs-Namen, ohne zweiten Abruf', async () => {
    api.ladeLoesungen.mockResolvedValue(BLATT)
    const dateien: Blob[] = []
    const namen: string[] = []
    URL.createObjectURL = vi.fn((b) => {
      dateien.push(b as Blob)
      return 'blob:x'
    })
    URL.revokeObjectURL = vi.fn()
    const klick = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      namen.push(this.download)
    })

    zeige()
    fireEvent.click(await screen.findByRole('button', { name: 'Lösungsdatei herunterladen' }))

    expect(namen).toEqual(['Haftung – Lösungen.html'])
    expect(dateien[0].size).toBe(new Blob([BLATT.html]).size)
    expect(api.ladeLoesungen).toHaveBeenCalledTimes(1)
    klick.mockRestore()
  })

  it('druckt den Rahmen, sobald er geladen ist', async () => {
    api.ladeLoesungen.mockResolvedValue(BLATT)
    zeige()
    const rahmen = (await screen.findByTitle('Lösungsblatt: Haftung')) as HTMLIFrameElement
    const print = vi.fn()
    Object.defineProperty(rahmen, 'contentWindow', { value: { print, focus: vi.fn() } })
    fireEvent.load(rahmen)
    fireEvent.click(screen.getByRole('button', { name: 'Lösungen drucken' }))
    expect(print).toHaveBeenCalled()
  })

  it('zeigt Hinweise im Fenster, bei fremdem Material ohne Aufforderung zum Bauen', async () => {
    api.ladeLoesungen.mockResolvedValue({ ...BLATT, hinweise: ['stand_abweichend', 'unfertig'], unfertig: 2 })
    zeige(false)
    expect(await screen.findByText(/Einzelne Lösungen können davon abweichen/)).toBeInTheDocument()
    expect(screen.getByText(/2 unfertige Blöcke fehlen hier/)).toBeInTheDocument()
    expect(screen.queryByText(/Baue die Einheit neu/)).not.toBeInTheDocument()
  })

  it('zeigt Fehler mit dem, was hilft, und lädt auf Wunsch neu', async () => {
    api.ladeLoesungen.mockRejectedValueOnce(new WerkzeugFehler('Keine Inhalte gespeichert.', 409, 'Baue die Einheit neu.'))
    api.ladeLoesungen.mockResolvedValue(BLATT)
    zeige()
    expect(await screen.findByRole('alert')).toHaveTextContent('Keine Inhalte gespeichert.Baue die Einheit neu.')
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    await waitFor(() => expect(screen.getByTitle('Lösungsblatt: Haftung')).toBeInTheDocument())
  })
})
