import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { chainMock, eqValue, type ChainResult } from '@/test/supabase-chain-mock'

vi.mock('../_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))

import { requireTeacherOrAdmin } from '../_lib/auth'
import { merkeSchritt } from '@/lib/erste-schritte-server'
import { parseErsteSchritte } from '@/lib/erste-schritte'
import { GET, POST } from './route'

const ALT = '2026-11-01T08:00:00Z'
const DA: ChainResult = { data: [{ id: 'x' }] }
const LEER_ZEILE = {
  faecher_am: null, fragen_am: null, nachweis_am: null, ausprobieren_am: null, material_am: null, ausgeblendet_am: null,
}
const ALLE_DATEN = {
  teacher_subject_assignments: DA, content_versions: DA, exam_sessions: DA, werkzeug_ablaeufe: DA,
  graded_assessments: { data: [{ id: 'n1', status: 'draft', draft_question_ids: ['q'] }] },
}

let db: ReturnType<typeof chainMock>

function anmelden(
  tabellen: Record<string, ChainResult> = {},
  { role = 'teacher', zeile = null as object | null, schreibfehler = false } = {},
) {
  db = chainMock((table, calls) => {
    if (table !== 'erste_schritte') return tabellen[table] ?? { data: [] }
    if (calls.some((c) => c.method === 'upsert')) return schreibfehler ? { error: { message: 'boom' } } : {}
    return { data: zeile }
  })
  const auth = { error: null, user: { id: 'u1', email: 'l@schule.de' }, supabase: db.client, role, isSuperAdmin: role === 'admin' }
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue(auth as never)
  return auth
}
const post = (body: unknown) =>
  POST(new NextRequest('http://t/api/admin/erste-schritte', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }))
const stand = async () => {
  const gelesen = parseErsteSchritte(await (await GET()).json())
  return gelesen!
}
const erledigt = (s: { schritte: { id: string; erledigt: boolean }[] }) => s.schritte.filter((x) => x.erledigt).map((x) => x.id)

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('Zugang', () => {
  it.each([401, 403])('gibt %s der Anmeldeprüfung weiter', async (status) => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: NextResponse.json({}, { status }), user: null, supabase: null } as never)
    expect((await GET()).status).toBe(status)
    expect((await post({ aktion: 'ausblenden' })).status).toBe(status)
  })

  it('weist den Super-Admin ab und fasst nichts an', async () => {
    anmelden(ALLE_DATEN, { role: 'admin' })
    expect((await GET()).status).toBe(403)
    expect((await post({ aktion: 'einblenden' })).status).toBe(403)
    expect(db.queries).toHaveLength(0)
  })
})

