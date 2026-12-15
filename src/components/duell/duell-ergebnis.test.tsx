import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { DuelErgebnis, DuelWartet } from './duell-ergebnis'
import type { DuelView } from '@/lib/duell'

const fb = vi.hoisted(() => ({ rundenendeFeedback: vi.fn() }))
vi.mock('@/lib/feedback', async (orig) => ({ ...(await orig<typeof import('@/lib/feedback')>()), ...fb }))

const base = (over: Partial<DuelView> = {}): DuelView => ({
  id: 'd1',
  match_kind: 'link',
  role: 'challenger',
  status: 'finished',
  end_kind: 'played',
  subject: { id: 's1', code: 'STG', name: 'Speditionelle Prozesse' },
  deadline_at: null,
  invite_code: null,
  me: { id: 'me', name: 'Ich', phase: 'finished', points: 420 },
  other: { id: 'lena', name: 'Lena', points: 310 },
  can_play: false,
  outcome: 'win',
  reward: { status: 'granted', xp: 70, coins: 22 },
  comparison: [
    {
      index: 0,
      question_text: 'Was ist ein Frachtbrief?',
      options: [
        { id: 'o1', option_text: 'Ein Beleg' },
        { id: 'o2', option_text: 'Ein Lkw' },
      ],
      correct_option_id: 'o1',
      explanation: 'Der Frachtbrief belegt den Vertrag.',
      me: { option_id: 'o1', correct: true, ms: 4200, points: 140, timed_out: false },
      other: { correct: false, ms: null, points: 0, timed_out: true },
    },
  ],
  stake: null,
  ...over,
})

beforeEach(() => {
  fb.rundenendeFeedback.mockReset()
  sessionStorage.clear()
})

