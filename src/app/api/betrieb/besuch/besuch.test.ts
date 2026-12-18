import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeClient, type FakeDb } from '@/lib/__fixtures__/fake-supabase'
import type { BetriebStand } from '@/lib/betrieb-stand'

vi.mock('@/lib/supabase-server', () => ({ createClient: vi.fn(), createServiceClient: vi.fn() }))
vi.mock('@/lib/betrieb-stand-server', () => ({ ladeBetriebStand: vi.fn() }))

import { createClient, createServiceClient } from '@/lib/supabase-server'
import { ladeBetriebStand } from '@/lib/betrieb-stand-server'
import { GET as besuchGET } from './[id]/route'
import { PUT as reaktionPUT } from './[id]/reaktion/route'
import { GET as besucherGET } from '../besucher/route'
import { POST as gesehenPOST } from '../besucher/gesehen/route'
import { PATCH as schalterPATCH } from '../../profile/betrieb-besuche/route'
import { GET as cronGET } from '../../cron/duell-abrechnen/route'
import { BESUCH_MAX_PRO_TAG, GENUG_BESUCHT, NICHT_BESUCHBAR } from '@/lib/betrieb-besuch'
import { ladeBesuchsZahlen } from '@/lib/betrieb-besuch-server'

const SPED = 'dep-sped'
const TOUR = 'dep-tour'
const ICH = 'a0000000-0000-4000-8000-000000000001'
const LENA = 'a0000000-0000-4000-8000-000000000002'
const MAX = 'a0000000-0000-4000-8000-000000000003'
const TOURI = 'a0000000-0000-4000-8000-000000000004'
const LEHRKRAFT = 'a0000000-0000-4000-8000-000000000005'

let db: FakeDb
let gesperrt: Set<string>
/** platzierte Gegenstände je Person */
let platziert: Record<string, number>

function profil(id: string, department: string, extra: Record<string, unknown> = {}) {
  return {
    id,
    department_id: department,
    role: 'student',
    display_name: `Klarname ${id.slice(-1)}`,
    pseudonym: `Pseudo-${id.slice(-1)}`,
    show_real_name: false,
    total_xp: 0,
    leaderboard_opt_out: false,
    betrieb_besuche_erlaubt: true,
    betrieb_besucher_gesehen_at: null,
    ...extra,
  }
}

const WELT: BetriebStand = {
  seite: 6,
  bis_naechstes_land: 2,
  items: [
    { id: 'i1', name: 'Lkw', description: 'Preisinfo', category: 'f', icon_key: 'lkw', icon: null, rarity: 'standard', x: 1, y: 1, lebewesen: false },
    { id: 'i2', name: 'Kiste', description: 'Lager', category: 'f', icon_key: 'kiste', icon: null, rarity: 'standard', x: null, y: null, lebewesen: false },
  ],
}

function anmelden(userId: string | null) {
  vi.mocked(createClient).mockResolvedValue({
    auth: { getUser: vi.fn(async () => ({ data: { user: userId ? { id: userId } : null } })) },
  } as never)
}

function service() {
  return {
    ...createFakeClient(db),
    auth: {
      admin: {
        getUserById: async (id: string) => ({
          data: { user: { id, banned_until: gesperrt.has(id) ? '2999-01-01T00:00:00Z' : null } },
        }),
      },
    },
  }
}

