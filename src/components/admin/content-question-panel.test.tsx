import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ContentQuestionPanel, QUESTION_FILTERS } from './content-question-panel'
import { openAt } from './liste/liste-test-utils'
import { mockViewport } from './workspace-test-utils'
import { useListFilters } from '@/hooks/use-list-filters'
import { buildContentTree } from '@/lib/content-tree'

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), info: vi.fn() }))
vi.mock('next/navigation', async () => (await import('./liste/liste-test-utils')).navigationMock)
vi.mock('sonner', () => ({ toast: toastMock }))
vi.mock('@/components/department-provider', () => ({
  useClassLevelOptions: () => [{ value: '10', label: 'Stufe 10' }],
}))

const tree = buildContentTree({
  subjects: [
    { id: 's1', name: 'Logistik', code: 'LOP', is_active: true, department_id: 'd1', version_number: 1, departments: { id: 'd1', name: 'Spedition', code: 'SPED' } },
  ],
  topics: [{ id: 't1', name: 'Lagerlogistik', subject_id: 's1', version_number: 1 }],
  questions: [],
})

function question(i: number, over: Record<string, unknown> = {}) {
  return {
    id: `q${i}`,
    question_text: `Frage Nummer ${i}`,
    difficulty: 'leicht',
    explanation: i === 1 ? 'Weil es so ist.' : null,
    type: 'multiple_choice',
    sample_answer: null,
    is_active: true,
    class_level: 10,
    topic_id: 't1',
    version_number: 3,
    topics: { id: 't1', name: 'Lagerlogistik' },
    question_subjects: [{ subjects: { id: 's1', code: 'LOP', name: 'Logistik' } }],
    answer_options: [
      { id: 'a', option_text: 'Falsch', is_correct: false, display_order: 1 },
      { id: 'b', option_text: 'Stimmt', is_correct: true, display_order: 2 },
    ],
    hidden_info: null,
    ...over,
  }
}

let calls: { url: string; init?: RequestInit }[] = []
let list: { questions: unknown[]; total: number }
let patchStatus = 200

beforeEach(() => {
  vi.clearAllMocks()
  mockViewport(1440)
  openAt('/admin/inhalte')
  calls = []
  patchStatus = 200
  list = { questions: [question(1), question(2, { is_active: false, hidden_info: 'Ausgeblendet von Anna Huber am 27.11.' })], total: 30 }
  global.fetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url)
    calls.push({ url: u, init })
    if (u.endsWith('/stats')) return new Response(JSON.stringify({ total: 4, correctRate: 50 }))
    if (init?.method === 'PATCH') {
      const status = patchStatus
      patchStatus = 200
      return new Response(JSON.stringify(status === 409 ? { error: 'Geändert.', conflict: true } : { ok: true, version_number: 4 }), { status })
    }
    return new Response(JSON.stringify(list))
  }) as typeof fetch
})

type Props = Omit<Parameters<typeof ContentQuestionPanel>[0], 'filters'>

/** Wie die Seite: Suche und Filter gehören ihr */
function Seite(props: Props) {
  return <ContentQuestionPanel {...props} filters={useListFilters(QUESTION_FILTERS)} />
}

function setup(over: Partial<Props> = {}) {
  const props: Props = {
    subject: tree.departments[0].subjects[0],
    topic: tree.departments[0].subjects[0].topics[0],
    klasse: 'all',
    tree,
    totals: { total: 30, hidden: 3 },
    subjects: [{ id: 's1', code: 'LOP', name: 'Logistik' }],
    onAdd: vi.fn(),
    onChanged: vi.fn(),
    ...over,
  }
  render(<Seite {...props} />)
  return props
}

const listCalls = () => calls.filter((c) => !c.init?.method && !c.url.endsWith('/stats'))
const patches = () => calls.filter((c) => c.init?.method === 'PATCH')

