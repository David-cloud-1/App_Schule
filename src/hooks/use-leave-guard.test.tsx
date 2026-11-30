import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react'
import { mayNavigate, useLeaveGuard } from './use-leave-guard'

const nav = { push: vi.fn(), replace: vi.fn() }
vi.mock('next/navigation', () => ({ useRouter: () => nav }))

function Seite({ dirty }: { dirty: boolean }) {
  const guard = useLeaveGuard(dirty)
  return (
    <div>
      <a href="/admin/inhalte">intern</a>
      <a href="/admin/inhalte" target="_blank" rel="noreferrer">neuer Tab</a>
      <a href="/api/export" download>Datei</a>
      <a href="https://example.org">extern</a>
      <a href="//example.org">protokollrelativ</a>
      <p>{guard.asking ? 'fragt' : 'ruhig'}</p>
      <button onClick={guard.stay}>bleiben</button>
      <button onClick={guard.leave}>verlassen</button>
      <button onClick={() => guard.finish('/ziel')}>fertig</button>
    </div>
  )
}

/** jsdom kann nicht navigieren: den Standard-Klick nach dem Schutz (Capture) abfangen */
const ohneNavigation = (e: Event) => e.preventDefault()
const zurueckTaste = () => act(() => { window.dispatchEvent(new PopStateEvent('popstate')) })
function schliessen() {
  const e = new Event('beforeunload', { cancelable: true })
  window.dispatchEvent(e)
  return e.defaultPrevented
}

describe('useLeaveGuard (PROJ-135)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    window.addEventListener('click', ohneNavigation)
  })
  afterEach(() => {
    window.removeEventListener('click', ohneNavigation)
    vi.restoreAllMocks()
  })

  it('tut nichts, solange nichts geändert ist', () => {
    const push = vi.spyOn(window.history, 'pushState')
    render(<Seite dirty={false} />)
    fireEvent.click(screen.getByText('intern'))
    zurueckTaste()
    expect(screen.getByText('ruhig')).toBeInTheDocument()
    expect(schliessen()).toBe(false)
    expect(push).not.toHaveBeenCalled()
  })

  it('fragt bei internen Links nach und wechselt erst nach „verlassen“', () => {
    render(<Seite dirty />)
    fireEvent.click(screen.getByText('intern'))
    expect(screen.getByText('fragt')).toBeInTheDocument()
    expect(nav.push).not.toHaveBeenCalled()
    fireEvent.click(screen.getByText('verlassen'))
    expect(nav.push).toHaveBeenCalledWith('/admin/inhalte')
    expect(screen.getByText('ruhig')).toBeInTheDocument()
    expect(schliessen()).toBe(false)
  })

  it('bleibt nach „bleiben“ wachsam', () => {
    render(<Seite dirty />)
    fireEvent.click(screen.getByText('intern'))
    fireEvent.click(screen.getByText('bleiben'))
    expect(screen.getByText('ruhig')).toBeInTheDocument()
    fireEvent.click(screen.getByText('intern'))
    expect(screen.getByText('fragt')).toBeInTheDocument()
  })

  it.each(['neuer Tab', 'Datei', 'extern', 'protokollrelativ'])('fragt bei „%s“ nicht selbst nach', (text) => {
    render(<Seite dirty />)
    fireEvent.click(screen.getByText(text))
    expect(screen.getByText('ruhig')).toBeInTheDocument()
  })

  it.each([{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }])('lässt Klicks mit %o durch', (taste) => {
    render(<Seite dirty />)
    fireEvent.click(screen.getByText('intern'), taste)
    expect(screen.getByText('ruhig')).toBeInTheDocument()
  })

  it('fängt die Zurück-Taste ab und geht nach „verlassen“ zwei Einträge zurück', () => {
    const push = vi.spyOn(window.history, 'pushState')
    const go = vi.spyOn(window.history, 'go').mockImplementation(() => {})
    render(<Seite dirty />)
    expect(push).toHaveBeenCalledTimes(1)
    zurueckTaste()
    expect(screen.getByText('fragt')).toBeInTheDocument()
    expect(push).toHaveBeenCalledTimes(2)
    fireEvent.click(screen.getByText('verlassen'))
    expect(go).toHaveBeenCalledWith(-2)
    expect(nav.push).not.toHaveBeenCalled()
  })

  it('fragt beim Schließen des Fensters nach', () => {
    render(<Seite dirty />)
    expect(schliessen()).toBe(true)
  })

  it('finish ersetzt den Zwischeneintrag und fragt danach nicht mehr', () => {
    render(<Seite dirty />)
    fireEvent.click(screen.getByText('fertig'))
    expect(nav.replace).toHaveBeenCalledWith('/ziel')
    expect(nav.push).not.toHaveBeenCalled()
    expect(schliessen()).toBe(false)
    zurueckTaste()
    expect(screen.getByText('ruhig')).toBeInTheDocument()
  })

  it('finish ohne Änderung legt einen normalen Eintrag an', () => {
    const { result } = renderHook(() => useLeaveGuard(false))
    act(() => result.current.finish('/ziel'))
    expect(nav.push).toHaveBeenCalledWith('/ziel')
  })

  it('hält auch Wechsel ohne Link an (Schnellsuche, BUG-9)', () => {
    render(<Seite dirty />)
    let darf = true
    act(() => { darf = mayNavigate('/admin/nutzer') })
    expect(darf).toBe(false)
    expect(screen.getByText('fragt')).toBeInTheDocument()
    fireEvent.click(screen.getByText('verlassen'))
    expect(nav.push).toHaveBeenCalledWith('/admin/nutzer')
  })

  it('lässt Wechsel ohne Link durch, solange nichts geändert ist', () => {
    render(<Seite dirty={false} />)
    expect(mayNavigate('/admin/nutzer')).toBe(true)
  })

  it('räumt beim Verlassen der Seite auf', () => {
    const { unmount } = render(<Seite dirty />)
    unmount()
    expect(schliessen()).toBe(false)
  })
})
