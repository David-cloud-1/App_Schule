import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ContentChangesPanel } from './content-changes-panel'
import { openAt } from './liste/liste-test-utils'
import { mockViewport } from './workspace-test-utils'

vi.mock('next/navigation', async () => (await import('./liste/liste-test-utils')).navigationMock)
vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn() } }))

let urls: string[] = []

beforeEach(() => {
  openAt('/admin/audit-log')
  mockViewport(1440)
  urls = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      urls.push(url)
      if (url.startsWith('/api/admin/content-history/people'))
        return { ok: true, json: async () => ({ people: [{ personId: 'p1', name: 'Frau Meier', created: 1, updated: 2, deleted: 0, restored: 0 }] }) }
      if (url.startsWith('/api/admin/subjects')) return { ok: true, json: async () => ({ subjects: [{ id: 's1', code: 'KSK', name: 'Steuerung' }] }) }
      return { ok: true, json: async () => ({ entries: [], totalPages: 0 }) }
    }),
  )
})

const lastChanges = () => [...urls].reverse().find((u) => u.startsWith('/api/admin/content-history/changes')) ?? ''

describe('Änderungen an Inhalten (PROJ-70, PROJ-139)', () => {
  it('zeigt je Person eine Zeile mit fünf Spalten und nur den Zeitraum als Filter', async () => {
    render(<ContentChangesPanel />)
    await screen.findByText('Frau Meier')
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Person', 'Angelegt', 'Geändert', 'Gelöscht', 'Wiederhergestellt', 'Aktionen',
    ])
    expect(screen.getByRole('combobox', { name: 'Zeitraum' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Filter/ })).not.toBeInTheDocument()
  })

  it('bietet bei geöffneter Person die übrigen Filter an und meldet eine leere Auswahl', async () => {
    openAt('/admin/audit-log?inhalt=topic&art=deleted')
    render(<ContentChangesPanel />)
    fireEvent.click(await screen.findByRole('button', { name: 'Änderungen ansehen' }))
    await screen.findByText('Keine Einträge zu diesen Filtern')
    expect(lastChanges()).toContain('type=topic')
    expect(lastChanges()).toContain('change_type=deleted')
    expect(screen.getByRole('button', { name: 'Filter (2)' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Filter zurücksetzen' }))
    await waitFor(() => expect(window.location.search).toBe(''))
    await screen.findByText('In diesem Zeitraum gibt es keine Änderungen.')
    expect(screen.getByText('Änderungen von Frau Meier')).toBeInTheDocument()
  })

  it('schließt die Person, wenn der Zeitraum wechselt', async () => {
    openAt('/admin/audit-log?tage=7')
    render(<ContentChangesPanel />)
    fireEvent.click(await screen.findByRole('button', { name: 'Änderungen ansehen' }))
    expect(screen.getByText('Änderungen von Frau Meier')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Filter aufheben: Zeitraum/ }))
    await waitFor(() => expect(screen.queryByText('Änderungen von Frau Meier')).not.toBeInTheDocument())
  })
})
