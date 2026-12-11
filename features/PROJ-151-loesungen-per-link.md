# PROJ-151: Werkzeugkiste – Lösungen per Link teilen

## Status: Deployed
**Created:** 2026-12-10
**Last Updated:** 2026-12-10 (Deploy)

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
- [ ] Bei aktivem Link zeigt der Abschnitt: den Link, „Link kopieren“, Aufrufe, letzter Aufruf und **„Link abschalten“** (rot, mit `AlertDialog`). Es gibt keinen QR-Code (Tech Design A; mit dem Start von `/backend` übernommen).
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
- **Datei fehlt im Speicher:** Der Lösungslink bleibt an. Das Lösungsblatt wird aus dem gespeicherten Inhalt gebaut und braucht die Datei nicht (Tech Design D; mit dem Start von `/backend` übernommen). Erst wenn auch der Inhalt fehlt, zeigt der Link „Dieser Link ist nicht mehr aktiv.“
- **Sehr lange Einheit:** Die Seite lädt vollständig. Es gibt kein Blättern in Seiten, damit „Drucken“ alles erfasst.

## Nicht Teil dieser Spec
- Kennwort oder Ablaufdatum für den Link (bewusst nicht, E3/E4).
- Lösungen für Azubis in der Einheit freigeben → PROJ-137.
- Lösungslinks für H5P-Material.
- Benachrichtigung der Besitzerin, wenn eine Kollegin einen Lösungslink erzeugt (wie PROJ-150, E2: keine).

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Stand:** 2026-12-10 · mit dem Start von `/backend` übernommen, samt beiden Abweichungen (kein QR-Code, Link bleibt bei fehlender Datei an); ausdrückliche Bestätigung steht noch aus

### Überblick
Es entsteht **kein neues System**. Zwei fertige Teile werden zusammengesteckt:
- der **Azubi-Link** (PROJ-67/150): Tabelle der Links, Codes, Mengenbremse, Abschalten, Ausgeh-Regeln fürs Regal, Link-Übersicht
- das **Lösungsblatt** (PROJ-136): Der Kern baut bei jedem Abruf frisch eine schlichte Seite ohne Skripte mit allen Aufgaben und Lösungen

Der Link bekommt eine **Art**: „Azubis“ (wie bisher) oder „Lösungen“. Alles, was es für Links schon gibt, gilt damit automatisch auch für Lösungslinks, vor allem die Regeln aus PROJ-150, wann ein Regal-Link ausgeht.

### A) Oberfläche (Bausteine)

```
Meine Materialien
+-- Zeile: 2. Titelzeile NEU „Lösungen per Link an“ (Text, keine Pille)
+-- ⋯-Menü → „Teilen …“
    +-- Teilen-Fenster (PROJ-143)
        +-- Fürs Kollegium (Regal)      … NEU Satz: „… kann dazu auch einen Lösungslink erzeugen.“
        +-- Für Azubis (Link)           (unverändert)
        +-- NEU Lösungen (Link)
            +-- Hinweissatz „Wer diesen Link hat, sieht alle Lösungen …“
            +-- vorher: „Link erzeugen“ (Umriss)
            +-- nachher: Link-Feld · „Link kopieren“ · Aufrufe · letzter Aufruf · „Link abschalten“ (rot → AlertDialog)
            +-- gesperrt mit Grund: „Nur bei Interaktiver Seite“ / „Erst Änderungen übernehmen“

Regal des Kollegiums
+-- Zeile: 2. Titelzeile NEU „Lösungen per Link an“
+-- ⋯-Menü: Lösungen ansehen · NEU „Lösungen (Link) …“ · Herunterladen · Kopie bearbeiten · Für Azubis (Link) …
+-- NEU Fenster „Lösungen (Link)“ (dasselbe Link-Fenster wie PROJ-150, Art „Lösungen“)

Link-Übersicht des Super-Admins
+-- Spalte „Material“: 2. Zeile NEU „Lösungen“ bzw. „Für Azubis“ (Text)

Öffentliche Seite /l/<code>   (NEU, ohne Anmeldung)
+-- Lösungsblatt: „Lösungen: <Titel>“ · Kapitel · Aufgabe · Frage · Lösung
+-- Knopf „Drucken“
```

