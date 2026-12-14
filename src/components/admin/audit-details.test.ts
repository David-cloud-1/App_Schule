import { describe, it, expect } from 'vitest'
import { auditChangeLines } from './audit-details'

describe('auditChangeLines (PROJ-127)', () => {
  it('liest alt/neu aus changes', () => {
    expect(auditChangeLines({ changes: { price: { alt: 10, neu: 20 } } })).toEqual([
      { label: 'Preis', alt: '10', neu: '20' },
    ])
  })
  it('liest Sperre, Bereich und from/to', () => {
    expect(auditChangeLines({ gesperrt: { alt: false, neu: true } })).toEqual([{ label: 'Gesperrt', alt: 'nein', neu: 'ja' }])
    expect(auditChangeLines({ from: 'student', to: 'teacher' })).toEqual([{ label: 'Rolle', alt: 'Azubi', neu: 'Lehrkraft' }])
    expect(auditChangeLines({ from: 'linked', to: 'main' })).toEqual([{ label: 'Wert', alt: 'linked', neu: 'main' }])
  })
  it('zeigt Ergebnisse von Sammel- und Abschluss-Aktionen', () => {
    expect(auditChangeLines({ total: 73, skipped: 0, imported: 73 })).toEqual([
      { label: 'Importiert', alt: null, neu: '73' },
      { label: 'Übersprungen', alt: null, neu: '0' },
      { label: 'Insgesamt', alt: null, neu: '73' },
    ])
    expect(auditChangeLines({ closed: 1, result: 'korrigiert', silent: false })).toEqual([
      { label: 'Abgeschlossen', alt: null, neu: '1' },
      { label: 'Ergebnis', alt: null, neu: 'korrigiert' },
    ])
  })
  it('zeigt beim Anlegen nur neue Werte', () => {
    expect(auditChangeLines({ neu: { name: 'Kran' } })).toEqual([{ label: 'Name', alt: null, neu: 'Kran' }])
  })
  it('kommt mit leeren Details aus', () => {
    expect(auditChangeLines(null)).toEqual([])
    expect(auditChangeLines({ pflichtwechsel: true })).toEqual([])
  })
})
