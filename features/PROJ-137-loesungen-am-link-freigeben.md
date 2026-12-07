# PROJ-137: Werkzeugkiste – Lösungen beim „Link für alle“ freigeben

## Status: Planned
**Created:** 2026-11-29
**Last Updated:** 2026-11-29

## Idee in einem Satz
Beim „Link für alle“ legt die Lehrkraft mit einem Schalter fest, ob die Schülerinnen und Schüler die Lösungen direkt in der Einheit sehen können, und kann das jederzeit wieder zurücknehmen.

## Dependencies
- Requires: PROJ-67 (Link für alle)
- Passt zu: PROJ-136 (gleicher Umfang der Lösungen)
- Wird genutzt von: PROJ-138

## User Stories
- Als **Lehrkraft** möchte ich nach der Bearbeitungsphase die Lösungen freigeben, damit die Klasse selbst vergleichen kann.
- Als **Lehrkraft** möchte ich die Freigabe zurücknehmen, damit die nächste Klasse zuerst selbst arbeitet.
- Als **Lehrkraft** möchte ich auf einen Blick sehen, bei welchen Links die Lösungen frei sind.
- Als **Schüler/in** möchte ich nach der Freigabe bei einer Aufgabe die Lösung ansehen, wenn ich nicht weiterkomme.

## Acceptance Criteria
- [ ] Wo der Link verwaltet wird, gibt es den Schalter **„Lösungen freigeben“**. Er steht bei jedem neuen Link auf **aus**.
- [ ] Nur wer den Link verwalten darf, kann ihn umlegen.
- [ ] Ist er an, gibt es nach dem nächsten Laden der Seite bei jeder Aufgabe mit Lösung den Knopf **„Lösung zeigen“**. Erst der Klick zeigt die Lösung, bei allen Aufgabentypen.
- [ ] „Lösung zeigen“ geht ohne vorherigen Versuch und ohne Mindestzahl an Zeichen.
- [ ] Eine angesehene, nicht selbst gelöste Aufgabe zählt nicht als „gelöst“, sondern ist als „Lösung angesehen“ gekennzeichnet.
- [ ] Der bisherige Lernfortschritt und die Eingaben im Browser bleiben beim Umlegen erhalten.
- [ ] Ist er aus, sind die Knöpfe nach dem nächsten Laden wieder weg, auch eine vorher aufgedeckte Lösung wird nicht erneut angezeigt.
- [ ] Beim Einschalten steht der Hinweis: Was schon gesehen, gedruckt oder gespeichert wurde, lässt sich nicht zurückholen.
- [ ] In der Übersicht der Links ist erkennbar, ob die Lösungen frei sind.
- [ ] Alle Texte für Schüler sind in der Sie-Form.
- [ ] Der Schalter wirkt auch bei Links zu schon bestehenden Einheiten, soweit sich die Lösungen daraus ableiten lassen.

## Edge Cases
- **Seite ist beim Umlegen schon offen:** Die Änderung gilt erst nach dem Neuladen. Der Schalter sagt das.
- **Link abgeschaltet und neu erzeugt:** Der neue Link beginnt mit „aus“.
- **Material wird geändert (Änderungen übernehmen):** Der Schalter bleibt, wie er ist, und gilt für die neue Fassung. Beim Übernehmen weist die App darauf hin, falls die Lösungen gerade frei sind.
- **Einheit, aus der sich keine Lösungen ableiten lassen:** Der Schalter ist gesperrt und erklärt, warum.
- **Heruntergeladene Datei:** Der Schalter wirkt nicht darauf. Dafür gibt es die Lösungsdatei (PROJ-136). Der Schalter sagt das.
- **Mehrere Klassen mit demselben Link:** Die Freigabe gilt für alle, die den Link haben. Der Schalter sagt das.
- **Link aus dem Regal (PROJ-150):** Ein Link, den eine Kollegin zu einem fremden Material aus dem Regal erzeugt hat, gibt **keine** Lösungen frei. Der Schalter gilt nur für Links der Besitzerin, bis es anders entschieden wird. In der Datenbank sind solche Links an `werkzeug_links.freigabe_id` erkennbar.

## Ehrliche Grenze
Aufgaben, die die Seite selbst prüft (Auswahl, Lückentext, Zuordnen …), brauchen ihre Lösung schon heute in der Datei. Wer sich auskennt, findet sie im Quelltext, auch ohne Freigabe. Die Einheit taugt deshalb nicht für benotete Aufgaben.

## Nicht Teil dieser Spec
- „Lösung zeigen“ automatisch nach zwei Fehlversuchen (vorgeschlagen, nicht gewählt).
- Freigabe je Klasse, je Aufgabe oder zeitgesteuert.
