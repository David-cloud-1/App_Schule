import { describe, expect, it } from 'vitest'
import {
  hofAkkusativ,
  BESUCH_MIN_GEGENSTAENDE,
  ReaktionRequestSchema,
  anzeigeAb,
  aufbewahrenAb,
  fasseZusammen,
  istBesuchbar,
  tagWort,
  weltFuerBesucher,
  type BesuchPerson,
} from './betrieb-besuch'
import type { BetriebStand } from './betrieb-stand'

const ich: BesuchPerson = { id: 'a', role: 'student', department_id: 'sped' }
const lena: BesuchPerson = { id: 'b', role: 'student', department_id: 'sped', betrieb_besuche_erlaubt: true }

describe('istBesuchbar (PROJ-162)', () => {
  it('erlaubt Azubis im gleichen Bereich ab 5 Gegenständen', () => {
    expect(istBesuchbar({ besucher: ich, besitzer: lena, platziert: BESUCH_MIN_GEGENSTAENDE })).toBe(true)
  })

  it.each([
    ['unter 5 Gegenständen', { platziert: 4 }],
    ['anderer Bereich', { besitzer: { ...lena, department_id: 'tour' } }],
    ['Schalter aus', { besitzer: { ...lena, betrieb_besuche_erlaubt: false } }],
    ['Ranglisten-Opt-out', { besitzer: { ...lena, leaderboard_opt_out: true } }],
    ['Besitzer ist Lehrkraft', { besitzer: { ...lena, role: 'teacher' } }],
    ['Besucher ist Lehrkraft', { besucher: { ...ich, role: 'teacher' } }],
    ['Besucher ohne Bereich', { besucher: { ...ich, department_id: null }, besitzer: { ...lena, department_id: null } }],
    ['eigener Betrieb', { besitzer: { ...lena, id: 'a' } }],
    ['gesperrt', { gesperrt: true }],
    ['unbekannte Person', { besitzer: null }],
  ])('verweigert: %s', (_name, change) => {
    expect(istBesuchbar({ besucher: ich, besitzer: lena, platziert: 10, ...change })).toBe(false)
  })

  it('Schalter ohne Wert gilt als an (Standard)', () => {
    expect(istBesuchbar({ besucher: ich, besitzer: { ...lena, betrieb_besuche_erlaubt: null }, platziert: 5 })).toBe(true)
  })
})

describe('Reaktionen', () => {
  it('nimmt nur die vier festen Werte oder null', () => {
    expect(ReaktionRequestSchema.safeParse({ reaktion: 'feuer' }).success).toBe(true)
    expect(ReaktionRequestSchema.safeParse({ reaktion: null }).success).toBe(true)
    expect(ReaktionRequestSchema.safeParse({ reaktion: '🔥' }).success).toBe(false)
    expect(ReaktionRequestSchema.safeParse({ reaktion: 'Du bist doof' }).success).toBe(false)
    expect(ReaktionRequestSchema.safeParse({}).success).toBe(false)
  })
})

describe('weltFuerBesucher', () => {
  it('zeigt nur Gesetztes und Tiere, ohne Lager, Beschreibung und Land-Fortschritt', () => {
    const stand: BetriebStand = {
      seite: 8,
      bis_naechstes_land: 3,
      items: [
        { id: '1', name: 'Lkw', description: 'kostet viel', category: 'x', icon_key: 'lkw', icon: null, rarity: 'standard', x: 1, y: 2, lebewesen: false },
        { id: '2', name: 'Kiste', description: 'im Lager', category: 'x', icon_key: 'kiste', icon: null, rarity: 'standard', x: null, y: null, lebewesen: false },
        { id: '3', name: 'Hund', description: 'Tier', category: 'x', icon_key: 'hund', icon: null, rarity: 'standard', x: null, y: null, lebewesen: true },
      ],
    }
    const welt = weltFuerBesucher(stand)
    expect(welt.items.map((i) => i.id)).toEqual(['1', '3'])
    expect(welt.items.every((i) => i.description === '')).toBe(true)
    expect(welt.bis_naechstes_land).toBeNull()
    expect(welt.seite).toBe(8)
  })
})

describe('Zusammenfassung für „Heute“', () => {
  const zeile = (besucher: string, reaktion: string | null, erster = '2026-12-18T10:00:00Z') => ({
    besucher_id: besucher,
    tag: '2026-12-18',
    reaktion,
    erster_besuch_at: erster,
    letzter_besuch_at: erster,
  })

  it('zählt Besuche und Reaktionen, häufigste zuerst', () => {
    const u = fasseZusammen([zeile('a', 'daumen'), zeile('b', 'feuer'), zeile('c', 'feuer'), zeile('d', null)], null)
    expect(u.besuche).toBe(4)
    expect(u.reaktionen).toEqual([
      { reaktion: 'feuer', anzahl: 2 },
      { reaktion: 'daumen', anzahl: 1 },
    ])
    expect(u.neu).toBe(true)
  })

  it('„Neu“ nur bei Besuchen nach dem letzten Öffnen', () => {
    expect(fasseZusammen([zeile('a', null, '2026-12-18T09:00:00Z')], '2026-12-18T10:00:00Z').neu).toBe(false)
    expect(fasseZusammen([zeile('a', null, '2026-12-18T11:00:00Z')], '2026-12-18T10:00:00Z').neu).toBe(true)
  })

  it('ohne Besuche: nichts', () => {
    expect(fasseZusammen([], null)).toEqual({ besuche: 0, reaktionen: [], neu: false })
  })
})

describe('Tage', () => {
  it('7-Tage-Fenster und 30-Tage-Grenze', () => {
    expect(anzeigeAb('2026-12-18')).toBe('2026-12-12')
    expect(aufbewahrenAb('2026-12-18')).toBe('2026-11-19')
  })

  it('heute, gestern, Wochentag', () => {
    expect(tagWort('2026-12-18', '2026-12-18')).toBe('heute')
    expect(tagWort('2026-12-17', '2026-12-18')).toBe('gestern')
    expect(tagWort('2026-12-14', '2026-12-18')).toBe('Montag')
  })
})

describe('hofAkkusativ', () => {
  it('beugt Betrieb und Resort richtig', () => {
    expect(hofAkkusativ('Betrieb', 'mein')).toBe('meinen Betrieb')
    expect(hofAkkusativ('Resort', 'mein')).toBe('mein Resort')
    expect(hofAkkusativ('Resort', 'dein')).toBe('dein Resort')
    expect(hofAkkusativ('Hof', 'dein')).toBe('deinen Hof')
  })
})
