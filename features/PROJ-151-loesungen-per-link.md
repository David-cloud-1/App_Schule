# PROJ-151: Werkzeugkiste – Lösungen per Link teilen

## Status: Planned
**Created:** 2026-12-10
**Last Updated:** 2026-12-10

## Idee in einem Satz
Die Lehrkraft erzeugt zu einer interaktiven Seite einen Link, der ohne Anmeldung sofort die Lösungsansicht zeigt (wie in „Lösungen ansehen“), damit Kolleginnen und Kollegen die Lösungen direkt öffnen können. Den Link kann sie jederzeit wieder abschalten.

## Ausgangslage
- „Lösungen ansehen“ (PROJ-136) gibt es nur mit Lehrkraft-Anmeldung. Ohne Anmeldung geht nur die heruntergeladene **Lösungsdatei**. Die muss man selbst irgendwo ablegen, und sie bleibt auf dem alten Stand, wenn sich die Einheit ändert.
- „Für Azubis (Link)“ (PROJ-67, PROJ-150) teilt nur die Einheit selbst, ohne Lösungen.
- Frage aus dem Kollegium: „Wo ist mein Link, mit dem ich die Lösungen für alle Kollegen teilen kann?“ Den gibt es bisher nicht.

## Entscheidungen (mit dem Nutzer geklärt, 2026-12-10)
- **E1 – Ort:** Den Link verwaltet man im Fenster **„Teilen …“** als eigenen Abschnitt unter „Fürs Kollegium (Regal)“ und „Für Azubis (Link)“. Für Materialien aus dem Regal, die einer Kollegin gehören, gibt es kein „Teilen …“. Dort steht der Eintrag im ⋯-Menü der Regal-Zeile, genau wie „Für Azubis (Link) …“ (PROJ-150).
- **E2 – Wer:** Die Besitzerin für eigene Materialien **und** jede Lehrkraft, die das Material im Regal sieht. Das entspricht der Regel aus PROJ-136: Wer die Einheit im Regal sieht, darf auch die Lösungen sehen. Jede Lehrkraft hat ihren eigenen Link (wie PROJ-150, E3).
- **E3 – Schutz:** Nur über den Link. Wer ihn hat, sieht die Lösungen. Es gibt kein Kennwort. Der Schutz besteht aus einer langen, nicht erratbaren Adresse und dem Abschalten.
- **E4 – Laufzeit:** Kein automatischer Ablauf. Der Link gilt bis zum Abschalten oder bis eine der Regeln aus Abschnitt D greift.
- **E5 – Eigener Link:** Der Lösungslink ist ein eigener Code, getrennt vom Azubi-Link. Wer einen Azubi-Link hat, kann daraus nicht auf die Lösungen schließen, und umgekehrt.

## Dependencies
- Requires: PROJ-136 (Lösungen ansehen: Inhalt und Aufbau der Lösungsansicht, Lösungsdatei)
- Requires: PROJ-67 (Für Azubis (Link): öffentliche Auslieferung, Code-Regeln, Mengenbremse)
- Requires: PROJ-150 (Links aus dem Regal: Link je Material und Lehrkraft, Ausgehen bei Verlust der Sichtbarkeit)
- Requires: PROJ-143 (Teilen-Dialog), PROJ-149 (Regal als Liste mit ⋯-Menü)
- Berührt: PROJ-137 (Lösungen am Azubi-Link) und PROJ-138 (Musterlösung bei offenen Fragen sperren). Siehe Edge Cases.

## User Stories
- Als **Lehrkraft** möchte ich zu meiner Einheit einen Link erzeugen, mit dem Kolleginnen und Kollegen die Lösungen sofort und ohne Anmeldung sehen, z. B. per E-Mail, im Messenger oder in einer Fachschafts-Gruppe.
- Als **Lehrkraft** möchte ich, dass der Link immer die aktuelle Fassung der Lösungen zeigt, damit ich nach einer Änderung keine neue Datei verschicken muss.
- Als **Lehrkraft** möchte ich den Link jederzeit abschalten, falls er an die falschen Leute (z. B. Azubis) gerät.
- Als **Lehrkraft** möchte ich auch zu einer Einheit aus dem Regal einen Lösungslink erzeugen, um sie z. B. mit einer Referendarin ohne Konto zu teilen.
- Als **Besitzerin** möchte ich, dass alle Lösungslinks auf mein Material ausgehen, wenn ich es aus dem Regal nehme oder lösche.
- Als **Empfänger/in des Links** möchte ich die Lösungen auf dem Handy lesen und drucken können.
- Als **Super-Admin** möchte ich alle Lösungslinks sehen und einzeln abschalten können.

