# PROJ-129: Quiz-Varianten – Richtig/Falsch, Rauswerfen, Joker & Wette

## Status: Deployed
**Created:** 2026-11-23
**Last Updated:** 2026-11-23
**Priorität:** P1

## Dependencies
- **Requires:** PROJ-3 (Daily Learning Session / Quiz) – das normale Quiz (`/quiz`) bekommt die Varianten
- **Requires:** PROJ-4 (XP & Level) und PROJ-19 (Blitzrunde & Frachtmünzen) – Wertung in XP und Münzen, die Blitzrunde wird umgebaut
- **Requires:** PROJ-21 (Antwortschlüssel) – der Server entscheidet über richtig/falsch, nie der Browser
- **Berührt:** PROJ-14 (Lücken schließen) – Wann eine Antwort eine Lücke öffnet oder schließt, ändert sich nur für Varianten (siehe Wertung); der Modus selbst bleibt reines Multiple-Choice
- **Berührt:** PROJ-74 (schwierigste Fragen) – Antworten aus Varianten fließen schwächer in die Statistik ein
- **Bleibt unverändert:** PROJ-11 (Prüfungssimulation), PROJ-21/27 (Leistungsnachweise), PROJ-72 (Frage melden)
- **Später, nicht Teil dieser Spec:** „Tagesrunde“ als eigener Modus (siehe „Nicht Teil dieser Spec“)

## Hintergrund

Das Spielspaß-Audit (PROJ-17) zeigt: In der Session selbst stimmt alles (Trefferquote 69,5 %, 51 % freiwillige Zweitrunden). Trotzdem soll das Quiz abwechslungsreicher werden, ohne dass dafür neue Fragen geschrieben werden müssen.

**Grundsatz:** Jede Frage bleibt eine Multiple-Choice-Frage in der Datenbank (1 richtige, 3–4 falsche Optionen, Erklärung). Die Varianten sind nur eine **andere Darstellung derselben Frage**. Multiple-Choice bleibt die Grundstruktur des Quiz.

Befund aus dem Bestand (Stichprobe 1000 Fragen): fast alle Fragen haben genau 5 Optionen und immer eine Erklärung. Damit sind Richtig/Falsch und Rauswerfen ohne neue Inhalte möglich.

## Entscheidungen (mit dem Nutzer am 2026-11-23 festgelegt)

| Thema | Entscheidung |
|---|---|
| Einbau | Varianten kommen **eingestreut ins normale Quiz** (`/quiz`), keine feste „Tagesrunde“ |
| Blitzrunde | Wird **komplett Richtig/Falsch** |
| Wann eine Frage als Variante erscheinen darf | Nur Fragen, die der Spieler **mindestens 1× klassisch (MC) richtig** beantwortet hat. Neue und nie gekonnte Fragen kommen immer als MC |
| Wette | **Freiwillig auf die letzte Frage** der Runde: Der Rundenbonus wird eingesetzt, richtig = verdoppelt, falsch = Bonus weg. Nie ein Verlust unter den Münzstand vor der Runde |
| Joker | **Ja, dabei:** kleiner Rauswerfen-Joker gegen Frachtmünzen bei MC-Fragen |
| Unverändert | Lücken schließen, Prüfungssimulation, Leistungsnachweise bleiben reines MC |

## User Stories
- Als **Azubi** möchte ich im Quiz nicht nur Multiple-Choice-Fragen sehen, sondern ab und zu schnelle Richtig/Falsch-Fragen, damit die Runde abwechslungsreich bleibt.
- Als **Azubi** möchte ich bei manchen Fragen die falschen Antworten wegstreichen, damit ich mich aktiver mit den Optionen beschäftigen muss und es sich wie ein kleines Spiel anfühlt.
- Als **Azubi** möchte ich vor der letzten Frage meinen Rundenbonus riskieren können, damit die Runde einen spannenden Höhepunkt bekommt, ohne dass ich Münzen von früher verlieren kann.
- Als **Azubi** möchte ich bei einer schwierigen Frage gegen wenige Frachtmünzen zwei falsche Antworten wegnehmen können, damit ich Münzen sinnvoll einsetzen kann.
- Als **Azubi** möchte ich in der Blitzrunde schnell „stimmt / stimmt nicht“ antworten, damit die 60 Sekunden hektisch und spaßig sind.
- Als **Lehrkraft** möchte ich verhindern können, dass eine bestimmte Frage als Variante gestellt wird, falls sie sich dafür nicht eignet.
- Als **Betreiber** möchte ich alle Varianten mit einem Schalter ausschalten können, damit bei Problemen sofort wieder alles wie bisher läuft.

## Acceptance Criteria

### Verteilung im normalen Quiz (`/quiz`)
- [ ] Von 10 Fragen einer Runde sind höchstens 3 Varianten, die übrigen klassisches MC.
- [ ] Es erscheinen nie zwei Varianten hintereinander.
- [ ] Die erste Frage der Runde ist immer klassisches MC.
- [ ] Die letzte Frage der Runde ist immer klassisches MC (damit die Wette auf eine echte MC-Frage geht).
- [ ] Eine Frage darf nur dann als Variante erscheinen, wenn der Spieler sie schon mindestens einmal klassisch richtig beantwortet hat.
- [ ] Hat der Spieler im gewählten Pool (Fach/Klassenstufe/Thema) zu wenige gekannte Fragen, besteht die Runde komplett aus klassischem MC.
- [ ] Welche Frage als Variante erscheint und in welcher Form, legt der **Server** fest, nicht der Browser.
- [ ] Der Modus „Lücken schließen“ (`mode=weak`), die Prüfungssimulation und alle Leistungsnachweise enthalten **nie** Varianten.

### Variante „Richtig/Falsch“
- [ ] Gezeigt werden die Frage und genau **eine** vorgeschlagene Antwort: mit gleicher Wahrscheinlichkeit die richtige oder eine zufällig gewählte falsche Option.
- [ ] Der Spieler antwortet mit „Stimmt“ oder „Stimmt nicht“. Wischen ist erlaubt, es gibt aber immer auch zwei Schaltflächen (≥ 44 px).
- [ ] Nach der Antwort kommt dieselbe Erklärung wie beim klassischen MC, und sie passt in beiden Fällen (vorgeschlagene Antwort richtig oder falsch).
- [ ] Der Server entscheidet, ob die Antwort richtig war. Der Browser kennt den Vorschlag, aber nicht die Lösung, bevor geantwortet wurde.
- [ ] Fragen, die sich nicht eignen, erscheinen nie als Richtig/Falsch: Fragen mit Verneinung („nicht“, „außer“, „falsch“, „kein“), Fragen, deren Optionen aufeinander verweisen („alle genannten“, „a und b“), und Fragen, bei denen Frage plus Aussage zu lang für den Bildschirm sind.

### Variante „Rauswerfen“
- [ ] Alle Optionen der Frage sind sichtbar. Der Spieler tippt die Optionen an, die er für **falsch** hält, und sie werden weggestrichen.
- [ ] Die Frage ist bestanden, sobald alle falschen Optionen weggestrichen sind. Die richtige Option bleibt übrig.
- [ ] Der Spieler hat **1 Herz** *(geändert 2026-11-23 nach QA BUG-1, vorher 2)*. Streicht er die richtige Option weg, ist das Herz weg: Die Frage gilt als falsch, und die Lösung wird gezeigt.
- [ ] Die Prüfung, ob eine angetippte Option falsch ist, läuft über den Server. Die Lösung ist vor dem Antippen im Browser nicht auslesbar.
- [ ] Rauswerfen gibt es nur bei Fragen mit mindestens 4 Optionen.
- [ ] Nach der Frage kommt die Erklärung wie beim klassischen MC.

### Joker „Zwei weg“ (Frachtmünzen)
- [ ] Bei klassischen MC-Fragen gibt es einen Joker-Knopf. Er entfernt **zwei falsche** Optionen (nie die richtige).
- [ ] Der Joker kostet Frachtmünzen (Höhe legt `/architecture` fest, Richtwert 5) und ist pro Frage nur einmal nutzbar.
- [ ] Reichen die Münzen nicht, ist der Knopf gesperrt und zeigt den Preis. Der Münzstand wird nie negativ.
- [ ] Die Münzen werden serverseitig abgezogen und der Joker nur akzeptiert, wenn der Spieler sie hat. Ein Browser-Eingriff schafft keinen kostenlosen Joker.
- [ ] Der Joker steht nicht bei Variantenfragen, in der Prüfungssimulation, in Leistungsnachweisen und in „Lücken schließen“ zur Verfügung.

### Wette auf die letzte Frage
- [ ] Vor der letzten Frage einer Runde mit mindestens 5 Fragen (die den Rundenbonus auslöst) erscheint ein freiwilliges Angebot: „Rundenbonus einsetzen?“.
- [ ] Der Spieler kann ablehnen. Dann läuft alles wie heute.
- [ ] Setzt er den Bonus ein: **richtig** → der Rundenbonus wird verdoppelt, **falsch** → der Rundenbonus entfällt.
- [ ] Eingesetzt wird nur der Rundenbonus dieser Runde. Der Münzstand vor der Runde sinkt durch die Wette nie.
- [ ] Der Server rechnet die Wette. Das Ergebnis ist im Browser nicht veränderbar.
- [ ] Bei weniger als 5 Fragen (kein Rundenbonus) wird keine Wette angeboten.
- [ ] Der Ausgang der Wette ist auf dem Ergebnisbildschirm sichtbar (z. B. „Wette gewonnen: +3 Münzen“).

