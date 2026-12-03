# PROJ-147: Schülerseite verständlicher – Starts, Zahlen und Texte (Phase 7, Teil 1)

## Status: Planned
**Created:** 2026-12-03
**Last Updated:** 2026-12-03

## Hintergrund
Phase 7 aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md), Teil 1 von 2. Diese Spec übernimmt die offenen Befunde B93–B101 der Schülerseite. Azubis treffen heute auf Zahlen ohne Beschriftung, eine Uhr, die sofort losläuft, Knöpfe unter dem Bildschirmrand und Texte, die nicht stimmen („Ausbilder“, „Gewandter Lieferung“, „Opt-out“).

Teil 2 (Themen aufräumen, B92) ist [PROJ-148](PROJ-148-themen-reihenfolge-und-aufraeumen.md). B82 (Testdaten in der Live-App) läuft als einmalige Datenpflege ohne Spec. Die Löschliste wird vorher freigegeben.

Dieses Feature ändert nur die Schülerseite (immer dunkel, Mobile-First, Design-Regeln oben in `docs/DESIGN.md`).

## Dependencies
- Requires: PROJ-3 (Quiz), PROJ-4 (XP), PROJ-5 (Streak), PROJ-14 (Lücken schließen), PROJ-19 (Blitzrunde & Frachtmünzen), PROJ-21 (Beitritt mit Code), PROJ-22 (Pseudonym-Nomen je Bereich), PROJ-42 („Heute“-Screen), PROJ-43 (Fachseite mit Themenpfad)
- Verwandt: PROJ-144 (Schüleransicht für Lehrkräfte). Alle Änderungen erscheinen dort genauso.

## User Stories
- Als Azubi möchte ich vor der Blitzrunde kurz sehen, wie sie funktioniert, und selbst entscheiden, wann die Uhr losläuft, damit ich nicht schon Zeit verliere, während ich lese.
- Als Azubi möchte ich beim ersten Blick auf „Lücken“ verstehen, was das ist, damit ich weiß, warum ich diese Fragen bekomme.
- Als Azubi möchte ich nach einer Antwort die Erklärung und „Weiter“ immer sehen, ohne zu scrollen, damit ich am Handy flüssig durch die Runde komme.
- Als Azubi möchte ich wissen, was die Zahlen oben und die Kachel bedeuten, damit ich meinen Fortschritt verstehe.
- Als Azubi möchte ich pro Fach eine einzige, verständliche Fortschrittszahl sehen, damit ich nicht zwei widersprüchliche Prozentwerte vergleichen muss.
- Als Azubi möchte ich beim Beitritt zu einem Leistungsnachweis klar lesen, dass der Code von meiner Lehrkraft kommt, und kein Beispiel sehen, das wie ein echter Code aussieht.
- Als Azubi möchte ich einen Fantasienamen tragen, der grammatisch stimmt, damit er in der Rangliste nicht peinlich wirkt.

## Acceptance Criteria

### Blitzrunde startet erst auf Tippen (B93)
- [ ] Jede Blitzrunde beginnt mit einem Startbildschirm „Bereit?“. Er nennt in höchstens drei kurzen Zeilen die Regeln: Zeit, Anzahl Fragen, was es an Frachtmünzen gibt.
- [ ] Ein großer grüner Knopf „Los geht’s“ (mindestens 44 px hoch) startet die Runde. Erst dann laufen Uhr und erste Frage los.
- [ ] Solange der Startbildschirm offen ist, läuft keine Zeit ab und es wird kein Versuch gezählt (auch nicht als abgebrochen).
- [ ] Von dort führt ein Weg zurück (Zurück-Pfeil oder „Später“), ohne dass etwas gezählt wird.

### Lücken mit Erklärung (B94)
- [ ] Vor dem Start von „Lücken schließen“ steht ein Satz, was Lücken sind, z. B. „Fragen, die du zuletzt falsch beantwortet hast. Wer sie richtig löst, schließt die Lücke.“
- [ ] Die Zahl auf der Lücken-Kachel ist beschriftet („3 Lücken“) und erklärt sich beim Antippen (siehe B96).
- [ ] Ohne Lücken erscheint statt eines leeren Starts ein freundlicher Satz („Keine Lücken – stark!“) und ein Weg zur normalen Lernrunde.

### Erklärung und „Weiter“ immer sichtbar (B95)
- [ ] Nach einer Antwort steht die Rückmeldung (richtig/falsch, Erklärung) mit dem Knopf „Weiter“ in einem festen Bereich am unteren Bildschirmrand, in Lernrunde, Lücken und Übungsprüfung.
- [ ] Bei 360 × 640 px ist „Weiter“ ohne Scrollen sichtbar und antippbar, auch bei langer Erklärung. Die Erklärung scrollt dann in ihrem Bereich, der Knopf bleibt stehen.
- [ ] Der feste Bereich verdeckt nie die Antwortmöglichkeiten der aktuellen Frage. Die Seite bekommt unten genug Platz.
- [ ] Die Bottom-Navigation überlagert den Bereich nicht. Während einer Runde gilt das bisherige Verhalten der Navigation.
- [ ] Mit Bildschirmleser ist die Rückmeldung eine Ansage (`aria-live`), danach liegt der Fokus auf „Weiter“.

### Zahlen oben und Kachel beschriftet (B96)
- [ ] Jede Zahl oben auf dem „Heute“-Screen hat ein sichtbares kurzes Wort: Streak („Tage“), XP („XP“), Frachtmünzen („Münzen“).
- [ ] Antippen einer Zahl öffnet ein kleines Fenster mit einem Satz Erklärung und, wo es passt, dem nächsten Ziel (z. B. „Noch 38 XP bis Level 5“). Es schließt per Tippen daneben, Esc oder „×“.
- [ ] Die Lücken-Kachel zeigt „3 Lücken“ statt nur „3“ und erklärt sich beim Antippen genauso.
- [ ] Jede Zahl hat einen Vorlesetext mit Wort und Zahl (z. B. „12 Tage Streak“).

