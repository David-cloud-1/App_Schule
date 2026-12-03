# PROJ-147: Schülerseite verständlicher – Starts, Zahlen und Texte (Phase 7, Teil 1)

## Status: Deployed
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

### Überblick
Fast alles ist Arbeit an der Oberfläche der Schülerseite. Neu im Backend ist nur eines: Die Wortlisten für Fantasienamen bekommen ein Geschlecht je Nomen, dazu kommt eine einmalige Korrektur der vergebenen Namen (B100). Es gibt keine neuen Rechte, keine neuen Seiten und keine neuen Pakete.

| Befund | Wo heute | Art der Änderung |
|---|---|---|
| B93 Blitzrunde | `blitzrunde/blitz-round-client.tsx` legt die Runde beim Öffnen an | Oberfläche (neuer Startbildschirm) |
| B94 Lücken | Kachel auf „Heute“, `quiz?mode=weak` | Oberfläche |
| B95 „Weiter“ | Rückmeldung in `quiz/quiz-round-client.tsx` (und ältere `quiz-client.tsx`) | Oberfläche (fester Bereich unten) |
| B96 Zahlen oben | Statusleiste auf `app/page.tsx` | Oberfläche (beschriftete Pillen mit Erklärfenster) |
| B97 Fach-Prozent | „Heute“ rechnet anders als Fachliste und Fachseite | Rechenweg vereinheitlichen + Oberfläche |
| B98 Streak-Satz | „Heute“-Screen, `lib/push-reminder.ts` | Text |
| B99 „Ausbilder“ | Beitritt, Prüfungsauswahl, Warteansicht | Text + Test |
| B100 Fantasienamen | `lib/pseudonyms.ts` und Datenbankfunktion | **Daten + einmalige Korrektur** |
| B101 „Opt-out“ | Schalter heißt schon „In Rangliste erscheinen“ | Feinschliff + Wächter-Test |

### A) Bausteine (Oberfläche)

```
Blitzrunde (/blitzrunde)
+-- NEU: Startbildschirm „Bereit?“
|   +-- 3 Regel-Zeilen: 60 Sekunden · bis zu 40 Fragen · Münzen und XP je richtiger Antwort
|   +-- grüner Knopf „Los geht’s“ (groß, sperrt sich nach dem ersten Tippen)
|   +-- Zurück-Pfeil / „Später“ → Startseite
+-- Runde läuft (wie bisher: Uhr, Karten, Flash)
+-- Ergebnis (wie bisher)
(„Heute schon erledigt“ erscheint schon statt „Bereit?“, nicht erst nach dem Tippen)

„Heute“-Screen (/)
+-- Statusleiste oben
|   +-- NEU: Zahl-Pille „🔥 12 Tage“   → Erklärfenster
|   +-- NEU: Zahl-Pille „⚡ 612 XP“    → Erklärfenster mit „Noch 38 XP bis Level 5“
|   +-- NEU: Zahl-Pille „🪙 48 Münzen“ → Erklärfenster („Wofür? Shop / Betrieb“)
+-- Streak-Satz: „12 Tage in Folge – lern heute, damit es so bleibt“ / bei 0: „Starte heute deine Serie“
+-- Lücken-Kachel: „3 Lücken“ + Erklärfenster beim Antippen des Info-Teils
+-- Fach-Ringe: „3 % gelernt“ (gleicher Wert wie Fachliste und Fachseite)

Lücken schließen (/quiz?mode=weak)
+-- NEU: kurzer Einstieg vor der ersten Frage: ein Satz „Was sind Lücken?“ + „Los geht’s“
+-- Ohne Lücken: „Keine Lücken – stark!“ + Knopf zur normalen Lernrunde

Lernrunde / Lücken – nach jeder Antwort
+-- NEU: fester Rückmelde-Bereich am unteren Rand
    +-- Titel richtig/falsch (Ansage für Bildschirmleser)
    +-- Erklärung (scrollt in sich, höchstens ca. halbe Bildschirmhöhe)
    +-- „Frage melden“ (klein)
    +-- „Weiter“ (bleibt immer stehen, bekommt den Fokus)

Fachliste (/subjects) und Fachseite (/subjects/[code])
+-- eine Angabe „X % gelernt“ (antippbar → ein Satz, was gezählt wird)
+-- Fachseite: „X von Y Themen gemeistert“ nur als zweite Zeile, ohne eigenes Prozent
+-- Fach ohne Fragen: „Noch keine Fragen“

Beitritt mit Code, Prüfungsauswahl, Warteansicht
+-- Texte „Lehrkraft“ statt „Ausbilder“, Platzhalter „z. B. ABCD-EF“

Profil
+-- Schalter „In der Rangliste anzeigen“ + ein Satz Erklärung (Bedeutung unverändert)
```