/** Nachbau der Datenbank-Funktion `betrieb_besuch_eintragen` (Migration PROJ-162) */
function besuchEintragen(args: Record<string, unknown>) {
  const tabelle = (db.tables.betrieb_besuche ??= [])
  const { p_besucher, p_besitzer, p_tag, p_zeit, p_max, p_reaktion_setzen, p_reaktion } = args as {
    p_besucher: string
    p_besitzer: string
    p_tag: string
    p_zeit: string
    p_max: number
    p_reaktion_setzen: boolean
    p_reaktion: string | null
  }
  if (p_reaktion != null && !['daumen', 'feuer', 'wow', 'lkw'].includes(p_reaktion)) {
    return { data: null, error: { message: 'check_violation' } }
  }
  const vorhanden = tabelle.find((r) => r.besucher_id === p_besucher && r.besitzer_id === p_besitzer && r.tag === p_tag)
  if (!vorhanden) {
    const anzahl = tabelle.filter((r) => r.besucher_id === p_besucher && r.tag === p_tag).length
    if (anzahl >= p_max) return { data: 'genug', error: null }
    tabelle.push({
      besucher_id: p_besucher,
      besitzer_id: p_besitzer,
      tag: p_tag,
      erster_besuch_at: p_zeit,
      letzter_besuch_at: p_zeit,
      reaktion: p_reaktion_setzen ? p_reaktion : null,
      reaktion_at: p_reaktion_setzen && p_reaktion ? p_zeit : null,
    })
    return { data: 'ok', error: null }
  }
  vorhanden.letzter_besuch_at = p_zeit
  if (p_reaktion_setzen) {
    vorhanden.reaktion = p_reaktion
    vorhanden.reaktion_at = p_reaktion ? p_zeit : null
  }
  return { data: 'ok', error: null }
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const besuch = (id: string) => besuchGET(new Request(`http://x/api/betrieb/besuch/${id}`), ctx(id))
const reagiere = (id: string, reaktion: unknown) =>
  reaktionPUT(
    new Request(`http://x/api/betrieb/besuch/${id}/reaktion`, { method: 'PUT', body: JSON.stringify({ reaktion }) }),
    ctx(id),
  )
const zeilen = () => db.tables.betrieb_besuche ?? []

beforeEach(() => {
  vi.clearAllMocks()
  gesperrt = new Set()
  platziert = { [LENA]: 5, [MAX]: 7, [TOURI]: 9, [LEHRKRAFT]: 9, [ICH]: 9 }
  db = {
    tables: {
      profiles: [
        profil(ICH, SPED),
        profil(LENA, SPED),
        profil(MAX, SPED, { show_real_name: true }),
        profil(TOURI, TOUR),
        profil(LEHRKRAFT, SPED, { role: 'teacher' }),
      ],
      betrieb_besuche: [],
    },
    unique: {},
    rpc: (name, args) => {
      if (name === 'betrieb_besuch_eintragen') return besuchEintragen(args)
      if (name !== 'betrieb_platziert_anzahl') return { data: null, error: { message: `unbekannt: ${name}` } }
      const ids = args.p_ids as string[]
      return { data: ids.filter((id) => platziert[id] != null).map((id) => ({ user_id: id, anzahl: platziert[id] })), error: null }
    },
  }
  vi.mocked(createServiceClient).mockImplementation(() => service() as never)
  vi.mocked(ladeBetriebStand).mockResolvedValue(WELT)
  anmelden(ICH)
})

afterEach(() => vi.useRealTimers())

describe('GET /api/betrieb/besuch/[id]', () => {
  it('401 ohne Anmeldung', async () => {
    anmelden(null)
    expect((await besuch(LENA)).status).toBe(401)
  })

  it('zeigt die Welt nur zum Ansehen und trägt den Besuch ein', async () => {
    const res = await besuch(LENA)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.besitzer).toEqual({ id: LENA, name: 'Pseudo-2', level: expect.any(Number) })
    expect(body.reaktion).toBeNull()
    // kein Lager, keine Beschreibung/Preise, kein Land-Fortschritt
    expect(body.welt.items.map((i: { id: string }) => i.id)).toEqual(['i1'])
    expect(JSON.stringify(body)).not.toMatch(/Preisinfo|Klarname|coin|price|department/)
    expect(body.welt.bis_naechstes_land).toBeNull()
    expect(zeilen()).toHaveLength(1)
    expect(zeilen()[0]).toMatchObject({ besucher_id: ICH, besitzer_id: LENA, reaktion: null })
  })

  it('zeigt den Klarnamen nur, wenn die Person ihn zeigt', async () => {
    expect((await (await besuch(MAX)).json()).besitzer.name).toBe('Klarname 3')
  })

  it('mehrmals am selben Tag = ein Besuch', async () => {
    await besuch(LENA)
    await besuch(LENA)
    await besuch(LENA)
    expect(zeilen()).toHaveLength(1)
  })

  it.each([
    ['ungültige Adresse', 'nicht-uuid'],
    ['eigener Betrieb', ICH],
    ['anderer Bereich', TOURI],
    ['Lehrkraft als Besitzer', LEHRKRAFT],
    ['unbekannte Person', 'a0000000-0000-4000-8000-000000000099'],
  ])('nicht besuchbar: %s – derselbe Satz, keine Welt, kein Eintrag', async (_name, id) => {
    const res = await besuch(id)
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: NICHT_BESUCHBAR })
    expect(ladeBetriebStand).not.toHaveBeenCalled()
    expect(zeilen()).toHaveLength(0)
  })

  it('nicht besuchbar unter 5 Gegenständen, bei Schalter aus, Opt-out oder Sperre', async () => {
    platziert[LENA] = 4
    expect((await besuch(LENA)).status).toBe(404)
    platziert[LENA] = 5

    const lena = db.tables.profiles.find((p) => p.id === LENA)!
    lena.betrieb_besuche_erlaubt = false
    expect((await besuch(LENA)).status).toBe(404)
    lena.betrieb_besuche_erlaubt = true

    lena.leaderboard_opt_out = true
    expect((await besuch(LENA)).status).toBe(404)
    lena.leaderboard_opt_out = false

    gesperrt.add(LENA)
    expect((await besuch(LENA)).status).toBe(404)
    gesperrt.clear()

    gesperrt.add(ICH)
    expect((await besuch(LENA)).status).toBe(404)
    expect(zeilen()).toHaveLength(0)
  })

  it('Lehrkräfte (auch in der Azubi-Ansicht) lösen keinen Besuch aus', async () => {
    anmelden(LEHRKRAFT)
    expect((await besuch(LENA)).status).toBe(404)
    expect(zeilen()).toHaveLength(0)
  })

  it('höchstens 20 verschiedene Betriebe am Tag, derselbe Betrieb geht weiter', async () => {
    const heute = new Intl.DateTimeFormat('sv', { timeZone: 'Europe/Berlin' }).format(new Date())
    db.tables.betrieb_besuche = Array.from({ length: BESUCH_MAX_PRO_TAG - 1 }, (_, i) => ({
      besucher_id: ICH,
      besitzer_id: `b0000000-0000-4000-8000-0000000000${String(i).padStart(2, '0')}`,
      tag: heute,
      reaktion: null,
    }))
    expect((await besuch(LENA)).status).toBe(200)
    const res = await besuch(MAX)
    expect(res.status).toBe(429)
    expect(await res.json()).toEqual({ error: GENUG_BESUCHT })
    expect((await besuch(LENA)).status).toBe(200)
    expect(zeilen()).toHaveLength(BESUCH_MAX_PRO_TAG)
  })
})

