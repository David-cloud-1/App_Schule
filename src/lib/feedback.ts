/**
 * PROJ-157: Spürbares Feedback – Ton, Vibration und Konfetti an einer Stelle.
 *
 * - Ton startet AUS und wird auf dem Gerät gemerkt (die App läuft oft im
 *   Unterricht). Töne werden im Browser erzeugt (Web Audio), es wird keine
 *   Datei geladen. Ein neuer Ton ersetzt den laufenden.
 * - Vibration hängt nicht am Ton-Schalter. Geräte ohne Vibration (iPhone-
 *   Safari) bekommen einfach nichts.
 * - Konfetti nur bei einer Feier; die Bibliothek wird erst dann geladen und
 *   schaltet sich bei „Bewegung reduzieren“ selbst ab.
 *
 * Übungsprüfung und Leistungsnachweise binden diesen Baustein bewusst nicht ein.
 */

export type FeedbackKlang = 'richtig' | 'falsch' | 'rundenende' | 'feier'
export type FeedbackVibration = 'richtig' | 'falsch' | 'feier'

// ── Ton an/aus (auf dem Gerät gemerkt) ─────────────────────────────────────
export const TON_SPEICHER_KEY = 'spedilern-ton'

const listeners = new Set<() => void>()
/** Fällt der Speicher aus (privater Modus), gilt die Wahl nur bis zum Neuladen */
let tonOhneSpeicher: boolean | null = null

export function istTonAn(): boolean {
  if (typeof window === 'undefined') return false
  try {
    return window.localStorage.getItem(TON_SPEICHER_KEY) === 'an'
  } catch {
    return tonOhneSpeicher ?? false
  }
}

export function setzeTon(an: boolean): void {
  try {
    window.localStorage.setItem(TON_SPEICHER_KEY, an ? 'an' : 'aus')
  } catch {
    tonOhneSpeicher = an
  }
  if (an) {
    // Das Einschalten ist selbst eine Berührung: jetzt darf der Browser Ton machen.
    bereiteTonVor()
  } else {
    stoppeKlang()
  }
  listeners.forEach((l) => l())
}

export function abonniereTon(onChange: () => void): () => void {
  listeners.add(onChange)
  const onStorage = (e: StorageEvent) => {
    if (e.key === TON_SPEICHER_KEY) onChange()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('storage', onStorage)
  }
}

// ── Töne (Web Audio, ohne Dateien) ─────────────────────────────────────────
interface Note {
  /** Frequenz in Hz */
  f: number
  /** Start ab Klangbeginn in Sekunden */
  at: number
  /** Dauer in Sekunden */
  d: number
  type?: OscillatorType
}

/** Alle Klänge unter 1 Sekunde und leise (Höchstlautstärke {@link LAUTSTAERKE}). */
export const KLAENGE: Record<FeedbackKlang, Note[]> = {
  // zwei helle, aufsteigende Töne („Pling“)
  richtig: [
    { f: 880, at: 0, d: 0.09 },
    { f: 1318.5, at: 0.08, d: 0.16 },
  ],
  // ein tiefer, kurz absinkender Doppelton
  falsch: [
    { f: 233.1, at: 0, d: 0.12, type: 'triangle' },
    { f: 196, at: 0.11, d: 0.2, type: 'triangle' },
  ],
  // kleiner Dreiklang aufwärts
  rundenende: [
    { f: 523.3, at: 0, d: 0.12 },
    { f: 659.3, at: 0.11, d: 0.12 },
    { f: 784, at: 0.22, d: 0.24 },
  ],
  // Fanfare: Dreiklang mit Oktave, letzter Ton etwas länger
  feier: [
    { f: 523.3, at: 0, d: 0.1 },
    { f: 659.3, at: 0.09, d: 0.1 },
    { f: 784, at: 0.18, d: 0.1 },
    { f: 1046.5, at: 0.27, d: 0.4 },
    { f: 1318.5, at: 0.27, d: 0.4 },
  ],
}

export const LAUTSTAERKE = 0.12

let audioCtx: AudioContext | null = null
let laufend: { stop: () => void } | null = null

type AudioCtxCtor = typeof AudioContext

function audioKonstruktor(): AudioCtxCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as { AudioContext?: AudioCtxCtor; webkitAudioContext?: AudioCtxCtor }
  return w.AudioContext ?? w.webkitAudioContext ?? null
}

/** Legt den Audio-Kontext an (nur nach einer Berührung sinnvoll). Fehler werden geschluckt. */
export function bereiteTonVor(): AudioContext | null {
  try {
    // iPhone (Safari 17+): als „Umgebungston“ anmelden, dann gilt der Lautlos-Schalter.
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession && nav.audioSession.type !== 'ambient') nav.audioSession.type = 'ambient'
  } catch {
    // nicht unterstützt – egal
  }
  if (audioCtx) {
    if (audioCtx.state === 'suspended') void audioCtx.resume().catch(() => {})
    return audioCtx
  }
  const Ctor = audioKonstruktor()
  if (!Ctor) return null
  try {
    audioCtx = new Ctor()
    return audioCtx
  } catch {
    return null
  }
}

/**
 * Gibt den Ton bei der ersten Berührung der Seite frei, wenn er eingeschaltet ist.
 * Nötig für iPhone-Safari: Dort darf Ton nur innerhalb einer Berührung starten,
 * die Klänge kommen aber erst nach der Server-Antwort. Gibt eine Aufräum-Funktion zurück.
 */
