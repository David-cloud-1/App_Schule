// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { chainMock, eqValue, type ChainCall, type ChainResult } from '@/test/supabase-chain-mock'

vi.mock('../_lib/auth', () => ({ requireContentAdmin: vi.fn() }))
const serviceRpc = vi.fn()
vi.mock('@/lib/supabase-server', () => ({ createServiceClient: vi.fn(() => ({ rpc: serviceRpc })) }))

import { requireContentAdmin } from '../_lib/auth'
import { createServiceClient } from '@/lib/supabase-server'
import type { SuchAntwort } from '@/lib/schnellsuche'
import { POST } from './route'

const SPED = '11111111-1111-4111-8111-111111111111'
const TOUR = '22222222-2222-4222-8222-222222222222'
const USER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'

type Tabellen = Record<string, ChainResult | ((calls: ChainCall[]) => ChainResult)>
let db: ReturnType<typeof chainMock>
let userRpc: ReturnType<typeof vi.fn>

function anmelden(
  tabellen: Tabellen = {},
  { super: istSuper = false, bereiche = [SPED] as string[] | null, rpc = {} as Record<string, ChainResult> } = {},
) {
  userRpc = vi.fn((name: string, args?: unknown, optionen?: unknown) => {
    // fragen_suchen liefert Zeilen von `questions`: als Kette, wie eine Tabelle
    if (name === 'fragen_suchen_im_bereich') {
      const kette = db.from('questions') as unknown as { select: (...a: unknown[]) => unknown }
      ;(kette as unknown as Record<string, (...a: unknown[]) => unknown>).filter('rpc', args, optionen)
      return kette
    }
    return Promise.resolve({ data: [], error: null, ...(rpc[name] ?? {}) })
  })
  db = chainMock(
    (table, calls) => {
      if (table === 'departments') return { data: [{ id: SPED, name: 'Spedition' }, { id: TOUR, name: 'Tourismus' }] }
      const t = tabellen[table]
      return typeof t === 'function' ? t(calls) : (t ?? { data: [], count: 0 })
    },
    { rpc: userRpc },
  )
  vi.mocked(requireContentAdmin).mockResolvedValue({
    error: null,
    user: { id: USER },
    supabase: db.client,
    role: istSuper ? 'admin' : 'teacher',
    isSuperAdmin: istSuper,
    departmentIds: [SPED, TOUR],
    scopeDepartmentIds: bereiche,
  } as never)
}

const anfrage = (body: unknown) =>
  new NextRequest('http://localhost/api/admin/schnellsuche', {
    method: 'POST',
    body: typeof body === 'string' ? body : JSON.stringify(body),
    headers: { 'content-type': 'application/json' },
  })
async function suche(body: unknown) {
  const res = await POST(anfrage(body))
  return { res, body: (await res.json()) as SuchAntwort }
}
const abfragen = (table: string) => db.queries.filter((x) => x.table === table)
const aufrufe = (table: string, method: string) => abfragen(table).flatMap((x) => x.calls.filter((c) => c.method === method))
const gruppe = (b: SuchAntwort, id: string) => b.gruppen.find((g) => g.id === id)

