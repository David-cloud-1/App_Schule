import type { HilfeId } from '@/lib/hilfe-seiten'

/**
 * PROJ-140: Alle Hilfetexte an einer Stelle, ohne Oberflächen-Code, damit man sie
 * als Ganzes gegenlesen kann (`npm run hilfe:leseseite`).
 *
 * `**Name**` kennzeichnet einen Knopf, ein Feld oder eine Überschrift. Der Name muss
 * wörtlich so in der Oberfläche stehen (der Test prüft es); er wird fett gezeigt.
 *
 * Regeln: duzen, einfaches Deutsch, Wörterliste (PROJ-130), keine Technik-Wörter.
 * „Wozu?“ 1–2 Sätze, 2–5 Aufgaben mit je höchstens 5 Schritten zu je höchstens
 * 20 Wörtern, 0–5 Begriffe. Geprüft in `hilfe-texte.test.ts`.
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
    wozu: 'Hier siehst du, was auf dich wartet und woran du zuletzt gearbeitet hast. Von hier startest du deine nächste Aufgabe.',
    aufgaben: [
      {
        titel: 'Einen Leistungsnachweis anlegen',
        schritte: [
          'Wähle **Neuer Leistungsnachweis**.',
          'Im Schritt **Was?** gibst du Fach und Themen an.',
          'Im Schritt **Prüfen** siehst du dir jede Frage an.',
          'Im Schritt **Wann und für wen?** legst du Zeit und Klasse fest.',
        ],
      },
      {
        titel: 'Sehen, was gerade ansteht',
        schritte: [
          'Unter **Zu erledigen** steht, was auf dich wartet.',
          'Wähle eine Zeile. Du landest gleich an der richtigen Stelle.',
          'Unter **Läuft gerade** siehst du, wie viele noch schreiben und wie viele abgegeben haben.',
        ],
      },
      {
        titel: 'Dort weitermachen, wo du aufgehört hast',
        schritte: [
          'Unter **Weitermachen** stehen deine letzten angefangenen Sachen.',
          'Wähle eine Zeile, um sie fertig zu machen.',
          'Hast du nichts Angefangenes, fehlt dieser Abschnitt.',
        ],
      },
      {
        titel: 'Die ersten Schritte gehen',
        schritte: [
          'Unter **Erste Schritte** siehst du, was du schon ausprobiert hast.',
          'Die Häkchen setzen sich von selbst.',
          'Mit **Ausblenden** verschwindet die Karte auf allen deinen Geräten.',
          'Zurück holst du sie unten in dieser Hilfe mit **Erste Schritte wieder einblenden**.',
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

  nachweise: {
    titel: 'Leistungsnachweise',
    wozu: 'Hier stehen alle benoteten Tests, die du sehen darfst. Du legst neue an und öffnest vorhandene.',
    aufgaben: [
      {
        titel: 'Einen neuen Nachweis anlegen',
        schritte: [
          'Wähle **Nachweis anlegen**.',
          'Geh die drei Schritte durch und speichere den Entwurf.',
          'Azubis sehen erst etwas, wenn du den Nachweis öffnest.',
        ],
      },
      {
        titel: 'Einen Nachweis wiederfinden',
        schritte: [
          'Tippe den Titel oder den Code in das Suchfeld.',
          'Fehlt er, prüfe die Marken bei **Filter aktiv:**. Das laufende Schuljahr ist voreingestellt.',
          'Wähle unter **Filter** beim **Schuljahr** den Wert **Alle Schuljahre**.',
        ],
      },
      {
        titel: 'Einen Nachweis noch einmal verwenden',
        schritte: [
          'Öffne in der Zeile das Menü ⋯ und wähle **Duplizieren**.',
          'Es entsteht ein neuer Entwurf mit denselben Fragen und einem neuen Code.',
          'Passe im Entwurf das Zeitfenster an. Das Original bleibt unverändert.',
        ],
      },
      {
        titel: 'Einen eigenen Notenschlüssel hinterlegen',
        schritte: ['Wähle **Notenschlüssel**.', 'Lege dort eine Vorlage an. Du kannst sie bei jedem Nachweis wählen.'],
      },
    ],
    begriffe: [
      { wort: 'Leistungsnachweis', bedeutung: 'Ein Test mit Note. Azubis treten mit einem Code bei.' },
      { wort: 'Übungsprüfung', bedeutung: 'Zum freien Üben, ohne Note. Sie hat eine eigene Seite im Menü.' },
      { wort: 'Entwurf', bedeutung: 'Nur Lehrkräfte sehen ihn. Azubis können noch nicht beitreten.' },
      {
        wort: 'Ergebnisse nicht freigegeben',
        bedeutung: 'Der Nachweis ist geschlossen, aber die Azubis sehen ihre Note noch nicht.',
      },
    ],
  },

  'nachweis-anlegen': {
    titel: 'Nachweis anlegen',
    wozu: 'In drei Schritten entsteht ein Entwurf. Azubis sehen davon nichts, bis du ihn öffnest.',
    aufgaben: [
      {
        titel: 'Fragen vorschlagen lassen',
        schritte: [
          'Gib im Schritt **Was?** Fach, Themen, Stufe und Anzahl an.',
          'Wähle **Vorschlag erstellen**.',
          'Im Schritt **Prüfen** siehst du jede Frage. Passt der Vorschlag nicht, wähle **Neu würfeln**.',
        ],
      },
      {
        titel: 'Fragen selbst aussuchen',
        schritte: [
          'Wähle im Schritt **Was?** den Knopf **Selbst erstellen**.',
          'Suche nach einem Wort und wähle **Hinzufügen**.',
          'Ein Nachweis braucht mindestens 5 Fragen.',
        ],
      },
      {
        titel: 'Einzelne Fragen ändern',
        schritte: [
          'Geh zum Schritt **Prüfen**.',
          'Mit den Symbolen an der Frage kannst du sie tauschen, fixieren oder entfernen.',
          'Fixierte Fragen bleiben beim **Neu würfeln** erhalten.',
          'Mit **Frage suchen** fügst du weitere hinzu.',
        ],
      },
      {
        titel: 'Zeit und Klasse festlegen',
        schritte: [
          'Geh zum Schritt **Wann und für wen?**.',
          'Wähle die **Klasse** und gib **Beitritt bis** und **Dauer (Minuten)** an.',
          'Wähle einen **Notenschlüssel**.',
          'Schließe mit **Entwurf speichern** ab.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Beitritt bis', bedeutung: 'Danach kann niemand mehr beitreten. Wer schon schreibt, darf fertig werden.' },
      { wort: 'Dauer', bedeutung: 'Zeit zum Bearbeiten, ab dem Moment, in dem jemand startet.' },
      { wort: 'Ausgeschlossene Fragen', bedeutung: 'Fragen, die nach einer früheren Auswertung nicht mehr in Nachweise sollen.' },
    ],
  },

  'nachweis-detail': {
    titel: 'Leistungsnachweis',
    wozu: 'Hier führst du einen Nachweis vom Entwurf bis zur Note. Die Leiste oben zeigt dir, wo er gerade steht.',
    aufgaben: [
      {
        titel: 'Vorher selbst ausprobieren (Testlauf)',
        schritte: [
          'Öffne das Menü ⋯ und wähle **Als Azubi ausprobieren**.',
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
      {
        titel: 'Drucken und Notenliste holen',
        schritte: [
          'Wähle **Drucken & Export**. Der Knopf erscheint, sobald der Nachweis geöffnet wurde.',
          'Wähle **Klassenauswertung drucken** oder **Alle Einzelauswertungen drucken**.',
          'Mit **Notenliste exportieren** bekommst du die Noten als Datei.',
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

  notenschluessel: {
    titel: 'Notenschlüssel',
    wozu: 'Hier speicherst du eigene Notenschlüssel als Vorlage. Beim Anlegen eines Nachweises wählst du sie dann nur noch aus.',
    aufgaben: [
      {
        titel: 'Eine Vorlage anlegen',
        schritte: [
          'Wähle **Vorlage anlegen**.',
          'Gib einen Namen ein und ab wie viel Prozent welche Note gilt.',
          'Note 6 beginnt immer bei 0 %.',
          'Wähle **Vorlage speichern**.',
        ],
      },
      {
        titel: 'Eine Vorlage teilen',
        schritte: [
          'Öffne bei der Vorlage das Menü ⋯ und wähle **Mit Kollegium teilen**.',
          'Alle Lehrkräfte sehen sie mit deinem Namen. Ändern und löschen kannst nur du.',
          'Mit **Nicht mehr teilen** machst du sie wieder privat.',
        ],
      },
      {
        titel: 'Eine Vorlage aus dem Kollegium anpassen',
        schritte: [
          'Such die Vorlage unter **Vom Kollegium geteilt**.',
          'Wähle **Als eigene Kopie speichern**.',
          'Die Kopie steht unter **Meine Vorlagen**. Dort kannst du sie ändern.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Standard', bedeutung: 'Der IHK-Schlüssel. Er ist fest und lässt sich nicht ändern.' },
      { wort: 'Vorlage ändern', bedeutung: 'Gilt nur für neue Nachweise. Schon angelegte behalten ihren Schlüssel.' },
    ],
  },

  uebungspruefungen: {
    titel: 'Übungsprüfungen',
    wozu: 'Hier stellst du Prüfungen zusammen, mit denen Azubis frei und ohne Note üben. Azubis sehen nur, was du freigibst.',
    aufgaben: [
      {
        titel: 'Eine Übungsprüfung anlegen',
        schritte: [
          'Wähle **Neue Übungsprüfung**.',
          'Gib den Namen an und wähle unter **Prüfung / Fach**, wofür sie ist.',
          'Such passende Fragen und wähle sie aus.',
          'Wähle **Übungsprüfung erstellen**.',
        ],
      },
      {
        titel: 'Für Azubis freigeben oder zurückziehen',
        schritte: [
          'Wähle **Für Azubis freigeben**. Ab dann können Azubis damit üben.',
          'Mit **Zurückziehen** verschwindet sie bei den Azubis wieder.',
        ],
      },
      {
        titel: 'Einen benoteten Test daraus machen',
        schritte: [
          'Wähle **Als Leistungsnachweis verwenden**.',
          'Prüfe die Fragen und lege Zeit und Klasse fest.',
          'Die Übungsprüfung bleibt unverändert.',
        ],
      },
      {
        titel: 'Eine gelöschte Übungsprüfung zurückholen',
        schritte: ['Wähle oben **Papierkorb**.', 'Wähle bei der Übungsprüfung **Wiederherstellen**.'],
      },
    ],
  },

  lerninhalte: {
    titel: 'Lerninhalte',
    wozu: 'Hier stehen alle Fächer, Themen und Fragen, mit denen die Azubis in der App lernen. Alle Lehrkräfte dürfen sie verbessern.',
    aufgaben: [
      {
        titel: 'Fragen finden und verbessern',
        schritte: [
          'Wähle links ein Fach oder ein Thema. Am Handy steht die Auswahl über der Liste.',
          'Oder such bei **Alle Fächer** nach einem Wort.',
          'Wähle die Frage, um ihre Antworten zu sehen.',
          'Mit dem Stift änderst du sie.',
        ],
      },
      {
        titel: 'Neue Fragen hinzufügen',
        schritte: [
          'Wähle **Fragen hinzufügen**.',
          'Wähle **Selbst schreiben**, **Aus Material erstellen** oder **Aus einer Tabelle übernehmen**.',
          'Prüfe die Vorschau, bevor du übernimmst.',
        ],
      },
      {
        titel: 'Eine Frage ausblenden oder löschen',
        schritte: [
          'Ausblenden: Schalte **Für Azubis sichtbar** aus. Die Frage bleibt in der Liste.',
          'Löschen: Öffne das Menü ⋯ und wähle **Löschen**. Die Frage kommt in den **Papierkorb**.',
          'Dort holst du sie mit **Wiederherstellen** zurück.',
          'Für mehrere Fragen setzt du Häkchen und nutzt die Leiste.',
        ],
      },
      {
        titel: 'Gemeldete Fragen prüfen',
        schritte: [
          'Öffne den Reiter **Gemeldet** und wähle **Prüfen**.',
          'Ist die Frage falsch, korrigiere sie und wähle **Speichern & abschließen**.',
          'Ist sie richtig, wähle **Frage ist korrekt**.',
          'Die Azubis, die gemeldet haben, bekommen eine Rückmeldung.',
        ],
      },
      {
        titel: 'Sehen, was allen schwerfällt',
        schritte: [
          'Öffne den Reiter **Schwierig**.',
          'Du siehst die Fragen, die am häufigsten falsch beantwortet werden.',
          'Markiere Fragen und wähle **In neuen Nachweis**, um daraus einen Test zu machen.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Ausblenden', bedeutung: 'Azubis sehen es nicht mehr. Du kannst es jederzeit wieder einblenden.' },
      { wort: 'Löschen', bedeutung: 'Es kommt in den Papierkorb und lässt sich dort wiederherstellen.' },
      { wort: 'Verlauf', bedeutung: 'Zeigt, wer wann etwas geändert hat. Frühere Fassungen lassen sich wiederherstellen.' },
      { wort: 'Stufe', bedeutung: 'Jahrgangsstufe 10, 11 oder 12.' },
    ],
  },

  werkzeuge: {
    titel: 'Werkzeugkiste: Werkzeuge',
    wozu: 'Hier machst du aus deinem Skript fertiges Unterrichtsmaterial. Das ist kostenlos und läuft über eine KI deiner Wahl.',
    aufgaben: [
      {
        titel: 'Aus einem Skript Material machen',
        schritte: [
          'Wähle ein Werkzeug, zum Beispiel **Arbeitsblatt**.',
          'Lade dein Skript hoch (Word, PDF oder PowerPoint) und wähle die Einstellungen.',
          'Wähle **Auftrag kopieren** und füge ihn in deine KI ein.',
          'Kopiere die ganze Antwort und füge sie in der App ein.',
          'Lade das fertige Material mit **Herunterladen**.',
        ],
      },
      {
        titel: 'Eine Seite ganz selbst bauen',
        schritte: [
          'Wähle unten **Eigene Seite bauen**.',
          'Gib einen Titel ein und wähle **Anlegen**.',
          'Bau die Seite Block für Block auf. Das geht ohne Skript und ohne KI.',
        ],
      },
      {
        titel: 'Belege für eine Lernsituation erstellen',
        schritte: [
          'Wähle **Belege-Werkstatt** und beschreibe den Fall in ein, zwei Sätzen.',
          'Hake an, welche Belege entstehen sollen. Passende sind schon gewählt.',
          'Schalte **Fehler zum Finden einbauen** ein, wenn die Azubis Fehler suchen sollen.',
          'Kopiere den Auftrag mit **Auftrag kopieren**, füge die Antwort der KI ein und prüfe im Baukasten.',
          'Drucke für die Azubis aus der Seite selbst, die Lösungen über **Lösungen drucken**.',
        ],
      },
      {
        titel: 'Schülerdaten schützen',
        schritte: [
          'Lade nur Unterrichtsmaterial hoch.',
          'Namen, Noten und andere Angaben über Azubis gehören nicht ins Skript.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Auftrag für die KI', bedeutung: 'Der fertige Text, den du in deine KI kopierst.' },
      { wort: 'Antwort der KI', bedeutung: 'Was die KI daraus macht. Die App prüft sie und baut das Material.' },
      {
        wort: 'Interaktive Seite',
        bedeutung: 'Eine Lernseite mit Aufgaben, die Azubis am Handy oder Rechner bearbeiten.',
      },
      { wort: 'Baukasten', bedeutung: 'Damit änderst du eine Interaktive Seite oder baust eine eigene.' },
    ],
  },

  materialien: {
    titel: 'Werkzeugkiste: Meine Materialien',
    wozu: 'Hier liegt alles, was du mit der Werkzeugkiste gemacht hast. Nur du siehst es, bis du es weitergibst.',
    aufgaben: [
      {
        titel: 'Eine Interaktive Seite ändern',
        schritte: [
          'Wähle **Bearbeiten**. Die Seite öffnet sich im Baukasten.',
          'Inhalte aus anderen Materialien: Wähle **Element** und dann **Aus Material übernehmen**.',
          'Wähle dort am Ende **Änderungen übernehmen**.',
          'Vorher sehen Azubis und Kollegium noch die alte Fassung.',
        ],
      },
      {
        titel: 'Teilen: Kollegium, Azubis, Lösungen',
        schritte: [
          'Öffne das Menü ⋯ und wähle **Teilen …**. Alles gilt sofort.',
          'Unter **Fürs Kollegium (Regal)** wählst du, wer das Material sieht. Dein Skript bleibt privat.',
          'Schalte **Für Azubis (Link)** an. Der Link liegt dann in der Zwischenablage, ohne Konto nutzbar.',
          'Schalte **Lösungen (Link)** an, um Lösungen an Lehrkräfte zu geben.',
          'Aus Versehen abgeschaltet? Wähle im Hinweis unten **Rückgängig**. Derselbe Link geht wieder.',
        ],
      },
      {
        titel: 'Lösungen ansehen',
        schritte: [
          'Wähle bei einer Interaktiven Seite im Menü ⋯ **Lösungen ansehen**.',
          'Das Lösungsblatt kannst du drucken.',
        ],
      },
      {
        titel: 'Dasselbe Skript noch einmal nutzen',
        schritte: [
          'Öffne das Menü ⋯ und wähle **Gleiches Skript, anderes Werkzeug**.',
          'Du musst das Skript nicht noch einmal hochladen.',
        ],
      },
    ],
    begriffe: [
      {
        wort: 'Änderungen noch nicht übernommen',
        bedeutung: 'Im Baukasten liegt eine neuere Fassung, die nur du siehst.',
      },
      {
        wort: 'Geteilt',
        bedeutung: 'Die Spalte zeigt, wer das Material sieht: Kollegium, Azubi-Link, Lösungen-Link.',
      },
      { wort: 'Entwurf', bedeutung: 'Ein angefangenes Material. Mit „Fortsetzen“ machst du weiter.' },
    ],
  },

  regal: {
    titel: 'Werkzeugkiste: Regal des Kollegiums',
    wozu: 'Hier findest du Material, das Kolleginnen und Kollegen geteilt haben. Du kannst es nutzen oder für dich anpassen.',
    aufgaben: [
      {
        titel: 'Passendes Material finden',
        schritte: [
          'Such nach Titel oder Notiz.',
          'Wähle **Kollegium**, um nur Material der anderen zu sehen. **Von mir** zeigt, was du geteilt hast.',
          'Unter **Filter** grenzt du auf Fach oder Werkzeug ein.',
          'Zum Sortieren wählst du eine Spaltenüberschrift, zum Beispiel Fach.',
        ],
      },
      {
        titel: 'Material nutzen',
        schritte: [
          'Mit **Ansehen** schaust du es dir an, ohne es zu laden.',
          'Weitere Aktionen findest du im Menü ⋯ der Zeile.',
          'Wähle **Herunterladen**, wenn du es unverändert nutzen willst.',
          'Mit **Lösungen ansehen** siehst du die Lösungen einer Interaktiven Seite.',
        ],
      },
      {
        titel: 'Material für dich anpassen',
        schritte: [
          'Öffne das Menü ⋯ und wähle **Kopie bearbeiten**.',
          'Die Kopie gehört dir und liegt unter **Meine Materialien**.',
          'Das Original der anderen Person bleibt, wie es ist.',
        ],
      },
      {
        titel: 'Per Link teilen: mit Azubis oder die Lösungen mit Kolleginnen und Kollegen',
        schritte: [
          'Öffne bei einer Interaktiven Seite das Menü ⋯.',
          'Wähle **Für Azubis (Link) …** oder für die Lösungen **Lösungen (Link) …**.',
          'Wähle **Link erzeugen**. Der Link liegt dann in der Zwischenablage.',
          'Der Link zu den Lösungen zeigt alle Lösungen ohne Anmeldung. Gib ihn nur an Lehrkräfte weiter.',
          'Nimmt die andere Person das Material aus dem Regal, ist der Link aus. **Link abschalten** beendet ihn sofort.',
        ],
      },
      {
        titel: 'Eigenes Material ins Regal stellen',
        schritte: [
          'Öffne den Reiter **Meine Materialien**.',
          'Öffne dort das Menü ⋯ und wähle **Teilen …**.',
        ],
      },
    ],
  },

  abwesenheiten: {
    titel: 'Abwesenheiten',
    wozu: 'Hier siehst du, wer wann fehlt. Trag deine eigene Abwesenheit ein, damit eine Vertretung geplant werden kann.',
    aufgaben: [
      {
        titel: 'Eine Abwesenheit eintragen',
        schritte: [
          'Wähle **Abwesenheit eintragen**.',
          'Wähle Person und Art und gib den Zeitraum an. Einen Grund musst du nicht nennen.',
          'Fehlen mehrere gemeinsam, wähle alle Personen aus.',
          'Wähle **Eintragen**.',
        ],
      },
      {
        titel: 'Einen Eintrag ändern oder löschen',
        schritte: [
          'Wähle den Eintrag aus.',
          'Wähle **Bearbeiten** oder **Löschen**.',
          'Das geht bei Einträgen für dich oder von dir.',
        ],
      },
      {
        titel: 'Sehen, wo eine Vertretung fehlt',
        schritte: ['Wähle bei **Vertretung** den Wert **Vertretung fehlt**.', 'Es bleiben nur die passenden Einträge stehen.'],
      },
    ],
    begriffe: [
      { wort: 'Vertretung fehlt', bedeutung: 'Es ist noch keine Vertretung geplant.' },
      { wort: 'In Untis erfasst', bedeutung: 'Die Vertretungsplanung hat die Vertretung eingetragen.' },
      {
        wort: 'Abteilung',
        bedeutung: 'Abteilung der Schule (zum Beispiel Spedition, Touristik, KEP). Nicht dasselbe wie der Bereich in der App.',
      },
    ],
  },

  nachschlagen: {
    titel: 'Nachschlagen',
    wozu: 'Hier beginnst du, wenn du etwas zum Schulalltag wissen willst.',
    aufgaben: [
      {
        titel: 'Eine rechtliche Frage klären',
        schritte: ['Wähle **Schulrecht**.', 'Stell deine Frage in eigenen Worten.'],
      },
      {
        titel: 'Einen Vorgang Schritt für Schritt erledigen',
        schritte: ['Wähle **Leitlinien**.', 'Such den Vorgang aus, zum Beispiel eine Dienstreise.'],
      },
    ],
  },

  schulrecht: {
    titel: 'Schulrecht',
    wozu: 'Hier findest du die passenden Stellen aus Gesetzen und Leitlinien zu deiner Frage. Die Suche arbeitet ohne KI und zeigt den Wortlaut.',
    aufgaben: [
      {
        titel: 'Eine Frage stellen',
        schritte: [
          'Schreib deine Frage in das Feld **Was willst du wissen?**. Ganze Sätze sind erlaubt.',
          'Wähle **Nachschlagen**.',
          'Lies die Stellen im Wortlaut. Die Kurzfassung ersetzt ihn nicht.',
          'Mit **Quellen eingrenzen** suchst du nur in bestimmten Vorschriften.',
        ],
      },
      {
        titel: 'Eine Stelle weitergeben',
        schritte: ['Wähle **Text kopieren** für den Wortlaut.', 'Wähle **Quelle kopieren** für die genaue Angabe der Fundstelle.'],
      },
      {
        titel: 'Deine KI antworten lassen',
        schritte: [
          'Stell zuerst deine Frage.',
          'Wähle unter den Treffern **Auftrag für die KI kopieren**.',
          'Füge ihn in deine KI ein. Sie soll nur aus diesen Stellen zitieren.',
          'Schreib keine Namen von Azubis in die Frage.',
        ],
      },
      {
        titel: 'Einen Fall als Aktennotiz festhalten',
        schritte: [
          'Stell zuerst deine Frage und wähle **Aktennotiz erstellen**.',
          'Beschreib den Fall. Danach schlägt die App vor, welche Namen ersetzt werden.',
          'Prüfe die Vorschläge selbst. Die App erkennt nicht alles.',
          'Am Ende lädst du eine Word-Datei. Der Fall wird nach spätestens 24 Stunden gelöscht.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Fundstelle', bedeutung: 'Die genaue Stelle in einem Gesetz, einer Verordnung oder einer Leitlinie.' },
      { wort: 'Handlungsleitlinien (HLL)', bedeutung: 'Die Regeln unserer Schule.' },
      { wort: 'passt sicher', bedeutung: 'Mehrere Suchwege führen zu dieser Stelle. Lies trotzdem den Wortlaut.' },
      { wort: 'Vorschlag', bedeutung: 'Nur ein Suchweg führt zu dieser Stelle. Prüfe sie besonders genau.' },
    ],
  },

  leitlinien: {
    titel: 'Leitlinien',
    wozu: 'Hier findest du alle Handlungsleitlinien der Schule. Zu manchen gibt es eine Checkliste mit Haken, die nur du siehst.',
    aufgaben: [
      {
        titel: 'Eine Leitlinie finden',
        schritte: [
          'Tippe oben ein Wort ins Suchfeld, zum Beispiel krank oder Ausflug.',
          'Oder wähle unter „Ich möchte …“ den passenden Anlass.',
          'Öffne die Leitlinie in der Liste.',
        ],
      },
      {
        titel: 'Eine Leitlinie merken oder herunterladen',
        schritte: [
          'Öffne die Leitlinie.',
          'Wähle **Anheften**. Sie steht dann oben auf der Übersicht.',
          'Zum Aufheben wähle noch einmal **Angeheftet**.',
          'Zum Herunterladen wähle **Original als PDF**. Verbindlich ist immer das PDF der Schulleitung.',
        ],
      },
      {
        titel: 'Prüfen, ob du etwas weitergeben darfst',
        schritte: [
          'Öffne die Leitlinie „Weitergabe von Informationen“.',
          'Wähle, an wen, was und auf welchem Weg.',
          'Lies die Antwort. Wähle **Stelle im Originaltext zeigen**, um sie nachzulesen.',
        ],
      },
      {
        titel: 'Eine Checkliste abarbeiten',
        schritte: [
          'Wähle auf der Leitlinie **Checkliste öffnen**. Gibt es mehrere, steht der Name der Checkliste dahinter.',
          'Steht dort **Welcher Fall trifft zu?**, wähle zuerst deinen Fall.',
          'Hake ab, was erledigt ist. Das wird sofort gespeichert.',
          'Zum Nachlesen wähle beim Schritt **Im Original ansehen**.',
        ],
      },
      {
        titel: 'Noch einmal von vorn beginnen',
        schritte: [
          'Wähle in der Checkliste **Neu starten** und bestätige.',
          'Alle Haken werden zurückgesetzt.',
          'Der bisherige Stand bleibt unter „Frühere Durchläufe“ erhalten.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Leitlinie', bedeutung: 'Eine Regel der Schule für einen Vorgang, zum Beispiel für die Krankmeldung.' },
      { wort: 'Checkliste', bedeutung: 'Die Schritte einer Leitlinie zum Abhaken.' },
      { wort: 'Notfall-Symbol', bedeutung: 'Das rote Symbol oben öffnet die Erste Hilfe im Unterricht, von jeder Seite aus.' },
    ],
  },

  lehrerzimmer: {
    titel: 'Lehrerzimmer',
    wozu: 'Hier tauschst du dich mit dem Kollegium aus. Azubis sehen nichts davon.',
    aufgaben: [
      {
        titel: 'Einen Beitrag schreiben',
        schritte: [
          'Wähle **Neuer Beitrag**.',
          'Wähle als Kategorie **Tipp**, **Frage** oder **Idee**.',
          'Gib Titel und Text ein und wähle **Veröffentlichen**.',
          'Schreib keine Namen von Azubis.',
        ],
      },
      {
        titel: 'Antworten und danken',
        schritte: [
          'Öffne einen Beitrag und schreib unter **Deine Antwort**.',
          'Mit **Hilfreich** zeigst du, dass dir etwas genützt hat.',
        ],
      },
      {
        titel: 'Eine Lösung markieren',
        schritte: [
          'Öffne deine Frage.',
          'Wähle bei der passenden Antwort **Als Lösung markieren**.',
          'So sehen alle, dass die Frage geklärt ist.',
        ],
      },
      {
        titel: 'Einen Beitrag ändern, löschen oder melden',
        schritte: [
          'Eigene Beiträge: Öffne das Menü ⋯ und wähle **Bearbeiten** oder **Löschen**.',
          'Gelöschtes holst du 30 Tage lang aus dem **Papierkorb** zurück.',
          'Stimmt etwas bei anderen nicht, wähle **Melden**. Die Person erfährt nicht, wer gemeldet hat.',
        ],
      },
    ],
  },

  nutzer: {
    titel: 'Nutzer',
    wozu: 'Hier findest du die Konten der Azubis deines Bereichs. Du hilfst bei vergessenen Passwörtern und falsch zugeordneten Konten.',
    aufgaben: [
      {
        titel: 'Ein Passwort neu vergeben',
        schritte: [
          'Öffne in der Zeile das Menü ⋯ und wähle **Passwort neu vergeben**.',
          'Übernimm den Vorschlag oder tippe selbst eins ein. Wähle **Passwort setzen**.',
          'Gib das Passwort gleich weiter. Es wird später nicht mehr angezeigt.',
          'Beim nächsten Anmelden legt die Person ein eigenes fest.',
        ],
      },
      {
        titel: 'Ein Konto in den richtigen Bereich verschieben',
        schritte: [
          'Öffne das Menü ⋯ und wähle **In anderen Bereich verschieben**.',
          'Wähle den Bereich und dann **Verschieben**. Das gilt sofort.',
        ],
      },
      {
        titel: 'Ein Konto sperren',
        schritte: [
          'Öffne das Menü ⋯ und wähle **Sperren**.',
          'Die Person kann sich nicht mehr anmelden. Ihr Fortschritt bleibt erhalten.',
          'Mit **Entsperren** hebst du das wieder auf.',
        ],
      },
      {
        titel: 'Azubis finden, die lange nicht gelernt haben',
        schritte: ['Öffne den Filter **Aktivität**. Am Handy steht er unter **Filter**.', 'Wähle zum Beispiel **Seit 30 Tagen inaktiv**.'],
      },
    ],
    begriffe: [
      { wort: 'Super-Admin', bedeutung: 'Nur diese Rolle legt Konten an, löscht sie und vergibt Rollen.' },
      { wort: 'Zuletzt gelernt', bedeutung: 'Tag der letzten Lernrunde in der App.' },
    ],
  },

  bereich: {
    titel: 'Einstellungen des Bereichs',
    wozu: 'Hier stellst du Namen und Texte ein, die für den ganzen Bereich gelten. Änderungen sehen alle Azubis des Bereichs.',
    aufgaben: [
      {
        titel: 'Namen in der App ändern',
        schritte: [
          'Ändere **Name der Münzen** oder **Name des Hofs**.',
          'Wähle **Speichern**.',
          'Die Azubis sehen den neuen Namen beim nächsten Laden der Seite.',
        ],
      },
      {
        titel: 'Der KI Hinweise für Fragen mitgeben',
        schritte: [
          'Schreib sie in das Feld **Zusatzhinweise für die KI beim Erstellen von Fragen**.',
          'Sie stehen dann am Ende jedes Auftrags für die KI.',
          'Wähle **Speichern**.',
        ],
      },
    ],
  },

  shop: {
    titel: 'Shop-Gegenstände',
    wozu: 'Hier pflegst du, was Azubis im Shop der Lern-App für ihre Münzen kaufen können.',
    aufgaben: [
      {
        titel: 'Einen Gegenstand anlegen',
        schritte: [
          'Wähle **Neuer Gegenstand**.',
          'Gib Name, Beschreibung und Kategorie an.',
          'Wähle eine Illustration und den Preis.',
          'Wähle **Erstellen**.',
        ],
      },
      {
        titel: 'Einen Gegenstand aus dem Shop nehmen',
        schritte: [
          'Schalte ihn in der Spalte **Status** aus.',
          'Wer ihn schon gekauft hat, behält ihn.',
        ],
      },
      {
        titel: 'Den Preis ändern',
        schritte: ['Wähle in der Zeile den Stift.', 'Ändere den Preis und wähle **Speichern**.', 'Das gilt nur für künftige Käufe.'],
      },
    ],
    begriffe: [
      {
        wort: 'Seltenheit',
        bedeutung: 'Nur Optik (Rahmen und Glanz). „Automatisch“ richtet sich nach dem Preis.',
      },
    ],
  },

  protokoll: {
    titel: 'Änderungsprotokoll',
    wozu: 'Hier siehst du, wer wann was geändert hat. So lässt sich jede Änderung nachvollziehen.',
    aufgaben: [
      {
        titel: 'Eine Änderung suchen',
        schritte: [
          'Stell unter **Filter** Zeitraum und Aktion ein.',
          'Die Spalte **Änderung (alt → neu)** zeigt, was vorher und nachher dastand.',
        ],
      },
      {
        titel: 'Alles von einer Person sehen',
        schritte: [
          'Wähle in der Liste den Namen der Person.',
          'Die Marke darüber hebst du mit × wieder auf.',
        ],
      },
      {
        titel: 'Etwas rückgängig machen',
        schritte: [
          'Eine einzelne Frage: Öffne sie in den Lerninhalten und wähle dort **Verlauf**.',
          'Viele Änderungen auf einmal nimmt nur der Super-Admin zurück.',
        ],
      },
    ],
  },

  konto: {
    titel: 'Mein Konto',
    wozu: 'Hier änderst du deine eigenen Angaben und siehst, was bei deinen Nachweisen auf dich wartet.',
    aufgaben: [
      {
        titel: 'Passwort oder E-Mail-Adresse ändern',
        schritte: [
          'Wähle **E-Mail oder Passwort ändern**.',
          'Gib die neuen Angaben und dein aktuelles Passwort ein.',
          'Bestätige mit **Adresse ändern** oder **Passwort ändern**.',
        ],
      },
      {
        titel: 'Name oder Kürzel ändern',
        schritte: [
          'Such den Abschnitt **Über mich**.',
          'Wähle **Name ändern** oder **Kürzel ändern**. Hast du noch keins, wähle **Kürzel festlegen**.',
          'Bestätige mit **Speichern** oder **Kürzel speichern**.',
        ],
      },
      {
        titel: 'Hell oder dunkel einstellen',
        schritte: ['Such den Abschnitt **Darstellung & Rangliste**.', 'Wähle **Hell**, **Dunkel** oder **Wie System**.'],
      },
      {
        titel: 'In der Rangliste nicht erscheinen',
        schritte: [
          'Such den Abschnitt **Darstellung & Rangliste**.',
          'Schalte **In der Rangliste anzeigen** aus. Dann siehst nur du deinen Platz.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Kürzel', bedeutung: 'Deine Abkürzung im Kollegium, zum Beispiel MU.' },
      { wort: 'Mein Beitrag', bedeutung: 'Zählt, wie viele Fragen du angelegt oder geändert hast.' },
    ],
  },

  faecher: {
    titel: 'Meine Fächer',
    wozu: 'Hier trägst du ein, was du unterrichtest. Die Fächer stehen dann auf deiner Startseite.',
    aufgaben: [
      {
        titel: 'Ein Fach eintragen',
        schritte: ['Setz beim Fach ein Häkchen.', 'Das gilt sofort, du musst nicht speichern.', 'Zum Austragen nimmst du das Häkchen wieder weg.'],
      },
      {
        titel: 'Ein fehlendes Fach anlegen',
        schritte: [
          'Setz ein Häkchen bei **Ich unterrichte in diesem Bereich (noch ohne eigenes Fach)**.',
          'Wähle **Neues Fach anlegen**.',
          'Gib den Namen und einen kurzen Code ein, höchstens 5 Zeichen.',
        ],
      },
    ],
    begriffe: [
      { wort: 'Bereich', bedeutung: 'Spedition oder Tourismus.' },
      {
        wort: 'Eingetragen sein',
        bedeutung: 'Ändert nichts an deinen Rechten. Die Inhalte aller Fächer siehst du trotzdem.',
      },
    ],
  },
}
