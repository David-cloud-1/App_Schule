import type { Checkliste } from '../liste'

const EH = 'erste-hilfe'

/**
 * PROJ-123, Paket 2: „Schwere chronische Erkrankung erfassen“ – nach dem
 * Abschnitt „Schwere chronische Erkrankungen“ der Leitlinie „Erste Hilfe im
 * Unterricht“ (2.2.1). Mehrere Rollen: Die Variante ist die Rolle der Person,
 * die die Liste öffnet; Schritte der anderen stehen als Hinweis.
 * Der Notfallteil (Akute Notfälle, Epilepsie) ist keine Checkliste und bleibt
 * im Original. Keine Telefonnummern, keine Namen.
 * Schritt-Kennungen und Varianten werden nie umbenannt.
 */
export const chronischeErkrankungMelden: Checkliste = {
  id: 'chronische-erkrankung-melden',
  titel: 'Schwere chronische Erkrankung erfassen',
  beschreibung: 'Eine Schülerin oder ein Schüler hat eine schwere chronische Erkrankung: Wer informiert wen, und wo kommt das Formular hin?',
  fuerWen: ['Lehrkraft', 'Sekretariat', 'Klassenleitung'],
  quellen: [
    {
      schluessel: EH,
      leitlinie: 'Erste Hilfe im Unterricht',
      pruefsumme: 'be63db88fce9',
      stand: '2025-10-07',
    },
  ],
  variantenFrage: 'In welcher Rolle bist du beteiligt?',
  varianten: [
    { id: 'lehrkraft', label: 'Lehrkraft' },
    { id: 'sekretariat', label: 'Sekretariat' },
    { id: 'klassenleitung', label: 'Klassenleitung' },
  ],
  hinweise: [
    {
      id: 'ablauf-sekretariat',
      art: 'info',
      text: 'Danach gibt das Sekretariat das Formular aus, und es wird im Sekretariat abgegeben.',
      varianten: ['lehrkraft', 'klassenleitung'],
      anker: { quelle: EH, text: 'Ausgabe Formular durch Sekretariat' },
    },
    {
      id: 'info-an-klassenleitung',
      art: 'info',
      text: 'Nach der Abgabe im Sekretariat wird die Klassenleitung informiert. Die Klassenleitung informiert dann das Lehrerteam.',
      varianten: ['lehrkraft'],
      anker: { quelle: EH, text: 'Information an Klassenlehrkraft' },
    },
    {
      id: 'klassenleitung-wird-informiert',
      art: 'info',
      text: 'Nach der Abgabe im Sekretariat wirst du als Klassenleitung informiert.',
      varianten: ['klassenleitung'],
      anker: { quelle: EH, text: 'Information an Klassenlehrkraft' },
    },
    {
      id: 'lehrerteam-durch-klassenleitung',
      art: 'info',
      text: 'Danach informiert die Klassenleitung das Lehrerteam.',
      varianten: ['sekretariat'],
      anker: { quelle: EH, text: 'Info an Lehrerteam durch Klassenlehrkraft' },
    },
    {
      id: 'medikamente',
      art: 'warnung',
      text: 'Lehrkräfte, Angestellte und Mitschülerinnen und Mitschüler dürfen keine eigenen Diagnosen stellen und von sich aus keine Medikamente verabreichen. Das Richten von Medikamenten ist erlaubt.',
      anker: { quelle: EH, text: 'dürfen keine eigenen Diagnosen stellen und von sich aus keine Medikamente verabreichen' },
    },
    {
      id: 'notfall-im-original',
      art: 'info',
      text: 'Was bei akuten Notfällen und bei einem epileptischen Anfall zu tun ist, steht im Original der Leitlinie. Das ist keine Checkliste.',
      anker: { quelle: EH, text: 'Akute Notfälle' },
    },
  ],
  schritte: [
    {
      id: 'information-erster-schultag',
      text: 'Am ersten Schultag zu schweren chronischen Erkrankungen informieren',
      zusatz: 'Die Leitlinie sagt dazu nur: Information am ersten Schultag durch Lehrkräfte.',
      varianten: ['lehrkraft', 'klassenleitung'],
      anker: { quelle: EH, text: 'Information erster Schultag durch Lehrkräfte' },
    },
    {
      id: 'formular-ausgeben',
      text: 'Das Formular ausgeben',
      varianten: ['sekretariat'],
      anker: { quelle: EH, text: 'Ausgabe Formular durch Sekretariat' },
    },
    {
      id: 'formular-entgegennehmen',
      text: 'Das ausgefüllte Formular im Sekretariat entgegennehmen',
      varianten: ['sekretariat'],
      anker: { quelle: EH, text: 'Abgabe im Sekretariat' },
    },
    {
      id: 'klassenleitung-informieren',
      text: 'Die Klassenleitung informieren',
      zusatz: 'Wer die Klassenleitung informiert, sagt die Leitlinie nicht ausdrücklich. Der Schritt folgt auf die Abgabe im Sekretariat.',
      varianten: ['sekretariat'],
      anker: { quelle: EH, text: 'Information an Klassenlehrkraft' },
    },
    {
      id: 'lehrerteam-informieren',
      text: 'Das Lehrerteam informieren',
      varianten: ['klassenleitung'],
      anker: { quelle: EH, text: 'Info an Lehrerteam durch Klassenlehrkraft' },
    },
    {
      id: 'ablage-schuelerbogen',
      text: 'Das Formular im Schülerbogen ablegen',
      zusatz: 'Wer ablegt, sagt die Leitlinie nicht. Der Schritt steht deshalb beim Sekretariat und bei der Klassenleitung.',
      varianten: ['sekretariat', 'klassenleitung'],
      anker: { quelle: EH, text: 'Ablage im Schülerbogen' },
    },
  ],
}
