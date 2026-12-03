import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { AnswerFeedbackBar } from './answer-feedback-bar'

describe('AnswerFeedbackBar (PROJ-147, B95)', () => {
  it('zeigt Rückmeldung und Erklärung als Ansage, Fokus liegt auf „Weiter“', () => {
    const onNext = vi.fn()
    render(
      <AnswerFeedbackBar correct={false} title="Leider falsch!" detail="Richtig: CMR" explanation="Lange Erklärung" nextLabel="Weiter" onNext={onNext} />,
    )
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent('Leider falsch!')
    expect(status).toHaveTextContent('Richtig: CMR')
    expect(status).toHaveTextContent('Lange Erklärung')
    const next = screen.getByRole('button', { name: 'Weiter' })
    expect(next).toHaveFocus()
    expect(next).toHaveAttribute('aria-describedby', status.id)
    fireEvent.click(next)
    expect(onNext).toHaveBeenCalledTimes(1)
  })

  it('steht fest unten; die Erklärung scrollt in ihrem Bereich', () => {
    render(<AnswerFeedbackBar correct title="Richtig!" explanation="x" nextLabel="Weiter" onNext={() => {}} />)
    const status = screen.getByRole('status')
    expect(status.className).toContain('overflow-y-auto')
    expect(status.className).toContain('max-h-[40dvh]')
    expect(status.closest('.fixed')).not.toBeNull()
    // Platzhalter hält den Inhalt darüber frei
    expect(screen.getByTestId('feedback-spacer')).toBeInTheDocument()
  })

  it('nennt fehlende Erklärung', () => {
    render(<AnswerFeedbackBar correct title="Richtig!" explanation={null} nextLabel="Weiter" onNext={() => {}} />)
    expect(screen.getByText('Noch keine Erklärung hinterlegt.')).toBeInTheDocument()
  })
})
