import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/supabase-server', () => ({ createClient: vi.fn(), createServiceClient: vi.fn() }))
vi.mock('@/lib/push-send', () => ({ configureWebPush: vi.fn(), sendPush: vi.fn() }))

import { createClient, createServiceClient } from '@/lib/supabase-server'
import { configureWebPush, sendPush } from '@/lib/push-send'
import { POST } from './route'

const USER = { id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' }
const DEVICE = (id: string) => ({ id, endpoint: `https://fcm.googleapis.com/fcm/send/${id}-xxxxxxxxxxxx`, p256dh: 'p'.repeat(87), auth: 'a'.repeat(22) })

function authAs(user: unknown) {
  vi.mocked(createClient).mockResolvedValue({ auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) } } as never)
}

/** Abfrage-Builder: jede Methode gibt sich selbst zurück, `await` liefert das Ergebnis */
function builder(result: Record<string, unknown>) {
  const calls: { method: string; args: unknown[] }[] = []
  const proxy: Record<string, unknown> = new Proxy(
    {},
    {
      get(_t, prop: string) {
        if (prop === 'then') return (resolve: (v: unknown) => unknown) => resolve(result)
        if (prop === 'maybeSingle') return () => Promise.resolve(result)
        return (...args: unknown[]) => {
          calls.push({ method: prop, args })
          return proxy
        }
      },
    },
  )
  return { proxy, calls }
}

function service(tables: Record<string, ReturnType<typeof builder>>) {
  vi.mocked(createServiceClient).mockReturnValue({ from: (t: string) => (tables[t] ?? builder({ data: null, error: null })).proxy } as never)
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(configureWebPush).mockReturnValue(true)
})

describe('POST /api/push/test', () => {
  it('401 ohne Anmeldung, nichts wird gesendet', async () => {
    authAs(null)
    expect((await POST()).status).toBe(401)
    expect(sendPush).not.toHaveBeenCalled()
  })

  it('409, wenn noch kein Gerät angemeldet ist', async () => {
    authAs(USER)
    service({ push_subscriptions: builder({ data: [], error: null }), profiles: builder({ data: { department_id: null }, error: null }) })
    const res = await POST()
    expect(res.status).toBe(409)
    expect(sendPush).not.toHaveBeenCalled()
  })

  it('schickt nur an die eigenen Geräte und meldet nur Zahlen', async () => {
    authAs(USER)
    const subs = builder({ data: [DEVICE('1'), DEVICE('2')], error: null })
    service({ push_subscriptions: subs, profiles: builder({ data: { department_id: null }, error: null }) })
    vi.mocked(sendPush).mockResolvedValueOnce('ok').mockResolvedValueOnce('error')
    const res = await POST()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ devices: 2, delivered: 1, gone: 0, failed: 1 })
    expect(subs.calls.find((c) => c.method === 'eq')!.args).toEqual(['user_id', USER.id])
    expect(vi.mocked(sendPush).mock.calls[0][1]).toMatchObject({ body: expect.stringContaining('Test-Meldung'), url: '/quiz' })
  })

  it('abgemeldetes Gerät (410) wird gelöscht, nur beim eigenen Konto', async () => {
    authAs(USER)
    const subs = builder({ data: [DEVICE('1')], error: null })
    service({ push_subscriptions: subs, profiles: builder({ data: { department_id: null }, error: null }) })
    vi.mocked(sendPush).mockResolvedValue('gone')
    const body = await (await POST()).json()
    expect(body).toEqual({ devices: 1, delivered: 0, gone: 1, failed: 0 })
    expect(subs.calls.some((c) => c.method === 'delete')).toBe(true)
    expect(subs.calls.filter((c) => c.method === 'eq').map((c) => c.args)).toContainEqual(['user_id', USER.id])
  })

  it('fehlende oder ungültige Schlüssel: 503 ohne technische Details', async () => {
    authAs(USER)
    service({ push_subscriptions: builder({ data: [DEVICE('1')], error: null }), profiles: builder({ data: { department_id: null }, error: null }) })
    vi.mocked(configureWebPush).mockImplementation(() => {
      throw new Error('Vapid public key must be a URL safe Base 64')
    })
    const res = await POST()
    expect(res.status).toBe(503)
    expect(JSON.stringify(await res.json())).not.toContain('Base 64')
    expect(sendPush).not.toHaveBeenCalled()
  })

  it('Datenbankfehler: 500 ohne technische Details', async () => {
    authAs(USER)
    service({ push_subscriptions: builder({ data: null, error: { message: 'secret detail' } }), profiles: builder({ data: null, error: null }) })
    const res = await POST()
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain('secret detail')
  })
})