describe('PUT /api/betrieb/besuch/[id]/reaktion', () => {
  it('setzt, ersetzt und nimmt zurück – immer genau ein Eintrag', async () => {
    await besuch(LENA)
    expect((await reagiere(LENA, 'feuer')).status).toBe(200)
    expect(zeilen()[0].reaktion).toBe('feuer')

    await reagiere(LENA, 'daumen')
    expect(zeilen()).toHaveLength(1)
    expect(zeilen()[0].reaktion).toBe('daumen')

    // Seite neu laden zeigt meine Reaktion, ohne sie zu löschen
    expect((await (await besuch(LENA)).json()).reaktion).toBe('daumen')
    expect(zeilen()[0].reaktion).toBe('daumen')

    await reagiere(LENA, null)
    expect(zeilen()[0].reaktion).toBeNull()
    expect(zeilen()).toHaveLength(1)
  })

  it('Doppeltipp: zwei gleichzeitige Reaktionen ergeben einen Eintrag', async () => {
    await Promise.all([reagiere(LENA, 'wow'), reagiere(LENA, 'lkw')])
    expect(zeilen()).toHaveLength(1)
  })

  it('kein Freitext, keine fremden Werte', async () => {
    for (const r of ['Du bist doof', '🔥', 'herz', 42]) {
      expect((await reagiere(LENA, r)).status).toBe(400)
    }
    const kaputt = await reaktionPUT(
      new Request(`http://x/api/betrieb/besuch/${LENA}/reaktion`, { method: 'PUT', body: '{' }),
      ctx(LENA),
    )
    expect(kaputt.status).toBe(400)
    expect(zeilen()).toHaveLength(0)
  })

  it('Schalter inzwischen aus: Satz „nicht zu besuchen“, nichts gespeichert', async () => {
    await besuch(LENA)
    db.tables.profiles.find((p) => p.id === LENA)!.betrieb_besuche_erlaubt = false
    const res = await reagiere(LENA, 'feuer')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: NICHT_BESUCHBAR })
    expect(zeilen()[0].reaktion).toBeNull()
  })

  it('anderer Bereich und Lehrkraft dürfen nicht reagieren', async () => {
    expect((await reagiere(TOURI, 'feuer')).status).toBe(404)
    anmelden(LEHRKRAFT)
    expect((await reagiere(LENA, 'feuer')).status).toBe(404)
    expect(zeilen()).toHaveLength(0)
  })

  it('nach Mitternacht zählt die Reaktion für den neuen Tag', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-18T22:50:00Z')) // 23:50 Berlin
    await besuch(LENA)
    vi.setSystemTime(new Date('2026-12-18T23:10:00Z')) // 00:10 Berlin, neuer Tag
    await reagiere(LENA, 'feuer')
    expect(zeilen().map((z) => [z.tag, z.reaktion])).toEqual([
      ['2026-12-18', null],
      ['2026-12-19', 'feuer'],
    ])
  })
})