**Neue kleine Bausteine (wiederverwendet, je eine Datei):**
- **Zahl mit Erklärung** (`StatPill`): Symbol + Zahl + Wort, antippbar, öffnet ein kleines Fenster (shadcn `Popover`) mit einem Satz und optional dem nächsten Ziel. Genutzt für Streak, XP, Münzen, Lücken und den Fach-Fortschritt. Mindestens 44 px Tippfläche, Vorlesetext „12 Tage Streak“.
- **Fester Rückmelde-Bereich** (`AnswerFeedbackBar`): Steht am unteren Rand (über dem sicheren Bereich des Handys). Die Seite darüber bekommt so viel Platz unten, wie der Bereich hoch ist, damit keine Antwortmöglichkeit verdeckt wird. Wird von der Lernrunde mit Varianten **und** der älteren Lernrunde genutzt (beide laufen je nach Schalter `QUIZ_VARIANTEN`).
- **Startbildschirm Blitzrunde** (`BlitzReady`): Teil der Blitzrunden-Seite, kein eigener Weg.

**Übungsprüfung:** Sie zeigt während der Prüfung keine Erklärung (die gibt es erst in der Auswertung). Ihre Leiste mit „Weiter“ steht schon fest unten. Hier wird nur geprüft, dass sie bei 360 × 640 px sichtbar bleibt. Die Bottom-Navigation ist während aller Runden ohnehin ausgeblendet (bestehende Regel), sie kann den Bereich also nicht überlagern.

### B) Daten

**Blitzrunde – keine Änderung an den Daten.**
Heute legt die Seite beim Öffnen sofort einen Rundenzettel an, und der Server misst die Antwortzeit ab diesem Moment. Künftig fragt die Seite beim Öffnen nur „Ist die Blitzrunde heute noch frei?“ (die Abfrage gibt es schon). Der Rundenzettel entsteht erst beim Tippen auf „Los geht’s“. Damit läuft vorher nachweislich keine Zeit, und es entsteht kein Versuch. Als „gespielt“ zählt wie bisher erst eine abgerechnete Runde.
Ein Münz-Tageslimit gibt es für die Blitzrunde nicht. Sie ist einmal am Tag spielbar. Ist sie schon gespielt, zeigt der Startbildschirm gleich „Heute schon erledigt“ statt „Bereit?“. Damit ist der Edge Case „Tageslimit“ abgedeckt.

**Fach-Fortschritt – ein Rechenweg.**
Heute rechnet „Heute“ über alle Fragen eines Fachs, Fachliste und Fachseite nur über die Fragen der gewählten Stufe. Daher kommen die unterschiedlichen Prozentwerte. Künftig nutzen alle drei Stellen dieselbe vorhandene Rechnung aus `lib/learn-library.ts` (Fragen der gewählten Stufe, die mindestens einmal richtig beantwortet wurden; Richtig/Falsch- und Joker-Antworten zählen wie bisher nicht). Das Wort dafür ist „gelernt“. Der Erklärsatz lautet z. B. „Anteil der Fragen deiner Stufe, die du schon einmal richtig beantwortet hast.“

**Fantasienamen – Geschlecht je Nomen (Datenbank).**
Heute speichert jeder Bereich eine einfache Wortliste. Neu speichert er je Wort auch das Geschlecht:
```
Jeder Bereich hat eine Nomen-Liste. Jeder Eintrag hat:
- das Wort (z. B. „Lieferung“)
- das Geschlecht: männlich, weiblich oder sächlich
  (fehlt es, wird das Wort nicht vergeben)
```
- Die Adjektive werden als Stamm gespeichert („Gewandt“), die Endung kommt beim Erzeugen dazu: männlich „-er“, weiblich „-e“, sächlich „-es“. Alle 80 heutigen Adjektive enden auf „-er“, der Stamm entsteht also durch Abschneiden. Das wird einmal geprüft und per Test festgehalten.
- Die Geschlechter für die bestehenden Listen (Spedition, Tourismus, neutraler Rückfall) trägt die Änderung gleich mit ein. Hat ein Bereich danach noch Wörter ohne Geschlecht, gilt „nicht vergeben“. Bleibt kein vergebbares Wort, nimmt der Bereich die neutrale Liste.
- **Eine Quelle:** Heute gibt es die Namensbildung doppelt, in der Datenbank (bei neuen Konten) und im Code (bei „Neuen Namen würfeln“ im Profil). Künftig ruft auch „Neuen Namen würfeln“ die Datenbankfunktion auf. Die Liste im Code entfällt, damit beide nie auseinanderlaufen.
- Die Bereichs-Verwaltung (Schnittstelle für den Super-Admin) nimmt künftig Wort **und** Geschlecht an. Eine eigene Oberfläche dafür gibt es heute nicht und wird hier nicht gebaut.

