/** „Ich möchte …“ auf der Übersicht (PROJ-151): häufige Anlässe mit einem Klick */
export interface Anlass {
  id: string
  label: string
  /** Leitlinie, zu der der Anlass führt */
  slug: string
  /** Gibt es dazu eine Checkliste, führt der Anlass direkt dorthin */
  checkliste?: string
}

export const ANLAESSE: readonly Anlass[] = [
  { id: 'krank', label: 'mich krank- oder gesundmelden', slug: 'krank-und-gesundmeldung-personal' },
  { id: 'dienstreise', label: 'eine Dienstreise beantragen', slug: 'dienst-und-fortbildungsreise', checkliste: 'dienstreise-beantragen' },
  { id: 'reisekosten', label: 'Reisekosten abrechnen', slug: 'dienst-und-fortbildungsreise', checkliste: 'reisekosten-abrechnen' },
  { id: 'klassenfahrt', label: 'eine Klassenfahrt planen', slug: 'voraussetzungen-klassenfahrt' },
  { id: 'zeugnisse', label: 'Zeugnisse erstellen', slug: 'zeugniserstellung' },
  { id: 'klassentagebuch', label: 'das Klassentagebuch abgeben', slug: 'abgabe-klassentagebuecher' },
  { id: 'teilzeit', label: 'Teilzeit oder Stunden beantragen', slug: 'antraege-und-stundenmeldungen' },
  { id: 'notfall', label: 'bei einem Notfall helfen', slug: 'erste-hilfe-im-unterricht' },
]