### Blitzrunde (PROJ-19)
- [ ] Alle Fragen der Blitzrunde werden als Richtig/Falsch gestellt, wenn der Spieler genug gekannte Fragen hat. Tagesbonus, 60-Sekunden-Grenze und Münzregeln bleiben im Grundsatz wie heute.
- [ ] Hat der Spieler zu wenige gekannte Fragen, läuft die Blitzrunde mit klassischem MC wie bisher, ohne Fehlermeldung.
- [ ] Reines Raten darf sich nicht lohnen: Ein Spieler, der nur rät (50 % Treffer), verdient im Erwartungswert höchstens halb so viele Münzen wie ein Spieler mit 80 % Trefferquote. (Wie das erreicht wird, entscheidet `/architecture`, z. B. durch Zeitabzug, geringere Münzen pro Treffer oder Abzug bei Fehlern.)

### Wertung und Lernstand
- [ ] **Klassisches MC:** XP und Münzen wie heute (10 XP, 1 Münze je richtiger Antwort, Rundenbonus wie heute).
- [ ] **Rauswerfen:** XP und Münzen wie klassisches MC, wenn bestanden; nichts bei Scheitern (richtige Option rausgeworfen). Eine bestandene Rauswerfen-Frage zählt wie eine klassisch richtige Antwort für den Lernstand.
- [ ] **Richtig/Falsch:** reduzierte XP und Münzen (Faktor legt `/architecture` fest, Richtwert die Hälfte). Eine richtige Antwort **schließt keine Lücke** und zählt nicht als Nachweis für „gekannt“.
- [ ] **Falsche Antwort in jeder Variante** zählt wie ein Fehler und kann eine Lücke öffnen.
- [ ] **Richtig mit Joker** gibt volle XP, schließt aber keine Lücke.
- [ ] Jede gespeicherte Antwort trägt ihre Darstellungsform (klassisch, Richtig/Falsch, Rauswerfen, mit Joker), damit Statistik und Fun-Audit sie unterscheiden können.
- [ ] Die Schwierigkeitsstatistik (PROJ-74) rechnet Richtig/Falsch-Antworten schwächer als MC-Antworten.
- [ ] Streak, Badges und Level-Berechnung funktionieren mit allen Darstellungsformen unverändert (eine Runde zählt wie bisher für den Streak).

### Darstellung und Bedienung
- [ ] Alle Varianten folgen dem Design-System (`docs/DESIGN.md`): Dark Mode, `rounded-2xl`, Touch-Ziele ≥ 44 px, Animationen höchstens 200 ms, grüner/roter Feedback-Flash für 500 ms.
- [ ] Jede Variante trägt ein kleines, klares Etikett (z. B. „Wischfrage“, „Rauswerfen“), damit der Spieler sofort versteht, was zu tun ist. Beim ersten Mal erscheint ein kurzer Hinweis (ein Satz).
- [ ] Alle Varianten sind ohne Wischen, nur mit Tippen und per Tastatur bedienbar. Elemente haben passende Beschriftungen für Screenreader.
- [ ] „Frage melden“ (PROJ-72) bleibt in jeder Variante erreichbar und meldet die zugrunde liegende Frage.
- [ ] Die Ergebnis-Übersicht am Rundenende zeigt weiterhin jede Frage mit der richtigen Antwort und der Erklärung.

### Steuerung und Schutz
- [ ] Ein Schalter (Konfiguration auf dem Server) schaltet **alle** Varianten und den Joker global ab. Dann verhält sich das Quiz wie vor dieser Änderung.
- [ ] Lehrkräfte können eine Frage als „nur klassisch“ markieren. Eine so markierte Frage erscheint nie als Variante. *(Kann-Kriterium: Falls der Umfang zu groß wird, wird dies als eigene Spec nachgezogen. Die automatische Erkennung ungeeigneter Fragen bleibt Pflicht.)*

## Edge Cases
- **Zu wenige gekannte Fragen** im gewählten Pool (neuer Spieler, enges Thema): Die Runde besteht aus klassischem MC, ohne Meldung. Das Gleiche gilt für die Blitzrunde.
- **Frage mit Verneinung** („Welche Aussage trifft **nicht** zu?“): Kein Richtig/Falsch, kein Rauswerfen, nur klassisches MC. Beim Rauswerfen würde die Logik sonst auf den Kopf gestellt.
- **Frage mit Verweis-Optionen** („alle genannten“, „a und b“, „keine der Antworten“): nie Variante.
- **Frage mit weniger als 4 Optionen:** kein Rauswerfen. Richtig/Falsch ist erlaubt.
- **Aussage zu lang** (Frage plus Vorschlag passen nicht mehr gut auf den Bildschirm): kein Richtig/Falsch für diese Frage.
- **Joker bei zu wenig Münzen:** Knopf gesperrt, Preis sichtbar, Stand wird nie negativ.
- **Joker wird doppelt gesendet** (Doppelklick, langsames Netz): Er wird nur einmal abgerechnet.
- **Wette bei Runde unter 5 Fragen:** nicht angeboten, weil kein Rundenbonus existiert.
- **Wette wird im Browser manipuliert:** Der Server rechnet den Bonus allein aus der Antwort und der Einsatz-Angabe nach. Eine gefälschte „gewonnen“-Meldung ändert nichts.
- **Verbindungsabbruch mitten in der Runde:** Verhalten wie heute (Antworten werden am Rundenende gespeichert). Die Varianten dürfen das nicht verschlechtern, d. h. keine Münzabbuchung ohne gespeicherte Runde.
- **Seite wird mitten in einer Rauswerfen-Frage neu geladen:** Die Frage beginnt neu oder die Runde wird neu aufgebaut, wie heute. Es entstehen keine doppelten Münz- oder XP-Gutschriften.
- **Geratene Richtig/Falsch-Serie in der Blitzrunde:** Reines Dauerraten bringt im Erwartungswert deutlich weniger Münzen als ernsthaftes Spielen.
- **Frage wird während der Runde von einer Lehrkraft geändert oder deaktiviert:** Die laufende Runde wird mit dem Stand beim Start zu Ende gespielt. Es entstehen keine Fehler.
- **Frage ist durch einen laufenden Leistungsnachweis gesperrt** (PROJ-21): bleibt aus dem Üben ausgeschlossen, auch als Variante.
- **Tourismus und Spedition:** Alles gilt für beide Fachbereiche gleich. Die Auswahl der Fragen richtet sich wie bisher nach dem eigenen Bereich.
- **Frage gemeldet** (PROJ-72) während eine Variante gezeigt wird: Die Meldung bezieht sich auf die Frage, nicht auf den Vorschlag.

## Technical Requirements
- **Sicherheit:** Der Server entscheidet bei jeder Variante über richtig/falsch, über Joker-Abzug und Wettergebnis. Der Browser bekommt die Lösung nicht vor der Antwort. (Heute ignoriert der Server das `is_correct` des Browsers bereits, das muss auch für die neuen Wege gelten.)
- **Datenschutz/RLS:** Neue Tabellen oder Spalten brauchen Row Level Security. Änderungen an RLS-Richtlinien brauchen eine ausdrückliche Freigabe.
- **Validierung:** Alle neuen Eingaben (Darstellungsform, Joker, Wette) werden serverseitig mit Zod geprüft.
- **Performance:** Das Laden einer Runde bleibt für den Spieler spürbar gleich schnell (< 200 ms zusätzliche Serverzeit für die Variantenauswahl).
- **Messbarkeit:** Der Fun-Auditor (`npm run fun:audit`) kann den Anteil der Varianten und die Trefferquote je Darstellungsform auswerten.
- **Tests:** Unit-Tests für Verteilungsregeln (nie zwei Varianten hintereinander, erste und letzte Frage MC), Eignungsprüfung der Fragen, Wertung je Darstellungsform und Wette. Kein Dev-Server nötig.
- **Browser:** Mobile zuerst (Safari iOS, Chrome Android), danach Desktop.

## Nicht Teil dieser Spec
- **„Tagesrunde“** (feste Dramaturgie aus Aufwärmen, Hauptteil, Härtetest und Finale, einmal am Tag, Zähler „heute haben N Azubis die Tagesrunde geschafft“): bewusst später, eigene Spec. Sie baut auf den hier gebauten Varianten auf. Vorher soll gemessen werden, wie die Web-Push-Erinnerung (PROJ-18) wirkt.
- **„Jahrgangsfrage des Tages“:** Gehört zur Tagesrunde. Dafür müsste zuerst die Jahrgangsstufe im Profil erfasst werden.
- **Zuordnen (Paare), Zahl eintippen, Lernkarte:** mögliche spätere Varianten, hier nicht enthalten.
- **Wette bei jeder Frage („sicher/unsicher“):** abgelehnt, es bleibt bei der einen Wette am Rundenende.
- **Neue Fragen oder Umbau der Datenbank-Fragen:** Die Fragen bleiben unverändert.

