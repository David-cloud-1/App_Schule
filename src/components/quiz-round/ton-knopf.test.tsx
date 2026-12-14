import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { TonKnopf } from './ton-knopf'
import { _resetFeedbackFuerTests, TON_SPEICHER_KEY } from '@/lib/feedback'

beforeEach(() => {
  _resetFeedbackFuerTests()
  window.localStorage.clear()
})

describe('PROJ-157 TonKnopf', () => {
  it('startet stumm und bietet „Ton an“ an', () => {
    render(<TonKnopf />)
    expect(screen.getByRole('button', { name: 'Ton an' })).toBeInTheDocument()
  })

  it('schaltet um und merkt sich die Wahl', () => {
    render(<TonKnopf />)
    fireEvent.click(screen.getByRole('button', { name: 'Ton an' }))
    expect(screen.getByRole('button', { name: 'Ton aus' })).toBeInTheDocument()
    expect(window.localStorage.getItem(TON_SPEICHER_KEY)).toBe('an')
  })

  it('übernimmt eine gespeicherte Wahl', () => {
    window.localStorage.setItem(TON_SPEICHER_KEY, 'an')
    render(<TonKnopf />)
    expect(screen.getByRole('button', { name: 'Ton aus' })).toBeInTheDocument()
  })

  it('hält zwei Knöpfe auf derselben Seite gleich', () => {
    render(
      <>
        <TonKnopf />
        <TonKnopf />
      </>,
    )
    fireEvent.click(screen.getAllByRole('button', { name: 'Ton an' })[0])
    expect(screen.getAllByRole('button', { name: 'Ton aus' })).toHaveLength(2)
  })
})