beforeEach(() => {
  vi.clearAllMocks()
  serviceRpc.mockResolvedValue({ data: [], error: null })
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('POST /api/admin/schnellsuche – Zugang und Eingabe', () => {
  it.each([401, 403])('gibt %s der Anmeldeprüfung weiter (Azubis erreichen die Suche nie)', async (status) => {
    vi.mocked(requireContentAdmin).mockResolvedValue({ error: NextResponse.json({}, { status }) } as never)
    expect((await POST(anfrage({ q: 'fracht' }))).status).toBe(status)
  })

  it('lehnt kaputte Anfragen und fremde Bereiche ab', async () => {
    anmelden()
    expect((await POST(anfrage('{kein json'))).status).toBe(400)
    expect((await POST(anfrage({ q: 3 }))).status).toBe(400)
    expect((await POST(anfrage({ q: 'fracht', bereich: '33333333-3333-4333-8333-333333333333' }))).status).toBe(400)
  })

  it('sucht bei Leerzeichen, einem Zeichen oder nur Sonderzeichen gar nicht – ohne Fehler', async () => {
    anmelden()
    for (const q of ['   ', 'a', '%_', '---']) {
      const { res, body } = await suche({ q })
      expect(res.status).toBe(200)
      expect(body).toEqual({ gruppen: [], ausgefallen: [] })
    }
    expect(db.queries).toHaveLength(0)
  })

  it('kürzt sehr lange Texte still auf 100 Zeichen', async () => {
    anmelden()
    const { res } = await suche({ q: 'x'.repeat(3000) })
    expect(res.status).toBe(200)
    const filter = String(aufrufe('exam_question_sets', 'or')[0].args[0])
    expect(filter).toContain(`%${'x'.repeat(100)}%`)
    expect(filter).not.toContain('x'.repeat(101))
  })

  it('antwortet ohne Zwischenspeicher', async () => {
    anmelden()
    const { res } = await suche({ q: 'fracht' })
    expect(res.headers.get('Cache-Control')).toBe('no-store')
  })
})

describe('Treffer und Reihenfolge', () => {
  it('liefert Gruppen in fester Reihenfolge, höchstens 4 Treffer, Gesamtzahl, ohne leere Gruppen', async () => {
    anmelden({
      exam_question_sets: { data: Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, name: `Satz ${i} Fracht`, part: 1, department_id: SPED })), count: 6 },
      graded_assessments: { data: [{ id: 'n1', title: 'Frachtbrief-Test', class_name: 'SP10C', status: 'draft', results_released_at: null, department_id: SPED }], count: 1 },
    })
    const { body } = await suche({ q: 'Fracht' })
    expect(body.gruppen.map((g) => g.id)).toEqual(['nachweise', 'pruefungen', 'schulrecht'].filter((id) => gruppe(body, id)))
    expect(gruppe(body, 'pruefungen')).toMatchObject({ gesamt: 6 })
    // Übungsprüfungen haben kein Suchfeld: alle Treffer kommen mit, die Suche klappt sie selbst auf
    expect(gruppe(body, 'pruefungen')!.treffer).toHaveLength(6)
    expect(gruppe(body, 'nachweise')!.treffer.length).toBeLessThanOrEqual(4)
    expect(gruppe(body, 'nachweise')!.treffer[0]).toEqual({
      id: 'n1', titel: 'Frachtbrief-Test', herkunft: 'SP10C · Entwurf', ziel: '/admin/leistungsnachweise/n1',
    })
  })

  it('Treffer am Titelanfang stehen vor Treffern weiter hinten', async () => {
    anmelden({
      exam_question_sets: { data: [
        { id: 'a', name: 'Teil Luftfracht', part: 1, department_id: SPED },
        { id: 'b', name: 'Luftfracht kompakt', part: 2, department_id: SPED },
      ], count: 2 },
    })
    const { body } = await suche({ q: 'luftfracht' })
    expect(gruppe(body, 'pruefungen')!.treffer.map((t) => t.id)).toEqual(['b', 'a'])
    expect(gruppe(body, 'pruefungen')!.treffer[0].ziel).toBe('/admin/exam-sets?set=b')
  })

  it('jedes Wort muss passen: ein Filter je Wort, mit Umlaut-Schreibweisen', async () => {
    anmelden()
    await suche({ q: 'Prüfung Teil' })
    // Erste Abfrage = gewählter Bereich (die zweite zählt für den Bereichs-Hinweis nach)
    const filter = abfragen('exam_question_sets')[0].calls.filter((c) => c.method === 'or').map((c) => String(c.args[0]))
    expect(filter).toHaveLength(2)
    expect(filter[0]).toContain('%prüfung%')
    expect(filter[0]).toContain('%pruefung%')
    expect(filter[1]).toContain('%teil%')
  })

  it('findet Nachweise über den Code mit Bindestrich und klein geschrieben', async () => {
    anmelden()
    await suche({ q: 'abcd-ef12' })
    expect(String(aufrufe('graded_assessments', 'or')[0].args[0])).toContain('access_code.ilike."%ABCDEF12%"')
  })

  it('Fragen: Ziel ist das Thema, aufgeklappt; ausgeblendete tragen den Vermerk', async () => {
    anmelden({
      questions: { data: [{
        id: 'q1', question_text: 'Was steht im Frachtbrief?', is_active: false, topic_id: 't1',
        topics: { id: 't1', name: 'Luftfracht', subject_id: 's1' }, answer_options: [],
        question_subjects: [{ subjects: { id: 's1', code: 'LOP', name: 'Logistik', department_id: SPED, deleted_at: null } }],
      }], count: 1 },
    })
    const { body } = await suche({ q: 'frachtbrief' })
    expect(gruppe(body, 'fragen')!.treffer[0]).toEqual({
      id: 'q1', titel: 'Was steht im Frachtbrief?', herkunft: 'LOP › Luftfracht',
      ziel: '/admin/inhalte?fach=s1&thema=t1&frage=q1', ausgeblendet: true,
    })
  })

  it('Fragen ohne Thema führen zum Fach; Fund in einer Antwort zeigt den Ausschnitt', async () => {
    anmelden({
      answer_options: { data: [{ question_id: 'q2' }] },
      questions: { data: [{
        id: 'q2', question_text: 'Welches Papier begleitet die Sendung?', is_active: true, topic_id: null, topics: null,
        answer_options: [{ option_text: 'Der Frachtbrief' }, { option_text: 'Die Rechnung' }],
        question_subjects: [{ subjects: { id: 's1', code: 'LOP', name: 'Logistik', department_id: SPED, deleted_at: null } }],
      }], count: 1 },
    })
    const { body } = await suche({ q: 'frachtbrief' })
    const t = gruppe(body, 'fragen')!.treffer[0]
    expect(t.ziel).toBe('/admin/inhalte?fach=s1&frage=q2')
    expect(t.ausschnitt).toBe('Antwort: Der Frachtbrief')
    // Wörter samt Schreibweisen gehen an fragen_suchen, nicht als Kennungen in die Adresse
    const rpc = aufrufe('questions', 'filter').find((c) => c.args[0] === 'rpc')!
    expect(rpc.args[1]).toEqual({ p_woerter: [['frachtbrief']], p_bereiche: [SPED] })
    expect(aufrufe('questions', 'or')).toHaveLength(0)
  })

  it('Schulrecht und Leitlinien kommen aus dem Code', async () => {
    anmelden()
    const { body } = await suche({ q: 'BSO Aufnahme' })
    expect(gruppe(body, 'schulrecht')!.treffer[0]).toMatchObject({
      titel: '§ 2 Aufnahme in die Berufsschule', herkunft: 'BSO', ziel: '/admin/schulrecht?kuerzel=BSO&nr=%C2%A7%202',
    })
    const dienstreise = (await suche({ q: 'Dienstreise' })).body
    expect(gruppe(dienstreise, 'leitlinien')!.treffer[0].ziel).toBe('/admin/leitlinien/dienst-und-fortbildungsreise')
  })
})