describe('GET', () => {
  it('neue Lehrkraft: fünf offene Schritte, Karte sichtbar, Zeile angelegt', async () => {
    anmelden()
    const s = await stand()
    expect(s.schritte.map((x) => x.id)).toEqual(['faecher', 'fragen', 'nachweis', 'ausprobieren', 'material'])
    expect(erledigt(s)).toEqual([])
    expect(s).toMatchObject({ ausgeblendet: false, testlaufNachweisId: null })
    expect(db.writes.map((w) => w.payload)).toEqual([{ owner_id: 'u1' }])
  })

  it('andere Rollen haben den Schritt „Fächer“ nicht', async () => {
    anmelden(ALLE_DATEN, { role: 'department_admin' })
    const s = await stand()
    expect(s.schritte.map((x) => x.id)).toEqual(['fragen', 'nachweis', 'ausprobieren', 'material'])
    expect(db.queries.some((q) => q.table === 'teacher_subject_assignments')).toBe(false)
  })

  it.each([
    ['faecher', 'teacher_subject_assignments', 'teacher_id'],
    ['fragen', 'content_versions', 'changed_by'],
    ['nachweis', 'graded_assessments', 'created_by'],
    ['ausprobieren', 'exam_sessions', 'user_id'],
    ['material', 'werkzeug_ablaeufe', 'owner_id'],
  ])('erkennt „%s“ an %s, nur am eigenen Konto, und merkt es', async (id, tabelle, spalte) => {
    anmelden({ [tabelle]: DA }, { zeile: LEER_ZEILE })
    expect(erledigt(await stand())).toEqual([id])
    for (const q of db.queries.filter((x) => x.table === tabelle)) expect(eqValue(q.calls, spalte)).toBe('u1')
    expect(db.writes).toHaveLength(1)
    expect(Object.keys(db.writes[0].payload as object)).toEqual(['owner_id', `${id}_am`])
  })

  it('nur fertiges Material und nur Testläufe zählen', async () => {
    anmelden()
    await GET()
    expect(eqValue(db.queries.find((q) => q.table === 'werkzeug_ablaeufe')!.calls, 'status')).toBe('fertig')
    expect(db.queries.find((q) => q.table === 'exam_sessions')!.calls).toContainEqual({ method: 'not', args: ['trial_assessment_id', 'is', null] })
  })

  it('A3: Erreichtes bleibt abgehakt, wird nicht neu geprüft und nicht neu geschrieben', async () => {
    anmelden({}, { zeile: { ...LEER_ZEILE, nachweis_am: ALT, ausprobieren_am: ALT } })
    expect(erledigt(await stand())).toEqual(['nachweis', 'ausprobieren'])
    expect(db.queries.some((q) => q.table === 'exam_sessions')).toBe(false)
    expect(db.writes).toHaveLength(0)
  })

  it('Bestand: beim ersten Mal schon alles erledigt → gleich ausgeblendet', async () => {
    anmelden(ALLE_DATEN)
    expect((await stand()).ausgeblendet).toBe(true)
    expect(db.writes[0].payload).toHaveProperty('ausgeblendet_am', expect.any(String))
  })

  it('letzter Schritt gerade erledigt → sichtbar („Geschafft!“)', async () => {
    anmelden(ALLE_DATEN, { zeile: { ...LEER_ZEILE, fragen_am: ALT } })
    const s = await stand()
    expect(s.ausgeblendet).toBe(false)
    expect(erledigt(s)).toHaveLength(5)
    expect(db.writes[0].payload).not.toHaveProperty('ausgeblendet_am')
  })

  it('ausgeblendet bleibt ausgeblendet und sucht kein Ziel', async () => {
    anmelden(ALLE_DATEN, { zeile: { ...LEER_ZEILE, nachweis_am: ALT, ausgeblendet_am: ALT } })
    expect(await stand()).toMatchObject({ ausgeblendet: true, testlaufNachweisId: null })
    expect(db.queries.some((q) => q.table === 'graded_assessments')).toBe(false)
  })

  it('Ziel von Schritt 4: neuester eigener Nachweis mit Fragen, nie ein geschlossener', async () => {
    anmelden(
      {
        graded_assessments: {
          data: [
            { id: 'leer', status: 'draft', draft_question_ids: [], question_ids_snapshot: null, exam_question_sets: null },
            { id: 'offen-leer', status: 'open', draft_question_ids: ['q'], question_ids_snapshot: [], exam_question_sets: null },
            { id: 'set', status: 'draft', draft_question_ids: null, question_ids_snapshot: null, exam_question_sets: { question_ids: ['q'] } },
            { id: 'alt', status: 'open', draft_question_ids: null, question_ids_snapshot: ['q'], exam_question_sets: null },
          ],
        },
      },
      { zeile: LEER_ZEILE },
    )
    expect((await stand()).testlaufNachweisId).toBe('set')
    const q = db.queries.filter((x) => x.table === 'graded_assessments').at(-1)!
    expect(eqValue(q.calls, 'created_by')).toBe('u1')
    expect(q.calls).toContainEqual({ method: 'neq', args: ['status', 'closed'] })
  })

  it.each([
    ['gar kein eigener Nachweis', [], false, null, null],
    ['nur geschlossene', [], true, null, 'geschlossen'],
    ['nur Entwurf ohne Fragen', [{ id: 'leer', status: 'draft', draft_question_ids: [] }], true, 'leer', 'ohne-fragen'],
  ])('Schritt 4 bei %s', async (_, ungeschlossen, hatEigene, id, hindernis) => {
    db = chainMock((table, calls) => {
      if (table === 'erste_schritte') return calls.some((c) => c.method === 'upsert') ? {} : { data: LEER_ZEILE }
      if (table !== 'graded_assessments') return { data: [] }
      if (calls.some((c) => c.method === 'neq')) return { data: ungeschlossen }
      return { data: hatEigene ? [{ id: 'x' }] : [] }
    })
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: null, user: { id: 'u1' }, supabase: db.client, role: 'teacher', isSuperAdmin: false } as never)
    expect(await stand()).toMatchObject({ testlaufNachweisId: id, testlaufHindernis: hindernis })
    for (const q of db.queries.filter((x) => x.table === 'graded_assessments')) expect(eqValue(q.calls, 'created_by')).toBe('u1')
  })

  it('fällt eine Quelle aus, kommt 500 statt eines falschen Stands', async () => {
    anmelden({ exam_sessions: { error: { message: 'geheim' } } })
    const res = await GET()
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain('geheim')
    expect(db.writes).toHaveLength(0)
  })
})