### Fach-Fortschritt als eine Zahl (B97)
- [ ] Ein Fach zeigt überall dieselbe Fortschrittsangabe in Worten, z. B. „3 % gelernt“ (Kachel, Fachliste, Fachseite).
- [ ] Antippen der Angabe erklärt in einem Satz, was gezählt wird.
- [ ] Auf der Fachseite steht „X von Y Themen gemeistert“ nur noch als zweite Zeile, ohne eigenes Prozent.
- [ ] Kachel und Fachseite zeigen für dasselbe Fach zur selben Zeit denselben Wert.

### Streak-Satz (B98, Formulierung)
- [ ] Statt „1-Tage-Streak“ steht grammatisch richtig: „1 Tag in Folge“ bzw. „12 Tage in Folge“, auf dem „Heute“-Screen und in der Push-Erinnerung.
- [ ] Bei 0 Tagen steht ein Satz zum Anfangen („Starte heute deine Serie“), keine „0-Tage“-Angabe.

### Beitritt mit Code (B99)
- [ ] Der Text lautet „Gib den Code ein, den deine Lehrkraft dir gegeben hat.“ Auf der ganzen Schülerseite steht „Lehrkraft“ statt „Ausbilder“ (Beitritt, Prüfungsauswahl, Warteansicht der Ergebnisse).
- [ ] Der Platzhalter sieht nicht wie ein echter Code aus (z. B. „z. B. ABCD-EF“ oder ohne Beispiel). Ein Test prüft, dass auf der Schülerseite „Ausbilder“ nicht mehr vorkommt.

### Fantasienamen grammatisch richtig (B100)
- [ ] Neue Fantasienamen beugen das Adjektiv passend zum Geschlecht des Nomens: „Gewandte Lieferung“, „Beharrliches Hubgerüst“, „Schneller Planer“.
- [ ] Jedes Nomen eines Bereichs hat ein Geschlecht. Ein Nomen ohne Angabe wird nicht vergeben, bis es gepflegt ist (Rückfall: neutrale Liste).
- [ ] Bestehende falsche Namen werden einmalig korrigiert: Adjektiv und Nomen bleiben, nur die Endung ändert sich. Der Name bleibt eindeutig. Wäre er nach der Korrektur doppelt, entscheidet die Architektur über die Lösung (z. B. Zusatzzahl).
- [ ] Rangliste, Profil und Lehrkräfte-Ansichten zeigen danach den korrigierten Namen.

### „Opt-out“ ersetzen (B101)
- [ ] Auf der Schülerseite kommt „Opt-out“ nicht mehr vor. Der Schalter im Profil heißt verständlich, z. B. „In der Rangliste anzeigen“ (an/aus), mit einem Satz Erklärung.
- [ ] Die Bedeutung bleibt gleich. Wer heute ausgeblendet ist, bleibt ausgeblendet.

### Allgemein
- [ ] Alle neuen Texte duzen, sind kurz und ohne Fachwörter.
- [ ] Alle neuen Bedienelemente sind mindestens 44 × 44 px groß, nach den Farben und Animationen der Schülerseite (Dark Mode, Duolingo-Stil, Animationen höchstens 200 ms, bei „Bewegung reduzieren“ ohne Animation).
- [ ] Am Ende werden B93–B101 in `docs/plan-uebersichtlichkeit.md` abgehakt.

## Edge Cases
- **Blitzrunde: App im Hintergrund auf dem Startbildschirm:** Nichts läuft. Beim Zurückkommen steht weiter „Bereit?“.
- **Blitzrunde: doppelt auf „Los geht’s“ getippt:** Es startet genau eine Runde.
- **Blitzrunde: Tageslimit für Münzen erreicht:** Der Startbildschirm sagt das vorher („Heute gibt’s keine Münzen mehr, XP schon“) statt erst am Ende.
- **Sehr lange Erklärung nach der Antwort:** Sie scrollt in ihrem Bereich. „Weiter“ bleibt sichtbar, der Bereich nimmt höchstens etwa die Hälfte der Höhe ein.
- **Bildschirmtastatur offen (Freitext-Frage):** Der feste Bereich verdeckt das Eingabefeld nicht.
- **Neuer Azubi ohne Zahlen (0 XP, 0 Tage, 0 Münzen):** Die Beschriftungen stehen trotzdem da. Die Fenster erklären, wie man die erste Zahl bekommt.
- **Fach ohne Fragen:** Statt „0 % gelernt“ steht „Noch keine Fragen“.
- **Fantasiename nach der Korrektur schon vergeben:** Der Name bleibt eindeutig (siehe Kriterium).
- **Bereich ergänzt neue Nomen ohne Geschlecht:** Diese werden nicht vergeben, bis das Geschlecht gepflegt ist. Bestehende Namen ändern sich dadurch nicht.
- **Lehrkraft in der Schüleransicht (PROJ-144):** Sie sieht alle Änderungen genauso, die Blitzrunde startet auch dort erst auf Tippen.

## Technical Requirements
- Kein neues Rechtemodell. Rechte und Datenschutz bleiben wie bisher.
- Die Namenskorrektur läuft als nachvollziehbare einmalige Datenänderung (Protokoll vorher/nachher).
- Bestehende Tests laufen weiter. Neue Tests decken die Endungen der Fantasienamen, den Text „Lehrkraft“ statt „Ausbilder“ und den Start der Blitzrunde ohne laufende Uhr ab.
- Geprüft bei 360, 390 und 768 px.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
