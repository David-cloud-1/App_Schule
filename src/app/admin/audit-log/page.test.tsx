import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import AdminAuditLogPage from './page'
import { openAt } from '@/components/admin/liste/liste-test-utils'
import { mockViewport, renderInWorkspace } from '@/components/admin/workspace-test-utils'

vi.mock('next/navigation', async () => (await import('@/components/admin/liste/liste-test-utils')).navigationMock)
vi.mock('@/components/admin/admin-page-header', () => ({
  AdminPageHeader: ({ title, description }: { title: string; description?: string }) => <header><h1>{title}</h1>{description}</header>,
}))
vi.mock('@/components/admin/content-changes-panel', () => ({ ContentChangesPanel: () => null }))

const PERSON = '11111111-1111-1111-1111-111111111111'
const ACTOR = '22222222-2222-2222-2222-222222222222'
const make = (over: Record<string, unknown>) => ({
  id: 'e1', created_at: '2026-11-27T10:00:00Z', admin_id: ACTOR, admin_name: 'Erika Muster', action_type: 'user.ban',
  object_type: 'user', object_id: PERSON, object_label: 'Anna Azubi', details: { gesperrt: { alt: false, neu: true } }, ...over,
})

let entries: unknown[]
let urls: string[]
function seite(role: 'admin' | 'teacher' = 'teacher') {
  urls = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      urls.push(url)
      return { ok: true, json: async () => ({ entries, total: entries.length, page: 1, totalPages: entries.length ? 1 : 0 }) }
    }),
  )
  return renderInWorkspace(<AdminAuditLogPage />, { role })
}
const anfrage = () => new URL(urls.at(-1)!, 'http://x').searchParams
const marken = () =>
  screen.queryAllByRole('button', { name: /^Filter aufheben/ }).map((b) => b.getAttribute('aria-label')!.replace('Filter aufheben: ', ''))

describe('Änderungsprotokoll (PROJ-139)', () => {
  beforeEach(() => {
    mockViewport(1440)
    openAt('/admin/audit-log')
    entries = [make({})]
  })

  it('hat fünf Spalten mit deutschen Wörtern; der technische Name steht nur im title', async () => {
    seite()
    const zeile = (await screen.findByText('Nutzer gesperrt')).closest('tr')!
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Zeit', 'Wer', 'Aktion', 'Objekt', 'Änderung (alt → neu)'])
    expect(screen.getByText('Nutzer gesperrt')).toHaveAttribute('title', 'user.ban')
    expect(within(zeile).getByText('Konto')).toHaveAttribute('title', 'user')
    expect(zeile.textContent).not.toContain('user.ban')
  })

  it('unbekannte alte Werte zeigen „Sonstige Änderung“, automatische Einträge ihren Namen', async () => {
    entries = [make({ action_type: 'uralt.aktion', object_type: 'uralt', admin_id: null, admin_name: 'System' })]
    seite()
    expect(await screen.findByText('Sonstige Änderung')).toHaveAttribute('title', 'uralt.aktion')
    expect(screen.getByText('Sonstiges')).toBeInTheDocument()
    expect(screen.getByText('System')).toBeInTheDocument()
  })

  it('öffnet nach dem Neuladen den Reiter aus der Adresse (QA BUG-139-4)', async () => {
    openAt('/admin/audit-log?reiter=inhalte&tage=7')
    seite('admin')
    expect(await screen.findByRole('tab', { name: 'Inhalte & Personen' })).toHaveAttribute('aria-selected', 'true')
  })

  it('beginnt mit den letzten 30 Tagen als Marke und hat am Laptop keinen Filter-Knopf', async () => {
    seite()
    await screen.findByText('Nutzer gesperrt')
    expect(anfrage().get('period')).toBe('30d')
    expect(marken()).toEqual(['Letzte 30 Tage'])
    expect(screen.queryByRole('button', { name: /^Filter$|^Filter \(/ })).not.toBeInTheDocument()
  })

  it('Link von einer Person: alle Zeiträume, Marke mit Namen, aufhebbar', async () => {
    openAt(`/admin/audit-log?person=${PERSON}`)
    seite()
    await screen.findByText('Nutzer gesperrt')
    expect(anfrage().get('period')).toBe('all')
    expect(anfrage().get('object_id')).toBe(PERSON)
    expect(marken()).toEqual(['Betrifft: Anna Azubi'])
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Betrifft: Anna Azubi' }))
    await waitFor(() => expect(anfrage().get('object_id')).toBeNull())
    expect(window.location.search).toBe('')
  })

  it('Klick auf den Namen filtert; in der Adresse steht nur die Kennung', async () => {
    seite()
    fireEvent.click(await screen.findByRole('button', { name: 'Erika Muster' }))
    await waitFor(() => expect(anfrage().get('admin_id')).toBe(ACTOR))
    expect(window.location.search).toBe(`?wer=${ACTOR}`)
    expect(marken()).toContain('Nur von Erika Muster')
  })

  it('liest Filter aus der Adresse und übergeht unbekannte Werte', async () => {
    openAt('/admin/audit-log?zeitraum=7d&aktion=gibtsnicht&wer=abc')
    seite()
    await screen.findByText('Nutzer gesperrt')
    expect(anfrage().get('period')).toBe('7d')
    expect(anfrage().get('action_type')).toBeNull()
    expect(anfrage().get('admin_id')).toBeNull()
  })

  it('am Handy: Karten, die Aktion liegt in der Schublade', async () => {
    mockViewport(375)
    seite()
    const karte = await screen.findByRole('listitem', { name: 'Nutzer gesperrt' })
    for (const text of ['Erika Muster', 'Anna Azubi', 'Gesperrt']) expect(karte).toHaveTextContent(text)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Aktion' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    expect(screen.getByText('Aktion', { selector: 'label' })).toBeInTheDocument()
  })

  it('„Zurücknehmen“ gibt es nur für den Super-Admin und nur bei Vorgängen', async () => {
    entries = [make({ details: { batchId: 'b1' } }), make({ id: 'e2', details: null })]
    const { unmount } = seite('admin')
    expect(await screen.findAllByRole('button', { name: 'Zurücknehmen' })).toHaveLength(1)
    unmount()
    seite('teacher')
    await screen.findAllByText('Nutzer gesperrt')
    expect(screen.queryByRole('button', { name: 'Zurücknehmen' })).not.toBeInTheDocument()
    expect(screen.queryByText('Aktionen')).not.toBeInTheDocument()
  })

  it('leer wegen Filter bietet „Alle Zeiträume“ an; ganz leer zeigt keine Filter', async () => {
    entries = []
    seite()
    expect(await screen.findByText('Keine Einträge zu diesen Filtern')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Alle Zeiträume anzeigen' }))
    expect(await screen.findByText('Das Änderungsprotokoll füllt sich nach der ersten Admin-Aktion.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Aktive Filter' })).not.toBeInTheDocument()
  })
})
