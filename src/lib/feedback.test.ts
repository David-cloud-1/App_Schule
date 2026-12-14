import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const confettiMock = vi.fn(() => Promise.resolve())
vi.mock('canvas-confetti', () => ({ default: confettiMock }))

import {
  _resetFeedbackFuerTests,
  abonniereTon,
  gibTonBeiBeruehrungFrei,
  antwortFeedback,
  istTonAn,
  KLAENGE,
  KONFETTI_FARBEN,
  rundenendeFeedback,
  setzeTon,
  spieleKlang,
  TON_SPEICHER_KEY,
  VIBRATIONEN,
  vibriere,
  zeigeKonfetti,
} from './feedback'

// ── Ein kleiner Ersatz für Web Audio ───────────────────────────────────────
class FakeParam {
  value = 0
  setValueAtTime = vi.fn()
  linearRampToValueAtTime = vi.fn()
  exponentialRampToValueAtTime = vi.fn()
}
const started: FakeOsc[] = []
class FakeOsc {
  type = 'sine'
  frequency = new FakeParam()
  connect = vi.fn()
  start = vi.fn(() => started.push(this))
  stop = vi.fn()
}
class FakeGain {
  gain = new FakeParam()
  connect = vi.fn()
  disconnect = vi.fn()
}
class FakeAudioContext {
  static created = 0
  state = 'running'
  currentTime = 0
  destination = {}
  constructor() {
    FakeAudioContext.created++
  }
  createOscillator() {
    return new FakeOsc()
  }
  createGain() {
    return new FakeGain()
  }
  resume = vi.fn(() => Promise.resolve())
}

function setMatchMedia(reduce: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((q: string) => ({ matches: reduce && q.includes('reduce'), media: q })),
  })
}

beforeEach(() => {
  _resetFeedbackFuerTests()
  window.localStorage.clear()
  started.length = 0
  FakeAudioContext.created = 0
  ;(window as unknown as { AudioContext?: unknown }).AudioContext = FakeAudioContext
  confettiMock.mockClear()
  setMatchMedia(false)
  // jsdom hat keine Zeichenfläche – für die Konfetti-Tests eine vortäuschen
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as unknown as CanvasRenderingContext2D)
})

afterEach(() => {
  delete (window as unknown as { AudioContext?: unknown }).AudioContext
  delete (navigator as unknown as { vibrate?: unknown }).vibrate
  vi.restoreAllMocks()
})

describe('Ton an/aus', () => {
  it('ist beim ersten Besuch aus', () => {
    expect(istTonAn()).toBe(false)
  })

  it('merkt sich die Wahl auf dem Gerät', () => {
    setzeTon(true)
    expect(window.localStorage.getItem(TON_SPEICHER_KEY)).toBe('an')
    expect(istTonAn()).toBe(true)
    setzeTon(false)
    expect(istTonAn()).toBe(false)
  })

  it('benachrichtigt Abonnenten beim Umschalten', () => {
    const cb = vi.fn()
    const off = abonniereTon(cb)
    setzeTon(true)
    expect(cb).toHaveBeenCalledTimes(1)
    off()
    setzeTon(false)
    expect(cb).toHaveBeenCalledTimes(1)
  })

  it('kommt ohne Speicher aus (privater Modus)', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(istTonAn()).toBe(false)
    expect(() => setzeTon(true)).not.toThrow()
    expect(istTonAn()).toBe(true)
  })
})

describe('Klänge', () => {
  it('spielt nichts, solange der Ton aus ist', () => {
    spieleKlang('richtig')
    expect(FakeAudioContext.created).toBe(0)
    expect(started).toHaveLength(0)
  })

  it('spielt bei Ton an alle Noten des Klangs', () => {
    setzeTon(true)
    spieleKlang('feier')
    expect(started).toHaveLength(KLAENGE.feier.length)
  })

  it('hält jeden Klang unter 1 Sekunde', () => {
    for (const noten of Object.values(KLAENGE)) {
      const ende = Math.max(...noten.map((n) => n.at + n.d))
      expect(ende).toBeLessThan(1)
    }
  })

  it('bricht den laufenden Klang ab, statt zu stapeln', () => {
    setzeTon(true)
    spieleKlang('richtig')
    const erste = [...started]
    spieleKlang('falsch')
    for (const o of erste) expect(o.stop).toHaveBeenCalledTimes(2) // geplantes Ende + Abbruch
  })

  it('läuft ohne Web Audio ohne Fehler', () => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext
    setzeTon(true)
    expect(() => spieleKlang('richtig')).not.toThrow()
  })
})