describe('GET /api/betrieb/besucher + POST …/gesehen', () => {
  async function besuchtVon(wer: string, reaktion?: string) {
    anmelden(wer)
    await besuch(LENA)
    if (reaktion) await reagiere(LENA, reaktion)
  }

  it('401 ohne Anmeldung', async () => {
    anmelden(null)
    expect((await besucherGET(new Request('http://x/api/betrieb/besucher'))).status).toBe(401)
    expect((await gesehenPOST()).status).toBe(401)
  })

  it('ohne Besuche: 0, keine Reaktionen, nicht neu', async () => {
    anmelden(LENA)
    expect(await (await besucherGET(new Request('http://x/api/betrieb/besucher'))).json()).toEqual({
      besuche: 0,
      reaktionen: [],
      neu: false,
    })
  })

  it('Karte zählt die eigenen Besuche, Liste zeigt angezeigte Namen, Öffnen setzt „Neu“ zurück', async () => {
    await besuchtVon(ICH, 'feuer')
    await besuchtVon(MAX, 'feuer')
    db.tables.profiles.find((p) => p.id === ICH)!.leaderboard_opt_out = true // Opt-out nach dem Besuch

    anmelden(LENA)
    const karte = await (await besucherGET(new Request('http://x/api/betrieb/besucher'))).json()
    expect(karte).toEqual({ besuche: 2, reaktionen: [{ reaktion: 'feuer', anzahl: 2 }], neu: true })

    const liste = await (await besucherGET(new Request('http://x/api/betrieb/besucher?liste=1'))).json()
    expect(liste.has_more).toBe(false)
    expect(liste.eintraege.map((e: { name: string }) => e.name).sort()).toEqual(['Klarname 3', 'Pseudo-1'])
    expect(liste.eintraege[0]).toMatchObject({ reaktion: 'feuer', tag_wort: 'heute', neu: true })
    expect(JSON.stringify(liste)).not.toMatch(/Klarname 1|besucher_id|a0000000/)

    expect((await gesehenPOST()).status).toBe(200)
    const danach = await (await besucherGET(new Request('http://x/api/betrieb/besucher'))).json()
    expect(danach.neu).toBe(false)
    expect(danach.besuche).toBe(2)
  })

  it('zeigt nur Besuche der letzten 7 Tage und nur die eigenen', async () => {
    db.tables.betrieb_besuche = [
      { besucher_id: ICH, besitzer_id: LENA, tag: '2000-01-01', reaktion: 'wow', erster_besuch_at: '2000-01-01T10:00:00Z', letzter_besuch_at: '2000-01-01T10:00:00Z' },
      { besucher_id: ICH, besitzer_id: MAX, tag: '2999-01-01', reaktion: 'wow', erster_besuch_at: '2999-01-01T10:00:00Z', letzter_besuch_at: '2999-01-01T10:00:00Z' },
    ]
    anmelden(LENA)
    expect((await (await besucherGET(new Request('http://x/api/betrieb/besucher'))).json()).besuche).toBe(0)
  })

  it('Schalter aus: eigene Besucher bleiben sichtbar', async () => {
    await besuchtVon(ICH, 'lkw')
    db.tables.profiles.find((p) => p.id === LENA)!.betrieb_besuche_erlaubt = false
    anmelden(LENA)
    expect((await (await besucherGET(new Request('http://x/api/betrieb/besucher'))).json()).besuche).toBe(1)
  })

  it('Liste seitenweise: 50 je Seite', async () => {
    const heute = new Intl.DateTimeFormat('sv', { timeZone: 'Europe/Berlin' }).format(new Date())
    db.tables.betrieb_besuche = Array.from({ length: 55 }, (_, i) => ({
      besucher_id: `c0000000-0000-4000-8000-0000000000${String(i).padStart(2, '0')}`,
      besitzer_id: LENA,
      tag: heute,
      reaktion: null,
      erster_besuch_at: new Date(Date.now() - i * 1000).toISOString(),
      letzter_besuch_at: new Date(Date.now() - i * 1000).toISOString(),
    }))
    anmelden(LENA)
    const s1 = await (await besucherGET(new Request('http://x/api/betrieb/besucher?liste=1'))).json()
    expect(s1.eintraege).toHaveLength(50)
    expect(s1.has_more).toBe(true)
    const s2 = await (await besucherGET(new Request('http://x/api/betrieb/besucher?liste=1&offset=50'))).json()
    expect(s2.eintraege).toHaveLength(5)
    expect(s2.has_more).toBe(false)
    expect((await besucherGET(new Request('http://x/api/betrieb/besucher?liste=1&offset=-3'))).status).toBe(400)
  })
})

