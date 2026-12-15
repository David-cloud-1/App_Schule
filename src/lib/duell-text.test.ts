import { describe, it, expect } from 'vitest'
import {
  antwortZeitText,
  belohnungText,
  bilanzLeer,
  bilanzText,
  einladungsLink,
  einladungsText,
  ergebnisKopf,
  feiertSieg,
  ergebnisKartenText,
  fehlerText,
  herausforderungsText,
  heuteHinweise,
  vieleDuelleWartenText,
  vieleErgebnisseText,
  offeneDuelleAnzeige,
  offeneDuelleText,
  paarBilanzText,
  paarBilanzVorlesen,
  restzeitKnapp,
  restzeitText,
} from './duell-text'
import type { DuelCard, DuelView } from './duell'

const NOW = Date.parse('2026-12-14T12:00:00Z')
const at = (ms: number) => new Date(NOW + ms).toISOString()
const H = 3_600_000
const M = 60_000

describe('restzeitText', () => {
  it('Stunden und Minuten', () => expect(restzeitText(at(23 * H + 12 * M), NOW)).toBe('noch 23 h 12 min'))
  it('volle Stunden ohne Minuten', () => expect(restzeitText(at(5 * H), NOW)).toBe('noch 5 h'))
  it('nur Minuten unter einer Stunde', () => expect(restzeitText(at(12 * M), NOW)).toBe('noch 12 min'))
  it('unter einer Minute', () => expect(restzeitText(at(20_000), NOW)).toBe('noch weniger als 1 min'))
  it('abgelaufen', () => expect(restzeitText(at(-1), NOW)).toBe('abgelaufen'))
  it('ohne Frist', () => expect(restzeitText(null, NOW)).toBeNull())
  it('knapp unter 3 Stunden', () => {
    expect(restzeitKnapp(at(2 * H), NOW)).toBe(true)
    expect(restzeitKnapp(at(4 * H), NOW)).toBe(false)
    expect(restzeitKnapp(at(-H), NOW)).toBe(false)
    expect(restzeitKnapp(null, NOW)).toBe(false)
  })
})

describe('Bilanz', () => {
  it('Einzahl und Mehrzahl', () => {
    expect(bilanzText({ wins: 12, losses: 5, draws: 1 })).toBe('12 Siege · 5 Niederlagen · 1 Unentschieden')
    expect(bilanzText({ wins: 1, losses: 1, draws: 0 })).toBe('1 Sieg · 1 Niederlage · 0 Unentschieden')
  })
  it('leer', () => {
    expect(bilanzLeer({ wins: 0, losses: 0, draws: 0 })).toBe(true)
    expect(bilanzLeer({ wins: 0, losses: 0, draws: 1 })).toBe(false)
  })
  it('gegen eine Person', () => {
    expect(paarBilanzText({ wins: 3, losses: 1, draws: 2 })).toBe('3 : 1')
    expect(paarBilanzVorlesen({ wins: 3, losses: 1, draws: 0 })).toBe('3 Siege, 1 Niederlage')
    expect(paarBilanzVorlesen({ wins: 1, losses: 2, draws: 2 })).toBe('1 Sieg, 2 Niederlagen, 2 Unentschieden')
  })
})

describe('Navigation', () => {
  it('Vorlesetext', () => {
    expect(offeneDuelleText(1)).toBe('1 offenes Duell')
    expect(offeneDuelleText(3)).toBe('3 offene Duelle')
  })
  it('Zahl ab 10 gekürzt', () => {
    expect(offeneDuelleAnzeige(3)).toBe('3')
    expect(offeneDuelleAnzeige(9)).toBe('9')
    expect(offeneDuelleAnzeige(10)).toBe('9+')
  })
})

describe('Antwortzeit und Link', () => {
  it('Sekunden mit Komma', () => expect(antwortZeitText(4200, false)).toBe('4,2 s'))
  it('Zeitablauf', () => {
    expect(antwortZeitText(null, true)).toBe('Zeit abgelaufen')
    expect(antwortZeitText(null, false)).toBe('Zeit abgelaufen')
  })
  it('Einladungslink enthält nur den Code', () => {
    expect(einladungsLink('https://app.example/', 'abc_DEF-1234567890')).toBe(
      'https://app.example/duell/einladung/abc_DEF-1234567890',
    )
  })
  it('Einladungstext nennt Fach und Frist, aber keinen Namen', () => {
    expect(einladungsText('Speditionelle Prozesse')).toContain('Speditionelle Prozesse')
    expect(einladungsText(null)).toContain('24 Stunden')
  })
})

type KopfInput = Pick<DuelView, 'outcome' | 'end_kind' | 'role' | 'me' | 'other'>
const kopf = (over: Partial<KopfInput>): KopfInput => ({
  outcome: null,
  end_kind: 'played',
  role: 'challenger',
  me: { id: 'a', name: 'Ich', phase: 'finished', points: 300 },
  other: { id: 'b', name: 'Lena', points: 250 },
  ...over,
})

