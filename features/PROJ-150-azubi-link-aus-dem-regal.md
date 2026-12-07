# PROJ-150: Für Azubis (Link) auch für Materialien aus dem Regal

## Status: Planned
**Created:** 2026-12-07
**Last Updated:** 2026-12-07

## Idee in einem Satz
Jede Lehrkraft kann zu einem Material, das sie im Regal sieht, einen eigenen Azubi-Link erzeugen, auch wenn eine Kollegin es erstellt hat. Der Link zeigt immer auf das Original und lebt nur so lange, wie das Material im Regal für sie sichtbar ist.

## Ausgangslage
- „Für Azubis (Link)“ (PROJ-67) gibt es nur für **eigene** Materialien. In der Datenbank darf heute nur die Besitzerin bzw. der Besitzer einen Link erzeugen, und je Material gibt es höchstens **einen** aktiven Link.
- Wer ein Kollegiums-Material mit der Klasse teilen will, muss heute erst „Kopie bearbeiten“ wählen und dann aus der Kopie einen Link machen. Das sind viele Schritte, und in „Meine Materialien“ entsteht eine Kopie, die man nie bearbeiten wollte.

## Entscheidungen (mit dem Nutzer geklärt, 2026-12-07)
- **E1 – Link zeigt aufs Original:** Es wird nichts kopiert. Übernimmt die Besitzerin Änderungen, sehen die Azubis die neue Fassung. Nimmt sie das Material aus dem Regal, ist der Link aus.
- **E2 – Immer erlaubt:** Wer ins Regal teilt, erlaubt damit automatisch, dass Lehrkräfte, die das Material sehen, Azubi-Links dazu erzeugen. Es gibt keinen eigenen Schalter und keine Benachrichtigung. Die Azubi-Seite zeigt ohnehin keinen Namen (PROJ-67, E4).
- **E3 – Jede Lehrkraft hat ihren eigenen Link** (abgeleitet aus E1/E2): Erzeugen zwei Lehrkräfte einen Link zum selben Material, bekommt jede einen eigenen Code. Jede schaltet nur ihren eigenen ab und sieht nur ihre eigenen Aufrufe. Die Regel „höchstens ein aktiver Link“ gilt künftig **je Material und Lehrkraft**.

## Dependencies
- Requires: PROJ-67 (Für Azubis (Link), öffentliche Auslieferung)
- Requires: PROJ-53 (Regal, Sichtbarkeitsregel `regal_darf_sehen`)
- Requires: PROJ-149 (Regal als Liste mit ⋯-Menü), die Zeile, in der der Menüpunkt steht
- Berührt: PROJ-60 (Konto löschen), PROJ-143 (Teilen-Dialog), PROJ-136/137 (Lösungen am Link)

## User Stories
- Als **Lehrkraft** möchte ich zu einem Material einer Kollegin direkt aus dem Regal einen Link für meine Azubis erzeugen, ohne erst eine Kopie anzulegen.
- Als **Lehrkraft** möchte ich meinen Link jederzeit wieder abschalten und später erneut kopieren können.
- Als **Lehrkraft** möchte ich im Regal sehen, zu welchen Materialien ich gerade einen Azubi-Link habe.
- Als **Besitzerin eines Materials** möchte ich, dass meine Azubi-Links und die meiner Kollegen die neue Fassung zeigen, wenn ich Änderungen übernehme.
- Als **Besitzerin** möchte ich, dass alle Links auf mein Material ausgehen, wenn ich es aus dem Regal nehme oder lösche, damit ich die Kontrolle behalte.
- Als **Super-Admin** möchte ich auch diese Links in der Link-Übersicht sehen und abschalten können.

## Acceptance Criteria

### A. Link erzeugen im Regal
- [ ] Im ⋯-Menü einer Regal-Zeile (PROJ-149) steht **„Für Azubis (Link) …“**, wenn ein Link möglich ist: Interaktive Seite, fertige Datei vorhanden. Bei H5P und Materialien ohne Datei fehlt der Eintrag.
- [ ] Der Eintrag steht auch im Ansehen-Fenster als Umriss-Knopf neben „Kopie bearbeiten“ und „Herunterladen“.
- [ ] Bei **eigenen** Materialien („von dir“) öffnet der Eintrag denselben Link wie in „Meine Materialien“. Es entsteht kein zweiter Link.
- [ ] Der Eintrag öffnet ein Fenster „Für Azubis (Link)“ mit dem Satz: „Jeder, der diesen Link hat, kann das Material öffnen. Der Link zeigt immer die aktuelle Fassung von <Name>. Nimmt <Name> das Material aus dem Regal, ist der Link aus.“ Darunter „Link erzeugen“ (grün) und „Abbrechen“.
- [ ] Nach „Link erzeugen“ wird der Link angezeigt, in die Zwischenablage kopiert und „Link kopiert“ gemeldet. Das Fenster zeigt dann „Link kopieren“, QR-Code (wie bei eigenen Links), Aufrufe, letzter Aufruf und „Link abschalten“ (rot, mit `AlertDialog`).
- [ ] Hat die Lehrkraft schon einen aktiven Link zu diesem Material, zeigt das Fenster gleich diesen Link. Es entsteht kein zweiter.
- [ ] Der Code erfüllt dieselben Regeln wie in PROJ-67: mindestens 128 Bit Zufall, keine Material-ID und kein Name darin.

### B. Was die Azubis sehen
- [ ] Der Link liefert die zuletzt übernommene Fassung des **Originals**, genau wie ein Link der Besitzerin: ohne Anmeldung, ohne Namen, `noindex`, Mengenbremse, ohne Skript und Antwort der KI.
- [ ] Übernimmt die Besitzerin Änderungen („Änderungen übernehmen“), zeigen alle Links auf das Material beim nächsten Aufruf die neue Fassung.

