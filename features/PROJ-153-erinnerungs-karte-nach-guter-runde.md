# PROJ-153: Erinnerungs-Karte nach einer guten Runde

## Status: Planned
**Created:** 2026-12-11
**Last Updated:** 2026-12-11

## Problem
Die Erinnerung per Web-Push (PROJ-18) ist der einzige Weg, Azubis von außen zum Wiederkommen zu bewegen. Sie wirkt aber nur bei den Azubis, die sie einschalten. Stand 2026-12-11 (Datenbank):

- **265** Azubi-Konten, **143** haben je gespielt, **48** waren in den letzten 14 Tagen aktiv, **18** in den letzten 7 Tagen.
- Nur **19** Azubis haben sich bei der Karte entschieden: **5 Ja**, **14 „Nein danke“**. Bei den übrigen 124 Azubis, die gespielt haben, wissen wir nicht, ob sie die Karte je gesehen haben, denn ohne Tippen entsteht keine Datenzeile.
- Die Karte fragt heute auf dem „Heute“-Screen, **bevor** der Azubi eine Runde gespielt hat, und danach auf jedem Ergebnis-Bildschirm. Wer gerade erst reingeschnuppert hat, hat noch keinen Grund, sich erinnern zu lassen. Bei den Ablehnungen kam nur die Hälfte (7 von 14) innerhalb von 3 Stunden nach der Registrierung; die Karte wird also nicht nur im Unterricht abgelehnt.

Idee: Die Frage kommt dann, wenn der Azubi gerade etwas Gutes erlebt hat, nämlich am Ende einer gelungenen Runde, und das Lob steht zuerst. Außerdem zählen wir erstmals mit, wie oft die Karte angezeigt wurde, damit die echte Zustimmungsquote messbar wird.

## Dependencies
- Requires: PROJ-18 (Rückkehr-Erinnerung per Web-Push) – Karte, Schalter, Versand und Tabelle `push_reminder_state` bestehen schon
- Requires: PROJ-3 (Tägliche Lernrunde / Quiz) – Ergebnis-Bildschirm nach einer Runde
- Requires: PROJ-42 („Heute“-Screen) – die Karte wird dort entfernt
- Berührt: PROJ-50 (Profil) – der Schalter „Erinnerung“ im Profil bleibt unverändert der zweite Weg

## Entscheidungen (mit dem Nutzer abgestimmt, 2026-12-11)
1. **Zeitpunkt:** Nur nach einer guten Runde auf dem Ergebnis-Bildschirm, nicht mehr auf „Heute“.
2. **Schwelle:** Mindestens **70 % richtig** (liegt im bisherigen Flow-Korridor von 65 bis 85 %).
3. **Wiederfragen nach „Nein danke“:** wie bisher. Frühestens nach 14 Tagen, höchstens noch ein weiteres Mal, danach nur noch im Profil.
4. **Messen:** Einblendungen werden je Konto mitgezählt.
5. **„Heute“-Screen:** Die Karte wird dort entfernt.

## User Stories
- Als **Azubi** will ich nach einer gelungenen Runde gefragt werden, ob ich erinnert werden möchte, damit ich nicht schon am ersten Tag mit einer Frage überfallen werde, deren Nutzen ich noch nicht kenne.
- Als **Azubi** will ich zuerst ein Lob für meine Runde lesen und dann erst die Frage, damit die Frage nach einem Erfolg kommt und nicht wie Werbung wirkt.
- Als **Azubi mit iPhone** will ich nach der Runde die Schritte „Zum Home-Bildschirm“ sehen, wenn mein Gerät das für Erinnerungen braucht, damit ich weiß, was ich tun muss.
- Als **Azubi, der „Nein danke“ gesagt hat**, will ich nicht dauernd wieder gefragt werden, damit mich die App nicht nervt.
- Als **Azubi** will ich die Erinnerung jederzeit im Profil ein- und ausschalten können, damit ich auch ohne die Karte die Wahl habe.
- Als **Betreiber** will ich wissen, wie viele Azubis die Karte gesehen haben und wie viele davon zugestimmt haben, damit ich die Wirkung der Änderung an Zahlen sehe.

## Acceptance Criteria

### Wann die Karte erscheint
- [ ] Die Karte erscheint **ausschließlich auf dem Ergebnis-Bildschirm** einer Quiz-Runde (beide Ergebnis-Bildschirme, die sie heute schon zeigen) und **nicht mehr auf dem „Heute“-Screen**.
- [ ] Sie erscheint nur, wenn **mindestens 70 % der Fragen der Runde richtig** beantwortet wurden und **mindestens 5 Fragen** beantwortet wurden.
- [ ] Bei einer Runde unter 70 % oder unter 5 Fragen erscheint keine Karte und nichts anderes an ihrer Stelle. Die Karte kann nach der nächsten guten Runde erscheinen.
- [ ] Sie erscheint nur für Azubi-Konten (nicht für Lehrkräfte oder Admins), wie heute.
- [ ] Sie erscheint nicht, wenn für das Konto schon ein Gerät angemeldet ist, wenn der Browser Benachrichtigungen blockiert hat oder wenn der Browser sie nicht kann (wie heute).
- [ ] Die bestehende Regel zum Wiederfragen bleibt: Nach „Nein danke“ erscheint die Karte frühestens nach 14 Tagen und höchstens noch ein weiteres Mal. Danach nie wieder.
- [ ] Solange sich der Azubi weder für „Ja“ noch für „Nein danke“ entschieden hat, darf sie nach jeder weiteren guten Runde wieder erscheinen.