**Einmalige Korrektur der vergebenen Namen.**
- Ein Lauf liest alle Namen, erkennt Adjektiv und Nomen und setzt die richtige Endung. Adjektiv und Nomen bleiben gleich.
- Namen, die sich nicht eindeutig zerlegen lassen (z. B. selbst geänderte Listen), bleiben unverändert und stehen im Protokoll.
- **Wäre ein korrigierter Name schon vergeben**, bekommt er eine Zusatzzahl („Gewandte Lieferung 2“). Begründung: Die Person behält ihren Namen, wie es das Kriterium verlangt, und bleibt in der Rangliste unterscheidbar. Ein ganz neuer Name würde sie verwirren.
- Der Lauf schreibt ein Protokoll „vorher → nachher“ (eigene Tabelle, nur für Admins lesbar) und hat einen Rückweg, der die alten Namen wiederherstellt.
- Rangliste, Profil und Lehrkräfte-Ansichten lesen den Namen aus dem Profil. Sie zeigen den neuen Namen ohne weitere Änderung.

### C) Technische Entscheidungen (warum so)
- **Runde erst auf Tippen anlegen statt Uhr anhalten:** Der Server misst die Zeit ab Anlage des Rundenzettels. Würde die Seite die Runde vorher anlegen und nur die Uhr anhalten, liefe die Zeit am Server trotzdem. Erst auf Tippen anlegen ist der einzige Weg, der ohne Server-Änderung wirklich fair ist. Doppeltes Tippen ist durch Sperren des Knopfs abgefangen.
- **Fenster statt Tooltip für Zahlen:** Am Handy gibt es kein „Darüberfahren“. Ein Fenster per Antippen (shadcn `Popover`) funktioniert mit Finger, Tastatur und Bildschirmleser und schließt per Tippen daneben, Esc oder „×“.
- **Fester Bereich statt Hinscrollen:** Automatisches Scrollen zu „Weiter“ springt und verliert bei langen Erklärungen die Frage aus dem Blick. Ein fester Bereich mit eigener Scrollfläche hält Knopf und Erklärung zusammen.
- **Geschlecht in der Datenbank statt im Code raten:** Endungen wie „-ung“ sind meist weiblich, aber nicht immer sicher („Pool“, „Lounge“, „Gate“). Eine gepflegte Angabe ist zuverlässig. Neue Wörter ohne Angabe werden nicht vergeben, so entstehen keine neuen Fehler.
- **Datenbankfunktion als einzige Quelle:** Sie wird beim Anlegen jedes Kontos ohnehin genutzt. Der zweite Weg im Code würde sonst die alte Grammatik weiter erzeugen.
- **Texte zentral prüfen:** Ein Test durchsucht die Schülerseite nach „Ausbilder“, „Opt-out“ und „-Tage-Streak“ (wie `begriffe.test.ts` im Lehrkräfte-Bereich). So kommen alte Wörter nicht zurück.

### D) Tests (neu)
- Blitzrunde: Beim Öffnen wird **keine** Runde angelegt. Erst „Los geht’s“ legt genau eine an, auch bei Doppeltippen. Bei „schon gespielt“ erscheint sofort „Heute schon erledigt“.
- Fantasienamen: Endungen für alle drei Geschlechter. Nomen ohne Geschlecht werden nicht vergeben. Korrektur: Zusatzzahl bei Doppelung, unbekannte Namen bleiben.
- Fach-Fortschritt: „Heute“, Fachliste und Fachseite liefern für dieselben Daten denselben Wert.
- Texte: kein „Ausbilder“, „Opt-out“ oder „-Tage-Streak“ auf der Schülerseite. Streak-Satz für 0, 1 und viele Tage. Push-Text angepasst (bestehender Test erwartet heute noch „5-Tage-Streak“).
- E2E bei 360 × 640: „Weiter“ nach langer Erklärung ohne Scrollen sichtbar.

### E) Reihenfolge beim Bauen
1. `/frontend`: B93, B94, B95, B96, B97, B98, B99, B101 (reine Oberfläche, einzeln auslieferbar).
2. `/backend`: B100 (Wortliste mit Geschlecht, Funktion, einmalige Korrektur mit Protokoll). **Die Liste der Geschlechter und das Korrektur-Protokoll werden vor dem Lauf auf der echten Datenbank zur Freigabe vorgelegt.**

### F) Pakete
Keine neuen. `Popover`, `Button` und `Switch` aus shadcn/ui sind vorhanden.

## Implementierung Frontend (2026-12-03)

Gebaut: B93, B94, B95, B96, B97, B98, B99, B101. **Offen: B100 (Fantasienamen) → `/backend`.**

