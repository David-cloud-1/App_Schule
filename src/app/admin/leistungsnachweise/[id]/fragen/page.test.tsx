import { Suspense } from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { toast } from 'sonner'
import EditAssessmentQuestionsPage from './page'

const nav = { push: vi.fn(), replace: vi.fn() }
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }))
vi.mock('next/navigation', () => ({ useRouter: () => nav, usePathname: () => '/admin/leistungsnachweise/a1/fragen' }))
vi.mock('@/components/admin/assessment-question-selector', () => ({
  AssessmentQuestionSelector: ({ selectedIds, onChange }: { selectedIds: Set<string>; onChange: (n: Set<string>) => void }) => (
    <div>
      <p data-testid="auswahl">{[...selectedIds].join(',')}</p>
      <button onClick={() => onChange(new Set([...selectedIds, 'neu']))}>dazu</button>
      <button onClick={() => onChange(new Set(['q1']))}>fast leer</button>
    </div>
  ),
}))

const entwurf = {
  title: 'Frachtrecht', status: 'draft', departmentId: 'd',
  draftQuestionIds: ['q1', 'q2', 'q3', 'q4', 'q5', 'weg'], unavailableQuestionIds: ['weg'],
}

let fetchMock: ReturnType<typeof vi.fn>
function stub(detail: unknown, patch = { ok: true, body: {} as unknown }) {
  fetchMock = vi.fn(async (_url: string, init?: RequestInit) =>
    init?.method === 'PATCH' ? { ok: patch.ok, json: async () => patch.body } : { ok: detail !== null, json: async () => detail },
  )
  vi.stubGlobal('fetch', fetchMock)
}

const params = Object.assign(Promise.resolve({ id: 'a1' }), { status: 'fulfilled', value: { id: 'a1' } })
function seite() {
  render(
    <Suspense fallback={null}>
      <EditAssessmentQuestionsPage params={params} />
    </Suspense>,
  )
}
const patches = () => fetchMock.mock.calls.filter(([, i]) => (i as RequestInit | undefined)?.method === 'PATCH')

describe('Fragen bearbeiten (PROJ-135)', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => vi.unstubAllGlobals())

  it('belegt die Auswahl ohne nicht mehr verfügbare Fragen vor und speichert sie', async () => {
    stub(entwurf)
    seite()
    expect(await screen.findByTestId('auswahl')).toHaveTextContent('q1,q2,q3,q4,q5')
    expect(screen.getByText(/„Frachtrecht“/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'dazu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Fragen gespeichert'))
    expect(JSON.parse(String((patches()[0][1] as RequestInit).body))).toEqual({ questionIds: ['q1', 'q2', 'q3', 'q4', 'q5', 'neu'] })
    // ersetzt den Zwischeneintrag der Zurück-Taste
    expect(nav.replace).toHaveBeenCalledWith('/admin/leistungsnachweise/a1')
  })

  it.each(['open', 'closed'])('führt bei Status „%s“ zurück zum Nachweis und sagt warum', async (status) => {
    stub({ ...entwurf, status })
    seite()
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith('/admin/leistungsnachweise/a1'))
    expect(toast.info).toHaveBeenCalledWith(expect.stringContaining('Entwurf'))
    expect(screen.queryByTestId('auswahl')).not.toBeInTheDocument()
  })

  it('speichert nicht mit weniger als 5 Fragen', async () => {
    stub(entwurf)
    seite()
    await screen.findByTestId('auswahl')
    fireEvent.click(screen.getByRole('button', { name: 'fast leer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    expect(toast.error).toHaveBeenCalledWith('Mindestens 5 Fragen auswählen.')
    expect(patches()).toHaveLength(0)
  })

  it('zeigt die Ablehnung des Servers und bleibt auf der Seite', async () => {
    stub(entwurf, { ok: false, body: { error: 'Nur ein Entwurf kann bearbeitet werden.' } })
    seite()
    await screen.findByTestId('auswahl')
    fireEvent.click(screen.getByRole('button', { name: 'Speichern' }))
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Nur ein Entwurf kann bearbeitet werden.'))
    expect(nav.replace).not.toHaveBeenCalled()
  })

  it('fragt nach einer Änderung vor dem Verlassen nach', async () => {
    stub(entwurf)
    seite()
    await screen.findByTestId('auswahl')
    fireEvent.click(screen.getByRole('button', { name: 'dazu' }))
    fireEvent.click(screen.getByRole('link', { name: 'Zurück zum Nachweis' }))
    expect(await screen.findByText('Änderungen gehen verloren')).toBeInTheDocument()
    expect(nav.push).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Verlassen' }))
    expect(nav.push).toHaveBeenCalledWith('/admin/leistungsnachweise/a1')
  })

  it('fragt ohne Änderung nicht nach', async () => {
    stub(entwurf)
    seite()
    await screen.findByTestId('auswahl')
    // jsdom kann nicht navigieren: den Standard-Klick abfangen, nachdem der Schutz (Capture) dran war
    document.addEventListener('click', (e) => e.preventDefault(), { once: true })
    fireEvent.click(screen.getByRole('link', { name: 'Zurück zum Nachweis' }))
    expect(screen.queryByText('Änderungen gehen verloren')).not.toBeInTheDocument()
  })

  it('zeigt bei einem Ladefehler „Erneut versuchen“', async () => {
    stub(null)
    seite()
    expect(await screen.findByRole('button', { name: /Erneut versuchen/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Speichern' })).toBeDisabled()
    expect(screen.queryByText('Wird geladen …')).not.toBeInTheDocument()
  })
})
