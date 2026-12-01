import type { HilfeId } from '@/lib/hilfe-seiten'

/**
 * PROJ-140: Alle Hilfetexte an einer Stelle, ohne Oberflächen-Code, damit man sie
 * als Ganzes gegenlesen kann.
 *
 * `**Name**` kennzeichnet einen Knopf oder eine Überschrift. Der Name muss
 * wörtlich so in der Oberfläche stehen; er wird fett gezeigt.
 *
 * Regeln: duzen, einfaches Deutsch, Wörterliste (PROJ-130), keine Technik-Wörter.
 * „Wozu?“ 1–2 Sätze, 2–5 Aufgaben mit je höchstens 5 Schritten zu je höchstens
 * 20 Wörtern, 0–5 Begriffe.
 */
export interface HilfeAufgabe {
  titel: string
  schritte: readonly string[]
}

export interface HilfeBegriff {
  wort: string
  bedeutung: string
}

export interface HilfeText {
  /** Wofür die Hilfe gilt, steht unter der Überschrift „Hilfe“ */
  titel: string
  wozu: string
  aufgaben: readonly HilfeAufgabe[]
  begriffe?: readonly HilfeBegriff[]
}

export const HILFE_TEXTE: Record<HilfeId, HilfeText> = {
  start: {
    titel: 'Start',
    wozu: 'Hier siehst du, was auf dich wartet und welche Leistungsnachweise gerade laufen. Von hier startest du deine nächste Aufgabe.',
    aufgaben: [
      {
        titel: 'Einen Leistungsnachweis anlegen',
        schritte: [
          'Wähle **Neuer Leistungsnachweis**.',
          'Im Schritt **Was?** stellst du die Fragen zusammen.',
          'Im Schritt **Prüfen** siehst du dir jede Frage an.',
          'Im Schritt **Wann und für wen?** legst du Zeit und Klasse fest.',
        ],
      },
      {
        titel: 'Sehen, was zu tun ist',
        schritte: [
          'Schau unter **Zu erledigen**.',
          'Tippe auf eine Zeile. Du landest gleich an der richtigen Stelle.',
        ],
      },
      {
        titel: 'Einen laufenden Nachweis verfolgen',
        schritte: [
          'Schau unter **Läuft gerade**.',
          'Dort siehst du, wie viele noch schreiben und wie viele abgegeben haben.',
          'Tippe auf den Nachweis, um ihn zu öffnen.',
        ],
      },
      {
        titel: 'Eine andere Seite finden',
        schritte: [
          'Öffne oben die Suche (Lupe).',
          'Tippe ein, was du suchst, zum Beispiel „Schulrecht“.',
          'Wähle einen Treffer aus.',
        ],
      },
    ],
  },
  'nachweis-detail': {
    titel: 'Leistungsnachweis',
    wozu: 'Hier führst du einen Nachweis vom Entwurf bis zur Note. Die Leiste oben zeigt dir, wo er gerade steht.',
    aufgaben: [
      {
        titel: 'Vorher selbst ausprobieren (Testlauf)',
        schritte: [
          'Öffne das Menü **⋯** und wähle **Als Azubi ausprobieren**.',
          'Beantworte die Fragen wie ein Azubi.',
          'Der Testlauf zählt nirgends mit. Azubis sehen davon nichts.',
          'Du findest ihn unter **Meine Testläufe**. Nach 30 Tagen wird er gelöscht.',
          'Das geht nicht mehr, wenn der Nachweis geschlossen ist.',
        ],
      },
      {
        titel: 'Öffnen und den Code weitergeben',
        schritte: [
          'Wähle **Öffnen**.',
          'Gib der Klasse den **Beitrittscode** oder zeig den QR-Code.',
          'Mit **Link kopieren** kannst du stattdessen den Link verschicken.',
          'Wähle **Schließen**, wenn niemand mehr beitreten soll.',
        ],
      },
      {
        titel: 'Den Beitritt verlängern',
        schritte: [
          'Wähle **Beitritt verlängern**.',
          'Wähle **+30 Min.**, **+1 Std.**, **Heute 23:59** oder **Eigene Zeit**.',
          'Bestätige mit **Verlängern**.',
          'Verkürzen geht nicht. Nach dem Schließen geht auch Verlängern nicht mehr.',
        ],
      },
      {
        titel: 'Ergebnisse freigeben',
        schritte: [
          'Prüfe nach dem Schließen **Notenspiegel** und **Fragenanalyse**.',
          'Ist eine Frage fehlerhaft, wähle **Aus der Wertung nehmen**.',
          'Wähle **Ergebnisse freigeben** und dann **Jetzt freigeben**.',
          'Danach sehen alle ihre Note. Das lässt sich nicht zurücknehmen.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Entwurf', bedeutung: 'Azubis können noch nicht beitreten. Du kannst die Fragen noch ändern.' },
      { wort: 'Offen', bedeutung: 'Azubis können mit dem Code beitreten.' },
      { wort: 'Geschlossen', bedeutung: 'Niemand kann mehr beitreten. Azubis sehen noch keine Note.' },
      { wort: 'Freigegeben', bedeutung: 'Azubis sehen ihre Note und die Auflösung.' },
      {
        wort: 'Trennschärfe',
        bedeutung:
          'Zeigt, wie gut eine Frage starke und schwache Azubis unterscheidet. Nahe 0 oder negativ: Frage prüfen. Es gibt sie ab 8 gewerteten Abgaben.',
      },
    ],
  },
}
