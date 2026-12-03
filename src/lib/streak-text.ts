/**
 * Streak in Worten (PROJ-147, B98): grammatisch richtig statt „1-Tage-Streak“.
 * Eine Quelle für „Heute“-Screen, Erklärfenster und Push-Erinnerung.
 */
export function daysInRow(days: number): string {
  return `${days} ${days === 1 ? 'Tag' : 'Tage'} in Folge`
}

/** Kurzes Wort in der Zahl-Pille oben: „1 Tag“, „12 Tage“. */
export function daysWord(days: number): string {
  return days === 1 ? 'Tag' : 'Tage'
}

/**
 * Satz unter der Begrüßung. `null`, wenn heute schon gelernt wurde und es
 * nichts zu sagen gibt.
 */
export function streakNudge(days: number, learnedToday: boolean): string | null {
  if (learnedToday) return null
  if (days <= 0) return 'Starte heute deine Serie: Eine Runde reicht.'
  return `Du lernst seit ${daysInRow(days)}. Lern heute, damit es weitergeht.`
}
