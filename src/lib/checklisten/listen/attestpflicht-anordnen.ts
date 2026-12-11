import type { Checkliste } from '../liste'

const AP = 'attestpflicht'

/**
 * PROJ-123, Paket 2: „Außerordentliche Attestpflicht anordnen“ – nach der
 * Leitlinie „Außerordentliche Attestpflicht“ (1.3.1). Ohne Varianten.
 * Wo das Formular liegt, sagt die Leitlinie nicht (offene Frage).
 * Schritt-Kennungen werden nie umbenannt (Haken verweisen darauf).
 */
export const attestpflichtAnordnen: Checkliste = {
  id: 'attestpflicht-anordnen',
  titel: 'Außerordentliche Attestpflicht anordnen',
  beschreibung: 'Eine Schülerin oder ein Schüler fehlt gehäuft: Wie ordnest du die Attestpflicht an?',
  fuerWen: ['Klassenleitung'],
  quellen: [
    {
      schluessel: AP,
      leitlinie: 'Außerordentliche Attestpflicht',
      pruefsumme: '86a48b84b8ca',
      stand: '2025-11-12',
    },
  ],
  hinweise: [
    {
      id: 'regelfall',
      art: 'info',
      text: 'Normalerweise brauchen Schülerinnen und Schüler ein Attest, wenn sie mehr als drei Unterrichtstage krank sind oder am Tag eines angekündigten Leistungsnachweises fehlen.',
      anker: { quelle: AP, text: 'Normalerweise brauchen die Schüler*innen ein Attest' },
    },
    {
      id: 'voraussetzung',
      art: 'info',
      text: 'Als Klassenleitung kannst du darüber hinaus eine außerordentliche Attestpflicht anordnen: bei gehäuften krankheitsbedingten Fehlzeiten oder bei Zweifeln an der Erkrankung.',
      anker: { quelle: AP, text: 'Die Klassenlehrkraft kann darüber hinaus eine außerordentliche Attestpflicht anordnen.' },
    },
    {
      id: 'geltungsdauer',
      art: 'info',
      text: 'Die Attestpflicht gilt dann bis zum Ende des laufenden Schuljahres.',
      anker: { quelle: AP, text: 'Diese Attestpflicht gilt dann bis Ende des laufenden Schuljahres.' },
    },
    {
      id: 'zehn-tage',
      art: 'warnung',
      text: 'Atteste müssen innerhalb von zehn Tagen vorgelegt werden. Das Attest muss in der Zeit der Erkrankung ausgestellt sein. Sonst gelten die Fehltage als unentschuldigt.',
      anker: { quelle: AP, text: 'Atteste müssen innerhalb von zehn Tagen vorgelegt werden.' },
    },
  ],
  schritte: [
    {
      id: 'formular-ausfuellen',
      text: 'Das Formular „Außerordentliche Attestpflicht“ ausfüllen',
      anker: { quelle: AP, text: 'Formular Außerordentliche Attestpflicht ausfüllen' },
    },
    {
      id: 'aushaendigen-gegenzeichnen',
      text: 'Das Formular der Schülerin oder dem Schüler aushändigen und gegenzeichnen lassen',
      anker: { quelle: AP, text: 'Schüler*in aushändigen und gegenzeichnen lassen' },
    },
    {
      id: 'webuntis-eintragen',
      text: 'Die Attestpflicht in WebUntis bei den Stammdaten der Schülerin oder des Schülers eintragen',
      anker: { quelle: AP, text: 'In WebUntis bei Stammdaten Schüler*in eintragen' },
    },
    {
      id: 'kopie-schuelerbogen',
      text: 'Eine Kopie im Schülerbogen ablegen',
      anker: { quelle: AP, text: 'Kopie im Schülerbogen ablegen' },
    },
  ],
}
