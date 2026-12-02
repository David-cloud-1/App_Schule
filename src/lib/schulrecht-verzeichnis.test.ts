import { describe, it, expect } from 'vitest'
import verzeichnis from './schulrecht-verzeichnis.json'

/**
 * PROJ-141: Inhaltsverzeichnis des Schulrechts für die Schnellsuche. Erzeugt mit
 * `npm run schulrecht:verzeichnis` aus dem Kern; nach jeder Pflege der Aufbereitung neu erzeugen.
 */
describe('Schulrecht-Verzeichnis', () => {
  const normen = verzeichnis.normen as string[][]

  it('ist da und nicht leer', () => {
    expect(verzeichnis.quellen.length).toBeGreaterThanOrEqual(5)
    expect(normen.length).toBeGreaterThan(100)
  })

  it('jede Stelle hat Kürzel einer bekannten Quelle, Nummer und Überschrift – keinen Wortlaut', () => {
    const kuerzel = new Set(verzeichnis.quellen.map((q) => q.kuerzel))
    for (const n of normen) {
      expect(n).toHaveLength(3)
      expect(kuerzel.has(n[0])).toBe(true)
      expect(n[1].trim()).not.toBe('')
      expect(n[2].length).toBeLessThan(300)
    }
  })

  it('Stellen sind eindeutig (Kürzel + Nummer)', () => {
    const schluessel = normen.map((n) => `${n[0]} ${n[1]}`)
    expect(new Set(schluessel).size).toBe(schluessel.length)
  })
})