describe('POST', () => {
  it.each([{}, { aktion: 'nachweis' }, { aktion: 'ausblenden', schritt: 'material' }, 'kein json', 'null'])('lehnt %j mit 400 ab', async (body) => {
    anmelden()
    expect((await post(body)).status).toBe(400)
    expect(db.writes).toHaveLength(0)
  })

  it('ausblenden und einblenden schreiben nur dieses Feld', async () => {
    anmelden()
    expect((await post({ aktion: 'ausblenden' })).status).toBe(200)
    expect((await post({ aktion: 'einblenden' })).status).toBe(200)
    expect(db.writes.map((w) => w.payload)).toEqual([
      { owner_id: 'u1', ausgeblendet_am: expect.any(String) },
      { owner_id: 'u1', ausgeblendet_am: null },
    ])
  })

  it('„Fragen angesehen“ merkt den Schritt einmal', async () => {
    anmelden({}, { zeile: LEER_ZEILE })
    expect((await post({ aktion: 'fragen-angesehen' })).status).toBe(200)
    expect(db.writes.map((w) => w.payload)).toEqual([{ owner_id: 'u1', fragen_am: expect.any(String) }])
    anmelden({}, { zeile: { ...LEER_ZEILE, fragen_am: ALT } })
    expect((await post({ aktion: 'fragen-angesehen' })).status).toBe(200)
    expect(db.writes).toHaveLength(0)
  })

  it('Bestand öffnet zuerst die Lerninhalte, alles andere ist da: Karte bleibt weg', async () => {
    anmelden({ ...ALLE_DATEN, content_versions: { data: [] } })
    await post({ aktion: 'fragen-angesehen' })
    expect(db.writes[0].payload).toMatchObject({ fragen_am: expect.any(String), ausgeblendet_am: expect.any(String) })
  })

  it.each(['ausblenden', 'einblenden', 'fragen-angesehen'])('%s: Schreibfehler → 500', async (aktion) => {
    anmelden({}, { schreibfehler: true })
    expect((await post({ aktion })).status).toBe(500)
  })
})

describe('merkeSchritt („Als Azubi ausprobieren“)', () => {
  it('merkt den Testlauf, lässt andere Felder unberührt', async () => {
    const auth = anmelden({}, { zeile: { ...LEER_ZEILE, ausgeblendet_am: ALT } })
    expect(await merkeSchritt(auth, 'ausprobieren')).toBe(true)
    expect(db.writes.map((w) => w.payload)).toEqual([{ owner_id: 'u1', ausprobieren_am: expect.any(String) }])
  })

  it('wirft nie und überspringt den Super-Admin', async () => {
    expect(await merkeSchritt(anmelden({}, { schreibfehler: true }), 'ausprobieren')).toBe(false)
    expect(await merkeSchritt(anmelden({}, { role: 'admin' }), 'ausprobieren')).toBe(true)
    expect(db.queries).toHaveLength(0)
  })
})
