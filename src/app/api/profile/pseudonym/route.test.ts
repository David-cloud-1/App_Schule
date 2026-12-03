import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from './route'

vi.mock('@/lib/supabase-server', () => ({ createClient: vi.fn(), createServiceClient: vi.fn() }))
vi.mock('@/lib/departments', () => ({ getDepartmentForUser: vi.fn() }))

import { createClient, createServiceClient } from '@/lib/supabase-server'
import { getDepartmentForUser } from '@/lib/departments'

const USER_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'

function service(names: (string | null)[], updateErrors: ({ code: string; message: string } | null)[] = []) {
  const rpc = vi.fn()
  for (const n of names) rpc.mockResolvedValueOnce(n === null ? { data: null, error: { message: 'boom' } } : { data: n, error: null })
  const eq = vi.fn()
  for (const e of updateErrors) eq.mockResolvedValueOnce({ error: e })
  eq.mockResolvedValue({ error: null })
  const update = vi.fn(() => ({ eq }))
  return { rpc, from: vi.fn(() => ({ update })), update, eq }
}

function login(user: unknown) {
  vi.mocked(createClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) } } as never)
}

describe('POST /api/profile/pseudonym (PROJ-147, B100)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getDepartmentForUser).mockResolvedValue({ id: 'dep-sped' } as never)
  })

  it('401 ohne Anmeldung', async () => {
    login(null)
    const res = await POST()
    expect(res.status).toBe(401)
  })

  it('lässt den Namen von der Datenbankfunktion des eigenen Bereichs bauen', async () => {
    login({ id: USER_ID })
    const svc = service(['Gewandte Lieferung'])
    vi.mocked(createServiceClient).mockReturnValue(svc as never)
    const res = await POST()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ pseudonym: 'Gewandte Lieferung' })
    expect(svc.rpc).toHaveBeenCalledWith('generate_unique_pseudonym', { p_department_id: 'dep-sped' })
    expect(svc.update).toHaveBeenCalledWith({ pseudonym: 'Gewandte Lieferung' })
    expect(svc.eq).toHaveBeenCalledWith('id', USER_ID)
  })

  it('würfelt neu, wenn der Name inzwischen vergeben ist', async () => {
    login({ id: USER_ID })
    const svc = service(['Gewandte Lieferung', 'Beharrliches Hubgerüst'], [{ code: '23505', message: 'duplicate' }])
    vi.mocked(createServiceClient).mockReturnValue(svc as never)
    const res = await POST()
    expect(await res.json()).toEqual({ pseudonym: 'Beharrliches Hubgerüst' })
    expect(svc.rpc).toHaveBeenCalledTimes(2)
  })

  it('500 ohne technischen Text, wenn die Funktion scheitert', async () => {
    login({ id: USER_ID })
    vi.mocked(createServiceClient).mockReturnValue(service([null]) as never)
    const res = await POST()
    expect(res.status).toBe(500)
    expect((await res.json()).error).toBe('Kein eindeutiger Name gefunden')
  })
})