- **Ein Link-Baustein:** Das bestehende Link-Feld und Link-Fenster (`link-fuer-alle`) bekommen neben der Quelle (eigen | Regal) die **Art** (Azubis | Lösungen). Die Art bestimmt Überschrift, Hinweissatz und Wörter. Abschalten, Zähler und Kopieren bleiben gleich. Es wird keine zweite Optik gebaut.
- **Kein QR-Code beim Lösungslink:** Ein QR-Code wird oft an die Wand geworfen. Dort scannen ihn die Azubis zuerst. Kollegen bekommen den Link per Nachricht.
- Nach Erzeugen oder Abschalten wird nur die betroffene Zeile aktualisiert, wie beim Azubi-Link.

### B) Daten (in Worten)

**Link (bestehende Tabelle, erweitert)**
- NEU: **Art** („Azubis“ oder „Lösungen“). Alle bestehenden Links sind „Azubis“.
- Regel neu: höchstens **ein aktiver Link je Material, Ersteller und Art**. Auch zwei gleichzeitige Klicks ergeben nur einen Link.
- Alles andere bleibt: Code (128 Bit Zufall), Material, Ersteller, Regal-Freigabe, Aufrufe, letzter Aufruf, abgeschaltet am/von.

**Listen**
- „Meine Materialien“ und „Regal“ liefern je Zeile zusätzlich „mein Lösungslink an“ (ja/nein).
- Die Zahl fremder Links für die Lösch-Rückfrage und für „Nur ich“ zählt Lösungslinks mit.
- Die Link-Übersicht liefert die Art mit.

Es gibt keine neue Tabelle. Gespeichert wird weiterhin **kein Lösungsblatt**. Es entsteht bei jedem Aufruf frisch.

### C) Die öffentliche Seite `/l/<code>`
1. **Eigene Adresse** statt `/s/`: Ein Azubi-Code öffnet nie die Lösungen, ein Lösungscode nie die Einheit. Die Nachschlag-Prüfung bekommt die Art mit und liefert nur bei passender Art ein Ergebnis. Sonst kommt dasselbe „Dieser Link ist nicht mehr aktiv.“ (404) wie bei jedem ungültigen Code.
2. **Prüfung bei jedem Aufruf** (aus PROJ-150 übernommen): Link aktiv, Material vorhanden, Besitzerin und Erstellerin haben die Lehrer-Rolle, bei Regal-Links ist die Freigabe noch da und die Erstellerin sieht das Material jetzt. Kein Zwischenspeicher.
3. **Blatt bauen:** Der Server liest die zuletzt übernommene Fassung des Materials und lässt den Kern das Lösungsblatt bauen, genau wie bei „Lösungen ansehen“. Die Hinweise aus dem Fenster (z. B. „Datei hat einen anderen Stand“) erscheinen **nicht**. Sie sind nur für die Lehrkraft im Fenster gedacht, und das Blatt mischt nie zwei Stände.
4. **Antwort:** das fertige Blatt als Seite. `noindex`, kein Zwischenspeicher, kein Referrer. Der Seitentitel und die Vorschau-Karte in Messengern lauten nur „Lösungen: <Titel>“, ohne Beschreibungstext.
5. **Skripte:** Das Blatt bleibt ohne Skripte, und die Sicherheitsregeln der Seite verbieten jedes Skript und jedes Nachladen. Einzige Ausnahme ist der Knopf „Drucken“: ein fest eingebautes, winziges Stück, das die Seite namentlich erlaubt (über eine Prüfsumme). Fremder Text im Blatt kann sich das nicht zunutze machen.
6. **Mengenbremse:** dieselbe wie bei `/s/`, je Link. Ein Blatt zu bauen kostet den Kern einige Sekunden. Die Bremse schützt ihn vor vielen Aufrufen.
7. **Zählen:** Aufrufe und letzter Aufruf zählen wie beim Azubi-Link, danach im Hintergrund.
8. Die Anmelde-Schranke lässt `/l/` durch, wie `/s/`.

### D) Wann ein Lösungslink ausgeht
Hier kommt nichts Neues hinzu. Weil der Lösungslink in derselben Tabelle steht, gelten alle Abschalt-Regeln aus PROJ-67 und PROJ-150 unverändert:
- Abschalten durch die Lehrkraft oder den Super-Admin
- Material gelöscht (der Link verschwindet mit ihm)
- Rolle verloren, Konto gelöscht
- Regal-Links: „Nur ich“, Entnahme, Stufe/Bereich/Personen geändert, Fächer der Lehrkraft geändert. Die Links gehen endgültig aus, auch wenn die Sichtbarkeit zurückkommt.

