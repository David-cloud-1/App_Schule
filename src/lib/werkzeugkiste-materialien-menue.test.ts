import { describe, expect, it } from 'vitest'
import { menueGruppen, type MenueLage } from './werkzeugkiste-materialien-menue'

const lage = (extra: Partial<MenueLage> = {}): MenueLage => ({
  entwurf: false, interaktiv: true, format: 'seite', hatVorschau: true, hatAntwort: true, eigene: false, ...extra,
})

describe('⋯-Menü (PROJ-143, PROJ-155)', () => {
  it('Interaktive Seite: drei Gruppen Ansehen/Teilen · Erzeugen · Löschen', () => {
    expect(menueGruppen(lage())).toEqual([['loesungen', 'teilen', 'umbenennen'], ['ueberarbeiten', 'anderes', 'antwort'], ['loeschen']])
  })
  it('H5P mit Vorschau: Vorschau statt Lösungen', () => {
    const g = menueGruppen(lage({ interaktiv: false, format: 'h5p' }))
    expect(g[0]).toEqual(['vorschau', 'teilen', 'umbenennen'])
    expect(g.flat()).toHaveLength(7)
  })
  it('H5P ohne Vorschau behält den ausgegrauten Lösungs-Hinweis', () => {
    expect(menueGruppen(lage({ interaktiv: false, format: 'h5p', hatVorschau: false }))[0]).toEqual(['loesungen', 'teilen', 'umbenennen'])
  })
  it('Eigene Seite: keine KI-Einträge, keine leere Gruppe', () => {
    expect(menueGruppen(lage({ eigene: true }))).toEqual([['loesungen', 'teilen', 'umbenennen'], ['loeschen']])
  })
  it('Ohne Skript (Regal-Kopie, Skript entfernt): KI-Einträge fehlen, Antwort bleibt', () => {
    expect(menueGruppen(lage({ ohneSkript: true }))).toEqual([['loesungen', 'teilen', 'umbenennen'], ['antwort'], ['loeschen']])
    expect(menueGruppen(lage({ ohneSkript: true, hatAntwort: false }))).toEqual([['loesungen', 'teilen', 'umbenennen'], ['loeschen']])
  })
  it('höchstens drei Gruppen', () => {
    for (const l of [lage(), lage({ eigene: true }), lage({ ohneSkript: true }), lage({ interaktiv: false, format: 'h5p' })]) {
      expect(menueGruppen(l).length).toBeLessThanOrEqual(3)
    }
  })
  it('Entwurf: nur Löschen', () => {
    expect(menueGruppen(lage({ entwurf: true }))).toEqual([['loeschen']])
  })
})
