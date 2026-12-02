import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'

let params = new URLSearchParams()
vi.mock('next/navigation', () => ({ useSearchParams: () => params }))

import { handOverSearch, handOverWindowName, takeHandOver, useListFilters, useSearchHandOver } from './use-list-filters'

/** Wie router.push: neue Adresse, neuer Verlaufseintrag ohne eigenen Suchtext */
function geheZu(url: string) {
  window.history.pushState(null, '', url)
  params = new URLSearchParams(new URL(url, window.location.origin).search)
}

afterEach(() => {
  takeHandOver()
  window.name = ''
})

describe('Suchtext aus der Schnellsuche übergeben (PROJ-141)', () => {
  it('BUG-4: auf der schon offenen Seite mit Filter bleibt der Text nach dem Wechsel der Adresse stehen', () => {
    window.history.replaceState(null, '', '/admin/inhalte?fach=abc')
    params = new URLSearchParams('fach=abc')
    const h = renderHook(() => useListFilters([]))
    act(() => handOverSearch('/admin/inhalte', 'fracht'))
    act(() => {
      geheZu('/admin/inhalte')
      h.rerender()
    })
    expect(h.result.current.searchTerm).toBe('fracht')
    expect(h.result.current.query).toBe('fracht')
  })

  it('auf genau derselben Adresse kommt der Text sofort an', () => {
    window.history.replaceState(null, '', '/admin/inhalte')
    params = new URLSearchParams()
    const h = renderHook(() => useListFilters([]))
    act(() => handOverSearch('/admin/inhalte', 'zoll'))
    expect(h.result.current.searchTerm).toBe('zoll')
  })

  it('BUG-7: ein neuer Tab liest den Text einmal aus dem Fensternamen und leert ihn', () => {
    window.history.replaceState(null, '', '/admin/users')
    window.name = handOverWindowName('/admin/users', 'Max Müller')
    expect(takeHandOver()).toBe('Max Müller')
    expect(window.name).toBe('')
    expect(takeHandOver()).toBeNull()
  })

  it('der Fenstername gilt nur auf der gemeinten Seite', () => {
    window.history.replaceState(null, '', '/admin/lehrerzimmer')
    window.name = handOverWindowName('/admin/users', 'Max')
    expect(takeHandOver()).toBeNull()
  })

  it('Seiten mit eigenem Suchfeld bekommen den Text auch nach einem Adresswechsel', () => {
    window.history.replaceState(null, '', '/admin/schulrecht?kuerzel=BSO&nr=1')
    params = new URLSearchParams('kuerzel=BSO&nr=1')
    const onText = vi.fn()
    const h = renderHook(() => useSearchHandOver(onText))
    act(() => handOverSearch('/admin/schulrecht', 'Handy Unterricht'))
    expect(onText).not.toHaveBeenCalled()
    act(() => {
      geheZu('/admin/schulrecht')
      h.rerender()
    })
    expect(onText).toHaveBeenCalledWith('Handy Unterricht')
  })
})