describe('Rechte je Gruppe (der Server prüft, nicht die Anzeige)', () => {
  it('liest mit der Anmeldung der Person; nur die Nutzer-Funktion nutzt den Server-Schlüssel', async () => {
    anmelden()
    await suche({ q: 'fr' })
    expect(createServiceClient).not.toHaveBeenCalled()
  })

  it('Materialien: nur eigene', async () => {
    anmelden()
    await suche({ q: 'skript' })
    expect(eqValue(abfragen('werkzeug_ablaeufe')[0].calls, 'owner_id')).toBe(USER)
  })

  it('Fragen: private Nachweis-Fragen nur für den Super-Admin', async () => {
    anmelden()
    await suche({ q: 'fracht' })
    expect(eqValue(abfragen('questions')[0].calls, 'is_private')).toBe(false)
    anmelden({}, { super: true })
    await suche({ q: 'fracht' })
    expect(eqValue(abfragen('questions')[0].calls, 'is_private')).toBeUndefined()
  })

  it('Papierkorb nie: Fächer, Themen, Fragen, Übungsprüfungen; Lehrerzimmer ohne gelöschte und gesperrte', async () => {
    anmelden()
    await suche({ q: 'fracht' })
    for (const table of ['subjects', 'topics', 'exam_question_sets']) {
      expect(aufrufe(table, 'is').some((c) => c.args[0] === 'deleted_at' && c.args[1] === null)).toBe(true)
    }
    // Fragen: gelöschte und Fragen an gelöschten Fächern filtert die Datenbankfunktion. PostgREST
    // kann ihr Ergebnis nicht nach eingebetteten Tabellen filtern (400 in Produktion).
    expect(aufrufe('questions', 'is')).toEqual([])
    expect(aufrufe('questions', 'in')).toEqual([])
    const forum = aufrufe('forum_posts', 'is').map((c) => c.args[0])
    expect(forum).toEqual(expect.arrayContaining(['deleted_at', 'hidden_at']))
  })

  it('Regal: nur, was regal_liste zeigt; eigene Freigaben nicht doppelt; alle Wörter müssen passen', async () => {
    const karte = (id: string, titel: string, vonMir = false) => ({
      freigabe_id: id, titel, werkzeug: 'skript', fach_name: 'LOP', notiz: null, besitzer_name: 'Frau A', von_mir: vonMir,
    })
    anmelden({}, { rpc: { regal_liste: { data: [karte('r1', 'Zoll Quiz'), karte('r2', 'Zoll Quiz', true), karte('r3', 'Zoll Lücken')] } } })
    const { body } = await suche({ q: 'zoll quiz' })
    // regal_liste sucht seit PROJ-141 selbst Wort für Wort: ein Aufruf mit dem ganzen Text
    expect(userRpc).toHaveBeenCalledWith('regal_liste', expect.objectContaining({ p_suche: 'zoll quiz' }))
    expect(userRpc.mock.calls.filter((c) => c[0] === 'regal_liste')).toHaveLength(1)
    expect(gruppe(body, 'regal')!.treffer.map((t) => t.id)).toEqual(['r1'])
    expect(gruppe(body, 'regal')!.treffer[0].ziel).toBe('/admin/werkzeugkiste?tab=regal&material=r1')
  })

  it('Nachweise: Sichtbarkeit über die Zeilenregel, kein Server-Schlüssel, keine Noten im Treffer', async () => {
    anmelden({ graded_assessments: { data: [{ id: 'n1', title: 'Test', class_name: null, status: 'closed', results_released_at: '2026-11-01', department_id: SPED }], count: 1 } })
    const { body } = await suche({ q: 'test' })
    expect(abfragen('graded_assessments')[0].calls.find((c) => c.method === 'select')?.args[0]).not.toMatch(/grade|session|participant/)
    expect(gruppe(body, 'nachweise')!.treffer[0].herkunft).toBe('Ohne Klasse · Ergebnisse freigegeben')
  })

  it('Bereichs-Gruppen folgen dem Umschalter; bereichsfreie nicht', async () => {
    anmelden()
    await suche({ q: 'fracht' })
    for (const table of ['subjects', 'graded_assessments', 'exam_question_sets']) {
      expect(aufrufe(table, 'in').some((c) => (c.args[1] as string[]).join() === SPED)).toBe(true)
    }
    expect(aufrufe('forum_posts', 'in')).toHaveLength(0)
    expect(aufrufe('werkzeug_ablaeufe', 'in')).toHaveLength(0)
  })

  it('„Alle Bereiche“ filtert nicht und nennt den Bereich in der Herkunft', async () => {
    anmelden({ exam_question_sets: { data: [{ id: 'p', name: 'Fracht', part: 2, department_id: TOUR }], count: 1 } }, { bereiche: null })
    const { body } = await suche({ q: 'fracht' })
    expect(aufrufe('exam_question_sets', 'in')).toHaveLength(0)
    expect(gruppe(body, 'pruefungen')!.treffer[0].herkunft).toBe('Tourismus · Teil 2')
  })
})

