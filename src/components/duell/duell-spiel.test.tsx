import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { ABLAUF_WARTEN_MS, DuelSpiel, FEEDBACK_RICHTIG_MS } from './duell-spiel'
import type { DuelAnswerResponse, DuelFinishResponse, DuelServeResponse, DuelView } from '@/lib/duell'

const api = vi.hoisted(() => ({
  fetchDuelQuestion: vi.fn(),
  sendDuelAnswer: vi.fn(),
  finishDuelPlay: vi.fn(),
  acceptStakeDuel: vi.fn(),
  declineDuel: vi.fn(),
}))
vi.mock('@/lib/duell-api', () => api)

// PROJ-157: Ton, Vibration und Konfetti nur beobachten
const fb = vi.hoisted(() => ({ antwortFeedback: vi.fn(), rundenendeFeedback: vi.fn() }))
vi.mock('@/lib/feedback', async (orig) => ({ ...(await orig<typeof import('@/lib/feedback')>()), ...fb }))

const view = (over: Partial<DuelView> = {}): DuelView => ({
  id: 'd1',
  match_kind: 'link',
  role: 'opponent',
  status: 'open',
  end_kind: null,
  subject: { id: 's1', code: 'STG', name: 'Speditionelle Prozesse' },
  deadline_at: new Date(Date.now() + 5 * 3_600_000).toISOString(),
  invite_code: null,
  me: { id: 'me', name: 'Ich', phase: 'not_started', points: null },
  other: { id: 'lena', name: 'Lena', points: null },
  can_play: true,
  outcome: null,
  reward: null,
  comparison: null,
  stake: null,
  ...over,
})

const served = (index: number, msLeft = 20_000, points = 0): DuelServeResponse => ({
  done: false,
  index,
  total: 5,
  question: {
    index,
    id: `q${index}`,
    question_text: `Frage-Text ${index}`,
    difficulty: 'mittel',
    options: [
      { id: `a${index}`, option_text: `Antwort A${index}` },
      { id: `b${index}`, option_text: `Antwort B${index}` },
    ],
  },
  ms_left: msLeft,
  points,
})

const ok = <T,>(data: T) => Promise.resolve({ ok: true as const, data })
const fail = (status: number, message: string) => Promise.resolve({ ok: false as const, status, message })

const answerOk = (over: Partial<DuelAnswerResponse> = {}): DuelAnswerResponse => ({
  index: 0,
  timed_out: false,
  correct: true,
  correct_option_id: 'a0',
  explanation: null,
  points: 142,
  total_points: 142,
  last: false,
  ...over,
})

beforeEach(() => {
  vi.useFakeTimers()
  Object.values(api).forEach((m) => m.mockReset())
  Object.values(fb).forEach((m) => m.mockReset())
})
afterEach(() => {
  vi.useRealTimers()
})

/** Alle ausstehenden Zusagen und Timer eines Schritts abarbeiten */
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
}

async function start() {
  fireEvent.click(screen.getByRole('button', { name: 'Los geht’s' }))
  await advance(0)
}