## Acceptance Criteria

### A. Link erzeugen und verwalten (eigene Materialien)
- [ ] Im Fenster **„Teilen …“** einer interaktiven Seite steht der neue Abschnitt **„Lösungen (Link)“** unter „Für Azubis (Link)“.
- [ ] Der Abschnitt erklärt in einem Satz: „Wer diesen Link hat, sieht alle Lösungen dieser Seite ohne Anmeldung. Gib ihn nur an Lehrkräfte weiter.“
- [ ] Ist noch kein Link aktiv, steht dort der Umriss-Knopf **„Link erzeugen“**. Danach wird der Link angezeigt, in die Zwischenablage kopiert und „Link kopiert“ gemeldet.
- [ ] Bei aktivem Link zeigt der Abschnitt: den Link, „Link kopieren“, Aufrufe, letzter Aufruf und **„Link abschalten“** (rot, mit `AlertDialog`).
- [ ] Pro Material und Lehrkraft gibt es höchstens einen aktiven Lösungslink. Wer erneut „Teilen …“ öffnet, sieht denselben Link.
- [ ] Bei H5P-Material und bei Materialien, aus denen sich keine Lösungen ableiten lassen (siehe PROJ-136), fehlt der Abschnitt nicht, sondern ist gesperrt und nennt den Grund (z. B. „Nur bei Interaktiver Seite“ oder „Erst Änderungen übernehmen“).
- [ ] In „Meine Materialien“ steht bei einer Zeile mit aktivem Lösungslink in der zweiten Titelzeile der Text „Lösungen per Link an“. Das ist keine Pille.

### B. Link erzeugen und verwalten (Materialien aus dem Regal)
- [ ] Im ⋯-Menü einer Regal-Zeile steht **„Lösungen (Link) …“** neben „Lösungen ansehen“, wenn das Material eine interaktive Seite ist und sich Lösungen ableiten lassen.
- [ ] Bei **eigenen** Materialien öffnet der Eintrag denselben Link wie „Teilen …“ in „Meine Materialien“. Es entsteht kein zweiter Link.
- [ ] Bei fremden Materialien öffnet sich ein Fenster „Lösungen (Link)“ mit dem Satz: „Wer diesen Link hat, sieht alle Lösungen ohne Anmeldung. Der Link zeigt immer die aktuelle Fassung von <Name>. Nimmt <Name> das Material aus dem Regal, ist der Link aus.“ Darunter stehen „Link erzeugen“ (grün) und „Abbrechen“. Danach folgt dieselbe Verwaltung wie in A.
- [ ] Im Teilen-Dialog der Besitzerin steht unter „Fürs Kollegium (Regal)“ zusätzlich: „Wer das Material im Regal sieht, kann dazu auch einen Lösungslink erzeugen.“

### C. Was man über den Link sieht
- [ ] Der Link öffnet ohne Anmeldung eine Seite mit demselben Inhalt wie „Lösungen ansehen“ (PROJ-136): alle Aufgaben in der Reihenfolge der Einheit, mit Kapitel, Aufgabennummer, Fragestellung und Lösung, bei allen Aufgabentypen.
- [ ] Oben steht deutlich „Lösungen“ und der Titel der Einheit. Die Seite enthält keinen Namen und keine E-Mail einer Lehrkraft.
- [ ] Die Seite ist nur zum Lesen, gut auf dem Handy lesbar und hat den Knopf **„Drucken“** (hell auf weiß, ohne Bedienelemente).
- [ ] Die Seite zeigt immer die zuletzt übernommene Fassung des Materials. Nach „Änderungen übernehmen“ zeigt der nächste Aufruf die neuen Lösungen.
- [ ] Die Seite wird von Suchmaschinen nicht erfasst (`noindex`), und die Vorschau-Karte in Messengern verrät keine Lösung, nur „Lösungen: <Titel>“.
- [ ] Es gilt dieselbe Mengenbremse wie beim Azubi-Link.
- [ ] Der Code erfüllt dieselben Regeln wie in PROJ-67: mindestens 128 Bit Zufall, keine Material-ID und kein Name darin. Er hat nichts mit einem Azubi-Link zum selben Material gemein.
- [ ] Der Link führt nie in die Einheit selbst und nie in den Lehrkräfte-Bereich.