describe('Freigabe bei der ersten Berührung (iPhone-Safari)', () => {
  it('legt den Audio-Kontext bei der ersten Berührung an, wenn der Ton an ist', () => {
    window.localStorage.setItem(TON_SPEICHER_KEY, 'an')
    const aus = gibTonBeiBeruehrungFrei()
    expect(FakeAudioContext.created).toBe(0)
    window.dispatchEvent(new Event('pointerdown'))
    expect(FakeAudioContext.created).toBe(1)
    aus()
  })

  it('tut nichts, solange der Ton aus ist', () => {
    const aus = gibTonBeiBeruehrungFrei()
    window.dispatchEvent(new Event('pointerdown'))
    expect(FakeAudioContext.created).toBe(0)
    aus()
  })

  it('hört nach erfolgreicher Freigabe auf zu lauschen', () => {
    window.localStorage.setItem(TON_SPEICHER_KEY, 'an')
    const remove = vi.spyOn(window, 'removeEventListener')
    gibTonBeiBeruehrungFrei()
    window.dispatchEvent(new Event('keydown'))
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function), true)
  })
})

describe('Vibration', () => {
  it('vibriert mit dem passenden Muster', () => {
    const vibrate = vi.fn(() => true)
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })
    vibriere('falsch')
    expect(vibrate).toHaveBeenCalledWith(VIBRATIONEN.falsch)
  })

  it('macht auf Geräten ohne Vibration einfach nichts', () => {
    expect(() => vibriere('richtig')).not.toThrow()
  })

  it('hängt nicht am Ton-Schalter', () => {
    const vibrate = vi.fn(() => true)
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })
    antwortFeedback(true)
    expect(vibrate).toHaveBeenCalledWith(VIBRATIONEN.richtig)
    expect(started).toHaveLength(0)
  })

  it('unterscheidet richtig, falsch und Feier', () => {
    const muster = Object.values(VIBRATIONEN).map((m) => m.join(','))
    expect(new Set(muster).size).toBe(3)
  })
})

describe('Konfetti', () => {
  it('nutzt die Farben aus DESIGN.md', async () => {
    await zeigeKonfetti()
    expect(confettiMock).toHaveBeenCalled()
    for (const call of confettiMock.mock.calls as unknown as [{ colors: string[] }][]) {
      expect(call[0].colors).toEqual(KONFETTI_FARBEN)
    }
  })

  it('entfällt auf Geräten ohne Zeichenfläche', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
    await zeigeKonfetti()
    expect(confettiMock).not.toHaveBeenCalled()
  })

  it('entfällt bei „Bewegung reduzieren“', async () => {
    setMatchMedia(true)
    await zeigeKonfetti()
    expect(confettiMock).not.toHaveBeenCalled()
  })

  it('Rundenende ohne Feier: kein Konfetti, nur der Rundenende-Klang', async () => {
    setzeTon(true)
    rundenendeFeedback(false)
    await Promise.resolve()
    expect(confettiMock).not.toHaveBeenCalled()
    expect(started).toHaveLength(KLAENGE.rundenende.length)
  })

  it('Rundenende mit Feier: Konfetti, Feier-Klang und Feier-Vibration', async () => {
    const vibrate = vi.fn(() => true)
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate })
    setzeTon(true)
    rundenendeFeedback(true)
    await vi.waitFor(() => expect(confettiMock).toHaveBeenCalled())
    expect(started).toHaveLength(KLAENGE.feier.length)
    expect(vibrate).toHaveBeenCalledWith(VIBRATIONEN.feier)
  })
})
