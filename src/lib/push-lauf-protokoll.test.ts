import { describe, it, expect, vi } from 'vitest'
import type { SupabaseClient } from '@supabase/supabase-js'
import { laufName, protokolliereLauf } from './push-lauf-protokoll'

function clientWith(insert: (row: unknown) => unknown) {
  const from = vi.fn(() => ({ insert }))
  return { client: { from } as unknown as SupabaseClient, from }
}

describe('laufName', () => {
  it.each([
    ['17utc', '17utc'],
    ['lauf_2-b', 'lauf_2-b'],
    [null, 'unbekannt'],
    ['', 'unbekannt'],
    ['<script>', 'unbekannt'],
    ['a b', 'unbekannt'],
    ['x'.repeat(41), 'unbekannt'],
  ])('%s → %s', (roh, soll) => {
    expect(laufName(roh)).toBe(soll)
  })
})

describe('protokolliereLauf', () => {
  it('schreibt eine Zeile mit gekürztem Grund', async () => {
    const insert = vi.fn().mockResolvedValue({ error: null })
    const { client, from } = clientWith(insert)
    await protokolliereLauf(client, { lauf: '17utc', ergebnis: 'fehler', grund: 'x'.repeat(500), zahlen: { users: 3 } })
    expect(from).toHaveBeenCalledWith('push_lauf_protokoll')
    const row = insert.mock.calls[0][0] as { grund: string; zahlen: unknown; lauf: string }
    expect(row.lauf).toBe('17utc')
    expect(row.grund).toHaveLength(300)
    expect(row.zahlen).toEqual({ users: 3 })
  })

  it('Fehler der Datenbank stört den Versand nie (kein Wurf)', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(
      protokolliereLauf(clientWith(vi.fn().mockResolvedValue({ error: { message: 'Tabelle fehlt' } })).client, { lauf: 'a', ergebnis: 'gelaufen' }),
    ).resolves.toBeUndefined()
    await expect(
      protokolliereLauf(clientWith(vi.fn().mockRejectedValue(new Error('Netz weg'))).client, { lauf: 'a', ergebnis: 'gelaufen' }),
    ).resolves.toBeUndefined()
    await expect(protokolliereLauf({} as SupabaseClient, { lauf: 'a', ergebnis: 'gelaufen' })).resolves.toBeUndefined()
    err.mockRestore()
  })
})
