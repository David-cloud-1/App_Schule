import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  dropDepartmentParams,
  forgetDepartmentFilters,
  listHref,
  rememberDepartmentHint,
  saveListQuery,
  takeDepartmentHint,
} from './list-memory'

describe('list-memory (PROJ-139, A4)', () => {
  beforeEach(() => sessionStorage.clear())

  it('liefert ohne gemerkte Filter die Liste mit Standardfiltern', () => {
    expect(listHref('nachweise')).toBe('/admin/leistungsnachweise')
    expect(listHref('nutzer')).toBe('/admin/users')
  })

  it('führt zu den zuletzt gemerkten Filtern zurück, je Liste getrennt', () => {
    saveListQuery('nachweise', 'sj=2025%2F26&klasse=k%3ASP11a&status=open&meine=1')
    saveListQuery('nutzer', 'rolle=teacher&sort=name&dir=asc')
    expect(listHref('nachweise')).toBe('/admin/leistungsnachweise?sj=2025%2F26&klasse=k%3ASP11a&status=open&meine=1')
    expect(listHref('nutzer')).toBe('/admin/users?rolle=teacher&sort=name&dir=asc')
  })

  it('nimmt fremde Angaben und den Suchtext nie mit', () => {
    saveListQuery('nachweise', 'createFromSet=abc&sj=alle&q=Meier&evil=//example.com')
    saveListQuery('nutzer', 'q=anna%40schule.de&rolle=student')
    expect(listHref('nachweise')).toBe('/admin/leistungsnachweise?sj=alle')
    expect(listHref('nutzer')).toBe('/admin/users?rolle=student')
  })

  it('setzt zurück, wenn die Filter wieder dem Standard entsprechen', () => {
    saveListQuery('nachweise', 'sj=alle')
    saveListQuery('nachweise', '')
    expect(listHref('nachweise')).toBe('/admin/leistungsnachweise')
  })

  it('übersteht einen nicht verfügbaren Speicher', () => {
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => saveListQuery('nachweise', 'sj=alle')).not.toThrow()
    expect(() => rememberDepartmentHint()).not.toThrow()
    expect(takeDepartmentHint()).toBe(false)
    expect(listHref('nachweise')).toBe('/admin/leistungsnachweise')
    set.mockRestore()
    get.mockRestore()
  })
})

describe('Bereich gewechselt (PROJ-139, A5)', () => {
  beforeEach(() => sessionStorage.clear())

  it('entfernt Fach, Thema und Klasse, lässt Status und Schuljahr stehen', () => {
    const params = new URLSearchParams('fach=1&thema=2&klasse=k%3AA&status=open&sj=alle')
    expect(dropDepartmentParams(params)).toBe(true)
    expect(params.toString()).toBe('status=open&sj=alle')
    expect(dropDepartmentParams(params)).toBe(false)
  })

  it('räumt auch den Merker auf', () => {
    saveListQuery('nachweise', 'fach=1&klasse=k%3AA&status=open')
    forgetDepartmentFilters()
    expect(listHref('nachweise')).toBe('/admin/leistungsnachweise?status=open')
  })

  it('zeigt den Hinweis genau einmal', () => {
    expect(takeDepartmentHint()).toBe(false)
    rememberDepartmentHint()
    expect(takeDepartmentHint()).toBe(true)
    expect(takeDepartmentHint()).toBe(false)
  })
})