### Inhalt der Karte
- [ ] Der Titel lobt die Runde (z. B. „Starke Runde!“), und die Frage folgt darunter. Der genaue Text steht im Entwurf der Oberfläche und folgt der Wörterliste (duzen, keine Technik-Wörter).
- [ ] Die Karte nennt die Uhrzeit **nicht mehr als „um 19 Uhr“**, sondern „abends“, weil die Meldung seit PROJ-18 (Nachtrag 2026-12-11) zwischen 19 und 21 Uhr verschickt wird.
- [ ] Sie nennt weiter „höchstens zweimal pro Woche“, „nur wenn du an dem Tag noch nicht gelernt hast“ und „im Profil jederzeit abschaltbar“.
- [ ] Beide Knöpfe („Ja, bitte“ und „Nein danke“) sind mindestens 44 px hoch, wie bisher.
- [ ] Auf dem iPhone in Safari (App noch nicht auf dem Home-Bildschirm) zeigt die Karte die drei Schritte zum Hinzufügen, wie bisher, mit dem Lob davor.

### Zählen der Einblendungen
- [ ] Jedes Mal, wenn die Karte einem Azubi **sichtbar wird**, wird das je Konto gezählt: Anzahl der Einblendungen und Zeitpunkt der ersten Einblendung.
- [ ] Je Ergebnis-Bildschirm wird höchstens **einmal** gezählt, auch wenn die Seite neu rendert.
- [ ] Eine Einblendung zählt auch, wenn der Azubi die Karte übergeht und weder „Ja“ noch „Nein“ tippt.
- [ ] Das Zählen darf die Runde und das Anzeigen der Karte nie stören. Schlägt es fehl, erscheint die Karte trotzdem.
- [ ] Aus den Zahlen lässt sich ablesen: Einblendungen gesamt, Konten mit mindestens einer Einblendung, davon Ja, davon Nein, davon ohne Entscheidung.

### Bestehendes bleibt
- [ ] Der Schalter „Erinnerung“ im Profil und der Knopf „Test-Meldung senden“ funktionieren unverändert.
- [ ] Die Regeln für den Versand (Di/Do, 19 bis 21 Uhr, höchstens zweimal pro Woche, Abklingen) ändern sich nicht.
- [ ] Der Browser fragt weiter erst nach dem Tippen auf „Ja, bitte“ um Erlaubnis, nie von selbst.

## Edge Cases
- **Sehr kurze Runde (unter 5 Fragen):** 1 von 1 richtig sind 100 %, sagen aber nichts. Deshalb zählt die Schwelle erst ab 5 beantworteten Fragen.
- **Azubi gibt an dem Tag mehrere Runden ab:** Die Karte kann nach jeder guten Runde wieder erscheinen, bis er entscheidet. Pro Ergebnis-Bildschirm wird nur einmal gezählt.
- **Azubi hat die Erinnerung schon auf einem anderen Gerät an:** Keine Karte (wie heute); das Profil zeigt „auf einem anderen Gerät an“.
- **Azubi hat im Browser Benachrichtigungen blockiert:** Keine Karte; das Profil erklärt den Weg (wie heute).
- **Alter Browser ohne Push-Unterstützung:** Keine Karte, nichts wird gezählt.
- **Das Zählen scheitert (Netz weg, Datenbank-Fehler):** Die Karte wird trotzdem gezeigt, und der Azubi kann entscheiden. Es entsteht höchstens eine Lücke in der Zählung.
- **Azubi schließt den Browser, ohne zu entscheiden:** Die Einblendung bleibt gezählt, die Entscheidung bleibt offen.
- **Azubis ohne Entscheidung aus der Zeit vor dieser Änderung:** Sie haben keine Einblendungszahl. Die Auswertung ab dem Start zählt nur Neues. Ein Vergleich mit „vorher“ läuft über die Zahl der angemeldeten Geräte (heute 6 Geräte von 5 Azubi-Konten und dem Admin).
- **Einrichtung im Unterricht am Anmeldetag:** Dieser Weg fällt als automatische Karte weg. Er bleibt über den Schalter im Profil möglich (siehe Risiko).

## Risiko und Messung
- **Risiko:** Die Karte auf „Heute“ wurde in PROJ-18 (Nachtrag 6) bewusst eingeführt, damit die Einrichtung im Unterricht gleich am Anmeldetag klappt. Dieser Weg entfällt. Wenn Lehrkräfte Azubis im Unterricht gemeinsam einrichten wollen, geht das über das Profil. Wird es später doch gebraucht, ist das ein eigenes Feature.
- **Messung:** Zustimmungsquote = Ja ÷ Konten mit mindestens einer Einblendung. Heute gibt es keine Basis, nur den Eindruck „5 Ja, 14 Nein“ unter den 19 Entschiedenen (26 % Ja). **Vorschlag für ein Ziel** (noch mit dem Nutzer zu bestätigen): mindestens **40 %** Ja unter den Azubis, die die Karte gesehen haben, und mindestens **20** angemeldete Azubi-Geräte nach 4 Wochen.
- **Nachprüfen:** Nach etwa zwei Wochen den Fun-Auditor messen lassen (angemeldete Geräte, Einblendungen, Rückkehrquote derer mit Erinnerung).

## Technical Requirements (optional)
- Security: Die Zähler werden nur über angemeldete Schnittstellen der eigenen Person geschrieben (nie das Konto aus dem Body); Tabelle bleibt nur für die Service-Rolle lesbar (RLS wie bisher).
- Performance: Das Zählen blockiert den Ergebnis-Bildschirm nicht (im Hintergrund).
- Datenschutz: Es werden nur Zahlen und Zeitpunkte gespeichert, keine Inhalte.
- Browser Support: wie PROJ-18 (Chrome/Edge/Firefox auf Android, Safari auf iPhone nur mit App auf dem Home-Bildschirm).

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
