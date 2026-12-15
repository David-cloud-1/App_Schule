/**
 * PROJ-159: Browser-Aufrufe für das Duell.
 *
 * Alle Wege sind auf dem Server wiederholbar. Deshalb wird ein reiner
 * Netzfehler einmal still wiederholt, bevor die Oberfläche „Nochmal versuchen“
 * zeigt. Fehler kommen mit Status und dem Satz des Servers zurück.
 */
import type {
  DuelAnswerResponse,
  DuelCreateRequest,
  DuelCreateResponse,
  DuelFinishResponse,
  DuelInvite,
  DuelOpenChallengesResponse,
  DuelOpponentSearchResponse,
  DuelOverview,
  DuelServeResponse,
  DuelSubjectsResponse,
  DuelView,
} from '@/lib/duell'
import { fehlerText } from '@/lib/duell-text'

export type DuelApiResult<T> = { ok: true; data: T } | { ok: false; status: number; message: string }

async function call<T>(url: string, init: RequestInit | undefined, retries: number): Promise<DuelApiResult<T>> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, init)
      if (!res.ok) {
        let serverMessage: string | undefined
        try {
          const body = (await res.json()) as { error?: unknown }
          if (typeof body.error === 'string') serverMessage = body.error
        } catch {
          // Antwort ohne Text – dann der Standardsatz
        }
        return { ok: false, status: res.status, message: fehlerText(res.status, serverMessage) }
      }
      return { ok: true, data: (await res.json()) as T }
    } catch (err) {
      if (attempt >= retries) {
        console.error('[duell-api]', url, err)
        return { ok: false, status: 0, message: fehlerText(0) }
      }
    }
  }
}

const get = <T>(url: string) => call<T>(url, { cache: 'no-store' }, 1)
const post = <T>(url: string, body?: unknown, retries = 1) =>
  call<T>(
    url,
    {
      method: 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    retries,
  )

const base = (id: string) => `/api/duell/${encodeURIComponent(id)}`

export const loadDuelOverview = () => get<DuelOverview>('/api/duell')
export const loadDuelSubjects = () => get<DuelSubjectsResponse>('/api/duell/faecher')
export const loadOpenDuelCount = () => get<{ count: number }>('/api/duell/offen')
export const loadDuel = (id: string) => get<DuelView>(base(id))
export const loadDuelInvite = (code: string) => get<DuelInvite>(`/api/duell/einladung/${encodeURIComponent(code)}`)

/** Ein Duell anlegen legt etwas Neues an: kein stiller zweiter Versuch */
export const createDuel = (req: DuelCreateRequest) => post<DuelCreateResponse>('/api/duell', req, 0)
export const acceptDuelInvite = (code: string) =>
  post<{ duel_id: string }>(`/api/duell/einladung/${encodeURIComponent(code)}`, undefined, 0)

// ── PROJ-160: Gegner finden ─────────────────────────────────────────────────
export const loadOpenChallenges = () => get<DuelOpenChallengesResponse>('/api/duell/herausforderungen')
/** Wiederholbar: Wer schon angenommen hat, bekommt dasselbe Duell */
export const acceptOpenChallenge = (id: string) =>
  post<{ duel_id: string }>(`/api/duell/herausforderungen/${encodeURIComponent(id)}`)

export function searchDuelOpponents({ q, offset, id }: { q?: string; offset?: number; id?: string } = {}) {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (offset) params.set('offset', String(offset))
  if (id) params.set('id', id)
  const query = params.toString()
  return get<DuelOpponentSearchResponse>(`/api/duell/gegner${query ? `?${query}` : ''}`)
}

export const setDuelChallengesAllowed = (allowed: boolean) =>
  call<{ allowed: boolean }>(
    '/api/profile/duelle',
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ allowed }) },
    1,
  )

export const fetchDuelQuestion = (id: string) => post<DuelServeResponse>(`${base(id)}/frage`)
export const sendDuelAnswer = (id: string, index: number, optionId: string) =>
  post<DuelAnswerResponse>(`${base(id)}/antwort`, { index, option_id: optionId })
export const finishDuelPlay = (id: string) => post<DuelFinishResponse>(`${base(id)}/abschluss`)

// ── PROJ-161: Einsatz ───────────────────────────────────────────────────────
/** „Annehmen und spielen“: zahlt meinen Einsatz; danach darf ich spielen */
export const acceptStakeDuel = (id: string) => post<DuelView>(`${base(id)}/annehmen`, undefined, 0)
/** Ablehnen gibt es nur bei direkten Duellen mit Einsatz und nur vor dem Annehmen */
export const declineDuel = (id: string) => post<DuelView>(`${base(id)}/ablehnen`, undefined, 0)
