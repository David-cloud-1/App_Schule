import { describe, expect, it } from 'vitest'
import { duelName, shownName } from './display-name'

const base = { display_name: 'Lena Maier', pseudonym: 'Flinker Fuchs', show_real_name: false, role: 'student' }

describe('shownName (Rangliste)', () => {
  it('Pseudonym, außer der Klarname ist erlaubt', () => {
    expect(shownName(base)).toBe('Flinker Fuchs')
    expect(shownName({ ...base, show_real_name: true })).toBe('Lena Maier')
  })

  it('Lehrkräfte nie mit Klarnamen', () => {
    expect(shownName({ ...base, role: 'teacher', show_real_name: true })).toBe('Flinker Fuchs')
  })
})

describe('duelName (PROJ-159)', () => {
  it('ohne Opt-out wie in der Rangliste', () => {
    expect(duelName(base)).toBe('Flinker Fuchs')
    expect(duelName({ ...base, show_real_name: true })).toBe('Lena Maier')
  })

  it('Ranglisten-Opt-out erscheint als Pseudonym, auch mit erlaubtem Klarnamen (BUG-6)', () => {
    expect(duelName({ ...base, show_real_name: true, leaderboard_opt_out: true })).toBe('Flinker Fuchs')
  })

  it('Opt-out ohne Pseudonym fällt nie auf den Klarnamen zurück', () => {
    expect(duelName({ ...base, pseudonym: null, leaderboard_opt_out: true })).toBe('Unbekannt')
    expect(duelName({ ...base, pseudonym: '  ', show_real_name: true, leaderboard_opt_out: true })).toBe('Unbekannt')
  })
})