**Abweichung zur Spec (Vorschlag):** Fehlt die fertige Datei im Speicher, bleibt der Lösungslink **an**. Das Lösungsblatt wird aus dem gespeicherten Inhalt gebaut und braucht die Datei nicht (PROJ-136, „Datei fehlt: Blatt aus dem Inhalt“). Erst wenn auch der Inhalt fehlt, zeigt der Link „Dieser Link ist nicht mehr aktiv.“ Der Edge Case „Datei fehlt“ in der Spec wird entsprechend angepasst.

### E) Schnittstellen
- **Erweitert:** Link eines eigenen Materials (lesen, erzeugen, abschalten) und Link zu einem Regal-Eintrag bekommen die Angabe **Art**. Ohne Angabe gilt „Azubis“, damit die ausgerollte App unverändert weiterläuft.
- **Beim Erzeugen eines Lösungslinks** prüft die Datenbank zusätzlich: Interaktive Seite, schon einmal übernommen, Inhalt vorhanden. Bei Regal-Einträgen gelten dieselben Sichtbarkeitsprüfungen wie in PROJ-150.
- **Erweitert:** Listen „Meine Materialien“ und „Regal“ (Feld „mein Lösungslink an“), Link-Übersicht (Art), Zahl fremder Links.
- **NEU:** öffentliche Seite `/l/<code>` (siehe C).

### F) Begründete Entscheidungen
- **Art an der bestehenden Tabelle statt neuer Tabelle:** Die Ausgeh-Regeln aus PROJ-150 sind der aufwendigste und heikelste Teil. Sie gelten so ohne eine Zeile Doppelarbeit. Dasselbe gilt für Admin-Übersicht, Abschalten, Mengenbremse und Zähler.
- **Eigene Adresse `/l/`:** Getrennte Wege sind leichter zu prüfen als eine Seite, die je nach Art zwei verschiedene Dinge ausliefert. Ein Fehler bei der Art kann so nie Lösungen an einem Azubi-Link zeigen.
- **Frisch statt gespeichert:** wie PROJ-136. Der Link zeigt immer den aktuellen Stand, und Abschalten wirkt sofort. Der Preis sind einige Sekunden Ladezeit je Aufruf. Bei Lösungen, die man einmal öffnet und liest, ist das vertretbar.
- **Verhältnis zu PROJ-150, E:** Dort steht, ein Regal-Link gibt keine Lösungen frei. Das betrifft den Azubi-Link und bleibt so. Der Lösungslink ist eine eigene Art mit eigenem Code und ändert daran nichts.
- **Verhältnis zu PROJ-138:** Das Lösungsblatt zeigt Musterlösungen offener Fragen aus dem gespeicherten Inhalt, also auch dann, wenn PROJ-138 sie aus der Schülerfassung nimmt (wie in der Spec gewünscht).

### G) Abhängigkeiten / Pakete
- Keine neuen Pakete.
- Eine Datenbank-Änderung (mit Rückweg): Art an der Link-Tabelle, angepasste Eindeutigkeit, Art in den Link-Funktionen, in der Nachschlag-Prüfung, in den Listen und in der Übersicht.
- Der Kern bleibt unverändert. Das Lösungsblatt aus PROJ-136 wird nur von einer weiteren Stelle abgerufen.

### H) Tests (Plan)
- **Datenbank:** je Material, Lehrkraft und Art ein Link. Azubi- und Lösungslink sind unabhängig. Ein Azubi-Code findet mit Art „Lösungen“ nichts, und umgekehrt. Alle Ausgeh-Fälle aus PROJ-150 gelten auch für Lösungslinks. Kein Lösungslink bei H5P oder nie übernommenem Material.
- **Öffentliche Seite:** gültig → Blatt. Abgeschaltet, falsche Art oder Unsinn → überall gleiches 404. Keine Fenster-Hinweise im Blatt. Kein Name. `noindex`. Nur das erlaubte Druck-Skript. Mengenbremse greift.
- **Schnittstellen:** ohne Art verhalten sie sich wie bisher. Ohne Anmeldung kommt 401. Fremde Lehrkraft ohne Sichtbarkeit bekommt 404.
- **Oberfläche:** Abschnitt im Teilen-Fenster mit Sperrgründen, Regal-Menüpunkt, kein QR-Code beim Lösungslink, Text „Lösungen per Link an“, Begriffs- und Hilfetext-Tests.