| Befund | Umsetzung |
|---|---|
| B93 | `blitzrunde/page.tsx` prüft „heute schon gespielt?“ auf dem Server. `BlitzRoundClient` startet mit „Bereit?“ (`BlitzReady`: drei Regel-Zeilen, „Los geht’s“, Zurück-Pfeil und „Später“). Der Rundenzettel entsteht erst beim Tippen; Doppeltippen ist gesperrt. Bei Startfehler führt „Erneut versuchen“ zurück zu „Bereit?“. |
| B94 | `GapsIntro` vor der Lücken-Runde (ein Satz aus `lib/gaps.ts`, Anzahl, „Los geht’s“). Leerzustand „Keine Lücken – stark!“ mit Hauptaktion „Normale Lernrunde starten“. Kachel auf „Heute“ zeigt „3 Lücken“ (Antippen → Einstieg mit Erklärung), Fachseite „3 Lücken“ statt „3“. |
| B95 | `components/quiz-round/answer-feedback-bar.tsx`: fester Bereich unten, Erklärung scrollt bis 32 % der Höhe, Platzhalter gleicher Höhe hält die Antworten frei, `role="status"`, Fokus auf „Weiter“ (`aria-describedby`). Eingebaut in `quiz-round-client.tsx` und `quiz-client.tsx` (Lücken und Rückfall ohne Varianten). Übungsprüfung unverändert (zeigt keine Erklärung, Leiste stand schon unten); Bottom-Navigation ist in Runden ausgeblendet. |
| B96 | `components/stat-pill.tsx` (`StatPill`, shadcn-`Popover`, neu `PopoverClose` exportiert): „🔥 12 Tage“, „⚡ 612 XP“, „🪙 48 Münzen“ mit Erklärfenster und nächstem Ziel. Der Münzstand kommt jetzt serverseitig aus dem Profil statt per `CoinBalance`-Abruf. |
| B97 | „Heute“ nutzt jetzt `fetchLearnQuestions` + `subjectProgress` (Stufe aus dem Cookie, ohne Nur-Nachweis-Fragen) wie Fachliste und Fachseite. Anzeige überall `learnedLabel()` = „X % gelernt“; Erklärung `PROGRESS_EXPLANATION` über `InfoHint` „Was zählt?“. Fachseite: „X von Y Themen gemeistert“ nur noch als zweite Zeile; ohne Fragen „Noch keine Fragen“. |
| B98 | `lib/streak-text.ts` (`daysInRow`, `daysWord`, `streakNudge`) für „Heute“ und Push (`push-reminder.ts`). Bei 0 Tagen: „Starte heute deine Serie: Eine Runde reicht.“ |
| B99 | „Lehrkraft“ in Beitritt, Prüfungsauswahl und Warteansicht. Platzhalter „Code eingeben“ plus Hinweis „6 Zeichen aus Buchstaben und Zahlen“. |
| B101 | Schalter heißt „In der Rangliste anzeigen“ mit An/Aus-Satz; Bedeutung unverändert. Hilfetext im Konto angepasst, Leseseite neu erzeugt. |

**Abweichungen vom Tech Design**
- Lücken-Kachel: kein eigenes Fenster. Antippen öffnet den neuen Einstieg, der Lücken erklärt (verschachtelte Knöpfe in einem Link wären ungültig).
- Fach-Fortschritt: Die Erklärung hängt an einem „Was zählt?“-Knopf neben der Überschrift bzw. der Angabe, weil Ring und Zeile selbst Links zur Fachseite sind.

**Tests (neu/angepasst):** `blitz-round-client.test.tsx` (kein Abruf beim Öffnen, Doppeltippen, schon gespielt), `stat-pill.test.tsx`, `answer-feedback-bar.test.tsx`, `gaps-intro.test.tsx`, `streak-text.test.ts`, `schuelerseite-texte.test.ts` (kein „Ausbilder“, „Opt-out“, „-Tage-Streak“ auf der Schülerseite), Push-Tests auf „Tage in Folge“. Gesamte Suite grün, Build grün.

**Für /qa:** Sichtprüfung bei 360 × 640, 390 und 768 px (feste Rückmeldung bei langer Erklärung, drei Pillen oben bei großen Zahlen) und E2E „Weiter ohne Scrollen“ stehen noch aus. Lokal ohne Supabase nicht prüfbar.

## Implementierung Backend (2026-12-03) – B100