describe('Reiter „Fragen“ (PROJ-131)', () => {
  it('zeigt Auswahl und dieselben Zahlen wie der Baum', async () => {
    setup()
    expect(screen.getByRole('heading', { name: 'LOP › Lagerlogistik' })).toBeInTheDocument()
    expect(screen.getByText('30 Fragen, davon 3 ausgeblendet')).toBeInTheDocument()
    await screen.findByText('Frage Nummer 1')
    expect(listCalls()[0].url).toContain('topic_id=t1')
  })

  it('klappt Antworten auf: richtige mit Wort „richtig“, Erklärung, zweiter Klick klappt zu (B102)', async () => {
    setup()
    const button = await screen.findByRole('button', { name: /^Frage Nummer 1/, expanded: false })
    expect(screen.queryByText('Stimmt')).not.toBeInTheDocument()
    fireEvent.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const row = screen.getByText('Stimmt').closest('li')!
    expect(within(row).getByText('richtig')).toBeInTheDocument()
    expect(screen.getByText('Weil es so ist.')).toBeInTheDocument()
    expect(patches()).toHaveLength(0)
    fireEvent.click(button)
    expect(screen.queryByText('Stimmt')).not.toBeInTheDocument()
  })

  it('zeigt bei Freitext die Musterlösung', async () => {
    list = { questions: [question(1, { type: 'open', answer_options: [], sample_answer: 'Die Musterantwort' })], total: 1 }
    setup()
    fireEvent.click(await screen.findByRole('button', { name: /^Frage Nummer 1/ }))
    expect(screen.getByText('Musterlösung')).toBeInTheDocument()
    expect(screen.getByText('Die Musterantwort')).toBeInTheDocument()
  })

  it('nennt bei ausgeblendeten Fragen, warum und von wem (B40)', async () => {
    setup()
    expect(await screen.findByText('Ausgeblendet von Anna Huber am 27.11.')).toBeInTheDocument()
    expect(screen.getByText('ausgeblendet')).toBeInTheDocument()
  })

  it('blendet sofort aus und bietet „Rückgängig“ an, das nur diese Frage zurückholt (E3)', async () => {
    const props = setup()
    fireEvent.click(await screen.findByRole('switch', { name: /Frage Nummer 1/ }))
    await waitFor(() => expect(toastMock.success).toHaveBeenCalled())
    expect(JSON.parse(String(patches()[0].init!.body))).toEqual({ is_active: false, expected_version: 3 })
    const [message, options] = toastMock.success.mock.calls[0]
    expect(message).toBe('Ausgeblendet. Azubis sehen die Frage nicht mehr.')
    expect(options.duration).toBe(7000)
    expect(options.action.label).toBe('Rückgängig')
    options.action.onClick()
    await waitFor(() => expect(patches()).toHaveLength(2))
    expect(patches()[1].url).toBe('/api/admin/questions/q1')
    expect(JSON.parse(String(patches()[1].init!.body))).toEqual({ is_active: true })
    expect(props.onChanged).toHaveBeenCalled()
  })

  it('übernimmt den Klick auch bei gleichzeitiger Änderung und gibt einen Hinweis', async () => {
    patchStatus = 409
    setup()
    fireEvent.click(await screen.findByRole('switch', { name: /Frage Nummer 1/ }))
    await waitFor(() => expect(patches()).toHaveLength(2))
    expect(toastMock.info).toHaveBeenCalledWith(expect.stringContaining('trotzdem übernommen'))
    expect(JSON.parse(String(patches()[1].init!.body))).toEqual({ is_active: false })
  })

  it('sucht in allen Fächern, nennt die Treffer und setzt zurück', async () => {
    setup()
    await screen.findByText('Frage Nummer 1')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Frage oder Antwort suchen' }), { target: { value: 'Fracht' } })
    expect(await screen.findByText('30 Treffer')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Suche in allen Fächern' })).toBeInTheDocument()
    const last = listCalls().at(-1)!.url
    expect(last).toContain('q=Fracht')
    expect(last).not.toContain('topic_id')
    expect(last).not.toContain('subject_id')
    fireEvent.click(screen.getByRole('button', { name: 'Zurücksetzen' }))
    await waitFor(() => expect(screen.getByText('30 Fragen, davon 3 ausgeblendet')).toBeInTheDocument())
  })

  it('bietet statt Seitenzahlen „Weitere … anzeigen“ und hängt an (B39)', async () => {
    setup()
    await screen.findByText('Frage Nummer 1')
    list = { questions: [question(26)], total: 30 }
    fireEvent.click(screen.getByRole('button', { name: 'Weitere 25 anzeigen (noch 28)' }))
    expect(await screen.findByText('Frage Nummer 26')).toBeInTheDocument()
    expect(screen.getByText('Frage Nummer 1')).toBeInTheDocument()
    expect(listCalls().at(-1)!.url).toContain('page=2')
    expect(screen.queryByText(/Seite \d+ von/)).not.toBeInTheDocument()
  })

  it('zeigt leere Auswahl und leere Suche unterschiedlich', async () => {
    list = { questions: [], total: 0 }
    const props = setup()
    expect(await screen.findByText('Hier gibt es noch keine Fragen')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fragen hinzufügen' }))
    expect(props.onAdd).toHaveBeenCalled()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Frage oder Antwort suchen' }), { target: { value: 'xyz' } })
    expect(await screen.findByText('Keine Einträge zu diesen Filtern')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Filter zurücksetzen' }))
    expect(await screen.findByText('Hier gibt es noch keine Fragen')).toBeInTheDocument()
  })

  it('fragt beim Ausblenden der Auswahl mit der Zahl nach und ändert dann gesammelt (E4)', async () => {
    setup()
    await screen.findByText('Frage Nummer 1')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alle angezeigten Fragen auswählen' }))
    expect(screen.getByText('2 ausgewählt')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ausblenden …' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('2 Fragen ausblenden?')
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ausblenden' }))
    await waitFor(() => expect(patches()).toHaveLength(1))
    expect(patches()[0].url).toBe('/api/admin/questions/bulk')
    expect(JSON.parse(String(patches()[0].init!.body))).toEqual({ ids: ['q1', 'q2'], is_active: false })
  })

  it('merkt die Suche im Verlaufseintrag, nie in der Adresse, und lädt beim Zurückkommen gleich gesucht (PROJ-139)', async () => {
    openAt('/admin/inhalte', { wsSuche: 'Fracht' })
    setup()
    await screen.findByText('Frage Nummer 1')
    expect(listCalls().every((c) => c.url.includes('q=Fracht'))).toBe(true)
    expect(window.location.search).toBe('')
  })

  it('zeigt die Sichtbarkeit aus der Adresse als Marke und hebt sie auf (PROJ-139)', async () => {
    openAt('/admin/inhalte?fach=s1&sichtbarkeit=inactive')
    setup()
    await screen.findByText('Frage Nummer 1')
    expect(listCalls()[0].url).toContain('status=inactive')
    fireEvent.click(screen.getByRole('button', { name: 'Filter aufheben: Ausgeblendet' }))
    expect(window.location.search).toBe('?fach=s1')
    await waitFor(() => expect(listCalls().at(-1)!.url).toContain('status=all'))
  })

  it('zeigt vor einer leeren Auswahl keinen Filter, die Suche bleibt (PROJ-139)', async () => {
    list = { questions: [], total: 0 }
    setup()
    await screen.findByText('Hier gibt es noch keine Fragen')
    expect(screen.queryByLabelText('Sichtbarkeit')).not.toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('nimmt eine ausgeblendete Frage, die aus der Liste fällt, aus der Auswahl (QA BUG-139-1)', async () => {
    openAt('/admin/inhalte?sichtbarkeit=active')
    list = { questions: [question(1), question(3)], total: 2 }
    setup()
    await screen.findByText('Frage Nummer 1')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Alle angezeigten Fragen auswählen' }))
    expect(screen.getByText('2 ausgewählt')).toBeInTheDocument()
    list = { questions: [question(3)], total: 1 }
    fireEvent.click(screen.getByRole('switch', { name: /Frage Nummer 1/ }))
    expect(await screen.findByText('1 ausgewählt')).toBeInTheDocument()
  })
})

describe('Frage aus der Schnellsuche (PROJ-141, BUG-6)', () => {
  function mitFokus() {
    const props: Props = {
      subject: tree.departments[0].subjects[0],
      topic: tree.departments[0].subjects[0].topics[0],
      klasse: 'all',
      tree,
      totals: { total: 30, hidden: 3 },
      subjects: [{ id: 's1', code: 'LOP', name: 'Logistik' }],
      onAdd: vi.fn(),
      onChanged: vi.fn(),
    }
    const r = render(<Seite {...props} />)
    return (focusId: string | null, focusKey: number) => r.rerender(<Seite {...props} focusId={focusId} focusKey={focusKey} />)
  }

  it('klappt die Frage auf der schon offenen Seite auf, auch ein zweites Mal', async () => {
    const waehle = mitFokus()
    const zeile = await screen.findByRole('button', { name: /^Frage Nummer 1/, expanded: false })
    waehle('q1', 1)
    await waitFor(() => expect(screen.getByRole('button', { name: /^Frage Nummer 1/ })).toHaveAttribute('aria-expanded', 'true'))
    fireEvent.click(screen.getByRole('button', { name: /^Frage Nummer 1/ }))
    expect(screen.getByRole('button', { name: /^Frage Nummer 1/ })).toHaveAttribute('aria-expanded', 'false')
    waehle('q1', 2)
    await waitFor(() => expect(screen.getByRole('button', { name: /^Frage Nummer 1/ })).toHaveAttribute('aria-expanded', 'true'))
    expect(zeile).toBeDefined()
  })

  it('vergisst die gewählte Frage, sobald gefiltert oder gesucht wird (BUG-10)', async () => {
    const onFocusDone = vi.fn()
    const props = {
      subject: tree.departments[0].subjects[0],
      topic: null,
      klasse: 'all' as const,
      tree,
      totals: { total: 30, active: 30 },
      reloadKey: 0,
      onAdd: vi.fn(),
      subjects: [],
      onChanged: vi.fn(),
      focusId: 'q9',
      focusKey: 1,
      onFocusDone,
    }
    const alle = list
    global.fetch = vi.fn(async (url: string | URL | Request) => {
      const u = String(url)
      calls.push({ url: u })
      if (u.endsWith('/stats')) return new Response(JSON.stringify({ total: 4, correctRate: 50 }))
      return new Response(JSON.stringify(u.includes('question_id=q9') ? { questions: [question(9)], total: 1 } : alle))
    }) as typeof fetch
    const r = render(<Seite {...(props as unknown as Props)} />)
    await waitFor(() => expect(screen.getByRole('button', { name: /^Frage Nummer 9/ })).toHaveAttribute('aria-expanded', 'true'))
    expect(onFocusDone).not.toHaveBeenCalled()

    r.rerender(<Seite {...({ ...props, klasse: 10 } as unknown as Props)} />)
    await waitFor(() => expect(onFocusDone).toHaveBeenCalled())
    await waitFor(() => expect(screen.getByRole('button', { name: /^Frage Nummer 1/ })).toBeInTheDocument())
    expect(screen.queryByRole('button', { name: /^Frage Nummer 9/ })).not.toBeInTheDocument()
  })
})
