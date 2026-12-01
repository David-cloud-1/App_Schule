import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { AdminFilterBar } from './admin-filter-bar'
import { openAt, written } from './liste-test-utils'
import { mockViewport, resizeViewport } from '@/components/admin/workspace-test-utils'
import { useListFilters } from '@/hooks/use-list-filters'
import type { ListFilterDef } from '@/lib/list-filters'

vi.mock('next/navigation', async () => (await import('./liste-test-utils')).navigationMock)

const opt = (...labels: string[]) => [{ value: 'alle', label: 'Alle' }, ...labels.map((l) => ({ value: l, label: l }))]
const defs: ListFilterDef[] = [
  { key: 'status', param: 'status', label: 'Status', neutral: 'alle', options: opt('a', 'b', 'c', 'd') },
  { key: 'jahr', param: 'sj', label: 'Schuljahr', neutral: 'alle', initial: '26', options: opt('26', '25'), mark: (v) => `Jahr ${v}` },
  { key: 'mine', param: 'meine', label: 'Erstellt von', neutral: 'alle', options: opt('Nur meine'), mark: () => 'Nur meine' },
]

function Seite({ d = defs, count }: { d?: ListFilterDef[]; count?: number }) {
  const filters = useListFilters(d)
  return (
    <>
      <AdminFilterBar defs={d} filters={filters} search={{ placeholder: 'Titel', label: 'Titel suchen' }} resultCount={count} />
      <p data-testid="werte">{JSON.stringify(filters.values)}</p>
    </>
  )
}
const suche = () => screen.getByLabelText('Titel suchen') as HTMLInputElement
const marken = () => screen.queryAllByRole('button', { name: /^Filter aufheben/ }).map((b) => b.getAttribute('aria-label')!.replace('Filter aufheben: ', ''))
const state = () => window.history.state as Record<string, unknown>

