import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { AdminNav } from './admin-nav'
import { AdminSegmented } from './admin-segmented'
import { AdminTabs, AdminTabsList, AdminTabsTrigger } from './admin-tabs'
import * as optik from './auswahl-optik'
import { mockViewport, renderInWorkspace } from './workspace-test-utils'

vi.mock('next/navigation', () => ({ usePathname: () => '/admin/leistungsnachweise' }))

/** Klassen ohne Fokus-Ring: dort bleibt Grün erlaubt */
const ohneFokus = (el: Element) =>
  (el.getAttribute('class') ?? '')
    .split(/\s+/)
    .filter((k) => !k.startsWith('focus-visible:'))
    .join(' ')

const stub = (forum: unknown, tasks: unknown) =>
  vi.stubGlobal(
    'fetch',
    vi.fn().mockImplementation((url: string) =>
      Promise.resolve({ ok: true, json: () => Promise.resolve(url.includes('nav-counts') ? forum : tasks) }),
    ),
  )

beforeEach(() => mockViewport(1280))
afterEach(() => vi.unstubAllGlobals())

describe('Auswahl-Optik (PROJ-135): gewählt und aktiv sind neutral', () => {
  it('keine der gemeinsamen Klassen ist grün', () => {
    for (const wert of Object.values(optik)) {
      const text = typeof wert === 'function' ? `${wert(true)} ${wert(false)}` : wert
      expect(text).not.toContain('green')
    }
  })

  it('Segment: gewählt trägt Rand, Fläche und Schriftstärke, Fokus bleibt ein eigener Ring', () => {
    renderInWorkspace(
      <AdminSegmented
        ariaLabel="Status"
        value="a"
        onChange={() => {}}
        options={[
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ]}
      />,
    )
    const gewaehlt = screen.getByRole('radio', { name: 'A' })
    expect(ohneFokus(gewaehlt)).not.toContain('green')
    expect(gewaehlt.className).toContain('data-[state=on]:border-ws-muted')
    expect(gewaehlt.className).toContain('data-[state=on]:font-semibold')
    expect(gewaehlt.className).toContain('focus-visible:ring-ws-green')
    // Ein Ring am gewählten Zustand würde den Fokus-Ring überschreiben
    expect(gewaehlt.className).not.toMatch(/data-\[state=on\]:ring/)
  })

  it('Reiter: aktiv ist neutral unterstrichen', () => {
    renderInWorkspace(
      <AdminTabs defaultValue="a">
        <AdminTabsList>
          <AdminTabsTrigger value="a">A</AdminTabsTrigger>
        </AdminTabsList>
      </AdminTabs>,
    )
    const tab = screen.getByRole('tab')
    expect(ohneFokus(tab)).not.toContain('green')
    expect(tab.className).toContain('data-[state=active]:border-ws-text')
  })

  it('Menü: aktiver Punkt neutral mit Strich, nicht aktive normal stark', () => {
    renderInWorkspace(<AdminNav />)
    const aktiv = screen.getByRole('link', { name: /Leistungsnachweise/ })
    expect(aktiv).toHaveAttribute('data-active', 'true')
    for (const link of screen.getAllByRole('link')) expect(ohneFokus(link)).not.toContain('green')
    expect(aktiv.className).toContain('data-[active=true]:before:bg-ws-text')
    expect(aktiv.className).toContain('data-[active=true]:font-semibold')
    expect(screen.getByRole('link', { name: 'Werkzeugkiste' }).className.split(' ')).toContain('font-normal')
  })

  it('Menü-Zähler: Hinweise neutral, Meldungen und Aufgaben orange', async () => {
    stub({ new_posts: 2, new_replies: 1, open_reports: 4 }, {})
    renderInWorkspace(<AdminNav />)
    expect(await screen.findByTitle('3 neue Hinweise')).toHaveClass('text-ws-text')
    expect(screen.getByTitle('3 neue Hinweise').className).not.toContain('green')
    expect(screen.getByTitle('4 offene Meldungen')).toHaveClass('text-ws-orange')
  })

  it.each([
    ['nur Hinweise', { new_posts: 1 }, 'bg-ws-muted'],
    ['Hinweise und Meldungen', { new_posts: 1, open_reports: 1 }, 'bg-ws-orange'],
  ])('Punkt am eingeklappten Symbol: %s', async (_name, forum, farbe) => {
    stub(forum, {})
    renderInWorkspace(<AdminNav />)
    const zaehler = await screen.findByTitle(/neue Hinweise/)
    expect(zaehler.closest('a')!.querySelector('[aria-hidden].size-2\\.5')).toHaveClass(farbe)
  })
})
