# PROJ-160: Duell – Gegner finden (Zufallsgegner, offene Herausforderung, aus der Rangliste)

## Status: Planned
**Created:** 2026-12-14
**Last Updated:** 2026-12-14

## Dependencies
- Requires: PROJ-159 (Duell – Grundablauf) – Duell, Ergebnis, Belohnung, Hinweise
- Requires: PROJ-8 (Leaderboard) – Knopf „Duell“ in der Rangliste, Namensregeln, Opt-out
- Requires: PROJ-4 (XP & Level) – Level für die Zufallssuche

## Hintergrund
Es gibt noch keine Klassen. Wer niemanden per Link einladen kann, braucht andere
Wege zu einem Gegner. Mit 265 Schülerkonten, von denen nur wenige täglich aktiv sind,
darf kein Weg davon abhängen, dass gerade jemand online ist – deshalb sind alle
drei Wege asynchron.

## Entscheidungen (mit dem Nutzer am 2026-12-14 festgelegt)
- Drei zusätzliche Wege: **Zufallsgegner**, **offene Herausforderung**, **aus der Rangliste**.
- Alles nur im eigenen Bereich (wie PROJ-159).

## User Stories
- Als **Azubi** möchte ich mit einem Tipp gegen einen **zufälligen** Azubi auf meinem Niveau spielen, damit ich ohne Kontakte ein Duell bekomme.
- Als **Azubi** möchte ich eine **offene Herausforderung** stellen, die der Erste annimmt, damit ich nicht auf eine bestimmte Person warten muss.
- Als **Azubi** möchte ich offene Herausforderungen anderer sehen und annehmen.
- Als **Azubi** möchte ich jemanden **direkt aus der Rangliste** herausfordern, besonders die Person knapp vor mir, damit ich aufholen kann.
- Als **Azubi** möchte ich nicht herausgefordert werden, wenn ich das nicht will.

## Acceptance Criteria

### Zufallsgegner
- [ ] „Neues Duell“ bietet nach der Fachwahl: **Zufallsgegner**, **Offene Herausforderung**, **Link teilen** (aus PROJ-159).
- [ ] Zufallsgegner: Die App wählt eine Person aus dem eigenen Bereich, die in den **letzten 14 Tagen aktiv** war, Duelle erlaubt und möglichst nah am eigenen Level ist (± 3 Level, sonst weiter suchen).
- [ ] Nicht gewählt werden: man selbst, Lehrkräfte, Personen mit offenem Duell von mir, Personen, gegen die ich heute schon 2 Duelle hatte.
- [ ] Die gewählte Person bekommt die Herausforderung wie in PROJ-159 (Karte, Zahl, Push).
- [ ] Findet die App niemanden, wird automatisch eine **offene Herausforderung** daraus, mit dem Satz „Gerade ist niemand frei – deine Herausforderung steht jetzt für alle offen.“
- [ ] Je Azubi höchstens **3 offene Zufalls-Herausforderungen** gleichzeitig, damit niemand andere zuschüttet.

### Offene Herausforderung
- [ ] Der Herausforderer spielt seine 5 Fragen; danach steht das Duell in der Liste **„Offene Herausforderungen“** seines Bereichs.
- [ ] Die Liste zeigt je Eintrag: Name, Level, Fach, Restzeit. **Nicht** die Punkte.
- [ ] Wer „Annehmen“ tippt, wird Gegner; der Eintrag verschwindet für alle anderen sofort.
- [ ] Eine offene Herausforderung, die **24 h** niemand annimmt, verfällt wie ein unbenutzter Link (normale Runden-Belohnung, kein Sieg).
- [ ] Je Azubi höchstens **1 offene Herausforderung** gleichzeitig.
- [ ] Die Liste steht auf der Duell-Seite; „Heute“ zeigt höchstens einen Hinweis „2 offene Herausforderungen in deinem Bereich“.

### Aus der Rangliste
- [ ] In der Rangliste hat jede andere Person einen Knopf **„Duell“** (Umriss, Icon mit `aria-label` „Lena zum Duell herausfordern“).
- [ ] Der Knopf führt zur Fachwahl und startet dann ein Duell direkt gegen diese Person (wie „Herausfordern“ aus „Zuletzt gespielt“).
- [ ] Bei der Person **direkt vor mir** steht zusätzlich der Hinweis **„Überhol im Duell“**.
- [ ] Ist schon ein Duell gegen diese Person offen, zeigt der Knopf „Wartet“ und ist gesperrt.
- [ ] Personen mit Ranglisten-Opt-out erscheinen dort ohnehin nicht und sind darüber nicht herausforderbar.

### Duelle erlauben
- [ ] Im Profil gibt es den Schalter **„Andere dürfen mich herausfordern“** (Standard: an).
- [ ] Aus: Ich werde nicht als Zufallsgegner gewählt, in der Rangliste fehlt bei mir der Knopf, Einladungslinks und offene Herausforderungen kann ich weiter selbst annehmen und erstellen. Bereits offene Duelle gegen mich bleiben bestehen.
- [ ] „Zuletzt gespielt“ anderer zeigt bei mir „Nimmt gerade keine Duelle an“ statt des Knopfs.

## Edge Cases
- **Bereich mit sehr wenigen aktiven Azubis** (z. B. Tourismus): Zufallssuche findet oft niemanden → wird zur offenen Herausforderung; kein Fehler, kein leerer Bildschirm.
- **Zwei Personen nehmen dieselbe offene Herausforderung gleichzeitig an:** Nur die erste gilt; die zweite sieht „Schon vergeben“ und die aktualisierte Liste.
- **Herausforderer nimmt die eigene offene Herausforderung an:** nicht möglich, Knopf fehlt.
- **Person wird nach der Zufallswahl gelöscht oder schaltet Duelle ab:** offenes Duell bleibt bis Fristende bzw. endet wie in PROJ-159.
- **Ranglisten-Zeitraum „Woche“ vs. „Gesamt“:** Der Knopf steht in allen Ansichten.
- **Missbrauch durch Dauer-Herausfordern derselben Person** aus der Rangliste: Je Paar nur ein offenes Duell pro Richtung (PROJ-159) und Belohnung höchstens 2× pro Tag.

## Technical Requirements
- Sicherheit: Auswahl der Zufallsgegner und die Liste offener Herausforderungen nur serverseitig und nur für den eigenen Bereich; die Liste liefert keine Punkte aus.
- Datenschutz: Namen nach den Regeln der Rangliste (PROJ-8, PROJ-44).
- Kosten: keine Echtzeit; Liste wird beim Öffnen und per Ziehen-zum-Aktualisieren geladen.

## Nicht Teil dieses Features
- Klassen oder feste Gruppen
- Freundschaftsanfragen / Freundesliste (über „Zuletzt gespielt“ aus PROJ-159 abgedeckt)
- Münz-Einsatz → PROJ-161

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