## Offene Punkte für `/architecture`
- Höhe des Jokerpreises und des Abschlags für Richtig/Falsch und Rauswerfen mit Fehlgriff.
- **Höhe der Wette:** Der Rundenbonus beträgt heute nur 3 Münzen. Prüfen, ob das als Einsatz spannend genug ist oder ob der Einsatz anders berechnet werden muss (ohne den Grundsatz „nie unter den Stand vor der Runde“ aufzugeben).
- Mechanik gegen Dauerraten in der Blitzrunde (Zeitabzug, Münzabzug, Serie).
- Wie die Lösung vor der Antwort aus dem Browser herausgehalten wird (heute bekommt der Browser sie für das freie Üben mitgeliefert, siehe `attachAnswerKey`). Für Richtig/Falsch, Rauswerfen, Joker und Wette darf das nicht so bleiben.
- Technische Erkennung ungeeigneter Fragen (Verneinung, Verweis-Optionen, Länge) und ob sie bei jeder Runde berechnet oder einmalig an der Frage gespeichert wird.
- Speicherung der Darstellungsform je Antwort und Auswirkung auf `computeWeakQuestionIds` (Lücken) und PROJ-74.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

> Erstellt 2026-11-23. Grundlage: bestehender Code in `src/app/quiz/` (Seite + Client), `src/app/api/quiz/sessions`, `src/app/api/quiz/blitz/*`, `src/lib/answer-key.ts`, `src/lib/weak-questions.ts`, PROJ-74-Funktion `question_difficulty_stats`.

### Ausgangslage (was heute passiert)
- Die Quiz-Seite lädt 10 Fragen **mit Lösung** (`attachAnswerKey`) in den Browser. Der Browser zeigt sofort grün/rot und schickt am Ende alle Antworten auf einmal.
- Der Server prüft beim Speichern zwar selbst nach (XP und Münzen sind nicht fälschbar), aber wer in die Entwicklerwerkzeuge schaut, sieht jede Lösung vorab.
- Für eine Wette, einen Joker oder Rauswerfen ist das nicht tragbar: Wer die Lösung kennt, gewinnt jede Wette und braucht nie einen Joker.
- Die Blitzrunde arbeitet genauso (Lösung im Browser, Wertung am Ende über einen Start-Token).

### Kernentscheidung: „Die Runde lebt auf dem Server“
Statt die Lösungen mitzuschicken, legt der Server beim Start jeder Runde einen **Rundenzettel** an. Der Browser bekommt nur Fragen und Optionen, nie die Lösung. Jede Antwort wird **sofort einzeln** an den Server geschickt; der Server antwortet mit „richtig/falsch“, der richtigen Option und der Erklärung. Am Ende rechnet der Server die Runde **allein aus seinem Rundenzettel** ab, der Browser meldet nur noch „fertig“.

**Warum:** Ein einziges, einfaches Prinzip deckt alles ab: Richtig/Falsch, Rauswerfen (jedes Antippen wird geprüft), Joker (der Server streicht zwei falsche Optionen) und Wette (das Ergebnis kennt nur der Server). Nebenbei ist das alte Lösungs-Leck im freien Üben geschlossen.

**Preis dafür:** Nach dem Antippen dauert es einen Netzwerk-Hin-und-Rückweg (typisch 100–200 ms), bis grün/rot erscheint. Die angetippte Option wird sofort markiert („wird geprüft“), damit es sich nicht träge anfühlt. Für den Spieler ist das kaum spürbar; bei sehr schlechtem Netz erscheint ein „Nochmal versuchen“.

**Gilt für:** normales Quiz (`/quiz`) und Blitzrunde. **Nicht** für „Lücken schließen“ (bleibt wie heute, weil dort keine Varianten, Joker oder Wetten vorkommen), Prüfungssimulation und Leistungsnachweise (eigene, unveränderte Wege).

### A) Bildschirm-Aufbau (Spielerseite)

```
Quiz-Seite /quiz
+-- Kopfzeile (Fortschritt 3/10, Münzstand, Frage melden)
+-- Fragekarte – je nach Darstellungsform genau eine davon:
|   +-- Klassisch (MC)
|   |   +-- Frage + 4–5 Optionen
|   |   +-- Joker-Knopf „Zwei weg · 5 🪙“ (gesperrt mit Preis, wenn zu wenig Münzen)
|   +-- Richtig/Falsch („Wischfrage“-Etikett)
|   |   +-- Frage + eine vorgeschlagene Antwort als große Karte
|   |   +-- Knöpfe „Stimmt“ / „Stimmt nicht“ (Wischen optional, Tastatur ←/→)
|   +-- Rauswerfen („Rauswerfen“-Etikett)
|       +-- Frage + alle Optionen, Antippen streicht durch
|       +-- 2 Herzen oben rechts
+-- Erst-Hinweis (ein Satz, einmal je Variante, gemerkt im Gerät)
+-- Feedback-Bereich (Flash grün/rot 500 ms, Erklärung, „Weiter“)
+-- Wett-Angebot vor der letzten Frage (Dialog)
|   +-- „Einsatz: 8 🪙 – richtig = 16, falsch = 0“
|   +-- „Einsetzen“ / „Lieber nicht“
+-- Ergebnis-Bildschirm (wie heute + Zeile „Wette gewonnen: +8 🪙“ bzw. „Joker: −5 🪙“)
    +-- Fragen-Übersicht mit richtiger Antwort und Erklärung (wie heute)

Blitzrunde /blitzrunde
+-- 60-Sekunden-Uhr, Punktestand
+-- Richtig/Falsch-Karte (Stimmt / Stimmt nicht) – oder klassisch, wenn zu wenig gekannte Fragen
+-- Ergebnis: Punkte = Treffer − Fehler, Münzen, XP

Lehrkräfte-Bereich (Kann-Kriterium)
+-- Frage bearbeiten: Schalter „Nur klassisch stellen“
```

Die drei Fragekarten werden als eigene, kleine Bausteine neben dem heutigen Quiz-Client gebaut (shadcn `Button`, `Dialog`/`AlertDialog`, `Badge`, `Progress`). Der Ergebnis-Bildschirm und „Frage melden“ werden wiederverwendet.

### B) Datenmodell (in Worten)

**Neu: Rundenzettel (eine Zeile je gestarteter Runde, normales Quiz und Blitzrunde)**
- Wem die Runde gehört, Art (Quiz/Blitz), Startzeit, „abgerechnet ja/nein“
- Gewählter Pool (Fach, Stufe, Thema) – nur zur Auswertung
- Je Frage in der Reihenfolge der Runde:
  - Frage-ID und Darstellungsform (klassisch / Richtig-Falsch / Rauswerfen)
  - **richtige Option zum Startzeitpunkt** (Schnappschuss, damit eine Änderung durch eine Lehrkraft mitten in der Runde nichts durcheinanderbringt)
  - bei Richtig/Falsch: die vorgeschlagene Option
  - bisheriger Spielstand der Frage: Antwort, richtig/falsch, Fehlgriffe beim Rauswerfen, Joker genutzt + weggestrichene Optionen
- Wette: angeboten ja/nein, eingesetzt ja/nein, Einsatz
- Gilt höchstens 3 Stunden; danach wird er nicht mehr abgerechnet und später aufgeräumt.

**Zugriff:** Die Tabelle hat Row Level Security, aber **keine** Lese- oder Schreibrechte für Spieler. Nur der Server (Service-Schlüssel) liest und schreibt sie. Grund: Der Zettel enthält die Lösungen. → **Neue RLS-Richtlinie, braucht deine ausdrückliche Freigabe** (siehe Technical Requirements).

**Erweitert: gespeicherte Antworten (`quiz_answers`)**
- Neues Feld **Darstellungsform**: klassisch, richtig_falsch, rauswerfen, joker. Alle bisherigen Antworten gelten als „klassisch“.
- Neues Feld **Fehlgriffe** (nur Rauswerfen: 0, 1 oder 2).
- Bei Richtig/Falsch wird die vorgeschlagene Option gespeichert, „richtig“ heißt „richtig eingeschätzt“.
- Die Antworten werden wie heute erst beim Abrechnen am Rundenende geschrieben (aus dem Rundenzettel), nicht schon während der Runde.

**Erweitert: Runden (`quiz_sessions`)** – neue Felder für Wette (eingesetzt, Einsatz, Ergebnis) und Joker-Kosten, damit Ergebnis-Bildschirm, Verlauf und Fun-Audit sie zeigen können.

**Erweitert: Fragen (Kann-Kriterium)** – Schalter „nur klassisch“, Standard aus.

**Blitzrunde:** Der bisherige Start-Token (`blitz_starts`) wird durch den Rundenzettel ersetzt. Die Tagessperre über `blitz_rounds` (eine Runde pro Tag) bleibt unverändert.

