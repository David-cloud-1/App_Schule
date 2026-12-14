# PROJ-161: Duell – Einsatz (Frachtmünzen setzen, Sieger nimmt alles)

## Status: Planned
**Created:** 2026-12-14
**Last Updated:** 2026-12-14

## Dependencies
- Requires: PROJ-159 (Duell – Grundablauf) – Duell, Ergebnis, Frist, kampfloser Sieg
- Requires: PROJ-19 (Frachtmünzen) – Münzstand, nie negativ
- Nutzt: PROJ-160 (Gegner finden) – Einsatz gilt auch für Zufallsgegner und offene Herausforderung

## Hintergrund
Der Nutzer wünscht „Einsatz erhöhen“ als zusätzlichen Reiz. Münzen sind die
Spielwährung für Hof und Shop; XP werden nie eingesetzt (Trennung aus PROJ-19).

## Entscheidungen (mit dem Nutzer am 2026-12-14 festgelegt)
- Der Einsatz wird **beim Herausfordern** festgelegt. Der Gegner muss **gleich viel** setzen, um anzunehmen. **Sieger nimmt alles.**
- Kein Verdoppeln während der Runde.

## User Stories
- Als **Azubi** möchte ich beim Herausfordern Münzen setzen, damit das Duell spannender wird.
- Als **herausgeforderter Azubi** möchte ich vor dem Spielen sehen, wie viel auf dem Spiel steht, und selbst entscheiden, ob ich annehme.
- Als **Azubi** möchte ich ein Duell mit Einsatz ablehnen können, ohne es zu verlieren.
- Als **Azubi** möchte ich meine Münzen zurückbekommen, wenn das Duell nicht zustande kommt.

## Acceptance Criteria

### Einsatz wählen
- [ ] Bei der Fachwahl gibt es die Auswahl **Einsatz: 0 · 10 · 25 · 50 Münzen** (Segmente, Standard 0).
- [ ] Werte über dem eigenen Münzstand sind gesperrt mit „Dafür fehlen dir Münzen“.
- [ ] Beim Start der eigenen Runde wird der Einsatz vom Münzstand **abgezogen und zurückgehalten**. Der Münzstand zeigt das sofort.

### Annehmen oder ablehnen
- [ ] Der Gegner sieht vor dem Start groß: „Einsatz: 25 Münzen – wer gewinnt, bekommt 50“.
- [ ] Hat er genug Münzen: **„Annehmen und spielen“** (zieht seinen Einsatz ab) oder **„Ablehnen“**.
- [ ] Hat er zu wenige: „Annehmen“ ist gesperrt mit Grund; nur „Ablehnen“.
- [ ] **Ablehnen** beendet das Duell ohne Sieger. Der Herausforderer bekommt seinen Einsatz zurück und die normalen Runden-Belohnungen für seine Antworten. Er bekommt den Hinweis „Lena hat abgelehnt – dein Einsatz ist zurück“.
- [ ] Ablehnen ist nur bei Duellen **mit** Einsatz möglich. Ohne Einsatz bleibt es wie in PROJ-159.

### Auszahlung
- [ ] **Sieg:** Der Sieger bekommt **beide Einsätze** zusätzlich zur normalen Sieg-Belohnung aus PROJ-159.
- [ ] **Unentschieden:** Jeder bekommt seinen Einsatz zurück.
- [ ] **Frist abgelaufen** (Gegner hat nicht reagiert): Herausforderer bekommt **nur seinen eigenen Einsatz zurück** plus den kampflosen Sieg aus PROJ-159. Es wird nichts vom Gegner abgezogen, weil er nie gesetzt hat.
- [ ] **Link/offene Herausforderung verfällt ohne Annahme:** Einsatz zurück.
- [ ] Das Ergebnis zeigt den Einsatz-Ausgang in einer eigenen Zeile („+50 Münzen Einsatz gewonnen“ / „−25 Münzen Einsatz verloren“).

### Grenzen
- [ ] Zurückgehaltene Münzen aus allen offenen Duellen zusammen höchstens **100** je Azubi. Darüber sind höhere Einsätze gesperrt mit Grund.
- [ ] Einsätze sind von der Belohnungsgrenze aus PROJ-159 **ausgenommen**: Auch nach 5 belohnten Duellen wird der Einsatz korrekt ausgezahlt bzw. erstattet (Münzen werden nur umverteilt, nicht erzeugt).
- [ ] Gegen dieselbe Person sind pro Tag höchstens **2 Duelle mit Einsatz** möglich (gegen Verschieben von Münzen auf ein Zweitkonto).
- [ ] Der Münzstand wird durch Einsätze **nie negativ**.

## Edge Cases
- **Gleichzeitig ausgegeben:** Herausforderer kauft im Shop, während der Einsatz abgezogen wird → der Server prüft beides in einem Schritt; eins schlägt mit klarer Meldung fehl, nie ein negativer Stand.
- **Gegner wird gelöscht** während eines Duells mit Einsatz: Der Herausforderer bekommt seinen Einsatz zurück; ein schon gezahlter Einsatz des Gegners geht ebenfalls an den Herausforderer.
- **Herausforderer wird gelöscht:** Duell endet; ein bereits gezahlter Einsatz des Gegners geht an den Gegner zurück.
- **Frage im Duell wird nachträglich als fehlerhaft gemeldet:** Ergebnis und Auszahlung bleiben; keine nachträgliche Umbuchung (bewusst einfach).
- **Zufallsgegner mit Einsatz** (PROJ-160): Wird nur aus Personen mit ausreichendem Münzstand gewählt; sonst offene Herausforderung.
- **Einsatz 0:** verhält sich exakt wie PROJ-159, kein Ablehnen-Knopf.

## Technical Requirements
- Sicherheit: Abziehen, Zurückhalten und Auszahlen nur serverseitig, atomar und protokolliert (wer, wann, welches Duell, Betrag), damit Münzstände nachvollziehbar bleiben.
- Jede Münzbewegung eines Duells lässt sich einem Duell zuordnen; die Summe aller Einsätze eines beendeten Duells ist ausgezahlt oder erstattet (nichts bleibt hängen).

## Nicht Teil dieses Features
- Verdoppeln während der Runde
- XP als Einsatz (nie)
- Einsatz mit Shop-Gegenständen

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