describe('Nutzer', () => {
  it('erst ab 3 Zeichen', async () => {
    anmelden()
    await suche({ q: 'mu' })
    expect(serviceRpc).not.toHaveBeenCalled()
  })

  it('Lehrkraft: nur Azubis im Bereich, Ziel ist die Nutzerliste mit dem Namen', async () => {
    anmelden()
    serviceRpc.mockResolvedValue({ data: [{ id: 'x', name: 'Max Müller', email: null, department_id: SPED, gesamt: 7 }], error: null })
    const { body } = await suche({ q: 'Müller' })
    expect(serviceRpc).toHaveBeenCalledWith('schnellsuche_nutzer', {
      p_woerter: ['mueller'], p_bereiche: [SPED], p_nur_azubis: true, p_limit: 4,
    })
    const g = gruppe(body, 'nutzer')!
    expect(g.gesamt).toBe(7)
    expect(g.treffer[0]).toEqual({ id: 'x', titel: 'Max Müller', ziel: '/admin/users', suche: 'Max Müller' })
    // Nutzer stehen zuletzt
    expect(body.gruppen[body.gruppen.length - 1].id).toBe('nutzer')
  })

  it('Super-Admin: alle Rollen, Ziel ist die Detailseite; E-Mail nur ohne Namen; ohne beides kein Treffer', async () => {
    anmelden({}, { super: true, bereiche: null })
    serviceRpc.mockResolvedValue({ data: [
      { id: 'a', name: null, email: 'a@schule.de', department_id: null, gesamt: 2 },
      { id: 'b', name: null, email: null, department_id: null, gesamt: 2 },
    ], error: null })
    const { body } = await suche({ q: 'schule' })
    expect(serviceRpc).toHaveBeenCalledWith('schnellsuche_nutzer', expect.objectContaining({ p_bereiche: null, p_nur_azubis: false }))
    expect(gruppe(body, 'nutzer')!.treffer).toEqual([{ id: 'a', titel: 'a@schule.de', ziel: '/admin/users/a' }])
  })
})