**Datenbank** (`supabase/migrations/20261205_proj147_pseudonym_grammatik.sql`, Rückweg `…_down.sql`):
- Neue Spalte `departments.pseudonym_noun_genders` (jsonb Wort → `m`/`f`/`n`), gefüllt für Spedition (200 Wörter) und Tourismus (129 von 130). Quelle: `supabase/data/pseudonym-genders.json`. „Lastminute“ bekommt bewusst kein Geschlecht und wird nicht mehr vergeben (trägt aktuell niemand).
- `pseudonym_adjective(männlich, geschlecht)` und neue Fassung von `generate_unique_pseudonym()`: nur Nomen mit Geschlecht, Endung -er/-e/-es; ohne vergebbares Nomen neutrale Rückfall-Liste (alle männlich).
- Protokoll-Tabelle `pseudonym_corrections` (RLS an, lesen nur `is_admin()`, schreiben nur über die Funktion; `ON DELETE CASCADE` mit dem Profil) und `correct_pseudonym_grammar(p_apply)` (`SECURITY DEFINER`, nur `service_role`). Vorschau mit `false`, Korrektur mit `true`. Zusatzzahl bei Doppelung, Namen mit Zahl und ein zweiter Lauf werden erkannt.
- Die eigentliche Korrektur steht getrennt in `20261205b_proj147_pseudonym_korrektur.sql` (Rückweg `…_down.sql` stellt die alten Namen aus dem Protokoll wieder her).

**Code:**
- `POST /api/profile/pseudonym` („Neuen Namen würfeln“) ruft jetzt `generate_unique_pseudonym()` auf; bei gleichzeitig vergebenem Namen (23505) wird neu gewürfelt; keine technischen Fehlertexte mehr. `src/lib/pseudonyms.ts` (zweite Namensquelle) entfernt.
- Bereichs-Verwaltung (`/api/admin/departments`, `/api/admin/departments/[id]`) nimmt `pseudonym_noun_genders` an (Zod: nur m/f/n, höchstens 300).
- `src/lib/pseudonym-grammar.ts` (Schema, Beugung als Spiegel der SQL-Funktion).

**Geprüft:**
- Lokal auf Postgres 16 mit den echten Wortlisten und allen 255 Live-Namen: Vorschau = unabhängige Rechnung (110 Korrekturen, 145 schon richtig, 0 Doppelungen, 0 unbekannt); zweiter Lauf „alles richtig“; 4000 neue Namen ohne falsche Endung und ohne „Lastminute“; Zusatzzahl („Gewandte Lieferung 2“); beide Rückwege; erneutes Einspielen.
- Tests: `pseudonym-grammar.test.ts` (Endungen, alle Adjektive auf -er, jedes Nomen hat ein Geschlecht, Migration = Quelle, Rückfall gefüllt), `api/profile/pseudonym/route.test.ts` (401, Datenbankfunktion, Neu-Würfeln, Fehler). Gesamte Suite grün.

**Live eingespielt am 2026-12-03** nach Freigabe (Geschlechter wie in der Vorschau, „Lastminute“ ohne Geschlecht):
1. `proj147_pseudonym_grammatik`: Tourismus 129, Spedition 200 Geschlechter; Live-Vorschau 110 korrigiert / 145 richtig / 0 Zusatzzahl, Beispiele neu: „Stürmische Drohne“, „Eiserne Seilbahn“.
2. `proj147_pseudonym_korrektur`: 110 Namen korrigiert, 110 Einträge im Protokoll `pseudonym_corrections`. Danach: 255 Namen, alle eindeutig, Prüflauf „255 richtig“.
- Supabase-Sicherheitsprüfung: kein Hinweis zu den neuen Objekten.
- Vorschau zur Freigabe: [docs/vorschau/proj147-fantasienamen.md](../docs/vorschau/proj147-fantasienamen.md).

## QA Test Results

**Tested:** 2026-12-03
**Umgebung:** lokal (`next dev`, Chromium) ohne Anmeldung; Bausteine auf einer vorübergehenden Prüfseite bei 360 × 640, 390 × 844 und 768 × 1024 px gemessen (nicht eingecheckt). Datenbank-Teil (B100) direkt auf der Live-Datenbank geprüft.
**Tester:** QA Engineer (AI)

### Acceptance Criteria Status

#### B93 Blitzrunde startet erst auf Tippen
- [x] „Bereit?“ mit drei Regel-Zeilen (Zeit, Fragen, Münzen) bei allen drei Breiten
- [x] „Los geht’s“ 56 px hoch, ohne Scrollen sichtbar; erst dann entsteht der Rundenzettel
- [x] Beim Öffnen kein einziger Abruf an `/api/…` (gemessen), also keine Zeit und kein Versuch
- [x] Zurück-Pfeil (44 px) und „Später“ führen zur Startseite, ohne dass etwas gezählt wird

#### B94 Lücken mit Erklärung
- [x] Einstieg mit Erklärsatz, Anzahl („Du hast gerade 3 Lücken.“) und „Los geht’s“
- [x] Kachel zeigt „3 Lücken“; Antippen öffnet den erklärenden Einstieg (dokumentierte Abweichung statt Fenster)
- [x] Ohne Lücken: „Keine Lücken – stark!“ mit „Normale Lernrunde starten“

