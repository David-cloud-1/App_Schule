import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import AdminCommandPalette from './admin-command-palette'
import { AdminRoleProvider, type AdminRoleContextValue } from './admin-role-provider'
import { WorkspaceProvider, useWorkspace } from './workspace-provider'
import { takeHandOver } from '@/hooks/use-list-filters'
import type { SuchAntwort } from '@/lib/schnellsuche'
import type { TeacherRole } from '@/lib/roles'
import { useEffect } from 'react'

const push = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ push, refresh: vi.fn() }), useSearchParams: () => null }))

const fetchMock = vi.fn()

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
  push.mockReset()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

function Offen() {
  const { setCommandOpen } = useWorkspace()
  useEffect(() => setCommandOpen(true), [setCommandOpen])
  return <AdminCommandPalette />
}

function setup(role: TeacherRole = 'department_admin', scope?: AdminRoleContextValue['scope']) {
  render(
    <AdminRoleProvider value={{ role, isSuperAdmin: role === 'admin', scope }}>
      <WorkspaceProvider initialTheme="light">
        <Offen />
      </WorkspaceProvider>
    </AdminRoleProvider>,
  )
  return screen.getByRole('combobox')
}

const antworte = (antwort: Partial<SuchAntwort>) =>
  fetchMock.mockImplementation(async () => ({
    ok: true,
    status: 200,
    redirected: false,
    json: async () => ({ gruppen: [], ausgefallen: [], ...antwort }),
  }))

const tippe = (input: HTMLElement, value: string) => fireEvent.change(input, { target: { value } })

const frage = { id: 'f1', titel: 'Was steht im Frachtbrief?', herkunft: 'LOP › Luftfracht', ziel: '/admin/inhalte?frage=f1' }

describe('Schnellsuche mit Inhalten (PROJ-141)', () => {
  it.each([
    ['krank', '/admin/kalender'],
    ['Vertretung', '/admin/kalender'],
    ['Noten', '/admin/leistungsnachweise'],
    ['Klassenarbeit', '/admin/leistungsnachweise'],
    ['Kahoot', '/admin/werkzeugkiste'],
    ['Passwort', '/admin/users'],
    ['Dienstreise', '/admin/checklisten'],
    ['Gesetz', '/admin/schulrecht'],
  ])('führt „%s“ zuerst auf die richtige Seite', (wort, ziel) => {
    antworte({})
    const input = setup()
    tippe(input, wort)
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(push).toHaveBeenCalledWith(ziel)
  })

  it('zeigt Treffer, schickt den Text nur im Körper und öffnet das Ziel', async () => {
    antworte({ gruppen: [{ id: 'fragen', treffer: [frage], gesamt: 1 }] })
    tippe(setup(), 'Frachtbrief')
    fireEvent.click(await screen.findByRole('option', { name: /Frachtbrief/ }))
    expect(fetchMock).toHaveBeenCalledWith('/api/admin/schnellsuche', expect.objectContaining({ method: 'POST' }))
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ q: 'Frachtbrief' })
    expect(push).toHaveBeenCalledWith('/admin/inhalte?frage=f1')
  })

  it('sucht unter 2 Zeichen keine Inhalte', async () => {
    tippe(setup(), 'a')
    await new Promise((r) => setTimeout(r, 400))
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('übergibt bei „Alle n anzeigen“ den Suchtext ohne Adresse', async () => {
    antworte({ gruppen: [{ id: 'fragen', treffer: [frage], gesamt: 12 }] })
    tippe(setup(), 'Frachtbrief')
    fireEvent.click(await screen.findByRole('option', { name: /Alle 12 anzeigen/ }))
    expect(push).toHaveBeenCalledWith('/admin/inhalte')
    window.history.replaceState(null, '', '/admin/inhalte')
    expect(takeHandOver()).toBe('Frachtbrief')
    expect(takeHandOver()).toBeNull()
  })

  it('meldet erst nach der Antwort „Nichts gefunden“', async () => {
    antworte({})
    tippe(setup(), 'qqqq')
    expect(screen.getByText('Sucht …')).toBeInTheDocument()
    expect(screen.queryByText(/Nichts gefunden/)).not.toBeInTheDocument()
    expect(await screen.findByText('Nichts gefunden für „qqqq“')).toBeInTheDocument()
  })

  it('bietet bei mehreren Wörtern die Schulrecht-Suche an und meldet Teilausfälle', async () => {
    antworte({ ausgefallen: ['regal'] })
    tippe(setup(), 'Handy im Unterricht')
    expect(await screen.findByRole('option', { name: /Im Schulrecht nach „Handy im Unterricht“ suchen/ })).toBeInTheDocument()
    expect(screen.getByText('Nicht alles konnte durchsucht werden')).toBeInTheDocument()
  })

  it('zeigt den Bereichs-Hinweis nur mit Umschalter und sucht nach Klick dort', async () => {
    antworte({ andereBereiche: [{ id: 'tour', name: 'Tourismus', anzahl: 3 }] })
    const scope = {
      current: 'sped',
      departments: [
        { id: 'sped', name: 'Spedition', code: 'SPED' },
        { id: 'tour', name: 'Tourismus', code: 'TOUR' },
      ],
    }
    tippe(setup('admin', scope), 'Reise')
    fireEvent.click(await screen.findByRole('option', { name: '3 Treffer in Tourismus anzeigen' }))
    await vi.waitFor(() => expect(JSON.parse(fetchMock.mock.calls.at(-1)![1].body)).toEqual({ q: 'Reise', bereich: 'tour' }))
  })

  it('sagt bei abgelaufener Sitzung, dass man sich neu anmelden muss', async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 401, redirected: false })
    tippe(setup(), 'Fracht')
    expect(await screen.findByRole('alert')).toHaveTextContent('Bitte neu anmelden')
  })
})