describe('PROJ-141 QA: Wörter und Schreibweisen', () => {
  it('BUG-1: „abschlusspruefung“ sucht auch „abschlussprüfung“', async () => {
    anmelden()
    await suche({ q: 'abschlusspruefung' })
    const filter = String(aufrufe('exam_question_sets', 'or')[0].args[0])
    expect(filter).toContain('%abschlussprüfung%')
    const rpc = aufrufe('questions', 'filter').find((c) => c.args[0] === 'rpc')!
    expect((rpc.args[1] as { p_woerter: string[][] }).p_woerter[0]).toContain('abschlussprüfung')
  })

  it('BUG-3: viele Wörter landen nicht als Kennungen in der Adresse', async () => {
    anmelden({ answer_options: { data: Array.from({ length: 200 }, (_, i) => ({ question_id: `q${i}` })) } })
    await suche({ q: 'wer haftet für den frachtbrief beim zoll' })
    expect(abfragen('answer_options')).toHaveLength(0)
    const rpc = aufrufe('questions', 'filter').find((c) => c.args[0] === 'rpc')!
    expect((rpc.args[1] as { p_woerter: string[][] }).p_woerter).toHaveLength(6)
  })

  it('BUG-5: steht das Wort weit hinten im Fragetext, zeigt der Titel die Stelle', async () => {
    const text = 'Ein Spediteur übernimmt eine Sendung von Nürnberg nach Hamburg und fragt sich dabei, welches Papier er als Frachtbrief braucht.'
    anmelden({
      questions: { data: [{
        id: 'q9', question_text: text, is_active: true, topic_id: null, topics: null, answer_options: [],
        question_subjects: [{ subjects: { id: 's1', code: 'LOP', name: 'Logistik', department_id: SPED, deleted_at: null } }],
      }], count: 1 },
    })
    const { body } = await suche({ q: 'frachtbrief' })
    const titel = gruppe(body, 'fragen')!.treffer[0].titel
    expect(titel.startsWith('…')).toBe(true)
    expect(titel.toLowerCase().indexOf('frachtbrief')).toBeLessThan(30)
  })
})