### C) Ablauf einer Quiz-Runde
1. **Start (Seite lädt):** Server wählt wie heute 10 Fragen. Dann plant er die Varianten (siehe D), legt den Rundenzettel an und schickt Fragen + Optionen **ohne Lösung** an den Browser.
2. **Antworten:** Jede Antwort (MC-Tipp, Stimmt/Stimmt nicht, jedes Rauswerfen-Antippen) geht einzeln an den Server. Er prüft gegen den Zettel, trägt sie ein und antwortet mit Ergebnis, richtiger Option und Erklärung (bei Rauswerfen: „weg“ oder „Herz verloren“). Eine Frage kann nur einmal beantwortet werden; doppelt gesendete Anfragen bekommen dieselbe Antwort.
3. **Joker:** Anfrage an den Server → er prüft Münzstand und Vorrat, merkt sich den Joker im Zettel und schickt die zwei zu streichenden Optionen. Ein zweiter Joker-Klick auf dieselbe Frage liefert dieselben zwei Optionen ohne weitere Kosten.
4. **Wette:** Vor der letzten Frage meldet der Browser „setze ein“ oder „nicht“. Der Server trägt es ein, **bevor** die letzte Frage beantwortet werden kann.
5. **Abrechnen:** Browser meldet „fertig“. Der Server rechnet XP, Münzen, Joker-Kosten, Wette, Streak und Badges aus dem Zettel, speichert Runde und Antworten und setzt „abgerechnet“. Ein zweites „fertig“ ändert nichts.
6. **Abbruch / Neu laden:** Wie heute: Die angefangene Runde verfällt, es wird nichts gutgeschrieben und **nichts abgebucht** (auch kein Joker). Beim Neuladen entsteht eine neue Runde.

### D) Regeln und Zahlen (offene Punkte der Spec, hier entschieden)

**Verteilung im Quiz (Server, beim Start)**
- Platz 1 und 10 immer klassisch. Auf den Plätzen 2–9 höchstens 3 Varianten, nie zwei nebeneinander.
- Kandidaten sind nur Fragen, die der Spieler schon **klassisch richtig** beantwortet hat und die geeignet sind (siehe unten). Gibt es keine Kandidaten, bleibt alles klassisch.
- Zufällig: 0–3 Varianten je Runde, im Schnitt etwa 2. Zwischen Richtig/Falsch und Rauswerfen wird gleich verteilt, sofern die Frage beides kann.
- „Gekannt“ wird mit einer einzigen Abfrage ermittelt (Frage-IDs mit klassisch richtiger Antwort des Spielers). Zusatzzeit deutlich unter 200 ms.

**Eignung einer Frage – live bei jeder Runde berechnet, nicht gespeichert**
- Kein Richtig/Falsch und kein Rauswerfen bei Verneinung in der Frage („nicht“, „kein/keine“, „außer“, „falsch“, „unzutreffend“) und bei Verweis-Optionen („alle genannten“, „keine der …“, „a und b“, „beide“).
- Rauswerfen nur ab 4 Optionen.
- Richtig/Falsch nur, wenn Frage + längste Option zusammen höchstens ca. 280 Zeichen haben (passt auf ein Handy ohne Scrollen).
- Fragen mit Schalter „nur klassisch“ nie als Variante.
- **Warum live statt gespeichert:** Die Prüfung ist ein paar Textvergleiche für 10–40 Fragen, also praktisch ohne Kosten. Sie ist immer aktuell, wenn eine Lehrkraft eine Frage ändert, und braucht keine Datenbank-Änderung an 4000+ Fragen. Die Regeln stehen in einer kleinen, getesteten Hilfsdatei und lassen sich jederzeit nachschärfen.

**Richtig/Falsch-Vorschlag:** 50 % die richtige Option, 50 % eine zufällige falsche. Der Server wählt und merkt sich den Vorschlag im Zettel. Die Erklärung passt in beiden Fällen, weil sie die richtige Antwort erklärt; nach der Antwort wird zusätzlich die richtige Option angezeigt („Richtig wäre: …“).

**Wertung je Darstellungsform (normales Quiz)**

| Form | XP | Münzen | Zählt für Lernstand („gekannt“, Lücke schließen) | Falsch öffnet Lücke |
|---|---|---|---|---|
| Klassisch richtig | 10 (+5 ab Streak 7, wie heute) | 1 | ja | ja |
| Richtig/Falsch richtig | 5 (+2 ab Streak 7) | ½ | **nein** (neutral) | ja |
| Rauswerfen, 0 Fehlgriffe | 10 (+5) | 1 | ja | – |
| ~~Rauswerfen, 1 Fehlgriff~~ | – | – | entfällt seit QA BUG-1 (1 Herz) | – |
| Rauswerfen gescheitert (richtige rausgeworfen) | 0 | 0 | – | ja |
| Klassisch mit Joker richtig | 10 (+5) | 1 | **nein** (neutral) | ja |

- Halbe Münzen werden für die ganze Runde zusammengezählt und am Ende abgerundet (z. B. 7 ganze + 3 halbe = 8 Münzen).
- **„Neutral“** heißt: Die Antwort zählt weder als Treffer in Serie noch unterbricht sie eine. Die Lücken-Berechnung (`computeWeakQuestionIds`) überspringt solche Antworten beim Schließen, wertet Fehler aber normal.
- Der Rundenbonus (3 Münzen ab 5 Fragen) und die Punktzahl „7/10“ bleiben wie heute; jede bestandene Variante zählt als richtig.

**Joker „Zwei weg“**
- Preis **5 Münzen** (eine halbe normale Runde: lohnt sich bei echter Unsicherheit, wird aber nicht reflexhaft genutzt).
- Höchstens **2 Joker pro Runde**, nie auf der letzten Frage (= mögliche Wettfrage; sonst wäre die Wette zu billig zu gewinnen).
- Der Server gibt den Joker nur frei, wenn der aktuelle Münzstand mindestens alle Joker dieser Runde deckt. Abgebucht wird beim Abrechnen zusammen mit dem Gewinn. Falls der Stand in der Zwischenzeit im Shop ausgegeben wurde, wird nie unter 0 gebucht.
- **Bewusster Kompromiss:** Wer einen Joker nutzt und die Runde dann abbricht, zahlt nichts (Spec: keine Abbuchung ohne gespeicherte Runde). Er bekommt dafür aber auch keine XP und Münzen. Der „Gewinn“ ist nur, die Lösung einer Frage gesehen zu haben – das ist beim Üben ohnehin erwünscht.

**Wette**
- Der Rundenbonus allein (3 Münzen) ist als Einsatz zu klein, um spannend zu sein. **Einsatz = alle Münzen, die in dieser Runde bis zur letzten Frage verdient wurden (inklusive Rundenbonus), höchstens 10.** Typisch: 6–9 Münzen.
- Richtig → Einsatz verdoppelt. Falsch → Einsatz weg. Der Münzstand **vor der Runde** wird nie angetastet, Grundsatz der Spec bleibt erhalten.
- Angeboten nur bei Runden mit mindestens 5 Fragen und wenn der Einsatz mindestens 1 Münze beträgt; die letzte Frage ist immer klassisch, ohne Joker.
- **Warum diese Höhe:** Bei der heutigen Trefferquote (~70 %) bringt die Wette im Schnitt etwa +40 % auf den Einsatz, also rund +3 Münzen je Runde für Spieler, die immer wetten. Das ist spürbar, sprengt aber die Shop-Preise nicht. Die Obergrenze 10 hält Ausreißer klein. Nach 2–3 Wochen prüft der Fun-Auditor die Münz-Inflation.
- Wette und Joker berühren keine XP: XP bleiben ein reines Lern-Maß (Rangliste bleibt fair).

**Blitzrunde komplett Richtig/Falsch – Mittel gegen Dauerraten**
- **Punkte = Treffer − Fehler**, nie unter 0. Münzen: 2 je Punkt + Tagesbonus 10 (wie heute). XP: 3 je Punkt.
- Rechnung: Ein Rater (50 %) kommt im Schnitt auf 0 Punkte → ca. 10–14 Münzen (Tagesbonus + Zufallsschwankung). Ein Spieler mit 80 % und 30 Antworten hat 18 Punkte → 46 Münzen. Das erfüllt „höchstens die Hälfte“ deutlich.
- Heute gibt die Blitzrunde bei 15 richtigen MC-Antworten 55 Münzen; mit Richtig/Falsch sind mehr Antworten in 60 s möglich, die neue Rechnung hält die Ausschüttung in derselben Größenordnung.
- Hat der Spieler weniger als 40 gekannte geeignete Fragen, läuft die Blitzrunde klassisch – dann mit den **heutigen** Münzregeln, aber ebenfalls ohne Lösung im Browser.
- Damit 60 Sekunden flüssig bleiben, zeigt der Browser nach dem Tippen sofort die nächste Karte; das grün/rote Ergebnis der vorigen Antwort erscheint kurz darauf als kleiner Flash am Rand und im Punktestand. Die Endabrechnung kommt nur vom Server.
- Blitzrunden-Antworten werden wie heute **nicht** in `quiz_answers` gespeichert und beeinflussen weder Lücken noch Statistik.

**Schwierigkeitsstatistik (PROJ-74)**
- Richtig/Falsch-Antworten zählen mit halbem Gewicht in „Versuche“ und „richtig“ und **nicht** für „häufigste falsche Antwort“ (sonst würde der zufällige Vorschlag die Auswertung verzerren). Joker-Antworten zählen nur, wenn falsch.
- Das ist eine Änderung an der bestehenden Datenbank-Funktion `question_difficulty_stats` (neue Migration mit Rückweg).

