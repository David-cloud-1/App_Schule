import { render, renderHook, screen, fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AzubiAnsichtLeiste } from './azubi-ansicht-leiste'
import { RUNDE_FRAGE, useVerlassenFrage } from '@/hooks/use-verlassen-frage'
import { zeigtAzubiLeiste } from '@/lib/azubi-ansicht'

let pfad = '/'
vi.mock('next/navigation', () => ({ usePathname: () => pfad }))

describe('zeigtAzubiLeiste', () => {
  it.each([
    '/', '/subjects', '/subjects/stg', '/betrieb', '/shop', '/leaderboard', '/profile', '/quiz', '/blitzrunde',
    '/exam', '/exam/abc', '/exam/abc/results', '/exam-history', '/leistungsnachweise', '/pruefung', '/pruefung/AB12',
  ])('erscheint auf %s', (p) => expect(zeigtAzubiLeiste(p)).toBe(true))

  it.each([
    '/admin', '/admin/quiz', '/s/abc', '/login', '/register', '/forgot-password', '/reset-password',
    '/passwort-festlegen', '/name-festlegen', '/start', '/examen',
  ])('fehlt auf %s', (p) => expect(zeigtAzubiLeiste(p)).toBe(false))
})

describe('AzubiAnsichtLeiste', () => {
  beforeEach(() => {
    pfad = '/'
  })

  it('führt ohne laufende Runde direkt in den Lehrkräfte-Bereich', () => {
    render(<AzubiAnsichtLeiste />)
    expect(screen.getByRole('link', { name: 'Zurück' })).toHaveAttribute('href', '/admin')
  })

  it('fragt während einer Runde nach und nimmt die Frage danach zurück', () => {
    render(<AzubiAnsichtLeiste />)
    const runde = renderHook(() => useVerlassenFrage(RUNDE_FRAGE))
    expect(screen.queryByRole('link', { name: 'Zurück' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Zurück' }))
    expect(screen.getByText(RUNDE_FRAGE.titel)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Trotzdem zurück' })).toHaveAttribute('href', '/admin')
    fireEvent.click(screen.getByRole('button', { name: 'Hierbleiben' }))
    runde.unmount()
    expect(screen.getByRole('link', { name: 'Zurück' })).toBeInTheDocument()
  })

  it('zeigt im Lehrkräfte-Bereich nichts', () => {
    pfad = '/admin'
    const { container } = render(<AzubiAnsichtLeiste />)
    expect(container).toBeEmptyDOMElement()
  })
})