describe('AdminFilterBar', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    mockViewport(1440)
    openAt('/liste')
  })
  afterEach(() => vi.useRealTimers())

  it('Laptop: Hauptfilter sichtbar, der Rest im Fenster; die Vorgabe zählt nicht, ist aber als Marke zu sehen', () => {
    render(<Seite />)
    expect(screen.getByLabelText('Status')).toBeInTheDocument()
    expect(screen.queryByText('Erstellt von')).not.toBeInTheDocument()
    expect(marken()).toEqual(['Jahr 26'])
    expect(screen.queryByRole('button', { name: 'Zurücksetzen' })).not.toBeInTheDocument()
    const knopf = screen.getByRole('button', { name: 'Filter' })
    fireEvent.click(knopf)
    const fenster = screen.getByRole('dialog', { name: 'Filter' })
    fireEvent.click(within(fenster).getByRole('radio', { name: 'Nur meine' }))
    expect(screen.getByText('Filter (1)')).toBeInTheDocument()
    expect(window.location.search).toBe('?meine=Nur+meine')
    expect(marken()).toEqual(['Jahr 26', 'Nur meine'])
  })

  it('Fenster schließt mit Esc und gibt den Fokus zurück', async () => {
    render(<Seite />)
    const knopf = screen.getByRole('button', { name: 'Filter' })
    knopf.focus()
    fireEvent.click(knopf)
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
    await act(async () => { vi.advanceTimersByTime(50) })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(document.activeElement).toBe(knopf)
  })

  it('bei genau zwei Filtern gibt es am Laptop keinen Knopf, am Handy schon', () => {
    render(<Seite d={[defs[0], defs[2]]} />)
    expect(screen.queryByRole('button', { name: 'Filter' })).not.toBeInTheDocument()
    resizeViewport(375)
    expect(screen.getByRole('button', { name: 'Filter' })).toBeInTheDocument()
  })

  it('Handy: Schublade mit Trefferzahl; „n anzeigen“ schließt', async () => {
    mockViewport(375)
    render(<Seite count={7} />)
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    const schublade = screen.getByRole('dialog', { name: 'Filter' })
    expect(within(schublade).getByRole('button', { name: 'Zurücksetzen' })).toBeDisabled()
    fireEvent.click(within(schublade).getByRole('radio', { name: 'Nur meine' }))
    expect(within(schublade).getByRole('button', { name: 'Zurücksetzen' })).toBeEnabled()
    fireEvent.click(within(schublade).getByRole('button', { name: '7 anzeigen' }))
    await act(async () => { vi.advanceTimersByTime(600) })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each(['Filter aufheben: Status: a', 'Zurücksetzen'])(
    'verschwindet mit „%s“ die Marken-Zeile, geht der Fokus zum Hauptfilter (QA BUG-139-7)',
    async (name) => {
      openAt('/liste?status=a')
      render(<Seite d={[defs[0]]} />)
      fireEvent.click(screen.getByRole('button', { name }))
      await act(async () => { vi.advanceTimersByTime(50) })
      expect(screen.queryByRole('group', { name: 'Aktive Filter' })).not.toBeInTheDocument()
      expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Status' }))
    },
  )

  it('× hebt einen Filter auf und hält den Fokus in der Zeile; „Zurücksetzen“ stellt die Vorgabe her', () => {
    openAt('/liste?status=a&meine=Nur+meine&reiter=x')
    render(<Seite />)
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Status: a' }))
    expect(window.location.search).toBe('?reiter=x&meine=Nur+meine')
    expect(document.activeElement).toBe(screen.getByRole('group', { name: 'Aktive Filter' }))
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Jahr 26' }))
    expect(marken()).toEqual(['Jahr alle', 'Nur meine'])
    fireEvent.click(screen.getByRole('button', { name: 'Zurücksetzen' }))
    expect(window.location.search).toBe('?reiter=x')
    expect(marken()).toEqual(['Jahr 26'])
  })

  it('zeigt einen Wert, den es nicht mehr gibt, als aufhebbare Marke', () => {
    openAt('/liste?status=weg')
    render(<Seite />)
    expect(marken()).toContain('Status: nicht mehr vorhanden')
  })

  it('legt keinen Eintrag im Verlauf an', () => {
    const vorher = window.history.length
    render(<Seite />)
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Jahr 26' }))
    fireEvent.change(suche(), { target: { value: 'x' } })
    act(() => { vi.advanceTimersByTime(400) })
    expect(window.history.length).toBe(vorher)
  })

  it('merkt den Suchtext nur im Verlaufseintrag, nie in der Adresse', () => {
    render(<Seite />)
    fireEvent.change(suche(), { target: { value: 'Frau Muster' } })
    act(() => { vi.advanceTimersByTime(400) })
    expect(state().wsSuche).toBe('Frau Muster')
    // Eine Filteränderung danach behält ihn
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Jahr 26' }))
    expect(state().wsSuche).toBe('Frau Muster')
    expect(suche()).toHaveValue('Frau Muster')
    expect(written.join('')).not.toContain('Muster')
    expect(window.location.href).not.toContain('Muster')
  })

  it('eine Filteränderung während des Tippens verliert den Text nicht', () => {
    render(<Seite />)
    fireEvent.change(suche(), { target: { value: 'Luft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Jahr 26' }))
    expect(suche()).toHaveValue('Luft')
    expect(state().wsSuche).toBe('Luft')
  })

  it('stellt den Suchtext beim Zurückkommen her und beginnt über das Menü ohne', () => {
    openAt('/liste?status=a', { wsSuche: 'Luft' })
    render(<Seite />)
    expect(suche()).toHaveValue('Luft')
    act(() => openAt('/liste'))
    expect(suche()).toHaveValue('')
  })

  it('übernimmt alte Links mit ?q= und räumt die Adresse auf', () => {
    openAt('/liste?q=Zoll&status=a')
    render(<Seite />)
    expect(suche()).toHaveValue('Zoll')
    expect(window.location.search).toBe('?status=a')
    expect(state().wsSuche).toBe('Zoll')
  })

  it('„Zurücksetzen“ leert auch die Suche', () => {
    render(<Seite />)
    fireEvent.change(suche(), { target: { value: 'Luft' } })
    fireEvent.click(screen.getByRole('button', { name: 'Zurücksetzen' }))
    expect(suche()).toHaveValue('')
    expect(state().wsSuche).toBeUndefined()
  })

  it('eine Liste ohne Suchfeld lässt einen gemerkten Suchtext stehen', () => {
    function Ohne() {
      const filters = useListFilters(defs, { search: false })
      return <AdminFilterBar defs={defs} filters={filters} />
    }
    openAt('/liste?status=a', { wsSuche: 'Luft' })
    render(<Ohne />)
    fireEvent.click(screen.getByRole('button', { name: 'Zurücksetzen' }))
    expect(window.location.search).toBe('')
    expect(state().wsSuche).toBe('Luft')
  })
})