### C. Wann der Link ausgeht (sofort, ohne Zwischenspeicher)
Ein Link einer Lehrkraft auf ein fremdes Material liefert „Dieser Link ist nicht mehr aktiv.“ (404), sobald einer dieser Fälle eintritt:
- [ ] Die Besitzerin stellt das Material auf „Nur ich“ oder löscht es.
- [ ] Die Moderation nimmt das Material aus dem Regal.
- [ ] Die Lehrkraft sieht das Material nicht mehr, z. B. weil die Stufe von „Alle Lehrkräfte“ auf „Bereich“ oder „Ausgewählte“ geändert wurde und sie nicht mehr dazugehört.
- [ ] Die Besitzerin oder die Lehrkraft mit dem Link verliert die Lehrer-Rolle. Ihr Konto wird gelöscht.
- [ ] Wird das Material später wieder ins Regal gestellt, bleiben alte Links aus. Die Lehrkraft muss einen neuen erzeugen (wie bei PROJ-67: abgeschaltet heißt abgeschaltet).

### D. Überblick behalten
- [ ] Im Regal trägt eine Zeile, zu der die Lehrkraft einen aktiven Azubi-Link hat, in der zweiten Titelzeile den Text „Link für Azubis an“. Das ist keine Pille.
- [ ] Neuer Filter im Regal **„Für Azubis (Link)“**: Alle · Nur mit meinem Link (in der Adresse, Vorgabe „Alle“).
- [ ] Die Link-Übersicht des Super-Admins (`LinkUebersicht`) zeigt auch diese Links mit Material, Besitzer des Materials, **Link von** (Lehrkraft, die ihn erzeugt hat), erzeugt am und Aufrufe. Jeder Link lässt sich dort abschalten.
- [ ] Die Besitzerin sieht in „Meine Materialien“ weiterhin nur ihren eigenen Link (E2: keine Benachrichtigung). Im Teilen-Dialog steht unter „Fürs Kollegium (Regal)“ der Satz: „Wer das Material im Regal sieht, kann dazu einen Link für Azubis erzeugen.“
- [ ] Der Lösch-Dialog und das Umstellen auf „Nur ich“ sagen: „Alle Links für Azubis zu diesem Material werden dabei abgeschaltet, auch die von Kolleginnen und Kollegen.“ Der zweite Teil erscheint nur, wenn es solche Links gibt.

### E. Lösungen (Abgrenzung zu PROJ-137)
- [ ] Ein Link aus dem Regal gibt **keine** Lösungen frei. Gibt PROJ-137 später Lösungen am Link frei, gilt das nur für Links der Besitzerin, bis es anders entschieden wird.

### F. Hilfe
- [ ] Der Hilfetext „Werkzeugkiste: Regal des Kollegiums“ bekommt die Aufgabe „Material aus dem Regal mit Azubis teilen“ (höchstens 5 Schritte, Knopfname **Für Azubis (Link) …** wörtlich). `hilfe-texte.test.ts` bleibt grün.

## Edge Cases
- **Zwei Klicks oder zwei Tabs gleichzeitig:** Es bleibt genau ein aktiver Link je Material und Lehrkraft.
- **Besitzerin hat selbst einen Link, Kollegin erzeugt einen:** zwei unabhängige Links. Schaltet die Besitzerin ihren ab, bleibt der der Kollegin an, solange das Material im Regal sichtbar ist.
- **Kollegin hat eine Kopie bearbeitet und will davon einen Link:** Das geht wie bisher in „Meine Materialien“. Das ist ein eigener Link auf die Kopie und hängt nicht am Original.
- **Original-Datei fehlt im Speicher:** Die Azubi-Seite zeigt „Dieser Link ist nicht mehr aktiv.“, im Regal steht im Fenster „Die Datei fehlt, der Link ist nicht aktiv.“
- **Besitzerin baut das Material im Baukasten um, übernimmt aber nicht:** Die Azubis sehen weiter die zuletzt übernommene Fassung.
- **Besitzerin ändert die Stufe von „Alle Lehrkräfte“ auf „Ausgewählte“ und nimmt die Kollegin mit auf:** Der Link der Kollegin bleibt an, denn sie sieht das Material weiterhin.
- **Lehrkraft verliert die Sichtbarkeit nur kurz** (Stufe hin und zurück): Ihr Link bleibt aus (siehe C).
- **Viele Lehrkräfte erzeugen Links auf ein beliebtes Material:** Die Mengenbremse gilt je Link. „Geladen“ im Regal zählt weiterhin nur Downloads, keine Link-Aufrufe.
- **Material wird umbenannt:** Die Links bleiben gleich, die Vorschau-Karte in Moodle oder WhatsApp zeigt den neuen Titel.

## Nicht in diesem Feature
- Benachrichtigung der Besitzerin über fremde Links oder deren Aufrufe (E2)
- Schalter „Kolleg:innen dürfen keine Links erzeugen“ (E2)
- Links, die eine stabile Kopie festhalten (E1, dafür gibt es „Kopie bearbeiten“)
- Lösungen am Link freigeben (PROJ-137)

## Technische Anforderungen
- Sicherheit: Die Sichtbarkeit wird **bei jedem Aufruf** neu geprüft (`regal_darf_sehen` der Lehrkraft, die den Link erzeugt hat, plus Freigabe nicht entnommen, plus Lehrer-Rolle beider Personen). Es gibt keinen Zwischenspeicher, der einen abgeschalteten Link noch ausliefert.
- Die Regal-Regeln selbst bleiben unverändert. Nur das Erzeugen eines Links wird um „sieht das Material im Regal“ erweitert.
- Die öffentliche Seite läuft weiterhin isoliert vom App-Kontext (wie PROJ-67).

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
