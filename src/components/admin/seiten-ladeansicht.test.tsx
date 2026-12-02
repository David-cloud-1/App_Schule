import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SeitenLadeansicht } from './seiten-ladeansicht'
import { InhalteLadeansicht } from './inhalte-ladeansicht'

let pfad = '/admin'
vi.mock('next/navigation', () => ({ usePathname: () => pfad }))

describe('Ladeanzeigen beim Seitenwechsel (PROJ-145)', () => {
  it('zeigt auf dem Start schmale Zeilen', () => {
    pfad = '/admin'
    const { container } = render(<SeitenLadeansicht />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
    expect(container.firstElementChild).toHaveClass('max-w-3xl')
  })

  it('nutzt auf anderen Seiten die volle Breite', () => {
    pfad = '/admin/leistungsnachweise'
    const { container } = render(<SeitenLadeansicht />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(container.firstElementChild).not.toHaveClass('max-w-3xl')
  })

  it('zeigt bei Lerninhalten den echten Kopf und Platzhalter für Baum und Fragen', () => {
    pfad = '/admin/inhalte'
    render(<InhalteLadeansicht />)
    expect(screen.getByRole('heading', { name: 'Lerninhalte' })).toBeInTheDocument()
    expect(screen.getByText('Baum wird geladen')).toBeInTheDocument()
  })
})
