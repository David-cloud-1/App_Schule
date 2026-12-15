/**
 * PROJ-159: Texte und kleine Rechnungen der Duell-Oberfläche.
 *
 * Reine Funktionen ohne Browser, damit sie sich testen lassen und alle
 * Stellen (Übersicht, „Heute“, Navigation, Profil, Ergebnis) dieselben Wörter
 * benutzen. Die Spielregeln selbst stehen in `duell.ts`.
 */
import { DUEL_STAKE_HOLD_MAX, type DuelCard, type DuelOutcome, type DuelOverview, type DuelRecord, type DuelStakeBudget, type DuelView } from '@/lib/duell'

const MIN_MS = 60_000
const HOUR_MS = 60 * MIN_MS

/** Restzeit bis zur Frist: „noch 23 h 12 min“, „noch 12 min“, „abgelaufen“ */
export function restzeitText(deadlineAt: string | null, nowMs: number): string | null {
  if (!deadlineAt) return null
  const left = Date.parse(deadlineAt) - nowMs
  if (!Number.isFinite(left)) return null
  if (left <= 0) return 'abgelaufen'
  if (left < MIN_MS) return 'noch weniger als 1 min'
  const hours = Math.floor(left / HOUR_MS)
  const minutes = Math.floor((left % HOUR_MS) / MIN_MS)
  if (hours === 0) return `noch ${minutes} min`
  return minutes === 0 ? `noch ${hours} h` : `noch ${hours} h ${minutes} min`
}

