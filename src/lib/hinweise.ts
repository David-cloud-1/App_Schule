import { z } from 'zod'

/**
 * PROJ-142: Hinweis-Karten, die sich je Konto ausblenden lassen. Eine neue Karte
 * braucht nur einen Schlüssel in dieser Liste, keine Datenbank-Änderung.
 */
export const HINWEIS_SCHLUESSEL = ['werkzeugkiste-ki-weg'] as const

export type HinweisSchluessel = (typeof HINWEIS_SCHLUESSEL)[number]

export const HINWEISE_TABELLE = 'ausgeblendete_hinweise'
export const HINWEISE_API = '/api/admin/hinweise'

export const hinweisAbfrageSchema = z.object({ schluessel: z.enum(HINWEIS_SCHLUESSEL) }).strict()

export const hinweisSpeichernSchema = z
  .object({ schluessel: z.enum(HINWEIS_SCHLUESSEL), ausgeblendet: z.boolean() })
  .strict()

/** Antwort der Schnittstelle (GET und PUT) */
export interface HinweisStand {
  schluessel: HinweisSchluessel
  ausgeblendet: boolean
}
