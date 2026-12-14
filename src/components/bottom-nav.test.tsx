import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { BottomNav } from './bottom-nav'

let mockPath = '/'
vi.mock('next/navigation', () => ({ usePathname: () => mockPath }))

// PROJ-159: Zahl der offenen Duelle an „Heute“
const loadOpenDuelCount = vi.fn()
vi.mock('@/lib/duell-api', () => ({ loadOpenDuelCount: (...a: unknown[]) => loadOpenDuelCount(...a) }))

beforeEach(() => {
  loadOpenDuelCount.mockReset()
  loadOpenDuelCount.mockResolvedValue({ ok: true, data: { count: 0 } })
})

describe('BottomNav (PROJ-41)', () => {
  it('zeigt fünf Einträge und markiert den aktiven', () => {
    mockPath = '/'
    render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    expect(nav.querySelectorAll('a')).toHaveLength(5)
    expect(screen.getByRole('link', { name: 'Heute' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'Lernen' })).not.toHaveAttribute('aria-current')
  })

  it('der Shop gehört zum Betrieb-Tab', () => {
    mockPath = '/shop'
    render(<BottomNav hatBetrieb betriebLabel="Resort" />)
    const betrieb = screen.getByRole('link', { name: 'Resort' })
    expect(betrieb).toHaveAttribute('href', '/betrieb')
    expect(betrieb).toHaveAttribute('aria-current', 'page')
  })

  it('ohne Betrieb führt der Eintrag zum Shop', () => {
    mockPath = '/'
    render(<BottomNav hatBetrieb={false} betriebLabel="Shop" />)
    expect(screen.getByRole('link', { name: 'Shop' })).toHaveAttribute('href', '/shop')
  })

  it('erscheint nicht im laufenden Quiz', () => {
    mockPath = '/quiz'
    render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  describe('offene Duelle (PROJ-159)', () => {
    it('ohne offene Duelle keine Zahl und der Name bleibt „Heute“', async () => {
      mockPath = '/'
      render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      await waitFor(() => expect(loadOpenDuelCount).toHaveBeenCalled())
      expect(screen.queryByTestId('nav-duell-zahl')).not.toBeInTheDocument()
      expect(screen.getByRole('link', { name: 'Heute' })).toBeInTheDocument()
    })

    it('zeigt die Zahl an „Heute“ mit Vorlesetext', async () => {
      loadOpenDuelCount.mockResolvedValue({ ok: true, data: { count: 3 } })
      mockPath = '/'
      render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      expect(await screen.findByTestId('nav-duell-zahl')).toHaveTextContent('3')
      expect(screen.getByRole('link', { name: 'Heute, 3 offene Duelle' })).toBeInTheDocument()
    })

    it('ein offenes Duell steht in der Einzahl', async () => {
      loadOpenDuelCount.mockResolvedValue({ ok: true, data: { count: 1 } })
      mockPath = '/'
      render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      expect(await screen.findByRole('link', { name: 'Heute, 1 offenes Duell' })).toBeInTheDocument()
    })

    it('ab 10 steht „9+“', async () => {
      loadOpenDuelCount.mockResolvedValue({ ok: true, data: { count: 12 } })
      mockPath = '/'
      render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      expect(await screen.findByTestId('nav-duell-zahl')).toHaveTextContent('9+')
    })

    it('bei einem Fehler gibt es keine Zahl', async () => {
      loadOpenDuelCount.mockResolvedValue({ ok: false, status: 500, message: 'x' })
      mockPath = '/'
      render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      await waitFor(() => expect(loadOpenDuelCount).toHaveBeenCalled())
      expect(screen.queryByTestId('nav-duell-zahl')).not.toBeInTheDocument()
    })

    it('ohne Leiste (Quiz) wird nichts abgefragt', () => {
      mockPath = '/quiz'
      render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      expect(loadOpenDuelCount).not.toHaveBeenCalled()
    })

    it('die laufende Duell-Runde hat keine Leiste, die Übersicht schon', () => {
      mockPath = '/duell/3f0c2c1e-0b8a-4a53-9a4e-2f4f3f1f0a11'
      const { unmount } = render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
      unmount()
      mockPath = '/duell'
      render(<BottomNav hatBetrieb betriebLabel="Betrieb" />)
      expect(screen.getByRole('link', { name: 'Heute' })).toHaveAttribute('aria-current', 'page')
    })
  })
})
