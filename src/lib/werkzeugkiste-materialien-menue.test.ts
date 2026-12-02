import { describe, expect, it } from 'vitest'
import { menueGruppen, type MenueLage } from './werkzeugkiste-materialien-menue'

const lage = (extra: Partial<MenueLage> = {}): MenueLage => ({
  entwurf: false, interaktiv: true, format: 'seite', hatVorschau: true, hatAntwort: true, eigene: false, ...extra,
})

describe('⋯-Menü (PROJ-143)', () => {
  it('Interaktive Seite: vier Gruppen, 7 Einträge', () => {
    expect(menueGruppen(lage())).toEqual([['loesungen', 'umbenennen'], ['teilen'], ['ueberarbeiten', 'anderes', 'antwort'], ['loeschen']])
  })
  it('H5P mit Vorschau: Vorschau statt Lösungen, höchstens 7', () => {
    const g = menueGruppen(lage({ interaktiv: false, format: 'h5p' }))
    expect(g[0]).toEqual(['vorschau', 'umbenennen'])
    expect(g.flat()).toHaveLength(7)
  })
  it('H5P ohne Vorschau behält den ausgegrauten Lösungs-Hinweis', () => {
    expect(menueGruppen(lage({ interaktiv: false, format: 'h5p', hatVorschau: false }))[0]).toEqual(['loesungen', 'umbenennen'])
  })
  it('Eigene Seite: 4 Einträge ohne leere Gruppe', () => {
    expect(menueGruppen(lage({ eigene: true }))).toEqual([['loesungen', 'umbenennen'], ['teilen'], ['loeschen']])
  })
  it('Entwurf: nur Löschen', () => {
    expect(menueGruppen(lage({ entwurf: true }))).toEqual([['loeschen']])
  })
})