describe('ergebnisKopf', () => {
  it('Sieg', () => expect(ergebnisKopf(kopf({ outcome: 'win' }))).toMatchObject({ tone: 'win', title: 'Du hast gewonnen!' }))
  it('Niederlage nennt den Sieger', () =>
    expect(ergebnisKopf(kopf({ outcome: 'loss' }))).toMatchObject({ tone: 'loss', title: 'Lena gewinnt' }))
  it('Unentschieden', () => expect(ergebnisKopf(kopf({ outcome: 'draw' }))).toMatchObject({ tone: 'draw', title: 'Unentschieden' }))
  it('kampfloser Sieg', () =>
    expect(ergebnisKopf(kopf({ outcome: 'walkover', end_kind: 'walkover' }))).toMatchObject({ tone: 'win', title: 'Kampfloser Sieg' }))
  it('kampflose Niederlage für den, der nicht gespielt hat', () =>
    expect(ergebnisKopf(kopf({ outcome: 'loss', end_kind: 'walkover' }))).toMatchObject({
      tone: 'loss',
      title: 'Lena gewinnt kampflos',
    }))
  it('nie angenommen', () =>
    expect(ergebnisKopf(kopf({ outcome: 'unclaimed', end_kind: 'unclaimed', other: { id: null, name: null, points: null } }))).toMatchObject({
      tone: 'neutral',
      title: 'Niemand hat angenommen',
    }))
  it('ohne Namen des Gegners', () =>
    expect(ergebnisKopf(kopf({ outcome: 'loss', other: { id: 'b', name: null, points: 1 } })).title).toBe('Dein Gegner gewinnt'))
})

describe('Belohnung und Feier', () => {
  it('gewährt', () => expect(belohnungText({ status: 'granted', xp: 50, coins: 18 }, 'Münzen')).toBe('+50 XP · +18 Münzen'))
  it('ohne Münzen', () => expect(belohnungText({ status: 'granted', xp: 10, coins: 0 }, 'Münzen')).toBe('+10 XP'))
  it('Tagesgrenze erreicht', () =>
    expect(belohnungText({ status: 'limited', xp: 0, coins: 0 }, 'Münzen')).toBe(
      'Heute keine Belohnung mehr für Duelle – spielen geht weiter.',
    ))
  it('noch offen oder ohne', () => {
    expect(belohnungText({ status: 'pending', xp: 0, coins: 0 }, 'Münzen')).toBeNull()
    expect(belohnungText(null, 'Münzen')).toBeNull()
  })
  it('gefeiert wird nur ein Sieg', () => {
    expect(feiertSieg('win')).toBe(true)
    expect(feiertSieg('walkover')).toBe(true)
    expect(feiertSieg('loss')).toBe(false)
    expect(feiertSieg('draw')).toBe(false)
    expect(feiertSieg(null)).toBe(false)
  })
})

describe('fehlerText', () => {
  it('nimmt den Satz des Servers bei Fehlern des Nutzers', () =>
    expect(fehlerText(409, 'Dieses Duell hat schon einen Gegner')).toBe('Dieses Duell hat schon einen Gegner'))
  it('kein Netz', () => expect(fehlerText(0)).toContain('Keine Verbindung'))
  it('Serverfehler ohne technische Texte', () => expect(fehlerText(500, 'boom: stack')).not.toContain('boom'))
})

const karte = (id: string, over: Partial<DuelCard> = {}): DuelCard => ({
  id,
  match_kind: 'link',
  role: 'opponent',
  other: { id: 'x', name: 'Lena' },
  subject_code: 'STG',
  subject_name: 'Speditionelle Prozesse',
  deadline_at: null,
  my_points: null,
  invite_code: null,
  outcome: null,
  stake: 0,
  needs_accept: false,
  ...over,
})

describe('heuteHinweise (PROJ-159)', () => {
  it('ohne Duelle keine Karten', () => {
    expect(heuteHinweise({ waiting_for_me: [], new_results: [] })).toEqual([])
  })
  it('bis zu zwei Duelle als einzelne Karten', () => {
    const r = heuteHinweise({ waiting_for_me: [karte('1'), karte('2')], new_results: [] })
    expect(r.map((x) => x.kind)).toEqual(['spielen', 'spielen'])
  })
  it('drei Duelle werden zu einer Sammelkarte', () => {
    const r = heuteHinweise({ waiting_for_me: [karte('1'), karte('2'), karte('3')], new_results: [] })
    expect(r).toEqual([{ kind: 'spielen-viele', count: 3 }])
  })
  it('Ergebnisse folgen nach den wartenden Duellen und werden ebenso zusammengefasst', () => {
    const r = heuteHinweise({
      waiting_for_me: [karte('1')],
      new_results: [karte('a'), karte('b'), karte('c')],
    })
    expect(r.map((x) => x.kind)).toEqual(['spielen', 'ergebnis-viele'])
  })
  it('Texte', () => {
    expect(vieleDuelleWartenText(3)).toBe('3 Duelle warten auf dich')
    expect(vieleErgebnisseText(4)).toBe('4 neue Duell-Ergebnisse')
    expect(herausforderungsText(karte('1'))).toBe('Lena fordert dich heraus')
    expect(herausforderungsText(karte('1', { other: { id: null, name: null } }))).toBe('Jemand fordert dich heraus')
    expect(herausforderungsText(karte('1', { role: 'challenger' }))).toBe('Deine Runde gegen Lena läuft noch')
    expect(ergebnisKartenText(karte('1', { role: 'challenger' }))).toBe('Lena hat gespielt – sieh dir das Ergebnis an')
    expect(ergebnisKartenText(karte('1'))).toBe('Dein Duell gegen Lena ist ausgewertet')
  })
})