describe('DuelErgebnis (PROJ-159)', () => {
  it('beide sehen dasselbe: Sieger, Punkte nebeneinander und Frage für Frage', () => {
    render(<DuelErgebnis view={base()} />)
    expect(screen.getByTestId('duell-ergebnis-titel')).toHaveTextContent('Du hast gewonnen!')
    const punkte = screen.getByRole('region', { name: 'Punkte' })
    expect(within(punkte).getByText('420')).toBeInTheDocument()
    expect(within(punkte).getByText('310')).toBeInTheDocument()
    expect(within(punkte).getByText('Lena')).toBeInTheDocument()
    expect(screen.getByText('Was ist ein Frachtbrief?')).toBeInTheDocument()
    expect(screen.getByText('Du · 4,2 s')).toBeInTheDocument()
    expect(screen.getByText('Lena · Zeit abgelaufen')).toBeInTheDocument()
  })

  it('Lösung und Erklärung erscheinen erst, wenn die Frage angetippt wird', () => {
    render(<DuelErgebnis view={base()} />)
    expect(screen.queryByText('Der Frachtbrief belegt den Vertrag.')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Was ist ein Frachtbrief/ }))
    expect(screen.getByText('Der Frachtbrief belegt den Vertrag.')).toBeInTheDocument()
    expect(screen.getByText('Richtig')).toBeInTheDocument()
  })

  it('Revanche ist die Hauptaktion und führt mit dem Duell in die Fach-Auswahl', () => {
    render(<DuelErgebnis view={base()} />)
    const link = screen.getByRole('link', { name: 'Revanche' })
    expect(link).toHaveAttribute('href', '/duell/neu?revanche=d1')
  })

  it('PROJ-160: hat die Person Duelle abgeschaltet, steht ein Satz statt „Revanche“', () => {
    render(<DuelErgebnis view={base({ other: { id: 'lena', name: 'Lena', points: 310, accepts_challenges: false } })} />)
    expect(screen.queryByRole('link', { name: 'Revanche' })).not.toBeInTheDocument()
    expect(screen.getByText('Lena nimmt gerade keine Duelle an')).toBeInTheDocument()
  })

  it('Lehrkräfte sehen das Ergebnis, aber keine Revanche', () => {
    render(<DuelErgebnis view={base()} darfHerausfordern={false} />)
    expect(screen.queryByRole('link', { name: 'Revanche' })).not.toBeInTheDocument()
  })

  it('zeigt die Belohnung mit dem Wort für die Währung des Bereichs', () => {
    render(<DuelErgebnis view={base()} currencyName="Frachtmünzen" />)
    expect(screen.getByTestId('duell-belohnung')).toHaveTextContent('+70 XP · +22 Münzen')
  })

  it('nach Erreichen der Tagesgrenze steht der Hinweis statt der Zahlen', () => {
    render(<DuelErgebnis view={base({ reward: { status: 'limited', xp: 0, coins: 0 } })} />)
    expect(screen.getByTestId('duell-belohnung')).toHaveTextContent('Heute keine Belohnung mehr für Duelle – spielen geht weiter.')
  })

  it('Sieg feiert genau einmal je Sitzung (Konfetti und Ton aus PROJ-157)', () => {
    const { unmount } = render(<DuelErgebnis view={base()} />)
    expect(fb.rundenendeFeedback).toHaveBeenCalledTimes(1)
    expect(fb.rundenendeFeedback).toHaveBeenCalledWith(true)
    unmount()
    render(<DuelErgebnis view={base()} />)
    expect(fb.rundenendeFeedback).toHaveBeenCalledTimes(1)
  })

  it('Niederlage feiert nicht; der Rundenende-Ton kommt nur direkt nach der eigenen Runde', () => {
    const { unmount } = render(<DuelErgebnis view={base({ outcome: 'loss' })} />)
    expect(fb.rundenendeFeedback).not.toHaveBeenCalled()
    unmount()
    render(<DuelErgebnis view={base({ outcome: 'loss' })} geradeGespielt />)
    expect(fb.rundenendeFeedback).toHaveBeenCalledWith(false)
  })

  it('kampflose Niederlage: kein Vergleich, aber eine klare Erklärung', () => {
    render(
      <DuelErgebnis
        view={base({
          end_kind: 'walkover',
          outcome: 'loss',
          me: { id: 'me', name: 'Ich', phase: 'not_started', points: null },
          other: { id: 'lena', name: 'Lena', points: null },
          comparison: null,
          reward: null,
        })}
      />,
    )
    expect(screen.getByTestId('duell-ergebnis-titel')).toHaveTextContent('Lena gewinnt kampflos')
    expect(screen.queryByText('Frage für Frage')).not.toBeInTheDocument()
  })

  it('nie angenommene Einladung: keine Revanche, ehrlicher Satz', () => {
    render(
      <DuelErgebnis
        view={base({
          end_kind: 'unclaimed',
          outcome: 'unclaimed',
          other: { id: null, name: null, points: null },
          reward: { status: 'granted', xp: 30, coins: 3 },
        })}
      />,
    )
    expect(screen.getByTestId('duell-ergebnis-titel')).toHaveTextContent('Niemand hat angenommen')
    expect(screen.queryByRole('link', { name: 'Revanche' })).not.toBeInTheDocument()
  })
})

describe('DuelWartet (PROJ-159)', () => {
  it('Herausforderer ohne Gegner: eigene Punkte und „Link teilen“', () => {
    render(
      <DuelWartet
        view={base({
          status: 'open',
          end_kind: null,
          outcome: null,
          reward: null,
          comparison: null,
          invite_code: 'abcdefghijklmnop1234',
          deadline_at: new Date(Date.now() + 3_600_000 * 10).toISOString(),
          other: { id: null, name: null, points: null },
        })}
      />,
    )
    expect(screen.getByTestId('duell-eigene-punkte')).toHaveTextContent('420')
    expect(screen.getByRole('button', { name: 'Link teilen' })).toBeInTheDocument()
  })

  it('Herausforderer mit Gegner: wartet auf die Person, kein Link', () => {
    render(
      <DuelWartet view={base({ status: 'open', end_kind: null, outcome: null, comparison: null, reward: null, invite_code: null })} />,
    )
    expect(screen.getByText('Jetzt ist Lena dran')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Link teilen' })).not.toBeInTheDocument()
  })
})