describe('PATCH /api/profile/betrieb-besuche', () => {
  const patch = (body: unknown) =>
    schalterPATCH(new Request('http://x/api/profile/betrieb-besuche', { method: 'PATCH', body: JSON.stringify(body) }))

  it('401 ohne Anmeldung, 400 bei falscher Eingabe', async () => {
    anmelden(null)
    expect((await patch({ erlaubt: false })).status).toBe(401)
    anmelden(ICH)
    expect((await patch({ erlaubt: 'nein' })).status).toBe(400)
    expect((await patch({})).status).toBe(400)
  })

  it('schaltet nur das eigene Profil, danach sofort nicht besuchbar', async () => {
    anmelden(LENA)
    expect(await (await patch({ erlaubt: false })).json()).toEqual({ erlaubt: false })
    expect(db.tables.profiles.find((p) => p.id === LENA)!.betrieb_besuche_erlaubt).toBe(false)
    expect(db.tables.profiles.find((p) => p.id === ICH)!.betrieb_besuche_erlaubt).toBe(true)

    anmelden(ICH)
    expect((await besuch(LENA)).status).toBe(404)
  })
})

describe('Aufräumen und Zahlen', () => {
  it('die nächtliche Aufgabe löscht Besuche älter als 30 Tage', async () => {
    vi.stubEnv('CRON_SECRET', 'geheim')
    db.tables.duels = []
    db.tables.betrieb_besuche = [
      { besucher_id: ICH, besitzer_id: LENA, tag: '2000-01-01', reaktion: 'wow' },
      { besucher_id: ICH, besitzer_id: MAX, tag: '2999-01-01', reaktion: null },
    ]
    const res = await cronGET(new Request('http://x/api/cron/duell-abrechnen', { headers: { authorization: 'Bearer geheim' } }))
    expect(res.status).toBe(200)
    expect((await res.json()).besuche_aufgeraeumt).toBe(true)
    expect(zeilen().map((z) => z.tag)).toEqual(['2999-01-01'])
    vi.unstubAllEnvs()
  })

  it('Zahlen für die Nutzer-Detailseite', async () => {
    db.tables.betrieb_besuche = [
      { besucher_id: ICH, besitzer_id: LENA, tag: '2026-12-18', reaktion: 'wow' },
      { besucher_id: ICH, besitzer_id: MAX, tag: '2026-12-18', reaktion: null },
      { besucher_id: MAX, besitzer_id: ICH, tag: '2026-12-18', reaktion: 'lkw' },
    ]
    expect(await ladeBesuchsZahlen(service() as never, ICH)).toEqual({
      besucheBekommen: 1,
      besucheGemacht: 2,
      reaktionenGesendet: 1,
    })
  })
})