#### B95 Erklärung und „Weiter“ immer sichtbar
- [x] Fester Bereich in Lernrunde und Lücken; Übungsprüfung zeigt keine Erklärung, ihre Leiste klebt schon unten
- [x] 360 × 640 mit sehr langer Erklärung: „Weiter“ (48 px) sichtbar ohne Scrollen, Erklärung scrollt im Bereich
- [x] Letzte Antwortmöglichkeit nach Scrollen vollständig über dem Bereich (Platzhalter wirkt) bei allen Breiten
- [x] Bottom-Navigation in Runden ausgeblendet
- [x] `role="status"` / `aria-live`, Fokus liegt danach auf „Weiter“, Seite springt nicht (scrollY 0)

#### B96 Zahlen oben und Kachel beschriftet
- [x] ~~BUG-1~~ behoben: Wort unter der Zahl, nie gekürzt (Nachprüfung unten)
- [x] Fenster mit Satz und nächstem Ziel; schließt per Esc, „×“ und Tippen daneben (alle drei gemessen)
- [x] Lücken-Kachel „3 Lücken“
- [x] Vorlesetext mit Wort und Zahl („12 Tage Streak – Erklärung öffnen“); Tippfläche 44 px

#### B97 Fach-Fortschritt als eine Zahl
- [x] „X % gelernt“ auf Kachel, Fachliste und Fachseite
- [x] „Was zählt?“ erklärt in einem Satz
- [x] Fachseite: „X von Y Themen gemeistert“ als zweite Zeile ohne Prozent
- [x] Alle drei Stellen rechnen mit `subjectProgress` und derselben Stufe aus dem Cookie → gleicher Wert

#### B98 Streak-Satz
- [x] „1 Tag in Folge“ / „12 Tage in Folge“ auf „Heute“ und in der Push-Erinnerung (Unit-Tests)
- [x] Bei 0: „Starte heute deine Serie: Eine Runde reicht.“

#### B99 Beitritt mit Code
- [x] „Lehrkraft“ in Beitritt, Prüfungsauswahl, Warteansicht; Test verbietet „Ausbilder“ auf der Schülerseite
- [x] Platzhalter „Code eingeben“ plus Hinweis, kein echt wirkender Code

#### B100 Fantasienamen grammatisch richtig
- [x] Neue Namen gebeugt (lokal 4000 Stichproben ohne falsche Endung; Live-Vorschau „Stürmische Drohne“)
- [x] Jedes vergebene Nomen hat ein Geschlecht; „Lastminute“ wird nicht vergeben; Rückfall-Liste gefüllt
- [x] Live: 110 Namen korrigiert, Protokoll mit 110 Einträgen, 255 Namen / 255 eindeutig
- [x] Rangliste, Profil, Lehrkräfte-Ansichten lesen `profiles.pseudonym` → sofort korrigiert. Hinweis: „Neuen Namen würfeln“ nutzt live bis zum Deploy noch den alten Code

#### B101 „Opt-out“ ersetzen
- [x] „In der Rangliste anzeigen“ mit An/Aus-Satz; Test verbietet „Opt-out“
- [x] Bedeutung unverändert (`leaderboard_opt_out` invertiert angezeigt, API-Tests grün)

#### Allgemein
- [x] Texte duzen, kurz, ohne Fachwörter
- [x] Neue Bedienelemente ≥ 44 px, Animationen 200 ms mit `motion-reduce`
- [ ] Abhaken von B93–B101 in `docs/plan-uebersichtlichkeit.md` – beim Deploy

### Edge Cases Status
- [x] Blitzrunde im Hintergrund auf „Bereit?“: es läuft nichts (Uhr erst in Phase „active“)
- [x] Doppelt auf „Los geht’s“: genau ein Start (Unit-Test + Sperre im Knopf und in `start()`)
- [x] Tageslimit Münzen: Es gibt kein eigenes Münz-Tageslimit; die Runde ist einmal am Tag, schon gespielt → direkt „Heute schon erledigt!“ statt „Bereit?“
- [x] ~~BUG-2~~ behoben: Sehr lange Erklärung, Bereich höchstens 48 % der Höhe, „Weiter“ sichtbar
- [x] Bildschirmtastatur (Freitext): Bereich erscheint erst nach dem Absenden, Platzhalter hält das Feld frei
- [x] Neuer Azubi (0/0/0): Wörter stehen da, Fenster erklären den Einstieg; bei 360 px nicht abgeschnitten
- [x] Fach ohne Fragen: „Noch keine Fragen“
- [x] Doppelter Name nach Korrektur: Zusatzzahl (lokal geprüft), live 0 Fälle
- [x] Nomen ohne Geschlecht wird nicht vergeben
- [x] Lehrkraft in der Schüleransicht: gleiche Seiten, keine Sonderwege

