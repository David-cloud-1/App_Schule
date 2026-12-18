import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { LeaderboardClient } from './leaderboard-client'

vi.mock('@/components/department-provider', () => ({ useDepartment: () => ({ hofShortName: 'Betrieb' }) }))

const ICH = 'u-ich'
const zeile = (rank: number, extra: Record<string, unknown> = {}) => ({
  id: `u-${rank}`,
  display_name: `Azubi ${rank}`,
  total_xp: 1000 - rank,
  level: 3,
  rank,
  is_current_user: false,
  ...extra,
})
const top10 = Array.from({ length: 10 }, (_, i) => zeile(i + 1))
const json = (body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status: 200 }))

let fetchMock: ReturnType<typeof vi.fn>
beforeEach(() => {
  fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('LeaderboardClient – „Mehr zeigen“ (PROJ-162)', () => {
  it('zeigt mich und die Person vor mir nicht doppelt, wenn wir in den nachgeladenen Plätzen stehen', async () => {
    const ich = zeile(15, { id: ICH, display_name: 'Ich', is_current_user: true })
    const vorMir = zeile(14)
    fetchMock.mockImplementation((url: string) =>
      url.includes('offset=')
        ? json({ entries: [...Array.from({ length: 3 }, (_, i) => zeile(11 + i)), vorMir, ich], has_more: false })
        : json({ entries: top10, current_user: ich, ahead: vorMir, has_more: true }),
    )
    render(<LeaderboardClient userId={ICH} />)
    expect(await screen.findByText('Deine Position')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Mehr zeigen' }))
    await waitFor(() => expect(screen.queryByText('Deine Position')).not.toBeInTheDocument())
    expect(screen.getAllByText('Ich')).toHaveLength(1)
    expect(screen.getAllByText('Azubi 14')).toHaveLength(1)
  })

  it('verwirft nachgeladene Plätze, wenn inzwischen der Zeitraum gewechselt wurde', async () => {
    let mehrFreigeben: (r: Response) => void = () => {}
    fetchMock.mockImplementation((url: string) => {
      if (url.includes('offset=')) return new Promise<Response>((r) => (mehrFreigeben = r))
      if (url.includes('period=all')) return json({ entries: [zeile(1, { display_name: 'Gesamt-Erste' })], current_user: null, has_more: false })
      return json({ entries: top10, current_user: null, has_more: true })
    })
    render(<LeaderboardClient userId={ICH} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Mehr zeigen' }))

    // Zeitraum wechseln, während „Mehr zeigen“ noch lädt
    const gesamt = screen.getByRole('tab', { name: 'Gesamt' })
    fireEvent.mouseDown(gesamt)
    fireEvent.click(gesamt)
    expect(await screen.findByText('Gesamt-Erste')).toBeInTheDocument()

    await act(async () => {
      mehrFreigeben(new Response(JSON.stringify({ entries: [zeile(11, { display_name: 'Alte Woche' })], has_more: false })))
    })
    expect(screen.queryByText('Alte Woche')).not.toBeInTheDocument()
  })
})
