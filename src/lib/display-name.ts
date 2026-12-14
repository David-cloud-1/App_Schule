import { isTeacherRole } from '@/lib/roles'

export type NameFields = {
  display_name: string | null
  pseudonym: string | null
  show_real_name: boolean | null
  role: string | null
}

/**
 * Angezeigter Name gegenüber anderen Azubis (Rangliste PROJ-8, Duell PROJ-159).
 * Lehrer-Rollen erscheinen IMMER unter Pseudonym (PROJ-44), unabhängig von
 * „Mit Klarnamen erscheinen“ — und nie mit dem Klarnamen, auch nicht als
 * Rückfall. Nur auf dem Server benutzen, damit der Klarname gar nicht erst im
 * Browser ankommt.
 */
export function shownName(p: NameFields): string | null {
  if (isTeacherRole(p.role)) return p.pseudonym?.trim() ? p.pseudonym : 'Unbekannt'
  return p.show_real_name ? p.display_name : (p.pseudonym ?? p.display_name)
}

/**
 * Name im Duell (PROJ-159). Wie in der Rangliste, aber wer sich aus der
 * Rangliste ausgetragen hat, erscheint immer unter Pseudonym – nie mit
 * Klarnamen, auch nicht als Rückfall.
 */
export function duelName(p: NameFields & { leaderboard_opt_out?: boolean | null }): string {
  if (p.leaderboard_opt_out) return p.pseudonym?.trim() ? p.pseudonym : 'Unbekannt'
  return shownName(p) ?? 'Unbekannt'
}