describe('Absicherung', () => {
  it('fällt eine Gruppe aus, kommen die anderen; der Suchtext steht nicht im Protokoll', async () => {
    anmelden({
      questions: { data: null, error: { message: 'kaputt' } },
      exam_question_sets: { data: [{ id: 'p', name: 'Geheimwort Satz', part: 1, department_id: SPED }], count: 1 },
    })
    const { res, body } = await suche({ q: 'Geheimwort' })
    expect(res.status).toBe(200)
    expect(body.ausgefallen).toEqual(['fragen'])
    expect(gruppe(body, 'pruefungen')).toBeDefined()
    const protokoll = JSON.stringify(vi.mocked(console.error).mock.calls)
    expect(protokoll).toContain('fragen')
    expect(protokoll.toLowerCase()).not.toContain('geheimwort')
  })

  it('eine hängende Gruppe gilt nach der Frist als ausgefallen', async () => {
    vi.useFakeTimers()
    try {
      anmelden({}, { rpc: {} })
      const normal = userRpc.getMockImplementation() as (...a: unknown[]) => unknown
      userRpc.mockImplementation((name: string, ...rest: unknown[]) =>
        name === 'regal_liste' ? new Promise(() => {}) : normal(name, ...rest),
      )
      const laeuft = POST(anfrage({ q: 'zoll' }))
      await vi.advanceTimersByTimeAsync(2100)
      const body = (await (await laeuft).json()) as SuchAntwort
      expect(body.ausgefallen).toEqual(['regal'])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Bereichs-Hinweis (E3)', () => {
  const nurTourismus = (calls: ChainCall[]): ChainResult => {
    const bereich = calls.find((c) => c.method === 'in' && c.args[0] === 'department_id')?.args[1] as string[] | undefined
    return bereich?.includes(TOUR)
      ? { data: [{ id: 'p', name: 'Reiserecht', part: 1, department_id: TOUR }], count: 3 }
      : { data: [], count: 0 }
  }

  it('nichts im gewählten Bereich, aber in einem anderen: Anzahl je Bereich', async () => {
    anmelden({ exam_question_sets: nurTourismus })
    const { body } = await suche({ q: 'reiserecht' })
    expect(gruppe(body, 'pruefungen')).toBeUndefined()
    expect(body.andereBereiche).toEqual([{ id: TOUR, name: 'Tourismus', anzahl: 3 }])
  })

  it('ein Klick auf den Hinweis sucht in diesem Bereich', async () => {
    anmelden({ exam_question_sets: nurTourismus })
    const { body } = await suche({ q: 'reiserecht', bereich: TOUR })
    expect(gruppe(body, 'pruefungen')!.gesamt).toBe(3)
    expect(body.andereBereiche).toBeUndefined()
  })

  it('kein Hinweis ohne Umschalter, in „Alle Bereiche“ oder wenn es im Bereich Treffer gibt', async () => {
    anmelden({ exam_question_sets: nurTourismus })
    vi.mocked(requireContentAdmin).mockResolvedValue({
      ...(await vi.mocked(requireContentAdmin)()), departmentIds: [SPED],
    } as never)
    expect((await suche({ q: 'reiserecht' })).body.andereBereiche).toBeUndefined()

    anmelden({ exam_question_sets: nurTourismus }, { bereiche: null })
    expect((await suche({ q: 'reiserecht' })).body.andereBereiche).toBeUndefined()

    anmelden({ exam_question_sets: { data: [{ id: 'p', name: 'Reiserecht', part: 1, department_id: SPED }], count: 1 } })
    expect((await suche({ q: 'reiserecht' })).body.andereBereiche).toBeUndefined()
  })
})
