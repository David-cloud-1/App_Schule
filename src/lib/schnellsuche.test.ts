import { describe, it, expect } from 'vitest'
import { eintragRang, falten, hervorheben, passtWoerter, saeubern, sucheInhalte, relevanteWoerter } from './schnellsuche'

describe('Schnellsuche – Texthilfen (PROJ-141)', () => {
  it('säubert Leerzeichen und begrenzt auf 100 Zeichen', () => {
    expect(saeubern('  Fracht   brief ')).toBe('Fracht brief')
    expect(saeubern('x'.repeat(500))).toHaveLength(100)
  })

  it('sucht Inhalte erst ab 2 Zeichen, nie nur bei Leerzeichen', () => {
    expect(sucheInhalte('a')).toBe(false)
    expect(sucheInhalte('    ')).toBe(false)
    expect(sucheInhalte('ab')).toBe(true)
  })

  it('behandelt Umlaute wie ae/oe/ue/ss', () => {
    expect(falten('Prüfung Straße')).toBe('pruefung strasse')
    expect(hervorheben('Die Prüfung', 'pruefung')).toEqual([
      { text: 'Die ', treffer: false },
      { text: 'Prüfung', treffer: true },
    ])
    expect(hervorheben('Fuer', 'für')).toEqual([{ text: 'Fuer', treffer: true }])
  })

  it('nimmt % und _ wörtlich', () => {
    expect(hervorheben('100% sicher', '%')[1]).toEqual({ text: '%', treffer: true })
  })

  it('ordnet Namensanfang vor Alltagswort, Name und Beschreibung', () => {
    const eintrag = { name: 'Abwesenheiten', woerter: ['krank'], beschreibung: 'Wer fehlt wann?' }
    expect(eintragRang('abw', eintrag)).toBe(0)
    expect(eintragRang('Krank', eintrag)).toBe(1)
    expect(eintragRang('heiten', eintrag)).toBe(2)
    expect(eintragRang('fehlt wann', eintrag)).toBe(3)
    expect(eintragRang('fehlt nie', eintrag)).toBeNull()
  })
})

describe('passtWoerter (Listen wie die Schnellsuche, PROJ-141 BUG-8)', () => {
  it('jedes Wort in einem der Texte, Groß/Klein und ä/ae egal', () => {
    expect(passtWoerter('max muell', 'Max Müller', null)).toBe(true)
    expect(passtWoerter('müller sp10', 'Max Mueller', 'SP10C')).toBe(true)
    expect(passtWoerter('max meier', 'Max Müller')).toBe(false)
    expect(passtWoerter('  ', 'egal')).toBe(true)
  })
})

describe('Sonderzeichen in Listen (BUG-11)', () => {
  it('zählen neben Wörtern nicht, allein schon', () => {
    expect(relevanteWoerter('Zoll & Export')).toBe('Zoll Export')
    expect(relevanteWoerter('§')).toBe('§')
    expect(passtWoerter('Zoll & Export', 'Zoll und Export')).toBe(true)
    expect(passtWoerter('§', 'Frachtrecht')).toBe(false)
  })
})
