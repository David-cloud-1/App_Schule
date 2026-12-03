# PROJ-148: Themen in Unterrichtsreihenfolge und leicht aufzuräumen (Phase 7, Teil 2)

## Status: Planned
**Created:** 2026-12-03
**Last Updated:** 2026-12-03

## Hintergrund
Phase 7 aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md), Teil 2 von 2, Befund B92. Auf der Schülerseite stehen Themen heute alphabetisch, mit uneinheitlichen Namen („10. Klasse – Teil 3“), Dubletten („Luftfracht“ / „Luftfracht Teil 1“) und einem Sammeltopf „Ohne Thema“. Die Fachnamen sind in Spedition und Tourismus verschieden aufgebaut.

**Entscheidung 2026-12-03:** Die Reihenfolge legen Lehrkräfte selbst im Inhalts-Baum fest. Auch Namen, Zusammenlegungen und das Auflösen von „Ohne Thema“ pflegen die Lehrkräfte selbst. Diese Spec sorgt dafür, dass das in der Verwaltung gut geht. Eine einmalige Liste „alt → neu“ von außen gibt es nicht.

Teil 1 (Starts, Zahlen, Texte) ist [PROJ-147](PROJ-147-schuelerseite-verstaendlicher.md).

## Dependencies
- Requires: PROJ-12 (Stufen & Themen), PROJ-43 (Fachseite mit Themenpfad), PROJ-47 (Änderungsverlauf), PROJ-70 (Inhalte offen für alle, protokolliert), PROJ-85 / PROJ-131 (Inhalts-Baum unter Lerninhalte)
- Verwandt: PROJ-145 (Tempo des Baums). Umsortieren darf den Baum nicht verlangsamen.

## User Stories
- Als Lehrkraft möchte ich die Themen eines Fachs in die Reihenfolge meines Unterrichts bringen, damit die Azubis den Lernpfad in der richtigen Abfolge sehen.
- Als Lehrkraft möchte ich zwei Themen, die dasselbe meinen, zu einem zusammenführen, ohne Fragen einzeln zu verschieben, damit Dubletten verschwinden.
- Als Lehrkraft möchte ich alle Fragen „Ohne Thema“ schnell einem Thema zuordnen, damit der Sammeltopf leer wird.
- Als Lehrkraft möchte ich ein Thema verständlich umbenennen und dabei sehen, wie die Namen der anderen Themen aufgebaut sind, damit die Namen einheitlich werden.
- Als Azubi möchte ich die Themen eines Fachs in Unterrichtsreihenfolge sehen, damit ich weiß, was als Nächstes dran ist.
- Als Lehrkraft möchte ich jede dieser Änderungen im Verlauf sehen und rückgängig machen können, falls jemand aus Versehen umsortiert oder zusammengeführt hat.

## Acceptance Criteria

### Reihenfolge festlegen
- [ ] Im Inhalts-Baum (Lerninhalte) lassen sich die Themen eines Fachs verschieben: am Laptop per Ziehen, überall per „Nach oben“ / „Nach unten“ im Zeilenmenü (Tastatur und Touch, ohne Ziehen bedienbar).
- [ ] Die neue Reihenfolge gilt sofort für alle Lehrkräfte und auf der Schülerseite (Fachseite, Themenpfad, Themenauswahl im Quiz).
- [ ] Die Reihenfolge gilt je Fach und Stufe. Themen verschiedener Stufen werden nach Stufe gruppiert (10, 11, 12) und innerhalb der Stufe in der gepflegten Reihenfolge gezeigt.
- [ ] Neue Themen erscheinen am Ende ihrer Stufe.
- [ ] Bestehende Themen behalten zum Start ihre heutige (alphabetische) Reihenfolge, bis jemand umsortiert. Nichts springt beim Einführen.
- [ ] Umsortieren steht im Änderungsverlauf („Reihenfolge geändert“, wer, wann) und lässt sich rückgängig machen. Der Toast „Rückgängig“ wirkt wie bei anderen Änderungen im Baum.

### Zusammenführen
- [ ] Im Zeilenmenü eines Themas gibt es „Zusammenführen mit …“. Man wählt ein Zielthema desselben Fachs.
- [ ] Vor dem Ausführen fragt ein `AlertDialog`: „‚Luftfracht Teil 1‘ (14 Fragen) in ‚Luftfracht‘ verschieben und ‚Luftfracht Teil 1‘ entfernen?“
- [ ] Alle Fragen wandern ins Zielthema, das Quellthema verschwindet (Papierkorb, wiederherstellbar wie andere gelöschte Inhalte).
- [ ] Lernstand der Azubis, Lücken und Statistik bleiben erhalten und zählen danach zum Zielthema.
- [ ] Der Schritt steht im Änderungsverlauf und lässt sich rückgängig machen.