### I) Umfang, Reihenfolge, Modellwahl
1. **Backend** (`/backend`): Datenbank-Änderung, Schnittstellen, öffentliche Seite `/l/`. → **Opus** (Sicherheit: öffentliche Seite, Rechte, Art-Trennung)
2. **Frontend** (`/frontend`): Link-Baustein mit Art, Teilen-Abschnitt, Regal-Menü, Zeilentexte, Übersicht, Begriffe, Hilfe. → **Sonnet**
3. **QA** (`/qa`): Schwerpunkt Art-Trennung, Ausgehen, keine Lösungen am Azubi-Link. → **Opus**

## Umsetzung (Backend, 2026-12-10)

**Datenbank** (`supabase/migrations/20261210_proj151_loesungslinks.sql`, Rückweg `…_down.sql`). **Live eingespielt am 2026-12-10** als `proj151_loesungslinks` (Projekt „Spedilern App“), mit Zustimmung des Nutzers.
- Live geprüft: Vorher-Stand = PROJ-150. Nachher: Spalte `art`, neuer Eindeutigkeits-Index, alle Funktionen mit `p_art`. `loesungslink_nachschlagen` nur für den Server-Schlüssel (nicht `anon`, nicht `authenticated`). Die 2 aktiven Azubi-Links sind unverändert `azubis`.
- Live-Funktionstest mit einem echten Lehrkraft-Material in einer Transaktion: Lösungslink erzeugt (48 Zeichen), zweimal erzeugen = derselbe, Azubi-Link unberührt, `/l/` findet ihn, `/s/` nicht, unbekannte Art → Fehler, Abschalten wirkt nur auf den Lösungslink. Danach geprüft: kein Testlink in der Datenbank geblieben.
- `werkzeug_links.art` (`azubis` | `loesungen`, Vorgabe `azubis`, mit Prüfregel). Eindeutigkeit jetzt je Material, Ersteller **und Art** (`werkzeug_links_ein_aktiver_je_art_idx`).
- `link_lesen / link_erzeugen / link_abschalten` und `regal_link_lesen / _erzeugen / _abschalten` haben den zusätzlichen Parameter `p_art` (Vorgabe `azubis`). Die ausgerollte App ruft sie ohne Art auf und läuft unverändert weiter. Unbekannte Art = Fehler, nie stillschweigend `azubis` (`link_art_pruefen`).
- `link_loesungen_moeglich`: dieselbe Regel wie „Lösungen ansehen“ (fertig, Interaktive oder eigene Seite, gespeicherter Inhalt). Ein Lösungslink braucht **keine** HTML-Datei.
- `link_nachschlagen` (`/s/`) findet nur `azubis`. **Neu** `loesungslink_nachschlagen` (`/l/`) findet nur `loesungen` und liefert Titel, Werkzeug, Inhalt und Einstellungen für den Kern. Beide prüfen bei jedem Aufruf Rolle von Besitzerin und Erstellerin und bei Regal-Links die Sichtbarkeit (wie PROJ-150). Nur mit dem Server-Schlüssel aufrufbar.
- `link_admin_liste` liefert `art`. `regal_liste` liefert `mein_loesungslink`. `mein_link` und der Filter „Nur mit meinem Link“ zählen nur noch Azubi-Links.
- Die Abschalt-Auslöser aus PROJ-67/150 und `link_fremde_anzahl` fragen nicht nach der Art und gelten damit unverändert für beide Arten.
- **Lokal geprüft** (Postgres 16 im Container, Minimal-Schema, Migrationen 67 → 150 → 151): je Material, Person und Art ein Link; zweimal erzeugen = derselbe Link; ohne Art = Azubi-Link; Azubi-Code findet keine Lösungen und umgekehrt; H5P, fehlender Inhalt und unbekannte Art → Fehler; Kollege aus dem Regal bekommt eigenen Lösungslink; Besitzerin im Regal = derselbe Link; Abschalten trifft nur die eine Art; Stufe weg und zurück → Lösungslink bleibt aus; Azubi-Konto → „Nicht erlaubt“; Rollenentzug → alles aus; Admin-Übersicht zeigt die Art; Rückweg entfernt die Art und lässt Azubi-Links an; erneutes Einspielen geht.

