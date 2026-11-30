import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, within } from '@testing-library/react'
import AdminAssessmentsPage from './page'
import { openAt } from '@/components/admin/liste/liste-test-utils'
import { mockViewport, renderInWorkspace } from '@/components/admin/workspace-test-utils'
import { schoolYearFor } from '@/lib/assessment-category'
import { listHref } from '@/lib/list-memory'

const router = { push: vi.fn(), replace: vi.fn() }
vi.mock('next/navigation', async () => ({
  ...(await import('@/components/admin/liste/liste-test-utils')).navigationMock,
  useRouter: () => router,
}))
vi.mock('@/components/admin/admin-page-header', () => ({
  AdminPageHeader: ({ title, actions }: { title: string; actions?: React.ReactNode }) => <header><h1>{title}</h1>{actions}</header>,
}))

const jahr = schoolYearFor(new Date())
const make = (over: Record<string, unknown>) => ({
  id: 'a1', title: 'Frachtrecht', examSetName: null, part: 1, status: 'closed', resultsReleasedAt: null, accessCode: 'AB-12',
  participantCount: 3, submittedCount: 2, createdAt: '2026-10-27T10:00:00Z', closesAt: null, schoolYear: jahr, className: 'SP10C',
  subjectId: 's1', subjectName: 'Speditionelle Prozesse', subjectCode: 'STG', departmentId: 'd1', departmentName: 'Speditionskaufleute',
  departmentCode: 'SPED', createdByName: 'Frau Muster', createdByMe: true, ...over,
})
let items: unknown[]
function seite(current: string | null = null) {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ assessments: items }) })))
  return renderInWorkspace(<AdminAssessmentsPage />, {
    scope: { current, departments: [{ id: 'd1', name: 'Speditionskaufleute', code: 'SPED' }, { id: 'd2', name: 'Tourismus', code: 'TOUR' }] } as never,
  })
}

describe('Leistungsnachweise – Liste und Filter (PROJ-139)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    mockViewport(1440)
    openAt('/admin/leistungsnachweise')
    items = [make({}), make({ id: 'a2', title: 'Entwurf Zoll', status: 'draft', participantCount: 0, submittedCount: 0, createdByMe: false, className: null })]
  })

  it('hat fünf Spalten und nennt Abgaben in Worten; der Bereich steht nur bei „Alle Bereiche“ unter dem Titel', async () => {
    seite(null)
    const zeile = (await screen.findByText('Frachtrecht')).closest('tr')!
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Titel', 'Status', 'Code', 'Abgaben', 'Erstellt', 'Aktionen'])
    expect(zeile).toHaveTextContent('2 von 3 abgegeben')
    expect(zeile).toHaveTextContent('von Frau Muster')
    expect(zeile).toHaveTextContent('Speditionskaufleute')
    expect(screen.getByText('Entwurf Zoll').closest('tr')).toHaveTextContent('noch niemand dabei')
  })

  it('nennt den Bereich nicht, wenn oben einer gewählt ist, und hat keinen Bereichs-Filter', async () => {
    seite('d1')
    await screen.findByText('Frachtrecht')
    expect(screen.queryByText(/Speditionskaufleute/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }))
    const fenster = screen.getByRole('dialog', { name: 'Filter' })
    for (const name of ['Schuljahr', 'Klasse', 'Fach', 'Erstellt von']) expect(within(fenster).getByText(name)).toBeInTheDocument()
    expect(within(fenster).queryByText('Bereich')).not.toBeInTheDocument()
  })

  it('zeigt am Handy Karten mit Code und Aktionen', async () => {
    mockViewport(375)
    seite()
    const karte = await screen.findByRole('listitem', { name: 'Frachtrecht' })
    expect(within(karte).getByText('AB-12')).toBeInTheDocument()
    expect(within(karte).getByRole('button', { name: 'Weitere Aktionen: Frachtrecht' })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('bestehende Links mit Filtern gelten weiter und zeigen Marken', async () => {
    openAt('/admin/leistungsnachweise?status=unreleased&sj=alle')
    seite()
    await screen.findByText('Frachtrecht')
    expect(screen.queryByText('Entwurf Zoll')).not.toBeInTheDocument()
    expect(screen.getByText('Status: Nicht freigegeben')).toBeInTheDocument()
    expect(screen.getByText('Alle Schuljahre')).toBeInTheDocument()
  })

  it('merkt „Nur meine“ für den Weg zurück von der Detailseite', async () => {
    openAt('/admin/leistungsnachweise?meine=1')
    seite()
    await screen.findByText('Frachtrecht')
    expect(screen.queryByText('Entwurf Zoll')).not.toBeInTheDocument()
    expect(listHref('nachweise')).toBe('/admin/leistungsnachweise?meine=1')
  })

  it('leer wegen Filter: gleicher Satz überall, „Filter zurücksetzen“ und „Alle Schuljahre anzeigen“', async () => {
    items = [make({ schoolYear: '2020/21' })]
    seite()
    expect(await screen.findByText('Keine Einträge zu diesen Filtern')).toBeInTheDocument()
    expect(screen.getByText(`Im Schuljahr ${jahr} gibt es noch keine Leistungsnachweise.`)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Alle Schuljahre anzeigen' }))
    expect(await screen.findByText('Frachtrecht')).toBeInTheDocument()
    expect(window.location.search).toBe('?sj=alle')
  })

  it('zeigt ohne Nachweise keine Filter und die Hauptaktion nur im Leerzustand', async () => {
    items = []
    seite()
    expect(await screen.findByText('Noch keine Leistungsnachweise')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Nachweis anlegen' })).toHaveLength(1)
  })
})