### D. Wann der Link ausgeht (sofort, ohne Zwischenspeicher)
Ein Lösungslink liefert „Dieser Link ist nicht mehr aktiv.“ (404), sobald einer dieser Fälle eintritt:
- [ ] Die Lehrkraft schaltet ihn ab, oder der Super-Admin schaltet ihn ab.
- [ ] Die Besitzerin löscht das Material.
- [ ] Bei Links auf fremde Materialien zusätzlich: Die Besitzerin stellt auf „Nur ich“, die Moderation nimmt das Material aus dem Regal, oder die Lehrkraft sieht das Material nicht mehr (gleiche Regeln wie PROJ-150, Abschnitt C).
- [ ] Die Lehrkraft mit dem Link oder die Besitzerin verliert die Lehrer-Rolle, oder ihr Konto wird gelöscht.
- [ ] Ein abgeschalteter Link bleibt aus, auch wenn das Material später wieder sichtbar wird. Es muss ein neuer erzeugt werden.
- [ ] Der Lösch-Dialog und das Umstellen auf „Nur ich“ sagen, dass dabei auch Lösungslinks abgeschaltet werden („…, auch die von Kolleginnen und Kollegen“, wenn es solche gibt).

### E. Überblick
- [ ] Die Link-Übersicht des Super-Admins zeigt auch Lösungslinks, erkennbar als Art „Lösungen“, mit Material, Besitzer, **Link von**, erzeugt am und Aufrufe. Jeder lässt sich dort abschalten.
- [ ] Im Regal trägt eine Zeile mit eigenem aktivem Lösungslink in der zweiten Titelzeile „Lösungen per Link an“.

### F. Begriffe und Hilfe
- [ ] „Lösungen (Link)“ kommt als Begriff in die Wörterliste (`docs/DESIGN.md`) und nach `src/lib/begriffe.ts`. `begriffe.test.ts` bleibt grün.
- [ ] Die Hilfetexte „Meine Materialien“ und „Regal des Kollegiums“ bekommen die Aufgabe „Lösungen per Link an Kolleginnen und Kollegen geben“ (höchstens 5 Schritte, Knopfnamen wörtlich). `hilfe-texte.test.ts` bleibt grün, danach `npm run hilfe:leseseite`.

## Edge Cases
- **Link gerät an Azubis:** Das lässt sich nicht verhindern (E3). Der Hinweis im Abschnitt warnt davor. Abschalten wirkt sofort. Was schon gesehen, gedruckt oder gespeichert wurde, lässt sich nicht zurückholen. Das sagt der `AlertDialog` beim Abschalten.
- **Material wurde im Baukasten geändert, aber nicht übernommen:** Der Link zeigt weiter die zuletzt übernommene Fassung.
- **Neue Fassung ohne auswertbare Lösungen** (z. B. nach Umbau): Der Link liefert den Hinweis aus PROJ-136 („Für diese Seite gibt es keine Lösungsansicht …“) statt einer leeren Liste. Er bleibt aber aktiv.
- **Aufgabe ohne hinterlegte Lösung / ohne richtig-falsch:** wie in PROJ-136 („Keine Lösung hinterlegt“, nichts erfunden).
- **Zwei Klicks oder zwei Tabs gleichzeitig:** Es bleibt genau ein aktiver Lösungslink je Material und Lehrkraft.
- **Besitzerin und Kollegin haben je einen Lösungslink:** zwei unabhängige Links. Jede sieht und schaltet nur ihren eigenen.
- **Azubi-Link und Lösungslink zum selben Material:** unabhängig. Abschalten des einen lässt den anderen an.
- **PROJ-138 (Musterlösung bei offenen Fragen erst nach Freigabe):** Der Lösungslink ist für Lehrkräfte gedacht und zeigt die Musterlösungen immer, auch wenn PROJ-138 sie in der Einheit sperrt. Das wird im Hinweissatz nicht extra erklärt.
- **Material wird umbenannt:** Der Link bleibt gleich, Seite und Vorschau-Karte zeigen den neuen Titel.
- **Datei fehlt im Speicher:** Der Link zeigt „Dieser Link ist nicht mehr aktiv.“, im Teilen-Fenster steht „Die Datei fehlt, der Link ist nicht aktiv.“
- **Sehr lange Einheit:** Die Seite lädt vollständig. Es gibt kein Blättern in Seiten, damit „Drucken“ alles erfasst.

## Nicht Teil dieser Spec
- Kennwort oder Ablaufdatum für den Link (bewusst nicht, E3/E4).
- Lösungen für Azubis in der Einheit freigeben → PROJ-137.
- Lösungslinks für H5P-Material.
- Benachrichtigung der Besitzerin, wenn eine Kollegin einen Lösungslink erzeugt (wie PROJ-150, E2: keine).

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