**Schnittstellen**
- `GET/POST/DELETE /api/admin/werkzeugkiste/ablaeufe/:id/link?art=loesungen` und `…/regal/:id/link?art=loesungen`. Ohne `art` gilt `azubis`, unbekannte Art → 400. Beim Erzeugen eines Lösungslinks für eigenes Material prüft die Route vorab „nur Interaktive Seite“ und „Inhalt vorhanden“ (409 mit Satz aus PROJ-136). Im Regal sperrt eine fehlende Datei nur noch den Azubi-Link; beim Lösungslink ist `dateiFehlt` immer `false`.
- `GET /api/admin/werkzeugkiste/materialien`: `oeffentlich` und der Filter „Nur öffentliche“ zählen nur Azubi-Links, neu `loesungsLink: true`. Der Hinweis im Übernehmen-Dialog (`geteiltStatus`) zählt nur Azubi-Links.
- `GET /api/admin/werkzeugkiste/regal`: neu `meinLoesungslink`. `GET /api/admin/werkzeugkiste/links`: neu `art`.

**Öffentliche Seite `/l/<code>`** (`src/app/l/[code]/route.ts`, `src/lib/werkzeugkiste-loesungslink-server.ts`)
- Anmelde-Schranke lässt `/l/` durch (`src/proxy.ts`). Gleiche Mengenbremse wie `/s/`. Ungültig, abgeschaltet, falsche Art oder ohne Inhalt → dasselbe 404. Kern nicht erreichbar → ruhige Seite mit 503, ohne technischen Text.
- Das Blatt baut der Kern bei jedem Aufruf frisch (`baueLoesungsblatt`, aus `loesungsblattAntwort` herausgelöst; „Lösungen ansehen“ nutzt dieselbe Funktion). Die Hinweise aus dem Fenster der Lehrkraft gehen nie nach außen.
- Vor der Auslieferung: Sicherheitsregel im Dokument und vorsorglich jedes Skript entfernt, Titel „Lösungen: <Titel>“ (maskiert), `noindex`, oben eine Leiste mit „Drucken“ (beim Drucken ausgeblendet).
- Kopfzeilen: Sandbox ohne `allow-same-origin`, `script-src` nur mit der Prüfsumme des Druck-Skripts, kein Nachladen, keine Formulare, nur eingebettete Bilder, `no-store`, `noindex`, kein Referrer.

**Tests:** `src/app/l/[code]/route.test.ts` (Auslieferung, Art-Trennung, 404-Fälle, 503, Mengenbremse, Druck-Skript und Prüfsumme, Maskierung) und `src/app/api/admin/werkzeugkiste/loesungslink.test.ts` (Art bei allen Link-Routen, 400/401/404/409, Datei fehlt, Listen, Admin-Übersicht). Bestehende Tests erwarten jetzt `p_art: 'azubis'`.

**Reihenfolge beim Livegang:** Erst die Migration einspielen, dann die App ausrollen. Die neue App fragt `werkzeug_links.art` ab, die es vorher nicht gibt. Die alte App läuft mit der neuen Datenbank weiter.

**Offen für `/frontend`:** erledigt, siehe unten.

## Umsetzung (Frontend, 2026-12-10)

- **Link-Baustein mit Art** (`link-fuer-alle.tsx`): `LinkFeld` und `LinkDialog` nehmen `art` ('azubis' als Vorgabe, 'loesungen'). Beim Lösungslink:
  - Adresse unter `/l/<code>` (`linkAdresse(…, art)`), Feld „Dein Lösungslink“, kein QR-Code.
  - Kein Lernfortschritts- und kein Datenschutz-Satz. Abschalten fragt mit dem Satz, dass Gesehenes und Gedrucktes nicht zurückkommt.
  - Im Teilen-Fenster ist „Link erzeugen“ ein Umriss-Knopf. Im eigenen Fenster aus dem Regal ist er grün, mit „Abbrechen“.
- **API-Aufrufe** (`werkzeugkiste-api.ts`): Alle Link-Funktionen nehmen `art`; bei 'loesungen' hängen sie `?art=loesungen` an.
- **Teilen-Fenster** (`teilen-dialog.tsx`):
  - Neuer Abschnitt „Lösungen (Link)“ unter „Für Azubis (Link)“, gesteuert über `loesungslinkGesperrt`:
    - `null` heißt möglich.
    - Ein Text heißt gesperrt: Der Grund steht mit Schloss da, ohne Knopf.
    - Fehlt das Feld, fehlt der Abschnitt.
  - Unter „Fürs Kollegium (Regal)“ folgt der Satz „… kann dazu auch einen Lösungslink erzeugen.“, wenn der Lösungslink möglich ist.
  - `linkGeaendert` meldet die Art mit.