/** Ob die Restzeit knapp ist (unter 3 Stunden), dann färbt die Karte sie orange */
export function restzeitKnapp(deadlineAt: string | null, nowMs: number): boolean {
  if (!deadlineAt) return false
  const left = Date.parse(deadlineAt) - nowMs
  return Number.isFinite(left) && left > 0 && left < 3 * HOUR_MS
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

/** „12 Siege · 5 Niederlagen · 1 Unentschieden“ */
export function bilanzText(r: DuelRecord): string {
  return [plural(r.wins, 'Sieg', 'Siege'), plural(r.losses, 'Niederlage', 'Niederlagen'), `${r.draws} Unentschieden`].join(' · ')
}

export function bilanzLeer(r: DuelRecord): boolean {
  return r.wins + r.losses + r.draws === 0
}

/** Bilanz gegen eine Person: „3 : 1“ (Unentschieden stehen im Vorlesetext) */
export function paarBilanzText(r: DuelRecord): string {
  return `${r.wins} : ${r.losses}`
}

export function paarBilanzVorlesen(r: DuelRecord): string {
  const base = `${plural(r.wins, 'Sieg', 'Siege')}, ${plural(r.losses, 'Niederlage', 'Niederlagen')}`
  return r.draws > 0 ? `${base}, ${r.draws} Unentschieden` : base
}

/** Zahl an der Navigation und ihr Vorlesetext */
export function offeneDuelleText(count: number): string {
  return count === 1 ? '1 offenes Duell' : `${count} offene Duelle`
}

/** Anzeige der Zahl an der Navigation: ab 10 „9+“ */
export function offeneDuelleAnzeige(count: number): string {
  return count > 9 ? '9+' : String(count)
}

/** Antwortzeit: „4,2 s“, bei Zeitablauf „Zeit abgelaufen“ */
export function antwortZeitText(ms: number | null, timedOut: boolean): string {
  if (timedOut || ms === null) return 'Zeit abgelaufen'
  return `${(ms / 1000).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} s`
}

/** Link, den der Herausforderer teilt. Enthält nur den zufälligen Code, nie einen Namen. */
export function einladungsLink(origin: string, code: string): string {
  return `${origin.replace(/\/+$/, '')}/duell/einladung/${encodeURIComponent(code)}`
}

export function einladungsText(subjectName: string | null): string {
  return subjectName
    ? `Ich fordere dich zum Duell heraus – 5 Fragen in ${subjectName}. Du hast 24 Stunden Zeit.`
    : 'Ich fordere dich zum Duell heraus – 5 Fragen, 24 Stunden Zeit.'
}

export interface ErgebnisKopf {
  tone: 'win' | 'draw' | 'loss' | 'neutral'
  title: string
  text: string | null
}

/**
 * Überschrift und Satz über dem Ergebnis, abhängig vom Ausgang.
 * `otherName` darf fehlen (nie angenommen, Konto gelöscht).
 */
export function ergebnisKopf(view: Pick<DuelView, 'outcome' | 'end_kind' | 'role' | 'me' | 'other'> & Partial<Pick<DuelView, 'match_kind'>>): ErgebnisKopf {
  const other = view.other.name ?? 'Dein Gegner'
  const o: DuelOutcome | null = view.outcome
  if (view.end_kind === 'declined' || o === 'declined') {
    return {
      tone: 'neutral',
      title: view.role === 'challenger' ? `${other} hat abgelehnt` : 'Du hast abgelehnt',
      text:
        view.role === 'challenger'
          ? 'Dein Einsatz ist zurück. Du bekommst die normalen Punkte für deine richtigen Antworten.'
          : 'Es wurde nichts abgebucht.',
    }
  }
  if (view.end_kind === 'unclaimed' || o === 'unclaimed') {
    return {
      tone: 'neutral',
      title: 'Niemand hat angenommen',
      text: `Die ${view.match_kind === 'open' ? 'Herausforderung' : 'Einladung'} ist abgelaufen. Du bekommst die normalen Punkte für deine richtigen Antworten.`,
    }
  }
  if (o === 'walkover') {
    return {
      tone: 'win',
      title: 'Kampfloser Sieg',
      text: `${other} hat nicht rechtzeitig gespielt.`,
    }
  }
  if (view.end_kind === 'walkover' && o === 'loss') {
    return {
      tone: 'loss',
      title: `${other} gewinnt kampflos`,
      text: 'Die 24 Stunden sind vorbei, und du hast nicht gespielt.',
    }
  }
  if (o === 'win') return { tone: 'win', title: 'Du hast gewonnen!', text: `Gegen ${other}.` }
  if (o === 'draw') return { tone: 'draw', title: 'Unentschieden', text: `Du und ${other} habt gleich viele Punkte.` }
  if (o === 'loss') return { tone: 'loss', title: `${other} gewinnt`, text: 'Mit einer Revanche holst du dir den Sieg.' }
  return { tone: 'neutral', title: 'Duell beendet', text: null }
}

/** Satz zur Belohnung unter dem Ergebnis */
export function belohnungText(reward: DuelView['reward'], currencyWord: string): string | null {
  if (!reward) return null
  if (reward.status === 'limited') return 'Heute keine Belohnung mehr für Duelle – spielen geht weiter.'
  if (reward.status === 'granted') {
    const parts = [`+${reward.xp} XP`]
    if (reward.coins > 0) parts.push(`+${reward.coins} ${currencyWord}`)
    return parts.join(' · ')
  }
  return null
}

/** Ob am Ergebnis gefeiert wird: nur bei Sieg (auch kampflos) */
export function feiertSieg(outcome: DuelOutcome | null): boolean {
  return outcome === 'win' || outcome === 'walkover'
}

/** Rückmeldung für die Fehler der Schnittstellen in einfachen Worten */
export function fehlerText(status: number, serverMessage?: string): string {
  if (serverMessage && status >= 400 && status < 500) return serverMessage
  if (status === 0) return 'Keine Verbindung. Prüfe dein Netz und versuch es noch einmal.'
  return 'Das hat nicht geklappt. Versuch es gleich noch einmal.'
}

/** PROJ-160: Hinweis auf „Heute“ */
export function offeneHerausforderungenText(count: number): string {
  return count === 1 ? '1 offene Herausforderung in deinem Bereich' : `${count} offene Herausforderungen in deinem Bereich`
}

/** PROJ-160: Zufallsgegner gesucht, aber niemand frei */
export const NIEMAND_FREI_TEXT = 'Gerade ist niemand frei – deine Herausforderung steht jetzt für alle offen.'

// ── „Heute“ ─────────────────────────────────────────────────────────────────
/** So viele einzelne Karten zeigt „Heute“ höchstens je Art; mehr werden zusammengefasst */
export const HEUTE_MAX_KARTEN = 2

export type HeuteHinweis =
  | { kind: 'spielen'; card: DuelCard }
  | { kind: 'spielen-viele'; count: number }
  | { kind: 'ergebnis'; card: DuelCard }
  | { kind: 'ergebnis-viele'; count: number }

/**
 * Welche Karten „Heute“ zeigt: je offenem Duell, in dem ich dran bin, eine Karte
 * (ab 3 eine Sammelkarte), danach neue Ergebnisse nach demselben Muster.
 */
export function heuteHinweise(o: Pick<DuelOverview, 'waiting_for_me' | 'new_results'>): HeuteHinweis[] {
  const out: HeuteHinweis[] = []
  if (o.waiting_for_me.length > HEUTE_MAX_KARTEN) out.push({ kind: 'spielen-viele', count: o.waiting_for_me.length })
  else for (const card of o.waiting_for_me) out.push({ kind: 'spielen', card })
  if (o.new_results.length > HEUTE_MAX_KARTEN) out.push({ kind: 'ergebnis-viele', count: o.new_results.length })
  else for (const card of o.new_results) out.push({ kind: 'ergebnis', card })
  return out
}

export function vieleDuelleWartenText(count: number): string {
  return `${count} Duelle warten auf dich`
}

export function vieleErgebnisseText(count: number): string {
  return `${count} neue Duell-Ergebnisse`
}

/** Satz auf der Ergebnis-Karte: aus Sicht des Herausforderers „hat gespielt“ */
export function ergebnisKartenText(card: Pick<DuelCard, 'role' | 'other'> & Partial<Pick<DuelCard, 'end_kind'>>): string {
  const name = card.other.name
  if (card.end_kind === 'declined') {
    return card.role === 'challenger'
      ? `${name ?? 'Dein Gegner'} hat abgelehnt – dein Einsatz ist zurück`
      : 'Du hast das Duell abgelehnt'
  }
  if (card.role === 'challenger') return name ? `${name} hat gespielt – sieh dir das Ergebnis an` : 'Dein Duell ist ausgewertet – sieh dir das Ergebnis an'
  return name ? `Dein Duell gegen ${name} ist ausgewertet` : 'Dein Duell ist ausgewertet'
}

export function herausforderungsText(card: Pick<DuelCard, 'role' | 'other'>): string {
  const name = card.other.name
  if (card.role === 'opponent') return `${name ?? 'Jemand'} fordert dich heraus`
  return name ? `Deine Runde gegen ${name} läuft noch` : 'Dein Duell wartet auf dich'
}

// ── PROJ-161: Einsatz ───────────────────────────────────────────────────────
export function muenzenText(n: number, currencyWord: string): string {
  return `${n} ${currencyWord}`
}

/** Große Zeile vor dem Spielen: „Einsatz: 25 Münzen – wer gewinnt, bekommt 50“ */
export function einsatzZeile(stake: number, currencyWord: string): string {
  return `Einsatz: ${stake} ${currencyWord} – wer gewinnt, bekommt ${stake * 2}`
}

/** Kurzform für Karten und Listen */
export function einsatzKurz(stake: number, currencyWord: string): string {
  return `Einsatz ${stake} ${currencyWord}`
}

export type EinsatzOption = { value: number; gesperrt: boolean; grund: string | null }

/**
 * Welche Einsätze wählbar sind: zu teuer für den Münzstand oder über der
 * Grenze der zurückgehaltenen Münzen → gesperrt mit Grund. Ohne Angaben vom
 * Server bleibt nur „0“ frei.
 */
export function einsatzOptionen(options: readonly number[], budget: DuelStakeBudget | undefined, currencyWord: string): EinsatzOption[] {
  return options.map((value) => {
    if (value === 0) return { value, gesperrt: false, grund: null }
    if (!budget) return { value, gesperrt: true, grund: null }
    if (value > budget.coins) return { value, gesperrt: true, grund: `Dafür fehlen dir ${currencyWord}` }
    if (value > budget.hold_free)
      return { value, gesperrt: true, grund: `Du hältst schon fast ${DUEL_STAKE_HOLD_MAX} ${currencyWord} in offenen Duellen zurück` }
    return { value, gesperrt: false, grund: null }
  })
}

/** Zeile im Ergebnis: „+50 Münzen Einsatz gewonnen“ / „−25 Münzen Einsatz verloren“ / „Einsatz zurück“ */
export function einsatzErgebnisText(stake: DuelView['stake'], currencyWord: string): string | null {
  if (!stake || stake.amount <= 0 || !stake.result) return null
  if (stake.result === 'won') return `+${stake.amount * 2} ${currencyWord} Einsatz gewonnen`
  if (stake.result === 'lost') return `−${stake.amount} ${currencyWord} Einsatz verloren`
  return `${stake.amount} ${currencyWord} Einsatz zurück`
}