### „Ohne Thema“ auflösen
- [ ] Fragen ohne Thema stehen im Baum je Fach als eigener Eintrag „Ohne Thema (n)“.
- [ ] Dort lassen sich mehrere Fragen auswählen und mit „Thema zuweisen …“ in einem Schritt einem Thema zuordnen (bestehendes oder neues).
- [ ] Ist ein Fach ohne solche Fragen, erscheint der Eintrag nicht. Auf der Schülerseite gibt es keinen Eintrag „Ohne Thema“ mehr, auch nicht bei leerem Topf.
- [ ] Wo Fragen ohne Thema noch auf der Schülerseite auftauchen (z. B. gemischte Runde), heißt das neutral „Gemischt“, nicht „Ohne Thema“.

### Einheitliche Namen
- [ ] Beim Umbenennen eines Themas zeigt der Dialog als Hilfe die Namen der Nachbarthemen desselben Fachs und einen Satz Regel: „Kurzer Name, der sagt, worum es geht, ohne Stufe und ohne ‚Teil‘.“
- [ ] Namen wie „10. Klasse – Teil 3“ werden beim Speichern nicht verhindert, aber mit einem Hinweis markiert („Die Stufe steht schon am Thema“).
- [ ] Ein Name, den es im selben Fach und in derselben Stufe schon gibt, wird abgelehnt mit dem Angebot „Stattdessen zusammenführen“.
- [ ] Fachnamen: Die Bearbeitung eines Fachs zeigt die Fachnamen des anderen Bereichs als Vorlage, damit beide Bereiche gleich aufgebaut werden. Ein Zwang entsteht dadurch nicht.

### Überblick für die Pflege
- [ ] Der Baum zeigt pro Fach einen Hinweis, wenn dort noch Aufräumbedarf ist: Fragen ohne Thema, wahrscheinliche Dubletten (gleicher Name bis auf „Teil n“ oder Stufe), Namen mit Stufe oder „Teil“. Der Hinweis ist Text, keine zusätzliche Pille (Zwei-Pillen-Regel).
- [ ] Klick auf den Hinweis filtert den Baum auf genau diese Themen.

### Allgemein
- [ ] Alle Aktionen nur für Lehrkräfte mit Zugriff auf den Bereich, wie heute im Inhalts-Baum. Keine neuen Rechte.
- [ ] Bedienung nach den Regeln des Lehrkräfte-Bereichs (DESIGN.md: Zeilenaktionen über `AdminRowActions`, Rückfrage per `AlertDialog`, kein Dialog im Dialog, Wörterliste: „Thema“ nur für Lernthema).
- [ ] Hilfetext der Seite Lerninhalte (`hilfe-texte.ts`) um „Reihenfolge ändern“ und „Zusammenführen“ ergänzt.
- [ ] Am Ende wird B92 in `docs/plan-uebersichtlichkeit.md` abgehakt, sobald die Funktionen live sind. Die eigentliche Pflege machen die Lehrkräfte.

## Edge Cases
- **Zwei Lehrkräfte sortieren gleichzeitig:** Die zuletzt gespeicherte Reihenfolge gilt. Wer eine veraltete Ansicht hat, bekommt den Hinweis bei Versionskonflikt (Regel aus PROJ-131) und sieht die neue Reihenfolge.
- **Zusammenführen in ein ausgeblendetes Thema:** Die Rückfrage weist darauf hin, dass die Fragen dann für Azubis unsichtbar sind.
- **Zusammenführen über Stufen hinweg** (Quelle Stufe 10, Ziel Stufe 11): erlaubt. Die Rückfrage nennt beide Stufen.
- **Zusammenführen, während ein Leistungsnachweis Fragen aus dem Quellthema nutzt:** Der Nachweis bleibt unverändert (er hält die Fragen, nicht das Thema). Die Kategorien-Anzeige zeigt danach das Zielthema.
- **Thema mit laufender Lernrunde eines Azubis verschoben oder zusammengeführt:** Die Runde läuft zu Ende, der Fortschritt zählt zum Zielthema.
- **Rückgängig nach weiteren Änderungen:** Wurde ins Zielthema inzwischen etwas verschoben, stellt Rückgängig nur die ursprünglich verschobenen Fragen zurück und sagt das.
- **Fach mit nur einem Thema:** „Nach oben/unten“ ist deaktiviert und sagt, warum.
- **„Alle Bereiche“ gewählt:** Umsortieren geht nur innerhalb eines Fachs. Fächer verschiedener Bereiche werden nicht gemischt.

## Technical Requirements
- Umsortieren und Zusammenführen sind im Änderungsverlauf (PROJ-47/70) und lassen sich wiederherstellen.
- Der Baum bleibt so schnell wie nach PROJ-145 (Ziel unter 1,5 s).
- Die Schülerseite liest die Reihenfolge, ohne merklich langsamer zu werden.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