**Fun-Audit:** `npm run fun:audit` bekommt einen Abschnitt „Varianten“: Anteil je Darstellungsform, Trefferquote je Form, Wett-Quote und -Ausgang, Joker-Nutzung, Münzen je Runde vorher/nachher.

### E) Schalter und Schutz
- **Hauptschalter** als Umgebungsvariable auf Vercel (`QUIZ_VARIANTEN`, an/aus). Aus = keine Varianten, kein Joker, keine Wette, Blitzrunde wieder mit klassischen Fragen und heutigen Münzregeln. Wirkt nach einem Neu-Deploy (ca. 2 Minuten, per CLI).
- **Warum keine Datenbank-Einstellung:** Es gibt bisher keine Einstellungs-Tabelle; für einen Notschalter, der hoffentlich nie gebraucht wird, lohnt sie sich nicht.
- **Wichtig:** Der Schalter schaltet die **Varianten** ab, nicht den neuen Rundenzettel. Das Quiz läuft auch bei „aus“ über die serverseitige Prüfung. Deshalb geht dieser Teil als **eigener erster Bauschritt** live und wird ein paar Tage beobachtet, bevor Varianten dazukommen (siehe F). Fällt er aus, ist der Rückweg ein normales Zurückrollen des Deploys.
- Alle neuen Eingaben (Antwort, Darstellungsform, Joker, Wette, Runden-ID) werden mit Zod geprüft. Jede Anfrage prüft, dass der Rundenzettel dem angemeldeten Spieler gehört, nicht abgerechnet und nicht älter als 3 Stunden ist.
- Gesperrte Fragen (laufender Leistungsnachweis, „nur für Nachweise“) werden wie heute schon vor der Planung aussortiert.
- Lehrkräfte- und Super-Admin-Konten können das Quiz wie heute spielen; keine neuen Freigabelisten nötig, da es Spielerseiten sind. (Falls neue API-Wege unter `/api/quiz/…` in der Proxy-Liste gepflegt werden müssen, wird das beim Bau geprüft.)

### F) Bau-Reihenfolge (je Schritt einzeln testbar und auslieferbar)

| Schritt | Inhalt | Sichtbar für Spieler | Modell |
|---|---|---|---|
| 1 | Rundenzettel + Einzelprüfung jeder Antwort im normalen Quiz; Lösung raus aus dem Browser; Feld „Darstellungsform“ in `quiz_answers` | Nein (nur minimal verzögertes Feedback) | Opus (Sicherheit, Geld) |
| 2 | Blitzrunde auf Rundenzettel + Richtig/Falsch + Treffer−Fehler-Wertung | Ja | Sonnet |
| 3 | Eignungsprüfung, Variantenplanung, Richtig/Falsch- und Rauswerfen-Karten im Quiz, Lücken-Regel, PROJ-74-Gewichtung | Ja | Sonnet (Planung/Regeln: Opus-Review) |
| 4 | Joker und Wette inkl. Ergebnis-Bildschirm | Ja | Opus (Münzen) |
| 5 | Hauptschalter, Fun-Audit-Abschnitt, Kann-Kriterium „nur klassisch“ | Teilweise | Haiku/Sonnet |
| 6 | `/qa` gegen alle Acceptance Criteria | – | Opus |

### G) Tech-Entscheidungen auf einen Blick

| Entscheidung | Gewählt | Warum |
|---|---|---|
| Lösung vor der Antwort | Nie im Browser, jede Antwort einzeln am Server geprüft | Einzige Lösung, die Wette, Joker und Rauswerfen fälschungssicher macht; schließt nebenbei das alte Leck |
| Rundenzustand | Rundenzettel-Tabelle, nur Server-Zugriff | Wiederholbar, doppelte Anfragen harmlos, Fragenstand beim Start eingefroren |
| Speichern der Antworten | Erst beim Abrechnen (wie heute) | Spec: keine Abbuchung ohne gespeicherte Runde; Abbruch bleibt folgenlos |
| Eignung der Fragen | Live berechnet, Regeln in getesteter Hilfsdatei | Keine Migration an tausenden Fragen, immer aktuell |
| Joker-Abbuchung | Beim Abrechnen, Deckung beim Klick geprüft | Erfüllt „keine Abbuchung ohne gespeicherte Runde“ und „nie negativ“ |
| Wetteinsatz | Rundenmünzen bis max. 10 statt nur 3er-Bonus | Spannend genug, Grundsatz „nie unter Vorstand“ bleibt |
| Anti-Raten Blitzrunde | Treffer − Fehler | Einfach zu verstehen, Raten bringt im Schnitt 0 |
| Notschalter | Umgebungsvariable | Kein neuer Tabellenbau für einen Notfall-Schalter |

### H) Abhängigkeiten (Pakete)
- **Keine neuen Pakete.** Wischen wird mit eingebauten Zeiger-Ereignissen gebaut (die Knöpfe bleiben die Hauptbedienung). Zod, shadcn/ui und Lucide sind vorhanden.

### I) Bewusste Abweichungen / Präzisierungen gegenüber der Spec
- **Wette:** Einsatz sind alle Rundenmünzen (max. 10), nicht nur der 3er-Rundenbonus. Grundsatz „nie unter den Stand vor der Runde“ bleibt.
- **Joker:** zusätzlich höchstens 2 pro Runde und nicht auf der Wettfrage.
- **Blitzrunde mit zu wenig gekannten Fragen:** bekommt ebenfalls keine Lösung mehr im Browser (sonst bliebe dort das Leck offen).
- **Rauswerfen mit 1 Fehlgriff:** halbe XP/Münzen, zählt aber wie in der Spec als „bestanden“ für den Lernstand.

### J) Datenbank-Änderungen (Überblick, Migration mit Rückweg je Schritt)
- Neue Tabelle Rundenzettel mit RLS ohne Spieler-Rechte (**Freigabe nötig**)
- `quiz_answers`: Darstellungsform, Fehlgriffe (Standard „klassisch“/0, rein additiv)
- `quiz_sessions`: Wett- und Joker-Felder (rein additiv)
- `questions`: „nur klassisch“ (Kann-Kriterium, rein additiv)
- `question_difficulty_stats` (PROJ-74): Gewichtung nach Darstellungsform
- Aufräumen alter, nicht abgerechneter Rundenzettel (z. B. beim Start einer neuen Runde des Spielers)

## Frontend-Umsetzung (2026-11-23)

> Tech Design vom Nutzer am 2026-11-23 freigegeben. Umfang: ganze Oberfläche + API-Vertrag; die API-Wege baut `/backend`.

### Was gebaut wurde
- **API-Vertrag** `src/lib/quiz-round.ts`: Typen für Start, Antworten, Joker, Wette und Abrechnung, Zod-Schemas für alle Anfragen (vom Server wiederzuverwenden), Zahlen aus dem Design (Joker 5, max. 2, Wette max. 10, 2 Herzen, Blitz 60 s) und reine Anzeigeregeln (`jokerState`, `swipeDecision`, `blitzPoints`, Ergebnistexte). Die erwarteten Wege stehen im Kopfkommentar der Datei:
  - `POST /api/quiz/rounds` `{kind:'blitz'}` → `BlitzRoundStart` (409 = heute schon gespielt)
  - `POST /api/quiz/rounds/[id]/answer` → `resolved` oder Rauswerfen-Schritt (`eliminated` / `heart_lost`); mit der Antwort auf die **vorletzte** Frage kommt `wager_offer`
  - `POST /api/quiz/rounds/[id]/joker` → zwei gestrichene Optionen (402 zu wenig Münzen, 409 nicht erlaubt)
  - `POST /api/quiz/rounds/[id]/wager` `{accept}`
  - `POST /api/quiz/rounds/[id]/finish` (ohne Body) → `QuizRoundResult` bzw. `BlitzRoundResult`; 404/410 = Runde abgelaufen
- **Browser-Aufrufe** `src/lib/quiz-round-api.ts`: ein stiller zweiter Versuch bei Netzfehler (Server-Wege sind wiederholbar), Blitz-Start ohne Wiederholung.
- **Bausteine** `src/components/quiz-round/`: `ChoiceOptions` (MC ohne Lösung, „wird geprüft“), `TrueFalseCard` (Knöpfe ≥ 44 px, Wischen, ←/→), `EliminateOptions` + `Hearts`, `JokerButton` („Zwei weg · 5 🪙“, gesperrt mit Grund), `WagerDialog` (AlertDialog), `FormBadge` (Etikett + Erst-Hinweis je Variante, gemerkt im Gerät), `FeedbackFlash` (500 ms, Bildschirm oder Rand), `RoundReview` (Übersicht mit Darstellungsform).
- **Hook** `src/hooks/use-first-time-hint.ts` (localStorage mit try/catch, auf dem Server nie sichtbar).
- **Neue Clients:** `src/app/quiz/quiz-round-client.tsx` (normales Quiz: Antwort einzeln am Server, Varianten, Joker, Wett-Dialog vor der letzten Frage, Ergebnis mit „Wette gewonnen/verloren“ und Joker-Kosten, „Nochmal versuchen“ bei Netzfehler, „Runde abgelaufen“) und `src/app/blitzrunde/blitz-round-client.tsx` (sofort nächste Karte, Ergebnis als Rand-Flash, Live-Punkte = Treffer − Fehler, Abrechnung nach Zeit oder letzter Karte, wartet höchstens 3 s auf offene Antworten).
- **Animationen** in `globals.css`: `quiz-shake`, `quiz-pop` (je 200 ms), `quiz-flash` (500 ms), bei „Bewegung reduzieren“ ohne Bewegung.
- **Tests:** `quiz-round.test.ts`, `variant-cards.test.tsx`, `quiz-round-client.test.tsx` (ganze Runde mit Joker, Wischfrage, Wette; Netzfehler-Wiederholung), `blitz-round-client.test.tsx` – 29 Tests grün, Lint sauber.

