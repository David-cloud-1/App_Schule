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

// ── PROJ-158: Freeze und Serien-Bonus in Worten ─────────────────────────────

/** Wort unter der Zahl: „Freeze“ bei 1, sonst „Freezes“ */
export function freezeWord(n: number): string {
  return n === 1 ? 'Freeze' : 'Freezes'
}

/** „1 Freeze“, „2 Freezes“ */
export function freezeCount(n: number): string {
  return `${n} ${freezeWord(n)}`
}

/** Vorlesetext für die Freeze-Pille: „1 von 2 Freezes“ */
export function freezeStock(n: number, max: number): string {
  return `${n} von ${max} Freezes`
}

/** Hinweis nach einer Rettung: „❄️ Dein Freeze hat deine Serie gerettet“ */
export function freezeRescueText(used: number): string {
  return used === 1
    ? 'Dein Freeze hat deine Serie gerettet.'
    : `${used} Freezes haben deine Serie gerettet.`
}

/** Zeile am Rundenende: „+2 XP Serien-Bonus · 3 Tage in Folge“ */
export function streakBonusLine(bonusXp: number, streak: number): string {
  return `+${bonusXp} XP Serien-Bonus · ${daysInRow(streak)}`
}

/** Erklärsatz zur Flamme, wenn ein Freeze die Serie gerade hält */
export function freezeHoldsText(needed: number): string {
  return needed === 1
    ? 'Du hast gestern gefehlt. Lernst du heute, rettet dein Freeze die Serie.'
    : `Du hast ${needed} Tage gefehlt. Lernst du heute, retten ${needed} Freezes die Serie.`
}
