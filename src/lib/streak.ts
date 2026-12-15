import { berlinDay, streakStatus } from '@/lib/streak-rules'

/**
 * Welcher Streak gilt heute? Der gespeicherte Wert wird erst beim nächsten
 * Lernen neu berechnet. Wurde weder heute noch gestern gelernt, ist die Serie
 * gerissen und wird mit 0 angezeigt (Befund F3) – außer die Freezes decken die
 * verpassten Tage ab (PROJ-158). Rein lesend, ändert keine Daten.
 *
 * `freezes`: Vorrat, der beim nächsten Lernen bereitsteht
 * (`availableFreezes` aus `streak-rules`). Ohne Angabe 0 = Verhalten wie vor PROJ-158.
 */
export function activeStreak(
  storedStreak: number | null | undefined,
  lastSessionDate: string | null | undefined,
  now: Date = new Date(),
  freezes = 0,
): number {
  return streakStatus(storedStreak, lastSessionDate, freezes, berlinDay(now)).streak
}