- **Meine Materialien:**
  - Teilen übergibt den Sperrgrund nach der Regel von „Lösungen ansehen“: „Erst Änderungen übernehmen“ oder „Nur bei Interaktiver Seite“.
  - Neue Zeile „Lösungen per Link an“ unter dem Titel, als Text und keine Pille.
  - Der Lösch-Dialog nennt den eigenen Lösungslink, oder beide Links, wenn beide an sind.
  - Der Filter „Nur öffentliche“ meint weiter nur Azubi-Links.
- **Schritt „Fertig“:** Bei der Interaktiven Seite zeigt das Teilen-Fenster den Abschnitt. Der Knopf „Link kopieren“ bleibt beim Azubi-Link.
- **Regal:**
  - Im ⋯-Menü steht „Lösungen (Link) …“ direkt nach „Lösungen ansehen“, nach derselben Regel (`hatLoesungen`). Bei eigenen Materialien öffnet er denselben Link.
  - Die zweite Titelzeile zeigt „Lösungen per Link an“ (`meinLoesungslink`).
- **„Nur ich“ und Löschen bei fremden Links:** `fremdeLinksHinweis` sagt jetzt „Alle Links zu diesem Material (für Azubis und für Lösungen) …, auch die von Kolleginnen und Kollegen.“ Die Zahl vom Server zählt beide Arten.
- **Link-Übersicht:**
  - Die zweite Titelzeile nennt die Art: „Für Azubis“ oder „Lösungen“.
  - Die Überschrift heißt jetzt „Links ohne Anmeldung“, der Leerzustand „Keine Links.“
  - Die Abschalt-Rückfrage nennt die Art.
- **Begriffe und Hilfe:**
  - `BEGRIFFE.loesungenLink` und eine Zeile in der Wörterliste von `docs/DESIGN.md`.
  - Je Seite sind höchstens 5 Aufgaben erlaubt, deshalb kamen keine neuen Aufgaben dazu. Bestehende wurden umgebaut:
    - Meine Materialien: „Lösungen ansehen und an Kolleginnen und Kollegen geben“ ersetzt „Lösungen ansehen“.
    - Regal: „Per Link teilen: mit Azubis oder die Lösungen mit Kolleginnen und Kollegen“ ersetzt „Material aus dem Regal mit Azubis teilen“.
  - `npm run hilfe:leseseite` ist gelaufen.
- **Tests:**
  - Neuer Block „Lösungslink (PROJ-151)“ in `link-fuer-alle.test.tsx`:
    - Hinweis, Umriss-Knopf, Adresse `/l/`, kein QR-Code, Abschalten.
    - Regal-Fenster, Teilen-Abschnitt (Reihenfolge, Satz, gesperrt).
    - Zeilentext und Lösch-Hinweis, Art in der Übersicht.
  - Neuer Test in `regal-reiter.test.tsx`: Menüpunkt öffnet die Art „Lösungen“ und markiert die Zeile.
  - `werkzeugkiste-regal-liste.test.ts`: Menü-Reihenfolge und Untertitel.
  - Bestehende Erwartungen nennen jetzt die Art `'azubis'`.

## QA Test Results

**Datum:** 2026-12-10 · **Ergebnis:** bestanden. Kritisch 0 · hoch 0 · mittel 0 · niedrig 2 (beide behoben, siehe unten).

### Abnahmekriterien
| Bereich | Kriterien | Ergebnis | Geprüft durch |
|---|---|---|---|
| A. Eigene Materialien | 7 | ✅ 7/7 | Vitest (Abschnitt, Satz, Umriss-Knopf, Kopieren, kein QR-Code, Abschalten mit Rückfrage, gesperrt mit Grund, Zeilentext), Datenbank (ein Link je Material, Person und Art) |
| B. Aus dem Regal | 4 | ✅ 4/4 | Vitest (Menüpunkt direkt nach „Lösungen ansehen“, Fenster mit Namen, grün + „Abbrechen“, Satz unter „Fürs Kollegium (Regal)“), Datenbank (eigenes Material = derselbe Link) |
| C. Öffentliche Seite | 8 | ✅ 8/8 | Vitest `l/[code]/route.test.ts`, Browser-Prüfung der Seite (siehe Sicherheit), Playwright |
| D. Wann der Link ausgeht | 6 | ✅ 6/6 | Datenbank (Backend-Prüfung lokal und live: Abschalten, Löschen, „Nur ich“, Entnahme, Sichtbarkeit, Rollenentzug, bleibt aus), Vitest (Lösch- und „Nur ich“-Hinweis) |
| E. Überblick | 2 | ✅ 2/2 | Vitest (Art „Lösungen“ in der Übersicht, Zeilentext im Regal) |
| F. Begriffe und Hilfe | 2 | ✅ 2/2 | `begriffe.test.ts`, `hilfe-texte.test.ts` (Knopfnamen wörtlich), Leseseite neu erzeugt |