### Security Audit Results
- [x] Seiten `/`, `/blitzrunde`, `/quiz?mode=weak`, `/subjects`, `/profile` leiten ohne Anmeldung zum Login (E2E)
- [x] `POST /api/quiz/rounds`, `POST /api/profile/pseudonym` → 401; `PATCH /api/admin/departments/[id]` ohne Anmeldung abgewiesen (E2E)
- [x] `correct_pseudonym_grammar` nur `service_role` (live: `anon`/`authenticated` ohne EXECUTE)
- [x] `pseudonym_corrections`: RLS an, eine Policy (lesen nur Admins)
- [x] `generate_unique_pseudonym` ist ausführbar für `authenticated` wie seit PROJ-22, liest nur und gibt Text zurück (kein Schreibzugriff)
- [x] Würfeln schreibt nur das eigene Profil (`user.id` vom Server), allgemeines API-Ratenlimit greift
- [x] Admin-Eingabe `pseudonym_noun_genders` per Zod begrenzt (nur m/f/n, höchstens 300)
- [x] Supabase-Sicherheitsprüfung ohne Hinweis zu neuen Objekten

### Bugs Found

#### BUG-1: Wörter neben den Zahlen oben bei 360 px abgeschnitten
- **Severity:** High (Kern von B96 auf der Pflicht-Breite)
- **Steps to Reproduce:**
  1. „Heute“-Screen bei 360 px Breite
  2. Typische Werte, z. B. 12 Tage / 612 XP / 48 Münzen
  3. Expected: „🔥 12 Tage  ⚡ 612 XP  🪙 48 Münzen“ voll lesbar
  4. Actual: „612 X…“, „48 Mü…“. Bei 30 / 930 / 134 (90 % der Live-Konten liegen darunter) sind alle drei Wörter gekürzt; bei 25.830 XP auch bei 390 px
- **Gemessen:** 0/0/0 ok; 12/612/48 → XP, Münzen gekürzt; 30/930/134 → alle drei; 390 px erst ab fünfstelligen XP
- **Hinweis für den Fix:** Platz fehlt neben dem Profil-Knopf. Möglich: Abstände/Innenabstand der Pillen kleiner, Wort kürzer („Mü.“ nein), Zahlen kompakt („25,8 Tsd.“), oder Pillen in eine eigene Zeile unter dem Kopf
- **Priority:** Fix before deployment

#### BUG-2: Rückmeldebereich bei langer Erklärung über der Hälfte der Höhe
- **Severity:** Low
- **Steps:** Falsche Antwort mit sehr langer Erklärung bei 360 × 640 → Bereich 361 px = 56 % (390 × 844: 52 %). Ziel laut Edge Case „etwa die Hälfte“. „Weiter“ bleibt sichtbar.
- **Hinweis:** Erklärungsbereich z. B. auf `max-h-[32dvh]` statt 40dvh
- **Priority:** Nice to have

#### BUG-3: Tourismus liest „Münzen“ statt „Reisetaler“
- **Severity:** Low
- **Steps:** Azubi im Bereich Tourismus → „Heute“: Pille zeigt „Münzen“, das Fenster darüber „Reisetaler“; „Bereit?“ der Blitzrunde nennt ebenfalls „Münzen“ (Spec nennt „Münzen“, die übrige App nutzt den Bereichsnamen)
- **Priority:** Nice to have (Entscheidung: allgemeines Wort lassen oder Bereichsname)

#### BUG-4: Kleinigkeiten
- **Severity:** Low
- Fachseite ohne Fragen: Fortschrittsbalken liest „0 % gelernt“ vor, sichtbar steht „Noch keine Fragen“
- „Bereit?“ nennt „60 Sekunden“ fest statt `BLITZ_SECONDS`
- **Priority:** Nice to have

### Bugfixes nach QA (2026-12-03)
- **BUG-1 behoben:** Pillen zeigen oben Symbol und Zahl, darunter das Wort (nie gekürzt, Tippfläche 44 px). Zahlen ab 10.000 kurz („25,8 Tsd.“, `src/lib/stat-format.ts`, abgerundet, Vorlesetext voll). Gemessen: bei 360 px passen alle Fälle bis „365 Tage · 250 Tsd. XP · 99,9 Tsd. Münzen“ ohne Kürzung (49 px frei), bei 320 px noch ohne Überlauf der Seite.
- **BUG-2 behoben:** Erklärung scrollt ab 32 % der Höhe; Bereich mit sehr langer Erklärung 48 % (360 × 640), 44 % (390 × 844), 42 % (768 × 1024); „Weiter“ überall sichtbar.
- **BUG-3 behoben:** Kurzes Wort der Bereichswährung (`currencyWord`: Frachtmünzen → „Münzen“, Reisetaler → „Taler“) in der Pille, im „Bereit?“ und in der Abrechnung der Blitzrunde; Tipp im Fenster nennt den vollen Namen.
- **BUG-4 behoben:** Fachseite ohne Fragen liest „Noch keine Fragen“ vor; „Bereit?“ nimmt die Sekunden aus `BLITZ_SECONDS`.
- Tests: `stat-format.test.ts` neu, Blitzrunde nennt „Taler“, Rückmeldebereich auf 32dvh.

