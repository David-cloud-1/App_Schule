import { beforeEach, describe, expect, it } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { AdminList, type AdminListColumn } from './admin-list'
import { mockViewport, resizeViewport } from '@/components/admin/workspace-test-utils'

type Zeile = { id: string; titel: string; code: string | null }
const rows: Zeile[] = [{ id: '1', titel: 'Erste', code: 'AB' }, { id: '2', titel: 'Zweite', code: null }]
const columns: AdminListColumn<Zeile>[] = [
  { key: 't', label: 'Titel', role: 'title', cell: (z) => z.titel },
  { key: 's', label: 'Status', role: 'status', cell: () => 'Offen' },
  { key: 'c', label: 'Code', role: 'detail', cell: (z) => z.code },
]
const basis = { label: 'Zeilen', columns, rows, rowKey: (z: Zeile) => z.id }

describe('AdminList', () => {
  beforeEach(() => mockViewport(1440))

  it('zeigt am Laptop eine Tabelle und keine Karten', () => {
    render(<AdminList {...basis} actions={(z) => <button>Bearbeiten {z.titel}</button>} />)
    expect(screen.getByRole('table', { name: 'Zeilen' })).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Titel', 'Status', 'Code', 'Aktionen'])
  })

  it('lässt die Aktionsspalte weg, wenn es keine Aktionen gibt', () => {
    const { container } = render(<AdminList {...basis} />)
    expect(screen.queryByText('Aktionen')).not.toBeInTheDocument()
    expect(container.querySelector('.ws-table-actions')).toBeNull()
  })

  it('zeigt am Handy Karten mit beschrifteten Angaben und Aktionen; leere Angaben fehlen', () => {
    mockViewport(375)
    render(<AdminList {...basis} rowLabel={(z) => z.titel} actions={(z) => <button>Bearbeiten {z.titel}</button>} />)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    const erste = screen.getByRole('listitem', { name: 'Erste' })
    expect(within(erste).getByText('Code')).toBeInTheDocument()
    expect(within(erste).getByText('AB')).toBeInTheDocument()
    expect(within(erste).getByRole('button', { name: 'Bearbeiten Erste' })).toBeInTheDocument()
    expect(within(screen.getByRole('listitem', { name: 'Zweite' })).queryByText('Code')).not.toBeInTheDocument()
  })

  it('behält Auswahl und Aufgeklapptes beim Wechsel der Form', () => {
    function Seite() {
      const [an, setAn] = useState(false)
      return (
        <AdminList
          {...basis}
          rows={rows.slice(0, 1)}
          leading={{ head: null, cell: () => <input type="checkbox" aria-label="wählen" checked={an} onChange={(e) => setAn(e.target.checked)} /> }}
          isSelected={() => an}
          expanded={() => (an ? <p>Einzelheiten</p> : null)}
        />
      )
    }
    const { container } = render(<Seite />)
    expect(screen.queryByText('Einzelheiten')).not.toBeInTheDocument()
    fireEvent.click(screen.getByLabelText('wählen'))
    expect(screen.getByText('Einzelheiten')).toBeInTheDocument()
    resizeViewport(800)
    expect(screen.getByLabelText('wählen')).toBeChecked()
    expect(screen.getByText('Einzelheiten')).toBeInTheDocument()
    expect(container.querySelector('li[data-state=selected]')).not.toBeNull()
  })

  it('druckt auch auf schmalen Geräten die Tabelle', () => {
    mockViewport(375)
    render(<AdminList {...basis} />)
    act(() => { window.dispatchEvent(new Event('beforeprint')) })
    expect(screen.getByRole('table')).toBeInTheDocument()
    act(() => { window.dispatchEvent(new Event('afterprint')) })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('zeigt beim Laden Platzhalter', () => {
    render(<AdminList {...basis} rows={[]} loading />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
  })
})

