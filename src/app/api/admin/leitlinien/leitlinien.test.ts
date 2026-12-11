import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
import { GET as GET_MEINE } from './meine/route'
import { PUT as PUT_ANHEFTEN } from './[slug]/anheften/route'
import { POST as POST_OFFEN } from './[slug]/geoeffnet/route'
import { GET as GET_PDF } from './[slug]/pdf/route'
import { LEITLINIEN } from '@/lib/leitlinien/inhalt'
import { existsSync } from 'node:fs'
import path from 'node:path'

vi.mock('../_lib/auth', () => ({ requireTeacherOrAdmin: vi.fn() }))
import { requireTeacherOrAdmin } from '../_lib/auth'

const SLUG = 'krank-und-gesundmeldung-personal'
const rpc = vi.fn()
const or = vi.fn()
const from = vi.fn(() => ({ select: () => ({ or: () => ({ limit: or }) }) }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
    error: null,
    user: { id: 'u1', email: undefined },
    supabase: { rpc, from } as never,
    role: 'teacher',
    isSuperAdmin: false,
    isDepartmentAdmin: false,
    suggestedDepartmentId: null,
  } as never)
})

const ctx = (slug = SLUG) => ({ params: Promise.resolve({ slug }) })
const put = (body: unknown) =>
  new NextRequest(`http://localhost/api/admin/leitlinien/${SLUG}/anheften`, {
    method: 'PUT',
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const pdf = (datei?: string, slug = SLUG) =>
  GET_PDF(new NextRequest(`http://localhost/api/admin/leitlinien/${slug}/pdf${datei ? `?datei=${datei}` : ''}`), ctx(slug))

function nichtAngemeldet(status: number) {
  vi.mocked(requireTeacherOrAdmin).mockResolvedValue({
    error: NextResponse.json({ error: status === 401 ? 'Unauthorized' : 'Forbidden' }, { status }),
    user: null,
    supabase: null,
  } as never)
}

describe('Zugriff: nur angemeldete Lehrer-Rollen', () => {
  it.each([401, 403])('antwortet mit %s, wenn die Anmeldung fehlt oder keine Lehrer-Rolle da ist', async (status) => {
    nichtAngemeldet(status)
    expect((await GET_MEINE()).status).toBe(status)
    expect((await PUT_ANHEFTEN(put({ angeheftet: true }), ctx())).status).toBe(status)
    expect((await POST_OFFEN(new Request('http://localhost', { method: 'POST' }), ctx())).status).toBe(status)
    expect((await pdf('original')).status).toBe(status)
    expect(rpc).not.toHaveBeenCalled()
  })
})

describe('GET meine', () => {
  it('liefert Angeheftet und Zuletzt sortiert, übersieht Unbekanntes', async () => {
    or.mockResolvedValue({
      data: [
        { leitlinie: 'teamstunden', angeheftet_am: '2026-12-01T10:00:00Z', zuletzt_am: '2026-12-05T10:00:00Z' },
        { leitlinie: SLUG, angeheftet_am: null, zuletzt_am: '2026-12-09T10:00:00Z' },
        { leitlinie: 'gibt-es-nicht-mehr', angeheftet_am: '2026-12-01T10:00:00Z', zuletzt_am: null },
        { leitlinie: 'aufsichtspflicht', angeheftet_am: '2026-12-03T10:00:00Z', zuletzt_am: null },
      ],
      error: null,
    })
    const res = await GET_MEINE()
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ angeheftet: ['aufsichtspflicht', 'teamstunden'], zuletzt: [SLUG, 'teamstunden'] })
    expect(res.headers.get('Cache-Control')).toContain('no-store')
  })

  it('antwortet bei Datenbankfehler mit einem verständlichen Satz', async () => {
    or.mockResolvedValue({ data: null, error: { code: 'XX000', message: 'geheim' } })
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const res = await GET_MEINE()
    expect(res.status).toBe(500)
    expect(JSON.stringify(await res.json())).not.toContain('geheim')
  })
})