### Für `/backend` offen (bewusst nicht im Frontend)
- **Umschalten:** `src/app/quiz/page.tsx` rendert für den Normalmodus noch den alten `QuizClient` (mit Lösung). `/backend` legt dort den Rundenzettel an und rendert `<QuizRoundClient start={…} subject={…} totalAvailable={…} />`. `mode=weak` bleibt beim alten `QuizClient`. `src/app/blitzrunde/page.tsx` rendert dann `BlitzRoundClient` statt `BlitzClient`. Grund: Solange die Wege fehlen, bleibt die Live-App unverändert lauffähig, auch wenn zwischendurch etwas anderes deployt wird.
- Danach können `blitz-client.tsx` und die alten Wege `/api/quiz/blitz/start|finish` entfallen; `quiz-client.tsx` bleibt für „Lücken schließen“.
- Proxy-Freigabe der neuen Wege `/api/quiz/rounds/**` prüfen (Spielerseite, auch für Lehrkräfte-Konten).
- Blitzrunde: Bei schnellen Richtig/Falsch-Antworten reichen 40 Karten evtl. nicht für 60 s. Der Client rechnet nach der letzten Karte ab; der Server sollte eher ~60 Karten liefern.
- Hauptschalter `QUIZ_VARIANTEN=aus`: Server liefert nur `form:'classic'`, `joker.enabled=false` und kein `wager_offer`, dann zeigt die Oberfläche automatisch nichts davon.

### Abweichungen
- Wischen nutzt ein Inline-`transform` (folgt dem Finger), sonst nur Tailwind.
- „Frage melden“ steht wie bisher im Feedback-Bereich nach der Antwort; bei Varianten wird keine gewählte Option mitgeschickt (Meldung gilt der Frage).
- Kein Browser-Test (Dev-Server nicht erlaubt), nur Vitest.

## Backend-Umsetzung (2026-11-23)

> Umfang: Bauschritte 1–4 und der Hauptschalter aus Schritt 5 in einem Zug. Varianten, Joker und Wette sind **standardmäßig aus** (`QUIZ_VARIANTEN` fehlt) – live geht damit zuerst nur der Rundenzettel (Schritt 1, wie im Design vorgesehen). Einschalten: `QUIZ_VARIANTEN=an` auf Vercel + Neu-Deploy.

### Datenbank – `supabase/migrations/20261128_proj129_rundenzettel.sql` (Rückweg `…_down.sql`, Probe `supabase/tests/proj129_rundenzettel_probe.sql`)
- **Neu `quiz_rounds`** (Rundenzettel): `kind` quiz/blitz, `blitz_form`, Pool (Fach/Stufe/Thema), `slip` (jsonb: Fragen, Optionen in Anzeige-Reihenfolge, Lösung + Erklärung als Schnappschuss, Vorschlag, Spielstand, Joker, Wette), `version` (Versionsprüfung), `finished_at`, `result` (für wiederholtes „fertig“). **RLS an, keine Richtlinie, `REVOKE ALL` für anon/authenticated** – nur der Service-Schlüssel greift zu. Zettel älter als 1 Tag werden beim Start einer neuen Runde des Spielers gelöscht.
- `quiz_answers`: `presentation` (classic | true_false | eliminate | joker, Standard classic, CHECK), `mistakes` (0–2); Teilindex für „gekannte“ Fragen.
- `quiz_sessions`: `coins_earned`, `joker_cost`, `wager_stake`, `wager_won`.
- `question_difficulty_stats` (PROJ-74): Richtig/Falsch zählt halb (Versuche und Treffer, gerundet), richtige Joker-Antworten zählen nicht, „häufigste falsche Antwort“ nur aus classic/joker.

### Server-Logik
- `src/lib/quiz-round-rules.ts` (rein, getestet): Eignung (Verneinung, Verweis-Optionen, ≥ 4 Optionen, ≤ 280 Zeichen), Variantenplanung (Platz 1 und letzter klassisch, max. 3, nie nebeneinander, Zielzahl 0–3 Ø ≈ 1,9), Vorschlag 50/50, `applyAnswer` / `applyJoker` / `applyWager` (alle wiederholbar), Abrechnung Quiz und Blitz, Hauptschalter `variantsEnabled()`.
- `src/lib/quiz-round-server.ts`: Zettel laden (404 fremd/unbekannt, 410 älter als 3 h oder abgerechnet), `mutateRound` mit Versionsprüfung (bis 4× neu lesen), Lösungen per `fetchAnswerKey`, Abrechnung beanspruchen/zurückgeben.
- **Wege:** `POST /api/quiz/rounds` (Blitz-Start), `/[id]/answer`, `/[id]/joker`, `/[id]/wager`, `/[id]/finish` – alle mit Anmeldung und Zod. Keine Proxy-Freigabe nötig (kein `/api/admin`).
- **Seiten umgeschaltet:** `/quiz` (Normalmodus) legt den Zettel an und rendert `QuizRoundClient`; scheitert das Anlegen (z. B. Migration fehlt), läuft der alte `QuizClient` weiter. `mode=weak` bleibt beim alten Client. `/blitzrunde` rendert `BlitzRoundClient`.
- **Lücken & „gekannt“:** `isNeutralAnswer` (richtig per Richtig/Falsch oder Joker) wird in `computeWeakQuestionIds` übersprungen (schließt nicht, unterbricht nicht) und zählt auf Start-, Lern- und Fachseite nicht als „gekannt“. Falsch zählt in jeder Form.

### Entscheidungen beim Bau
- **Joker-Kosten können die Runde ins Minus drücken** (z. B. 2 Joker = 10 Münzen bei schwacher Runde). `coins_earned` ist dann negativ, der Münzstand wird nie negativ (`max(0, …)`). Der Ergebnis-Bildschirm zeigt „−N“ statt „+−N“ (kleine Anpassung im Client). Die Wette allein drückt nie unter den Stand vor der Runde: Einsatz = Rundenmünzen bis zur vorletzten Frage + Rundenbonus − Joker-Kosten, höchstens 10.
- **Wette nicht entschieden, letzte Frage beantwortet** → gilt als „nicht eingesetzt“. Spätere Wett-Anfrage ändert nichts.
- **Rauswerfen:** Ein wiederholter Tipp auf eine schon geprüfte Option kostet kein zweites Herz (Doppelklick/Netz-Wiederholung). Da die Oberfläche die angetippte richtige Option sperrt, ist „Scheitern mit 0 Herzen“ praktisch nicht erreichbar – effektiv gibt es 0 oder 1 Fehlgriff. **Für `/qa`:** prüfen, ob das so gewollt ist.
- **Gekannte Fragen im Quiz** werden nur unter den 10 gezogenen Fragen gesucht (wie im Design). Spieler mit wenig Vorwissen sehen deshalb selten Varianten.
- **Blitzrunde:** Richtig/Falsch nur bei ≥ 40 gekannten, geeigneten Fragen (geprüft unter bis zu 180 zufälligen gekannten), dann 60 Karten; sonst 40 klassische Karten mit den alten Münzregeln, ebenfalls ohne Lösung im Browser. Antworten später als 70 s nach Start → 410. Abrechnung über die Tagessperre `blitz_rounds`.
- Antworten, Runde und Profil schreibt beim Abrechnen der Service-Client.

### Offen / nicht gebaut
- Kann-Kriterium „nur klassisch“ für Lehrkräfte (Spalte + Schalter) – `questionEligibility` kennt `classic_only` schon, die Spalte fehlt.
- Fun-Audit-Abschnitt „Varianten“ (`npm run fun:audit`).
- Alte Wege `/api/quiz/blitz/start|finish` und `blitz-client.tsx` bleiben vorerst als Rückweg; nach dem Livegang entfernen. `/api/quiz/sessions` bleibt für „Lücken schließen“.
- Bekannte Altlast: Spieler dürfen per RLS eigene `quiz_sessions`/`quiz_answers` direkt schreiben, und `/api/quiz/sessions` nimmt beliebige Antworten an (Wertung serverseitig geprüft). Unverändert, für `/qa` vermerkt.

### Tests
`quiz-round-rules.test.ts` (46), `quiz-round-server.test.ts` (7), `api/quiz/rounds/rounds.test.ts` (14), `weak-questions.test.ts` (+4). Gesamtlauf: 4488 grün, 2 rot in fremden Bereichen (`werkzeugkiste-auszug.test.ts`, `checklisten-uebersicht.test.tsx`). `npm run build` und Lint sauber.

## QA Test Results

**Geprüft:** 2026-11-23 · **Stand:** Commit `3e40b47` · **Methode:** Code-Review aller neuen Wege, Regeln, Clients und der Migration; Vitest. **Kein** Browser-Test (Dev-Server/Playwright auf diesem Rechner nicht erlaubt) → Cross-Browser, Responsive und Wischen sind **nicht** im Browser geprüft.