describe('DuelSpiel (PROJ-159)', () => {
  it('zeigt vor dem Start Gegner, Fach und die Regeln – ohne die Uhr zu starten', () => {
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    expect(screen.getByText('Du gegen Lena')).toBeInTheDocument()
    expect(screen.getByText('STG')).toBeInTheDocument()
    expect(screen.getByText(/5 Fragen, 20 Sekunden je Frage/)).toBeInTheDocument()
    expect(screen.getByText(/Richtig bringt 100 Punkte, dazu bis zu 50 fürs Tempo/)).toBeInTheDocument()
    expect(screen.getByText(/siehst du erst nach deiner Runde/)).toBeInTheDocument()
    expect(api.fetchDuelQuestion).not.toHaveBeenCalled()
  })

  it('der Herausforderer ohne Gegner liest, dass danach der Link kommt', () => {
    render(<DuelSpiel view={view({ role: 'challenger', other: { id: null, name: null, points: null } })} onFinished={vi.fn()} />)
    expect(screen.getByText('Du spielst zuerst')).toBeInTheDocument()
    expect(screen.getByText(/Danach teilst du den Link/)).toBeInTheDocument()
  })

  it('wer schon angefangen hat, sieht „Weiterspielen“', () => {
    render(<DuelSpiel view={view({ me: { id: 'me', name: 'Ich', phase: 'playing', points: 100 } })} onFinished={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Weiterspielen' })).toBeInTheDocument()
  })

  it('holt die erste Frage erst auf „Los geht’s“ und zeigt Frage, Antworten, Uhr und Punkte', async () => {
    api.fetchDuelQuestion.mockReturnValue(ok(served(0)))
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    await start()
    expect(api.fetchDuelQuestion).toHaveBeenCalledWith('d1')
    expect(screen.getByText('Frage 1 von 5')).toBeInTheDocument()
    expect(screen.getByTestId('duell-frage')).toHaveTextContent('Frage-Text 0')
    expect(screen.getByRole('button', { name: 'Antwort A0' })).toBeInTheDocument()
    expect(screen.getByTestId('duell-sekunden')).toHaveTextContent('20 s')
    expect(screen.getByTestId('duell-punkte')).toHaveTextContent('0')
    expect(screen.getByRole('button', { name: 'Ton an' })).toBeInTheDocument()
  })

  it('die Uhr zeigt die Restzeit, die der Server meldet (Neuladen setzt sie nicht zurück)', async () => {
    api.fetchDuelQuestion.mockReturnValue(ok(served(2, 7_400, 200)))
    render(<DuelSpiel view={view({ me: { id: 'me', name: 'Ich', phase: 'playing', points: 200 } })} onFinished={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Weiterspielen' }))
    await advance(0)
    expect(screen.getByText('Frage 3 von 5')).toBeInTheDocument()
    expect(screen.getByTestId('duell-sekunden')).toHaveTextContent('8 s')
    expect(screen.getByTestId('duell-punkte')).toHaveTextContent('200')
    await advance(3_000)
    expect(screen.getByTestId('duell-sekunden')).toHaveTextContent('5 s')
  })

  it('schickt die Antwort mit Fragenummer, zeigt die Wertung und holt danach die nächste Frage', async () => {
    api.fetchDuelQuestion.mockReturnValueOnce(ok(served(0))).mockReturnValueOnce(ok(served(1, 20_000, 142)))
    api.sendDuelAnswer.mockReturnValue(ok(answerOk()))
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    await start()

    fireEvent.click(screen.getByRole('button', { name: 'Antwort A0' }))
    await advance(0)
    expect(api.sendDuelAnswer).toHaveBeenCalledWith('d1', 0, 'a0')
    expect(screen.getByText('Richtig! +142 Punkte')).toBeInTheDocument()
    expect(screen.getByTestId('duell-punkte')).toHaveTextContent('142')
    expect(fb.antwortFeedback).toHaveBeenCalledWith(true)
    // Während die Wertung steht, ist nichts mehr antippbar
    expect(screen.getByRole('button', { name: 'Antwort B0' })).toBeDisabled()
    expect(api.fetchDuelQuestion).toHaveBeenCalledTimes(1)

    await advance(FEEDBACK_RICHTIG_MS)
    expect(api.fetchDuelQuestion).toHaveBeenCalledTimes(2)
    expect(screen.getByText('Frage 2 von 5')).toBeInTheDocument()
    expect(screen.getByTestId('duell-frage')).toHaveTextContent('Frage-Text 1')
  })

  it('eine falsche Antwort zeigt die richtige und zählt keine Punkte', async () => {
    api.fetchDuelQuestion.mockReturnValue(ok(served(0)))
    api.sendDuelAnswer.mockReturnValue(ok(answerOk({ correct: false, points: 0, total_points: 0, correct_option_id: 'a0' })))
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    await start()
    fireEvent.click(screen.getByRole('button', { name: 'Antwort B0' }))
    await advance(0)
    expect(screen.getByText(/Leider falsch/)).toBeInTheDocument()
    expect(fb.antwortFeedback).toHaveBeenCalledWith(false)
    expect(screen.getByTestId('duell-punkte')).toHaveTextContent('0')
  })

  it('zu spät eingetroffene Antworten heißen „Zu spät“, nicht „falsch“ mit Technik-Text', async () => {
    api.fetchDuelQuestion.mockReturnValue(ok(served(0)))
    api.sendDuelAnswer.mockReturnValue(ok(answerOk({ timed_out: true, correct: false, points: 0, total_points: 0 })))
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    await start()
    fireEvent.click(screen.getByRole('button', { name: 'Antwort A0' }))
    await advance(0)
    expect(screen.getByText(/Zu spät – diese Frage zählt als falsch/)).toBeInTheDocument()
  })

  it('nach der letzten Antwort wird die Runde abgeschlossen und das Ergebnis übergeben', async () => {
    const finished: DuelFinishResponse = {
      view: view({ me: { id: 'me', name: 'Ich', phase: 'finished', points: 600 } }),
      new_badge_details: [],
    }
    api.fetchDuelQuestion.mockReturnValue(ok(served(4, 20_000, 500)))
    api.sendDuelAnswer.mockReturnValue(ok(answerOk({ index: 4, last: true, total_points: 600 })))
    api.finishDuelPlay.mockReturnValue(ok(finished))
    const onFinished = vi.fn()
    render(<DuelSpiel view={view({ me: { id: 'me', name: 'Ich', phase: 'playing', points: 500 } })} onFinished={onFinished} />)
    fireEvent.click(screen.getByRole('button', { name: 'Weiterspielen' }))
    await advance(0)
    fireEvent.click(screen.getByRole('button', { name: 'Antwort A4' }))
    await advance(FEEDBACK_RICHTIG_MS)
    expect(api.finishDuelPlay).toHaveBeenCalledWith('d1')
    expect(onFinished).toHaveBeenCalledWith(finished)
  })

  it('läuft die Zeit ab, steht „Zeit abgelaufen“ und es geht erst weiter, wenn der Server die nächste Frage liefert', async () => {
    api.fetchDuelQuestion
      .mockReturnValueOnce(ok(served(0)))
      // Im Netz-Puffer liefert der Server noch dieselbe Frage mit 0 Restzeit
      .mockReturnValueOnce(ok(served(0, 0)))
      .mockReturnValueOnce(ok(served(1)))
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    await start()

    await advance(20_100)
    expect(screen.getByText(/Zeit abgelaufen – diese Frage zählt als falsch/)).toBeInTheDocument()
    expect(fb.antwortFeedback).toHaveBeenCalledWith(false)
    // Während die Zeit abgelaufen ist, lässt sich nichts mehr antippen
    expect(screen.getByRole('button', { name: 'Antwort A0' })).toBeDisabled()
    expect(api.sendDuelAnswer).not.toHaveBeenCalled()

    await advance(ABLAUF_WARTEN_MS) // erste Nachfrage: noch dieselbe Frage
    expect(screen.getByText('Frage 1 von 5')).toBeInTheDocument()
    await advance(ABLAUF_WARTEN_MS) // zweite Nachfrage: Frage 2
    expect(screen.getByText('Frage 2 von 5')).toBeInTheDocument()
    expect(screen.queryByText(/Zeit abgelaufen/)).not.toBeInTheDocument()
  })

  it('zeigt bei Netzfehler einen verständlichen Satz und „Erneut versuchen“ wiederholt genau diesen Schritt', async () => {
    api.fetchDuelQuestion.mockReturnValueOnce(fail(0, 'Keine Verbindung. Prüfe dein Netz und versuch es noch einmal.')).mockReturnValueOnce(ok(served(0)))
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    await start()
    expect(screen.getByText('Etwas ist schiefgelaufen')).toBeInTheDocument()
    expect(screen.getByText(/Keine Verbindung/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    await advance(0)
    expect(screen.getByTestId('duell-frage')).toHaveTextContent('Frage-Text 0')
  })

  it('eine nicht gesendete Antwort wird beim Wiederholen mit derselben Option gesendet', async () => {
    api.fetchDuelQuestion.mockReturnValue(ok(served(0)))
    api.sendDuelAnswer.mockReturnValueOnce(fail(0, 'Keine Verbindung')).mockReturnValueOnce(ok(answerOk()))
    render(<DuelSpiel view={view()} onFinished={vi.fn()} />)
    await start()
    fireEvent.click(screen.getByRole('button', { name: 'Antwort A0' }))
    await advance(0)
    expect(screen.getByRole('alert')).toHaveTextContent('Keine Verbindung')
    fireEvent.click(screen.getByRole('button', { name: 'Erneut versuchen' }))
    await advance(0)
    expect(api.sendDuelAnswer).toHaveBeenLastCalledWith('d1', 0, 'a0')
    expect(screen.getByText('Richtig! +142 Punkte')).toBeInTheDocument()
  })

  it('ist die Runde schon beendet (done), geht es direkt zum Abschluss', async () => {
    api.fetchDuelQuestion.mockReturnValue(ok({ done: true, points: 300 }))
    const finished: DuelFinishResponse = { view: view({ me: { id: 'me', name: 'Ich', phase: 'finished', points: 300 } }), new_badge_details: [] }
    api.finishDuelPlay.mockReturnValue(ok(finished))
    const onFinished = vi.fn()
    render(<DuelSpiel view={view({ me: { id: 'me', name: 'Ich', phase: 'playing', points: 300 } })} onFinished={onFinished} />)
    fireEvent.click(screen.getByRole('button', { name: 'Weiterspielen' }))
    await advance(0)
    expect(onFinished).toHaveBeenCalledWith(finished)
  })
})

// ── PROJ-161: Annehmen und Ablehnen bei Einsatz ─────────────────────────────
const mitEinsatz = (over: Partial<NonNullable<DuelView['stake']>> = {}): Partial<DuelView> => ({
  match_kind: 'direct',
  can_play: false, // der Server lässt erst nach dem Annehmen spielen
  stake: {
    amount: 25,
    pot: 50,
    i_paid: false,
    needs_accept: true,
    can_decline: true,
    accept_blocked_reason: null,
    result: null,
    balance: 80,
    ...over,
  },
})

describe('DuelSpiel mit Einsatz (PROJ-161)', () => {
  it('zeigt den Einsatz groß und beide Knöpfe', () => {
    render(<DuelSpiel view={view(mitEinsatz())} onFinished={vi.fn()} />)
    expect(screen.getByTestId('duell-einsatz-banner')).toHaveTextContent('Einsatz: 25 Münzen – wer gewinnt, bekommt 50')
    expect(screen.getByRole('button', { name: 'Annehmen und spielen' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Ablehnen' })).toBeEnabled()
  })

  it('QA BUG-5: zeigt den eigenen Münzstand unter dem Einsatz', () => {
    render(<DuelSpiel view={view(mitEinsatz())} onFinished={vi.fn()} />)
    expect(screen.getByTestId('duell-muenzstand')).toHaveTextContent('Dein Stand: 80 Münzen')
  })

  it('„Annehmen und spielen“ zahlt erst und holt dann die erste Frage', async () => {
    api.acceptStakeDuel.mockReturnValue(ok(view({ stake: { ...mitEinsatz().stake!, needs_accept: false, i_paid: true } })))
    api.fetchDuelQuestion.mockReturnValue(ok(served(0)))
    render(<DuelSpiel view={view(mitEinsatz())} onFinished={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Annehmen und spielen' }))
    await advance(0)
    expect(api.acceptStakeDuel).toHaveBeenCalledWith('d1')
    expect(api.fetchDuelQuestion).toHaveBeenCalledWith('d1')
    expect(api.acceptStakeDuel.mock.invocationCallOrder[0]).toBeLessThan(api.fetchDuelQuestion.mock.invocationCallOrder[0])
    expect(screen.getByText('Frage 1 von 5')).toBeInTheDocument()
  })

  it('schlägt das Zahlen fehl, bleibt die Uhr aus und der Grund steht da', async () => {
    api.acceptStakeDuel.mockReturnValue(fail(402, 'Dafür fehlen dir Münzen'))
    render(<DuelSpiel view={view(mitEinsatz())} onFinished={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Annehmen und spielen' }))
    await advance(0)
    expect(api.fetchDuelQuestion).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent('Dafür fehlen dir Münzen')
  })

  it('mit Sperrgrund vom Server geht nur Ablehnen', () => {
    render(<DuelSpiel view={view(mitEinsatz({ accept_blocked_reason: 'Dafür fehlen dir Münzen' }))} onFinished={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Annehmen und spielen' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Dafür fehlen dir Münzen. Du kannst nur ablehnen.')
    expect(screen.getByRole('button', { name: 'Ablehnen' })).toBeEnabled()
  })

  it('„Ablehnen“ meldet sich zurück, ohne zu spielen', async () => {
    api.declineDuel.mockReturnValue(ok(view({ status: 'finished', end_kind: 'declined' })))
    const onDeclined = vi.fn()
    render(<DuelSpiel view={view(mitEinsatz())} onFinished={vi.fn()} onDeclined={onDeclined} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ablehnen' }))
    await advance(0)
    expect(api.declineDuel).toHaveBeenCalledWith('d1')
    expect(onDeclined).toHaveBeenCalled()
    expect(api.fetchDuelQuestion).not.toHaveBeenCalled()
  })

  it('ohne Ablehnen-Recht (z. B. nach dem Zahlen) kein Ablehnen-Knopf', () => {
    render(<DuelSpiel view={view({ ...mitEinsatz({ needs_accept: false, can_decline: false, i_paid: true }), can_play: true })} onFinished={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Los geht’s' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Ablehnen' })).not.toBeInTheDocument()
  })
})
