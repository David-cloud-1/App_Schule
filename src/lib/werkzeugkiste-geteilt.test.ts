import { describe, expect, it } from 'vitest'
import { geteiltText, kollegiumText } from './werkzeugkiste-geteilt'

const regal = (stufe: 'alle' | 'fachbereich' | 'ausgewaehlte', personen = 0, entnommen = false) => ({ stufe, personen, bereiche: 1, entnommen })

describe('Spalte „Geteilt“ (PROJ-155)', () => {
  it('nennt das Kollegium in Klartext', () => {
    expect(kollegiumText(null)).toBeNull()
    expect(kollegiumText(regal('alle'))).toBe('Kollegium (alle)')
    expect(kollegiumText(regal('fachbereich'))).toBe('Kollegium (Bereich)')
    expect(kollegiumText(regal('ausgewaehlte', 1))).toBe('Kollegium (1 Person)')
    expect(kollegiumText(regal('ausgewaehlte', 3))).toBe('Kollegium (3 Personen)')
    expect(kollegiumText(regal('alle', 0, true))).toBe('Kollegium (vom Admin entnommen)')
  })

  it('fügt alles an einer Stelle zusammen', () => {
    expect(geteiltText({ regal: regal('alle'), oeffentlich: { aufrufe: 2 }, loesungsLink: true })).toBe('Kollegium (alle) · Azubi-Link · Lösungen-Link')
    expect(geteiltText({ oeffentlich: { aufrufe: 0 } })).toBe('Azubi-Link')
    expect(geteiltText({ regal: regal('fachbereich') })).toBe('Kollegium (Bereich)')
  })

  it('nichts geteilt: null (Tabelle zeigt „—“, Karte keine Zeile)', () => {
    expect(geteiltText({})).toBeNull()
    expect(geteiltText({ regal: null, oeffentlich: null, loesungsLink: false })).toBeNull()
  })
})