**Edge Cases:** Zwei Klicks bzw. zwei Tabs (eindeutiger Index), Besitzerin und Kollegin je ein Link, Azubi- und Lösungslink unabhängig, Datei fehlt (Lösungslink bleibt an), Kern nicht erreichbar (503 ohne Technik-Text): alle ✅.

### Automatische Tests
- Vitest: 428 Dateien, 5851 von 5852 grün. Einziger Fehlschlag: `bulk-account-import.test.tsx` (PROJ-62, nicht berührt). Er tritt nur unter Last im Gesamtlauf auf; allein laufen alle 20 Tests grün.
- Playwright `tests/PROJ-151-loesungen-per-link.spec.ts` (neu, 10 Tests) plus die PROJ-150-Spec zur Kontrolle: 32 von 32 grün, Desktop und Handygröße. Geprüft werden:
  - alle Link-Schnittstellen mit `?art=loesungen` ohne Anmeldung: 401, nichts verraten;
  - unbekannte Art ohne Anmeldung: auch 401;
  - ungültiger Lösungslink: 404 „nicht mehr aktiv“ mit `noindex` und `no-store`, ohne Umleitung zum Login;
  - Link-Übersicht ohne Anmeldung: 401.
- `tsc` sauber, ESLint auf den geänderten Dateien sauber.

### Sicherheit (Red Team)
- **Öffentliche Seite im echten Chromium:** Die Ausgabe von `oeffentlichesLoesungsblatt` lief mit den echten Kopfzeilen über einen kleinen Server, gefüttert mit einem präparierten Blatt. Es enthielt:
  - eine eigene, offene Sicherheitsregel im Dokument;
  - `<script>` und `<SCRIPT >`;
  - `onerror`/`onload`/`onclick`;
  - ein fremdes Bild, einen `iframe`, ein Formular;
  - einen Titel mit `"<script>`.

  Ergebnis bei 1440 und 375 px:
  - 0 von 5 Skripten liefen. Der Titel erscheint als Text.
  - Die Seite hat eine fremde Herkunft (`origin = null`), `document.cookie` wirft einen Fehler. Die Anmeldung der App ist von dort nicht erreichbar.
  - Das fremde Bild wird von der Sicherheitsregel geblockt (`csp`).
  - „Drucken“ ruft `window.print()` auf, der Knopf ist 44 px hoch, und beim Drucken ist die Leiste ausgeblendet.
  - Kein seitliches Scrollen bei 375 px.
- **Rechte:**
  - `loesungslink_nachschlagen` und `link_aufruf_zaehlen` sind weder für `anon` noch für `authenticated` ausführbar, nur für den Server.
  - Erzeugen geht nur mit Lehrer-Rolle, im Regal nur bei Sichtbarkeit. Das ist in der Datenbank geprüft, live.
  - `link_fremde_anzahl` zählt beide Arten, deshalb stimmt der Hinweis bei „Nur ich“ und beim Löschen.
- **Code:** 48 Hex-Zeichen Zufall, ohne Bezug zum Azubi-Code. Ein Azubi-Code findet unter `/l/` nichts, und umgekehrt.
- **Mengenbremse:** wie bei `/s/` je Adresse und Code. Jeder Aufruf baut das Blatt neu beim Kern (gewollt: immer aktuell, Abschalten wirkt sofort).

### Gefundene Fehler
- **BUG-1 (niedrig, behoben) – Gleich lautende Knöpfe im Teilen-Fenster:**
  - Sind Azubi-Link und Lösungslink beide an, stehen „Link kopieren“ und „Link abschalten“ je zweimal mit gleichem Namen im Fenster.
  - Sehende ordnen sie über die Überschriften zu, ein Screenreader liest bei der Knopf-Liste aber zweimal dasselbe.
  - Vorschlag: unsichtbarer Zusatz „: Lösungen“ bzw. „: Azubis“ (`sr-only`).
  - Nachstellen: Interaktive Seite → **Teilen …** → beide Links erzeugen → Knopf-Liste im Screenreader.