export function gibTonBeiBeruehrungFrei(): () => void {
  if (typeof window === 'undefined') return () => {}
  const events = ['pointerdown', 'touchend', 'keydown'] as const
  const handler = () => {
    if (!istTonAn()) return
    const ctx = bereiteTonVor()
    if (ctx && ctx.state !== 'suspended') aus()
  }
  const aus = () => events.forEach((e) => window.removeEventListener(e, handler, true))
  events.forEach((e) => window.addEventListener(e, handler, true))
  return aus
}

function stoppeKlang() {
  try {
    laufend?.stop()
  } catch {
    // schon zu Ende
  }
  laufend = null
}

/** Spielt einen Klang, wenn der Ton an ist. Ein neuer Klang bricht den laufenden ab. */
export function spieleKlang(klang: FeedbackKlang): void {
  if (!istTonAn()) return
  const ctx = bereiteTonVor()
  if (!ctx) return
  stoppeKlang()
  try {
    const master = ctx.createGain()
    master.gain.value = LAUTSTAERKE
    master.connect(ctx.destination)
    const t0 = ctx.currentTime + 0.01
    const oszillatoren: OscillatorNode[] = []
    for (const n of KLAENGE[klang]) {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = n.type ?? 'sine'
      osc.frequency.value = n.f
      // weicher Einsatz und Ausklang, damit nichts knackt
      env.gain.setValueAtTime(0, t0 + n.at)
      env.gain.linearRampToValueAtTime(1, t0 + n.at + 0.012)
      env.gain.exponentialRampToValueAtTime(0.001, t0 + n.at + n.d)
      osc.connect(env)
      env.connect(master)
      osc.start(t0 + n.at)
      osc.stop(t0 + n.at + n.d + 0.02)
      oszillatoren.push(osc)
    }
    laufend = {
      stop: () => {
        for (const o of oszillatoren) {
          try {
            o.stop()
          } catch {
            // schon gestoppt
          }
        }
        master.disconnect()
      },
    }
  } catch {
    // Ton ist Zugabe – Fehler dürfen das Quiz nie stören
  }
}

// ── Vibration ──────────────────────────────────────────────────────────────
export const VIBRATIONEN: Record<FeedbackVibration, number[]> = {
  richtig: [25],
  falsch: [60, 50, 60],
  feier: [40, 40, 40, 40, 120],
}

export function vibriere(art: FeedbackVibration): void {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return
    navigator.vibrate(VIBRATIONEN[art])
  } catch {
    // manche Browser werfen ohne Berührung – egal
  }
}

// ── Konfetti ───────────────────────────────────────────────────────────────
/** Farben aus docs/DESIGN.md: Grün, Hellblau, Orange, Gold */
export const KONFETTI_FARBEN = ['#58CC02', '#1CB0F6', '#FF9600', '#FFD700']

export function bewegungReduziert(): boolean {
  try {
    return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

let zeichnenMoeglich: boolean | null = null
/** Ohne 2D-Zeichenfläche (sehr alte Geräte, Testumgebung) gibt es kein Konfetti. */
function kannZeichnen(): boolean {
  if (zeichnenMoeglich !== null) return zeichnenMoeglich
  try {
    zeichnenMoeglich = !!document.createElement('canvas').getContext('2d')
  } catch {
    zeichnenMoeglich = false
  }
  return zeichnenMoeglich
}

/** Fehler eines laufenden Stoßes (z. B. Gerät ohne Canvas) still verwerfen */
function stoss(p: Promise<unknown> | null) {
  p?.catch(() => {})
}

/** Ein Konfetti-Stoß (ca. 2 s). Lädt die Bibliothek erst jetzt. Blockiert keine Klicks. */
export async function zeigeKonfetti(): Promise<void> {
  if (bewegungReduziert() || !kannZeichnen()) return
  try {
    const { default: confetti } = await import('canvas-confetti')
    const basis = {
      colors: KONFETTI_FARBEN,
      disableForReducedMotion: true,
      ticks: 160,
      zIndex: 100,
    }
    stoss(confetti({ ...basis, particleCount: 70, spread: 70, startVelocity: 42, origin: { x: 0.5, y: 0.6 } }))
    stoss(confetti({ ...basis, particleCount: 35, angle: 60, spread: 55, origin: { x: 0, y: 0.75 } }))
    stoss(confetti({ ...basis, particleCount: 35, angle: 120, spread: 55, origin: { x: 1, y: 0.75 } }))
  } catch {
    // Laden fehlgeschlagen (schlechtes Netz) – dann eben ohne Konfetti
  }
}

// ── Zusammengefasst für die Oberflächen ───────────────────────────────────
/** Rückmeldung nach einer geprüften Antwort: Ton + Vibration. */
export function antwortFeedback(richtig: boolean): void {
  spieleKlang(richtig ? 'richtig' : 'falsch')
  vibriere(richtig ? 'richtig' : 'falsch')
}

/** Rückmeldung am Rundenende: entweder Feier (Konfetti, Feier-Ton, Vibration) oder nur „Runde fertig“. */
export function rundenendeFeedback(feiern: boolean): void {
  if (feiern) {
    spieleKlang('feier')
    vibriere('feier')
    void zeigeKonfetti()
  } else {
    spieleKlang('rundenende')
  }
}

/** Nur für Tests: Zustand zurücksetzen. */
export function _resetFeedbackFuerTests(): void {
  stoppeKlang()
  audioCtx = null
  tonOhneSpeicher = null
  zeichnenMoeglich = null
  listeners.clear()
}
