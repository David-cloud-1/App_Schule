import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { AssessmentResultsList, type AssessmentParticipant } from './assessment-results-list'
import { mockViewport, resizeViewport } from '@/components/admin/workspace-test-utils'

vi.mock('@/components/admin/focus-detail', async (original) => ({
  ...(await original<typeof import('./focus-detail')>()),
  FocusDetailPanel: ({ sessionId }: { sessionId: string }) => <p>Fokus-Protokoll {sessionId}</p>,
}))

const focus = { countedSwitches: 2, countedSeconds: 20, shortCount: 0, conspicuous: true, away: false, autoSubmitted: false, trackingUnavailable: false }
const people: AssessmentParticipant[] = [
  { sessionId: 's1', name: 'Anna', points: 12, totalPoints: 20, percent: 60, grade: 3, durationMinutes: 31, submittedAt: '2026-11-27T10:00:00Z', excluded: false, status: 'completed', group: 'A', focus },
  { sessionId: 's2', name: 'Ben', points: 0, totalPoints: 20, percent: 0, grade: null, durationMinutes: null, submittedAt: null, excluded: true, status: 'in_progress', group: 'B', focus: null },
]
const onToggleExcluded = vi.fn()

function Liste({ showFocus = true, participants = people }: { showFocus?: boolean; participants?: AssessmentParticipant[] }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set())
  return (
    <AssessmentResultsList
      assessmentId="a1"
      participants={participants}
      groupsEnabled
      showFocus={showFocus}
      openRows={open}
      onToggleRow={(id) =>
        setOpen((current) => {
          const next = new Set(current)
          if (!next.delete(id)) next.add(id)
          return next
        })
      }
      onChangeGroup={vi.fn()}
      onToggleExcluded={onToggleExcluded}
    />
  )
}
const zeile = (name: string) => screen.getByText(name).closest('tr')!
const spalten = () => screen.getAllByRole('columnheader').map((h) => h.textContent)
const details = (name: string) => screen.getByRole('button', { name: `Details zu ${name}` })

describe('Ergebnisse eines Nachweises (PROJ-139, E4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockViewport(1440)
  })

  it('hat fünf Spalten, ohne Fokus vier', () => {
    const { unmount } = render(<Liste />)
    expect(spalten()).toEqual(['Name', 'Punkte', 'Note', 'Abgegeben', 'Fokus', 'Aktionen'])
    expect(zeile('Anna')).toHaveTextContent('12/20 · 60 %')
    expect(zeile('Ben')).toHaveTextContent('Schreibt noch')
    unmount()
    render(<Liste showFocus={false} />)
    expect(spalten()).toEqual(['Name', 'Punkte', 'Note', 'Abgegeben', 'Aktionen'])
  })

  it('Gruppe, Dauer und Fokus-Einzelheiten klappen je Person auf', () => {
    render(<Liste />)
    expect(screen.queryByText('Dauer')).not.toBeInTheDocument()
    expect(details('Anna')).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(details('Anna'))
    expect(details('Anna')).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('31 Min.')).toBeInTheDocument()
    expect(screen.getByText('Fokus-Protokoll s1')).toBeInTheDocument()
    // Abgegeben: Gruppe steht fest
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    fireEvent.click(details('Ben'))
    expect(screen.getByRole('combobox', { name: 'Gruppe von Ben' })).toBeInTheDocument()
    expect(screen.queryByText('Fokus-Protokoll s2')).not.toBeInTheDocument()
    expect(screen.getByText('31 Min.')).toBeInTheDocument()
  })

  it('Nachladen und Schmalerziehen klappen nichts zu', () => {
    const { rerender } = render(<Liste />)
    fireEvent.click(details('Anna'))
    rerender(<Liste participants={people.map((p) => ({ ...p }))} />)
    expect(screen.getByText('31 Min.')).toBeInTheDocument()
    resizeViewport(375)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText('31 Min.')).toBeInTheDocument()
  })

  it('am Handy: Karten mit Zählt, Details und Drucken; wer nicht zählt, ist ebenso schaltbar', () => {
    mockViewport(375)
    render(<Liste />)
    const anna = screen.getByRole('listitem', { name: 'Anna' })
    for (const text of ['12/20 · 60 %', 'Note', 'Abgegeben', 'Auffällig']) expect(anna).toHaveTextContent(text)
    expect(within(anna).getByRole('link', { name: 'Einzelauswertung von Anna drucken' })).toBeInTheDocument()
    const ben = screen.getByRole('listitem', { name: 'Ben' })
    expect(within(ben).queryByRole('link')).not.toBeInTheDocument()
    fireEvent.click(within(ben).getByRole('checkbox', { name: 'Ben zählt in der Wertung' }))
    expect(onToggleExcluded).toHaveBeenCalledWith('s2', false)
  })

  it('ohne Teilnehmer steht nur der Leerzustand da', () => {
    render(<Liste participants={[]} />)
    expect(screen.getByText('Noch niemand beigetreten.')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