### Automatische Tests
- PROJ-129-Tests: 14 Dateien, **166/166 grün**.
- Gesamtlauf: 4488 grün, 2 rot – beide in fremden Bereichen (`checklisten-uebersicht.test.tsx`, `werkzeugkiste-auszug.test.ts`), unabhängig von PROJ-129.
- Lint: 0 Fehler; 1 Warnung im **alten** `blitz-client.tsx` (Altlast).
- E2E: nicht geschrieben (kein Dev-Server erlaubt).

### Acceptance Criteria (✅ erfüllt · ⚠️ mit Befund · ⏸ offen/Kann · 👁 nur Code, Browser-Test fehlt)

**Verteilung:** ✅ max. 3 Varianten · ✅ nie nebeneinander · ✅ erste und letzte Frage MC · ✅ nur gekannte Fragen (klassisch oder bestandenes Rauswerfen) · ✅ zu wenig gekannte → alles MC · ✅ Server legt fest · ✅ `mode=weak`, Prüfung, Nachweise ohne Varianten (alter Client bzw. eigene Wege).

**Richtig/Falsch:** ✅ ein Vorschlag 50/50 · 👁 Knöpfe ≥ 44 px + Wischen + ←/→ · ✅ Erklärung + „Richtig wäre“ · ✅ Lösung erst nach der Antwort · ✅ Eignung (Verneinung, Verweis-Optionen, ≤ 280 Zeichen).

**Rauswerfen:** ✅ Antippen streicht weg, Prüfung am Server · ✅ bestanden, wenn alle falschen weg · ⚠️ **2 Herzen / Scheitern bei 0 Herzen nie erreichbar** (BUG-1) · ✅ nur ab 4 Optionen · ✅ Erklärung danach.

**Joker:** ✅ entfernt zwei falsche · ✅ 5 Münzen, einmal je Frage, max. 2 je Runde · ✅ gesperrt mit Preis bei zu wenig Münzen, Stand nie negativ · ⚠️ Deckungsprüfung über zwei Tabs umgehbar (BUG-5) · ⚠️ auf der letzten Frage per API möglich (BUG-3) · ✅ nicht bei Varianten, Prüfung, Nachweisen, Lücken.

**Wette:** ✅ Angebot vor der letzten Frage ab 5 Fragen · ✅ ablehnen möglich · ✅ verdoppeln/verlieren · ⚠️ Einsatz kann den Stand vor der Runde unterschreiten, wenn per API nicht alle Fragen beantwortet werden (BUG-4) · ⚠️ **Wette per API risikolos** (BUG-2) · ✅ unter 5 Fragen keine Wette · ✅ Ausgang auf dem Ergebnisbildschirm.

**Blitzrunde:** ✅ komplett Richtig/Falsch ab 40 gekannten geeigneten Fragen · ✅ sonst klassisch ohne Fehlermeldung (und ohne Lösung im Browser) · ✅ Anti-Raten: Rater ≈ 10 Münzen (nur Tagesbonus), 80 %-Spieler ≈ 46 → erfüllt „höchstens die Hälfte“.

**Wertung & Lernstand:** ✅ MC wie bisher · ✅ Rauswerfen voll/halb/0 · ✅ Richtig/Falsch halb, schließt keine Lücke · ✅ falsch öffnet Lücke (außer Rauswerfen, siehe BUG-1) · ✅ Joker volle XP, schließt keine Lücke · ✅ `presentation` + `mistakes` je Antwort · ✅ PROJ-74 gewichtet (Diff gegen letzte Fassung `20261118_qa_proj72_78_fixes.sql` geprüft: nur die drei gewollten Änderungen) · ✅ Streak/Badges/Level unverändert.

**Darstellung:** 👁 Design-System, Etiketten, Erst-Hinweis, Tastatur/Screenreader-Beschriftungen im Code vorhanden · ✅ „Frage melden“ bleibt erreichbar · ✅ Ergebnis-Übersicht mit Lösung und Erklärung.

**Steuerung:** ✅ Hauptschalter `QUIZ_VARIANTEN` (Standard aus) schaltet Varianten, Joker und Wette ab · ⏸ „nur klassisch“ (Kann-Kriterium) nicht gebaut.

**Technical Requirements:** ✅ Sicherheit/Zod/Anmeldung auf allen Wegen · ✅ RLS `quiz_rounds` ohne Richtlinie + `REVOKE ALL` · ⏸ **Fun-Audit-Abschnitt „Varianten“ fehlt** (BUG-6) · 👁 Performance: eine Zusatzabfrage für „gekannt“ über max. 10 IDs, Teilindex vorhanden.

### Edge Cases
✅ zu wenig gekannte Fragen · ✅ Verneinung / Verweis-Optionen / < 4 Optionen / zu lang · ✅ Joker ohne Münzen · ✅ Joker doppelt (zweiter Klick kostenlos, gleiche Optionen; Versionsprüfung bei parallelen Klicks) · ✅ Wette unter 5 Fragen · ⚠️ Wette manipuliert (BUG-2) · ✅ Abbruch: nichts gebucht, auch kein Joker · ✅ Neu laden: neue Runde, keine Doppelgutschrift (Abrechnung beansprucht `finished_at` atomar, zweites „fertig“ liefert gespeichertes Ergebnis) · ✅ Frage während der Runde geändert (Schnappschuss) · ✅ gesperrte Nachweis-Fragen ausgeschlossen · ✅ Tourismus/Spedition über Fachbereich · ✅ Meldung gilt der Frage.

### Bugs

| ID | Schwere | Befund | Nachstellen | Vorschlag |
|---|---|---|---|---|
| BUG-1 | **Medium** | Rauswerfen kann nie scheitern. Es gibt nur eine richtige Option; nach dem ersten Fehlgriff zeigt die Oberfläche sie als „die ist richtig, bleibt drin“ und sperrt sie, und der Server wertet einen zweiten Tipp darauf als Wiederholung (kein zweites Herz). Ergebnis: höchstens 1 Fehlgriff → immer mindestens halbe Belohnung; AC „bei 0 Herzen falsch“ und „falsch öffnet Lücke“ gelten für Rauswerfen nie. | Rauswerfen-Frage → richtige Option antippen → sie ist gesperrt und markiert; Rest wegtippen → „bestanden“ mit halber Belohnung. | Entscheidung nötig: **(a) 1 Herz** – richtige Option antippen = gescheitert (0 Belohnung, öffnet Lücke), Herz-Anzeige entfällt; oder (b) so lassen und Spec anpassen („1 Fehlgriff = halb, kein Scheitern“). Empfehlung: (a). |
| BUG-2 | **Medium** | Wette per API risikolos: Wette annehmen, bei Unsicherheit die letzte Frage **nicht** beantworten und direkt `/finish` aufrufen. `settleQuiz` wertet die Wette nur, wenn die letzte Frage beantwortet ist → kein Verlust; Rundenbonus bleibt. | `POST …/wager {accept:true}` → `POST …/finish` ohne Antwort auf Frage 10. | Angenommene Wette + unbeantwortete letzte Frage beim Abrechnen als **verloren** werten. |
| BUG-3 | Low | Joker auf der letzten Frage per API, bevor die Wette angeboten wird (Sperre greift nur, wenn `slip.wager` schon existiert). Danach Wette mit 3 statt 5 Optionen. | `POST …/joker {question_index: 9}` vor der Antwort auf Frage 9 → danach Wette annehmen. | Joker auf dem letzten Platz immer sperren, sobald Varianten an sind (der letzte Platz ist immer die mögliche Wettfrage). |
| BUG-4 | Low | Der Einsatz enthält den Rundenbonus (3), auch wenn am Ende < 5 Fragen beantwortet sind (dann entfällt der Bonus). Nur per API erreichbar (Fragen überspringen); Netto kann dann unter den Stand vor der Runde fallen – reiner Selbstschaden, verletzt aber den Grundsatz. | Nur Frage 9 richtig beantworten → Einsatz 4 → Wette an, Frage 10 falsch → Netto −3. | Rundenbonus im Einsatz nur, wenn bis zur vorletzten Frage schon ≥ 4 beantwortet sind (bzw. Einsatz beim Abrechnen auf tatsächlich Verdientes kappen). |
| BUG-5 | Low | Joker-Deckung je Runde: in zwei Tabs (zwei Runden) können mit 10 Münzen je 2 Joker genommen werden; beim Abrechnen wird bei 0 gekappt → Joker teilweise gratis. | Zwei Tabs `/quiz`, in beiden 2 Joker, beide schwach abschließen. | Offene Joker-Reservierungen über alle nicht abgerechneten Runden des Spielers summieren. |
| BUG-6 | Low | Fun-Audit-Abschnitt „Varianten“ fehlt (Technical Requirement „Messbarkeit“). Daten (`presentation`, `mistakes`, Wett-/Joker-Spalten) werden aber schon gespeichert. | `npm run fun:audit` → kein Abschnitt. | Vor dem Einschalten von `QUIZ_VARIANTEN` nachziehen, damit die Wirkung messbar ist. |

