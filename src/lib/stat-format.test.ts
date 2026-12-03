import { describe, expect, it } from 'vitest'
import { compactNumber, currencyWord } from './stat-format'

describe('compactNumber (PROJ-147, B96)', () => {
  it('schreibt bis 9.999 aus', () => {
    expect(compactNumber(0)).toBe('0')
    expect(compactNumber(930)).toBe('930')
    expect(compactNumber(9999)).toBe('9.999')
  })
  it('kürzt ab 10.000 und rundet nie auf', () => {
    expect(compactNumber(10_000)).toBe('10 Tsd.')
    expect(compactNumber(25_830)).toBe('25,8 Tsd.')
    expect(compactNumber(99_999)).toBe('99,9 Tsd.')
    expect(compactNumber(250_400)).toBe('250 Tsd.')
    expect(compactNumber(1_250_000)).toBe('1,2 Mio.')
  })
})

describe('currencyWord (PROJ-147, BUG-3)', () => {
  it('kürzt die Währung des Bereichs', () => {
    expect(currencyWord('Frachtmünzen')).toBe('Münzen')
    expect(currencyWord('Reisetaler')).toBe('Taler')
    expect(currencyWord('Sterne')).toBe('Sterne')
    expect(currencyWord(null)).toBe('Münzen')
  })
})
