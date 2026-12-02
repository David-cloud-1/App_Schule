import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { chainMock, eqValue, hasCall, type ChainResult } from '@/test/supabase-chain-mock'

vi.mock('../_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))

import { requireTeacherOrAdmin } from '../_lib/auth'
import { teacherMayCallApiPath } from '@/lib/roles'
import { GET, PUT } from './route'

const URL_BASIS = 'http://t/api/admin/hinweise'
const KEY = 'werkzeugkiste-ki-weg'

let db: ReturnType<typeof chainMock>

function anmelden(ergebnis: ChainResult = {}, role = 'teacher') {
  db = chainMock(() => ergebnis)
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
    error: null, user: { id: 'u1' }, supabase: db.client, role, isSuperAdmin: role === 'admin',
  } as never)
}
const get = (query = `?schluessel=${KEY}`) => GET(new NextRequest(URL_BASIS + query))
const put = (body: unknown) =>
  PUT(new NextRequest(URL_BASIS, { method: 'PUT', body: typeof body === 'string' ? body : JSON.stringify(body) }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('Zugang', () => {
  it.each([401, 403])('gibt %s der Anmeldeprüfung weiter', async (status) => {
    vi.mocked(requireTeacherOrAdmin).mockResolvedValue({ error: NextResponse.json({}, { status }), user: null, supabase: null } as never)
    expect((await get()).status).toBe(status)
    expect((await put({ schluessel: KEY, ausgeblendet: true })).status).toBe(status)
  })

  it('die Lehrkraft kommt auch durch den Proxy', () => {
    expect(teacherMayCallApiPath('/api/admin/hinweise')).toBe(true)
  })

  it.each(['teacher', 'department_admin', 'admin'])('%s darf lesen und schreiben', async (role) => {
    anmelden({}, role)
    expect((await get()).status).toBe(200)
    expect((await put({ schluessel: KEY, ausgeblendet: true })).status).toBe(200)
  })
})

describe('GET', () => {
  it.each([
    [null, false],
    [{ schluessel: KEY }, true],
  ])('Zeile %j → ausgeblendet %s, nur am eigenen Konto', async (data, ausgeblendet) => {
    anmelden({ data })
    const res = await get()
    expect(await res.json()).toEqual({ schluessel: KEY, ausgeblendet })
    expect(res.headers.get('Cache-Control')).toBe('private, no-store')
    expect(eqValue(db.queries[0].calls, 'owner_id')).toBe('u1')
    expect(eqValue(db.queries[0].calls, 'schluessel')).toBe(KEY)
  })

  it.each(['', '?schluessel=fremd', `?schluessel=${KEY}&owner_id=u2`])('lehnt „%s“ mit 400 ab', async (query) => {
    anmelden()
    expect((await get(query)).status).toBe(400)
    expect(db.queries).toHaveLength(0)
  })

  it('Datenbankfehler → 500 ohne Interna', async () => {
    anmelden({ error: { message: 'geheim' } })
    const res = await get()
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain('geheim')
  })
})

describe('PUT', () => {
  it('ausblenden legt nur die eigene Zeile an', async () => {
    anmelden()
    expect(await (await put({ schluessel: KEY, ausgeblendet: true })).json()).toEqual({ schluessel: KEY, ausgeblendet: true })
    expect(db.writes).toEqual([{ table: 'ausgeblendete_hinweise', method: 'upsert', payload: { owner_id: 'u1', schluessel: KEY } }])
    expect(db.queries[0].calls[0].args[1]).toMatchObject({ ignoreDuplicates: true })
  })

  it('wieder einblenden löscht nur die eigene Zeile', async () => {
    anmelden()
    expect((await put({ schluessel: KEY, ausgeblendet: false })).status).toBe(200)
    expect(hasCall(db.queries[0].calls, 'delete')).toBe(true)
    expect(eqValue(db.queries[0].calls, 'owner_id')).toBe('u1')
    expect(eqValue(db.queries[0].calls, 'schluessel')).toBe(KEY)
  })

  it.each([
    'kein json',
    'null',
    {},
    { schluessel: 'fremd', ausgeblendet: true },
    { schluessel: KEY, ausgeblendet: 'ja' },
    { schluessel: KEY, ausgeblendet: true, owner_id: 'u2' },
  ])('lehnt %j mit 400 ab', async (body) => {
    anmelden()
    expect((await put(body)).status).toBe(400)
    expect(db.writes).toHaveLength(0)
  })

  it.each([true, false])('Schreibfehler (ausgeblendet=%s) → 500', async (ausgeblendet) => {
    anmelden({ error: { message: 'boom' } })
    expect((await put({ schluessel: KEY, ausgeblendet })).status).toBe(500)
  })
})
