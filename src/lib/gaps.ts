/** Ein Satz, was Lücken sind (PROJ-147, B94) – Einstieg, Leerzustand und Kachel. */
export const GAPS_EXPLANATION =
  'Lücken sind Fragen, die du zuletzt falsch beantwortet hast. Beantwortest du eine zweimal hintereinander richtig, ist die Lücke geschlossen.'

/** „1 Lücke“, „3 Lücken“ */
export function gapsLabel(count: number): string {
  return `${count} ${count === 1 ? 'Lücke' : 'Lücken'}`
}