- **BUG-2 (niedrig, behoben) – Vorschau-Karte hängt vom Blatt des Kerns ab:**
  - Die Seite setzt den Titel „Lösungen: <Titel>“, entfernt aber keine `description`- oder `og:`-Angaben aus dem Blatt.
  - Heute liefert der Kern keine solchen Angaben, die Karte zeigt nur den Titel.
  - Fügt der Kern später eine Beschreibung mit Lösungstext hinzu, stünde sie in der Messenger-Vorschau.
  - Vorschlag: diese Angaben in `oeffentlichesLoesungsblatt` vorsorglich entfernen.

**Behebung (2026-12-10):**
- BUG-1: Beim Lösungslink tragen „Link kopieren“ und „Link abschalten“ den unsichtbaren Zusatz „: Lösungslink“. Sichtbar bleibt der Text gleich. Test: `link-fuer-alle.test.tsx` („BUG-1 …“).
- BUG-2: `oeffentlichesLoesungsblatt` entfernt `description`-, `og:`- und `twitter:`-Angaben sowie Weiterleitungen per `meta refresh`. Test: `l/[code]/route.test.ts` („BUG-2 …“).
- Nachprüfung: 1667 Vitest-Tests der betroffenen Bereiche grün, `tsc` und ESLint sauber.

**Hinweis ohne Fehler:** Chromium baut für Adressen im Blatt vorab Verbindungen auf, bevor die Regel greift. Daten gehen dabei nicht hinaus. Das Blatt kommt nur vom eigenen Kern.

### Nicht geprüft (Grenzen dieser Umgebung)
- **Oberfläche mit echter Anmeldung:** keine Supabase-Schlüssel im Container. Teilen-Fenster, Regal-Menü und Übersicht sind über Vitest/jsdom geprüft, nicht in einem angemeldeten Browser.
- **Lösungsblatt vom echten Kern:** Der Kern ist hier nicht erreichbar. Inhalt und Aufbau des Blatts sind in PROJ-136 abgenommen.
- **Firefox und Safari:** nicht installiert. Die Handy-Größe lief in Chromium.

**Empfehlung:** Bereit für den Livegang (keine kritischen oder hohen Fehler). Nach dem Ausrollen einmal mit einem echten Konto testen:
- Lösungslink erzeugen;
- in einem privaten Fenster öffnen;
- drucken;
- abschalten.

## Deployment

**Live seit 2026-12-10** auf https://spedilern.vercel.app und https://touristiklern.vercel.app, Deployment `dpl_3be2q5xgvTQar6odBMot7BMi1EcG`, Commit `acdfe83` (über den Push auf `main`).

**Reihenfolge:** Die Datenbank-Änderung `20261210_proj151_loesungslinks` lief vorher, live als `proj151_loesungslinks`. Spalte `werkzeug_links.art` und Migration sind vor dem Ausrollen erneut geprüft. Keine neuen Umgebungsvariablen und keine neue Abhängigkeit.

**Vor dem Ausrollen:**
- Produktions-Build lokal grün, `/l/[code]` als Funktion gebaut.
- Lint: nur die 2 bekannten Fehler aus anderen Dateien (Shop-Test, Quizrunde).
- Keine Geheimnisse im Unterschied zu `main`.

**Nach dem Ausrollen:**
- Build auf Vercel grün, Status Ready.
- Aliase `spedilern.vercel.app` und `touristiklern.vercel.app` gesetzt.
- `/l/gibt-es-nicht-151`: 404 „Dieser Link ist nicht mehr aktiv.“ mit `noindex`, `no-store`, Sandbox, ohne Umleitung zum Login.
- `…/link?art=loesungen` ohne Anmeldung: 401.
- Keine Laufzeitfehler.

**Nicht geprüft:** echter Ablauf mit Lehrkraft-Konto, also Lösungslink erzeugen, im privaten Fenster öffnen, drucken und abschalten. Das bitte einmal von Hand nachholen.

**Rollback:** Vercel → Deployments → `dpl_AV2WcWG4kaUKiZXLfL6BdVn5qRMd` (PROJ-128, Stand vor PROJ-151) → „Promote to Production“.
- Die Datenbank kann bleiben: Die alte App ruft die Link-Funktionen ohne `p_art` auf, das ergibt `azubis` wie bisher.
- Bestehende Lösungslinks sind dann nicht mehr erreichbar, weil es `/l/` in der alten App nicht gibt.
- Ganz zurück: `20261210_proj151_loesungslinks_down.sql` einspielen. Das schaltet Lösungslinks ab und stellt den Stand von PROJ-150 her.
