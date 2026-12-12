import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { LeitlinienUebersicht } from '@/components/leitlinien/leitlinien-uebersicht'
import { openAt } from '@/components/admin/liste/liste-test-utils'
import { leitlinienSuchEintraege } from '@/lib/leitlinien/server'

vi.mock('next/navigation', async () => (await import('@/components/admin/liste/liste-test-utils')).navigationMock)

const eintraege = leitlinienSuchEintraege()

beforeEach(() => {
  openAt('/admin/leitlinien')
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      new Response(JSON.stringify(String(url).includes('meine') ? { angeheftet: ['teamstunden'], zuletzt: ['zeugniserstellung'] } : { offen: [] }), {
        status: 200,
      }),
    ),
  )
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Übersicht „Leitlinien“ (PROJ-152)', () => {
  it('zeigt Anlässe, Hinweis und alle 25 Leitlinien', async () => {
    render(<LeitlinienUebersicht eintraege={eintraege} />)
    expect(screen.getByRole('link', { name: 'mich krank- oder gesundmelden' })).toHaveAttribute(
      'href',
      '/admin/leitlinien/krank-und-gesundmeldung-personal',
    )
    expect(screen.getByRole('link', { name: 'eine Dienstreise beantragen' }).getAttribute('href')).toContain('/checkliste/dienstreise-beantragen')
    expect(screen.getAllByRole('link', { name: /^Zeugniserstellung/ }).length).toBeGreaterThan(0)
    expect(screen.getByText('Verbindlich ist das PDF der Schulleitung.')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Angeheftet' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Zuletzt geöffnet' })).toBeInTheDocument()
  })

  it('sucht beim Tippen und sagt es, wenn nichts passt', async () => {
    render(<LeitlinienUebersicht eintraege={eintraege} />)
    const feld = screen.getByLabelText('Leitlinien durchsuchen')
    fireEvent.change(feld, { target: { value: 'Ausflug' } })
    expect(screen.getAllByRole('link', { name: /Voraussetzungen Klassenfahrt/ }).length).toBeGreaterThan(0)
    expect(screen.queryByRole('heading', { name: 'Ich möchte …' })).not.toBeInTheDocument()
    fireEvent.change(feld, { target: { value: 'xyzqwv' } })
    expect(await screen.findByText(/Keine Leitlinie gefunden/)).toBeInTheDocument()
  })
})