### Altlasten (nicht durch PROJ-129 entstanden, nur vermerkt)
- Blitzrunde: Runde starten, nicht abrechnen, neu starten → beliebig oft, bis das Ergebnis passt; eine Runde ohne Antwort gibt Tagesbonus + Streak. War mit dem alten Start-Token genauso.
- Münzstand wird beim Abrechnen gelesen und absolut zurückgeschrieben (kein atomares `+=`); gleichzeitiger Shop-Kauf oder zweite Abrechnung kann sich überschreiben. Gleiches Muster wie bisher.
- `/api/quiz/sessions` (Lücken schließen) nimmt beliebige Antworten an; Spieler dürfen per RLS eigene `quiz_sessions`/`quiz_answers` schreiben.
- Keine Rate-Limits auf den neuen Wegen (nur angemeldete Spieler, je Anfrage 1 Lesen + 1 Schreiben).

### Sicherheits-Audit (Red Team)
- ✅ Lösung nicht im Browser vor der Antwort (Start liefert nur Fragen/Optionen bzw. den Vorschlag; Zettel nur per Service-Schlüssel).
- ✅ Fremde Runden: Laden immer mit `user_id` → 404; abgelaufen/abgerechnet → 410; Runden-ID als UUID geprüft.
- ✅ Doppelte/parallele Anfragen: Versionsprüfung, Abrechnung atomar beansprucht, Rückgabe bei Fehler.
- ✅ Blitz-Antworten nach 70 s → 410; Tagessperre über `UNIQUE(user_id, calendar_day)`.
- ✅ XP/Münzen nur aus dem Zettel; Browser schickt beim Abrechnen nichts.
- ⚠️ BUG-2, BUG-3, BUG-5 (siehe oben).

### Deploy-Hinweis
`fetchAllUserAnswers` liest jetzt die Spalte `presentation`. **Ohne Migration** brechen Startseite, Fächerseiten und „Lücken schließen“. Die Migration `20261128_proj129_rundenzettel.sql` + Probe also **vor** dem Push einspielen (wie im Deploy-Ablauf üblich).

### Empfehlung
- **Bauschritt 1 (Rundenzettel, `QUIZ_VARIANTEN` aus): produktionsreif.** BUG-1 bis BUG-5 sind bei ausgeschaltetem Schalter nicht erreichbar (keine Varianten, kein Joker, keine Wette).
- **Vor `QUIZ_VARIANTEN=an`:** BUG-1 (Entscheidung) und BUG-2 beheben, BUG-3/4 gleich mit (klein), BUG-6 nachziehen, dann kurzer Re-Test. Danach Handy-Test im Browser (Wischen, Safari iOS).

### Bug-Fixes (/backend, 2026-11-23)

| ID | Behoben | Wie |
|---|---|---|
| BUG-1 | ✅ | Variante (a): `ELIMINATE_HEARTS = 1`. Richtige Option rauswerfen = sofort verloren (0 XP/Münzen, `is_correct = false` → öffnet Lücke). Hinweistext, Feedback-Titel („Die richtige rausgeworfen!“) und Screenreader-Text angepasst; Herz-Anzeige zeigt 1 Herz. Die Stufe „1 Fehlgriff = halb“ entfällt (Code bleibt harmlos, Wert ist nicht mehr erreichbar). |
| BUG-2 | ✅ | `settleQuiz`: angenommene Wette + letzte Frage unbeantwortet = **verloren**. |
| BUG-3 | ✅ | Joker auf der letzten Frage immer gesperrt – am Server (`applyJoker`) und in der Oberfläche (`jokerState`, Parameter `wagerOffered` entfällt). |
| BUG-4 | ✅ | Wett-Verlust gedeckelt auf den Rundengewinn ohne Wette (`max(0, Münzen + Bonus − Joker)`). Der Münzstand vor der Runde sinkt durch die Wette nie. `wager.delta` zeigt den tatsächlichen Verlust. |
| BUG-5 | ✅ | Neu `reservedJokerCoins`: zählt Joker aller **anderen** offenen Quiz-Runden des Spielers (nicht abgerechnet, < 3 h) und zieht sie vom Münzstand ab, bevor der Joker geprüft wird. Ist das nicht lesbar → 500, kein Joker. |
| BUG-6 | ✅ | `src/lib/variant-metrics.ts` (rein, getestet) + Abschnitt „Quiz-Varianten (PROJ-129)“ in `npm run fun:audit` (auch in `--json` unter `variants`): Anteil/Treffer je Form, Rauswerfen bestanden/verloren, Joker-Runden und -Münzen, Wett-Quote/-Gewinnrate/-Saldo (≈, Einsatz als Obergrenze), Münzen je Runde gegen die alte Regel. Lädt getrennt, damit der Report ohne Migration nicht bricht. Probelauf gegen Produktion erfolgreich (noch 0 Varianten). |

**Tests:** +11 Fälle (Regeln, Joker-Weg, `reservedJokerCoins`, Varianten-Auswertung). PROJ-129-Bereich 174/174 grün, `tsc` und Lint sauber. Kein Browser-Test.
**Altlasten** (siehe oben) bleiben bewusst unverändert.

## Deployment

**Stand 2026-11-23 – Bauschritt 1 live, Varianten noch aus.**

- **Produktion:** https://spedilern.vercel.app (Projekt `spedilern`), Commit `e72801e` auf `main`, Tag `v1.129.0-PROJ-129`.
- **Was live ist:** Rundenzettel für `/quiz` (Normalmodus) und `/blitzrunde`; Lösung nie mehr vor der Antwort im Browser; jede Antwort einzeln am Server geprüft; Abrechnung nur aus dem Zettel; `presentation`/`mistakes` je Antwort; Fun-Audit-Abschnitt. Alle Fragen laufen weiter als klassisches MC, Blitzrunde klassisch mit den alten Münzregeln.
- **Was bewusst noch aus ist:** Richtig/Falsch, Rauswerfen, Joker, Wette. Env-Variable `QUIZ_VARIANTEN` ist auf Vercel **nicht gesetzt** (= aus). Einschalten: `QUIZ_VARIANTEN=an` setzen + Neu-Deploy (ca. 2 Min.).
- **Datenbank:** Migration `20261128_proj129_rundenzettel.sql` war vor dem Push eingespielt. Per Lese-Abfrage gegen Produktion bestätigt: RLS an, 0 Richtlinien, keine Rechte für anon/authenticated auf `quiz_rounds`, 2 neue Spalten in `quiz_answers`, 4 in `quiz_sessions`, `question_difficulty_stats` neu, alle Bestandsantworten `classic`.
- **Verifiziert nach dem Deploy:** Build Ready; `POST /api/quiz/rounds`, `…/answer`, `…/joker`, `…/wager`, `…/finish` ohne Login → 401; `/quiz` und `/blitzrunde` → Weiterleitung zum Login.
- **Vor dem Push geprüft** (committeter Stand im Worktree): `tsc` sauber, 4498/4499 Tests grün – der eine rote Test (`werkzeugkiste-auszug`, Urheber-Anzeige im Regal) liegt außerhalb von PROJ-129 und war schon vorher rot; `npm run build` ok.
- **Verlauf:** Lokal und `origin/main` hatten getrennte SHAs für PROJ-122 (Cherry-Picks). Deshalb wurden nur die drei PROJ-129-Commits auf `origin/main` aufgebaut (Konflikt nur in `INDEX.md`, gelöst). Lokaler `main` bleibt unverändert.

### Nachtrag 2026-12-14: Varianten sind in Produktion aktiv
Eine Lese-Abfrage gegen Produktion zeigt: Die Varianten laufen seit dem ersten Tag (23.11.), der Stand oben („noch aus“) ist überholt.
- `quiz_answers` seit 23.11.: 4.470 klassisch, 106 Richtig/Falsch, 98 Rauswerfen, 33 Joker.
- `quiz_rounds`: 466 Runden von 96 Konten, davon 215 abgerechnet (der Rest abgebrochen oder abgelaufen).
- `quiz_sessions`: 280 mit Wett-Einsatz, davon 206 gewonnen; 27 mit Joker.
- Die Vercel-Variable selbst ließ sich mit den Rechten dieser Sitzung nicht lesen (403); die Daten sind aber eindeutig.
- Offen bleibt der Handy-Test im Browser (siehe unten).

### Noch offen (nicht blockierend)
- **Browser-Test am Handy** (Safari iOS, Chrome Android): normales Quiz, Blitzrunde; nach dem Einschalten zusätzlich Wischfrage, Rauswerfen, Joker, Wette. Kein Dev-Server erlaubt, daher bisher nur Code-Review und Vitest.
- **Einschalten von `QUIZ_VARIANTEN=an`:** erst nach ein paar Tagen Beobachtung (`npm run fun:audit` → Abschnitt „Quiz-Varianten“; `quiz_rounds` füllt sich, Runden werden abgerechnet) und nach dem Handy-Test.
- Kann-Kriterium „nur klassisch“ für Lehrkräfte (Spalte + Schalter) – nicht gebaut.
- Alte Wege `/api/quiz/blitz/start|finish` und `blitz-client.tsx` nach dem Einschalten entfernen.
- Altlasten aus der QA (Blitz-Neustart, Münzstand nicht atomar, `/api/quiz/sessions`, kein Rate-Limit).