### Automatisierte Tests
- Vitest: 421 Dateien, 5729 Tests grün
- E2E neu: `tests/PROJ-147-schuelerseite-verstaendlicher.spec.ts` (8 Tests) grün
- E2E Regression PROJ-3, PROJ-8, PROJ-14: grün bis auf 2 PROJ-3-Tests, die den App-Namen auf der Login-Seite erwarten. Der kommt aus Supabase, das lokal fehlt; kein Bezug zu PROJ-147 (Login unverändert)

### Nachprüfung nach den Fixes (2026-12-03)
Gleiche Prüfseite (danach entfernt), Chromium, Breiten 360 × 640, 375 × 812, 390 × 844, 768 × 1024, 1440 × 900:
- **Pillen oben (BUG-1, BUG-3):** Werte 0/0/0, 12/612/48, 30/25.830/1.079 (Tourismus), 365/250.400/99.999 – bei allen Breiten kein Wort gekürzt, kein Überlauf, kein Überlappen mit dem Profil-Knopf, jede Pille ≥ 44 px. Fenster öffnet und schließt mit Esc. Tourismus zeigt „Taler“, Spedition „Münzen“.
- **Rückmeldebereich (BUG-2):** sehr lange Erklärung 48 % / 45 % / 44 % / 42 % / 44 % der Höhe; „Weiter“ ohne Scrollen sichtbar und fokussiert; letzte Antwort frei.
- **Blitzrunde:** „Bereit?“ nennt „60 Sekunden“ aus `BLITZ_SECONDS` und die Bereichswährung; „Los geht’s“ sichtbar, ≥ 44 px; beim Öffnen 0 Abrufe.
- **BUG-4:** Vorlesetext der Fachseite ohne Fragen per Code-Durchsicht geprüft.
- **Tests:** Vitest 422 Dateien / 5733 Tests grün; E2E PROJ-147, PROJ-14, PROJ-8, PROJ-4/5: 39 bestanden, 18 übersprungen (brauchen Anmeldung), 0 fehlgeschlagen; Build grün.
- **Nicht möglich:** Firefox und Safari (hier nur Chromium installiert); Abläufe mit echter Anmeldung (lokal kein Supabase). Empfehlung: nach dem Deploy einmal am Handy „Heute“, eine Lernrunde mit Erklärung und die Blitzrunde ansehen.

### Summary
- **Acceptance Criteria:** 32/33 bestanden, 1 offen bis Deploy (B93–B101 im Plan abhaken)
- **Bugs Found:** 4 (0 critical, 1 high, 0 medium, 3 low) – alle behoben und nachgeprüft
- **Security:** Pass
- **Production Ready:** YES
- **Recommendation:** Deploy

## Deployment
**Live seit 2026-12-03** auf https://spedilern.vercel.app und https://touristiklern.vercel.app, Deployment `dpl_HonS45xLpgXJnRqPnCMQzrbCKKsA`, Commit `fe18231`. Datenbank-Änderungen (B100) liefen schon vorher live (`proj147_pseudonym_grammatik`, `proj147_pseudonym_korrektur`). Keine neuen Umgebungsvariablen. B93–B101 in `docs/plan-uebersichtlichkeit.md` abgehakt.

**Geprüft:** Build READY, Aliase gesetzt, keine Laufzeitfehler nach dem Deploy.
**Nicht geprüft:** Aufruf der Seite von hier aus (Proxy lässt die Adresse nicht durch), Firefox/Safari, Abläufe mit Anmeldung. Von Hand am Handy prüfen: „Heute“ (drei Zahlen mit Wort, Antippen erklärt), eine Lernrunde mit falscher Antwort (Erklärung und „Weiter“ unten), Blitzrunde („Bereit?“, Uhr erst nach „Los geht’s“), Profil („Neuen Namen würfeln“ gibt gebeugte Namen, Schalter „In der Rangliste anzeigen“), im Tourismus „Taler“.
**Rollback:** Vercel → Deployments → `dpl_FsVqYydFTLYbfP5MRoBGtNFmsacz` „Promote to Production“. Die Namenskorrektur bleibt davon unberührt; sie lässt sich bei Bedarf mit `20261205b_proj147_pseudonym_korrektur_down.sql` zurücknehmen.