describe('PUT anheften', () => {
  it('heftet an', async () => {
    rpc.mockResolvedValue({ data: true, error: null })
    const res = await PUT_ANHEFTEN(put({ angeheftet: true }), ctx())
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ angeheftet: true })
    expect(rpc).toHaveBeenCalledWith('leitlinie_anheften', { p_leitlinie: SLUG, p_angeheftet: true })
  })

  it('löst', async () => {
    rpc.mockResolvedValue({ data: false, error: null })
    expect(await (await PUT_ANHEFTEN(put({ angeheftet: false }), ctx())).json()).toEqual({ angeheftet: false })
  })

  it('beim elften Anheften: 409 mit dem Satz der Datenbank', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'LLM02', message: 'Du hast schon 10 Leitlinien angeheftet. Löse zuerst eine.' } })
    const res = await PUT_ANHEFTEN(put({ angeheftet: true }), ctx())
    expect(res.status).toBe(409)
    expect((await res.json()).error).toMatch(/10 Leitlinien/)
  })

  it('unbekannte Leitlinie: 404 ohne Datenbank', async () => {
    expect((await PUT_ANHEFTEN(put({ angeheftet: true }), ctx('gibt-es-nicht'))).status).toBe(404)
    expect(rpc).not.toHaveBeenCalled()
  })

  it.each([['kein JSON', 'kaputt'], ['falscher Typ', { angeheftet: 'ja' }], ['fremdes Feld', { angeheftet: true, x: 1 }], ['leer', {}]])(
    'ungültige Eingabe (%s): 400',
    async (_n, body) => {
      expect((await PUT_ANHEFTEN(put(body), ctx())).status).toBe(400)
      expect(rpc).not.toHaveBeenCalled()
    },
  )
})

describe('POST geöffnet', () => {
  it('trägt ein', async () => {
    rpc.mockResolvedValue({ data: null, error: null })
    const res = await POST_OFFEN(new Request('http://localhost', { method: 'POST' }), ctx())
    expect(res.status).toBe(200)
    expect(rpc).toHaveBeenCalledWith('leitlinie_geoeffnet', { p_leitlinie: SLUG })
  })

  it('unbekannte Leitlinie: 404', async () => {
    expect((await POST_OFFEN(new Request('http://localhost', { method: 'POST' }), ctx('x'))).status).toBe(404)
  })
})

describe('GET pdf', () => {
  it('jede Datei der Zuordnung liegt im privaten Ordner (und sonst keine)', () => {
    for (const l of LEITLINIEN) {
      expect(existsSync(path.join(process.cwd(), 'private/leitlinien', `${l.slug}.pdf`)), l.slug).toBe(l.pdf)
      l.formulare.forEach((_f, i) =>
        expect(existsSync(path.join(process.cwd(), 'private/leitlinien', `${l.slug}--formular-${i}.pdf`)), `${l.slug} Formular ${i}`).toBe(true),
      )
    }
  })

  it('liefert das Original mit lesbarem Namen', async () => {
    const res = await pdf('original', 'dienst-und-fortbildungsreise')
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('application/pdf')
    expect(decodeURIComponent(res.headers.get('Content-Disposition')!)).toContain('Leitlinie Dienst- und Fortbildungsreise.pdf')
    expect(res.headers.get('Cache-Control')).toContain('private')
    expect(Buffer.from(await res.arrayBuffer()).subarray(0, 4).toString()).toBe('%PDF')
  })

  it('liefert ein Formular, aber nur ein vorhandenes', async () => {
    expect((await pdf('formular-0', 'erste-hilfe-im-unterricht')).status).toBe(200)
    expect((await pdf('formular-1', 'erste-hilfe-im-unterricht')).status).toBe(404)
    expect((await pdf('formular-0')).status).toBe(404)
  })

  it('„Wahl Ausschüsse“ hat kein PDF (E4)', async () => {
    expect((await pdf('original', 'wahl-ausschuesse')).status).toBe(404)
  })

  it.each(['../../package.json', 'original/../x', 'formular-99', 'formular-0x', '%2e%2e'])('Dateiwahl „%s“ führt nie zu fremden Dateien', async (wahl) => {
    expect((await pdf(wahl)).status).toBe(404)
  })

  it('unbekannte Leitlinie oder Pfadtrick im Namen: 404', async () => {
    expect((await pdf('original', '../../etc/passwd')).status).toBe(404)
  })
})
