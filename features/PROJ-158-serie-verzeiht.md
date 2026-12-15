# PROJ-158: Die Serie verzeiht – Frühbonus, Badge „Zweiter Tag“ und Freeze

## Status: Architected
**Created:** 2026-12-14
**Last Updated:** 2026-12-15

## Dependencies
- Requires: PROJ-5 (Streak System) – Tagesserie (`current_streak`, `longest_streak`, `last_session_date`)
- Requires: PROJ-7 (Achievements & Badges) – neues Badge
- Requires: PROJ-19 / PROJ-20 (Frachtmünzen, Shop) – Freeze kaufen
- Requires: PROJ-129 (Rundenzettel) – Abrechnung in `/api/quiz/rounds/[id]/finish`
- Beeinflusst: PROJ-18 (Rückkehr-Erinnerung), PROJ-42 („Heute“-Screen)
- Gut zusammen mit: PROJ-157 (Konfetti bei neuem Badge)

## Hintergrund
Stand Produktion am 14.12.2026, nur Schülerkonten (265):

| Beste Serie je Konto | Konten |
|---|---|
| 0–1 Tag | 225 (85 %) |
| 2 Tage | 27 |
| 3–6 Tage | 11 |
| 7+ Tage | 2 |

Gründe im Code:
- `calcNewStreak` kennt nur drei Fälle: heute, gestern, sonst zurück auf 1. Ein einziger verpasster Tag löscht alles.
- Den XP-Bonus für die Serie gibt es erst ab 7 Tagen (`STREAK_BONUS_THRESHOLD = 7`). Das haben zwei Konten je erreicht.
- Das erste Serien-Badge („Feuerstarter“) liegt bei 3 Tagen. Für das Verhalten, das die App am dringendsten braucht – **einmal wiederkommen** – gibt es nichts.

Quelle der Idee: `docs/engagement-ideas.md`, Idee 3.

## Entscheidungen (mit dem Nutzer am 2026-12-14 festgelegt)
- **Freeze:** 1 gratis pro Woche **und** zusätzlich im Shop kaufbar. Höchstens 2 auf Vorrat.
- **Wochenenden und Ferien zählen normal.** Der Freeze fängt verpasste Tage ab.

## User Stories
- Als **Azubi** möchte ich schon für den zweiten Tag in Folge etwas bekommen, damit sich Wiederkommen sofort lohnt.
- Als **Azubi** möchte ich ein Badge „Zweiter Tag“, wenn ich zum ersten Mal an einem zweiten Tag zurückkomme.
- Als **Azubi** möchte ich, dass ein einzelner verpasster Tag meine Serie nicht zerstört, damit ich nicht nach einem vollen Arbeitstag alles verliere.
- Als **Azubi** möchte ich sehen, wie viele Freezes ich habe, damit ich weiß, wie sicher meine Serie ist.
- Als **Azubi** möchte ich mit Frachtmünzen einen Freeze kaufen können, damit die Münzen auch fürs Lernen etwas wert sind.
- Als **Azubi** möchte ich nach meiner Rückkehr erfahren, dass ein Freeze meine Serie gerettet hat, damit ich den Wert erkenne.

## Acceptance Criteria

### Frühbonus
- [ ] Ab einer Serie von **2 Tagen** gibt es pro richtiger Antwort einen kleinen XP-Bonus (Vorschlag: +2 XP, bei halber Wertung +1).
- [ ] Ab **7 Tagen** gilt weiter der bisherige Bonus (+5 XP, halb +2). Die beiden Stufen addieren sich nicht.
- [ ] Der Ergebnisbildschirm zeigt den Bonus mit Grund an (z. B. „+2 XP Serien-Bonus · 3 Tage in Folge“).
- [ ] Gilt im normalen Quiz und in „Lücken schließen“, genau wo heute der 7-Tage-Bonus gilt. Übungsprüfung und Leistungsnachweise bleiben unverändert.

### Badge „Zweiter Tag“
- [ ] Neues Badge „Zweiter Tag“ (Regel `streak`, Schwelle 2), in der Badge-Liste vor „Feuerstarter“.
- [ ] Es wird beim ersten Erreichen einer Serie von 2 vergeben.
- [ ] Konten, die schon einmal eine Serie von 2 oder mehr hatten (`longest_streak ≥ 2`), bekommen es rückwirkend, ohne Benachrichtigung.

### Freeze
- [ ] Jeder Azubi bekommt pro Kalenderwoche (Montag bis Sonntag, Zeitzone Europe/Berlin) automatisch **1 Freeze**, solange er weniger als 2 hat.
- [ ] Im Shop gibt es den Gegenstand „Freeze“ zum Kaufen (Vorschlag: 30 Frachtmünzen). Kaufen geht nur, wenn weniger als 2 vorhanden sind; sonst ist der Knopf gesperrt und sagt warum.
- [ ] Der Vorrat ist nie größer als 2 und nie kleiner als 0.
- [ ] Hat ein Azubi zwischen zwei Lerntagen Tage verpasst, werden **automatisch** so viele Freezes verbraucht, wie Tage fehlen – aber nur, wenn genug da sind. Dann läuft die Serie weiter, als wäre kein Tag verpasst worden.
- [ ] Reichen die Freezes nicht für alle verpassten Tage, wird **keiner** verbraucht, und die Serie beginnt neu bei 1.
- [ ] Ein geretteter Tag erhöht die Serie **nicht**. Beispiel: Serie 4 am Montag, Dienstag verpasst (Freeze), Mittwoch gespielt → Serie 5.
- [ ] Nach einer Rettung zeigt die App beim nächsten Rundenende einmal den Hinweis „❄️ Dein Freeze hat deine Serie gerettet“ mit der Zahl der verbrauchten Freezes.
- [ ] Die Startseite („Heute“) zeigt neben der Flamme den Freeze-Vorrat (z. B. Schneeflocke mit Zahl), mit verständlichem Text für Screenreader.
- [ ] Bestehende Konten starten mit 1 Freeze.

### Erinnerung
- [ ] Die Rückkehr-Erinnerung (PROJ-18) erwähnt den Freeze nicht als Druckmittel. Ton bleibt freundlich.

## Edge Cases
- **Zwei Runden am selben Tag:** Freeze-Prüfung und Bonus nur einmal je Tag; die zweite Runde ändert die Serie nicht.
- **Zeitumstellung:** „Gestern“ und verpasste Tage werden nach Kalendertagen in Europe/Berlin gezählt, nicht als 24 Stunden. Der bekannte Fehler in `getBerlinDateStr(-1)` (siehe `docs/engagement-ideas.md`, „Beobachtungen“) wird dabei mit behoben.
- **Lange Pause (z. B. Ferien, 10 Tage):** 2 Freezes reichen nicht → keiner wird verbraucht, Serie beginnt bei 1, Freezes bleiben erhalten.
- **Wöchentliche Gutschrift, obwohl der Azubi in der Woche nicht spielt:** Die Gutschrift wird beim nächsten Besuch nachgeholt, aber nie über 2.
- **Kauf in zwei Tabs gleichzeitig:** Der Vorrat darf nie über 2 steigen, und die Münzen dürfen nie doppelt oder negativ abgebucht werden.
- **Lehrkräfte in der Schüleransicht:** sehen die Anzeige, ihre eigenen Serien werden wie bisher behandelt.
- **Konto ohne bisherigen Lerntag:** keine Freeze-Verrechnung, erste Runde setzt Serie auf 1.

## Technical Requirements
- Serie, Freeze-Verrechnung und Bonus werden **nur am Server** berechnet (gleiche Stelle wie heute beim Abrechnen der Runde). Der Browser schickt keine Serien- oder Freeze-Werte.
- Freeze-Vorrat und letzte wöchentliche Gutschrift müssen pro Konto gespeichert werden.
- Münzabbuchung beim Kauf atomar (kein Lesen-dann-Schreiben wie bei der bekannten Altlast aus PROJ-129).
- Unit-Tests für: Freeze reicht / reicht nicht / mehrere Tage / Zeitumstellung / Wochengrenze / Obergrenze 2.

## Nicht Teil dieser Spec
- Wochenserie als zweiter Zähler (eigene Spec, `docs/engagement-ideas.md` Idee 4).
- Die zwei Badges, die nie erreicht wurden („Level 25“, „Prüfungsreif“ – beide 0× vergeben). Eigene kleine Spec.
- Freeze an Freunde verschenken.

## Messbarkeit
Im Fun-Audit (`npm run fun:audit`) vorher und 4 Wochen nachher vergleichen:
- `second_day` und `streak_3plus` – Ziel: `streak_3plus` über 20 %.
- Neu: Anzahl verbrauchter Freezes und Anteil geretteter Serien.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

### Was schon da ist (Befund aus dem Code)
- **Die Serie wird an vier Stellen berechnet:** normales Quiz, Blitzrunde, Rundenzettel (Quiz und „Lücken schließen“) und Duell-Abschluss. Zwei davon haben eine eigene Kopie der Regel, zwei nutzen die gemeinsame in `quiz-round-rules.ts`. Würde man nur eine Stelle ändern, hätte der Azubi je nach Spielart eine andere Serie.
- **Der Shop kennt nur Einmalkäufe** („Du besitzt dieses Item bereits“). Ein Freeze wird verbraucht und ist wieder kaufbar. Er passt deshalb nicht in den bestehenden Shop-Katalog.
- Der Münzkauf läuft schon atomar in der Datenbank. Dieses Muster übernehmen wir.
- Die Anzeige „Serie gilt heute noch?“ (`activeStreak`) liest nur und muss die Freezes mitdenken, sonst zeigt die Flamme 0, obwohl ein Freeze die Serie retten würde.

### A) Bausteine (Oberfläche)
```
Heute-Screen
+-- Flamme mit Serie (besteht)
+-- NEU: Freeze-Anzeige  ❄️ 1 (neben der Flamme, Screenreader-Text „1 von 2 Freezes“)

Shop
+-- Gegenstände (besteht, Einmalkäufe)
+-- NEU: eigene Karte „Freeze“ oben, getrennt vom Katalog
    +-- Preis, Vorrat „1 von 2“
    +-- Knopf „Kaufen“ (gesperrt bei 2 von 2, mit Begründung)

Rundenende-Bildschirm (besteht)
+-- NEU: Hinweis „❄️ Dein Freeze hat deine Serie gerettet“ (einmalig)
+-- NEU: Zeile „+2 XP Serien-Bonus · 3 Tage in Folge“

Badge-Galerie / Freischalt-Fenster (bestehen)
+-- NEU: Badge „Zweiter Tag“ vor „Feuerstarter“
```

### B) Daten (in Worten)
Pro Konto wird zusätzlich gespeichert:
- **Freeze-Vorrat** (0 bis 2)
- **Woche der letzten Gratis-Gutschrift** (Montag der Kalenderwoche, Berlin)
- **Offener Rettungs-Hinweis:** wie viele Freezes zuletzt eine Serie gerettet haben und der Hinweis noch nicht gezeigt wurde (wird nach dem Zeigen geleert)

Dazu kommt ein **Freeze-Buch** (wie das Münzbuch): jede Gutschrift, jeder Kauf, jeder Verbrauch als Zeile mit Datum und Grund. So lässt sich später nachvollziehen, warum eine Serie gerettet wurde, und die Messung („verbrauchte Freezes, Anteil geretteter Serien“) braucht keine Schätzung. Bei Konto-Löschung wird es wie das Münzbuch mitbehandelt (DSGVO, PROJ-60).

Bestandskonten starten mit 1 Freeze. Das Badge „Zweiter Tag“ wird für alle mit `longest_streak ≥ 2` einmalig und still nachvergeben.

### C) Entscheidungen und Begründung
1. **Eine gemeinsame Serien-Regel für alle vier Stellen.** Die Kopien werden abgeschafft, alle rufen dieselbe Funktion auf. Sie bekommt zusätzlich den Freeze-Vorrat und liefert zurück: neue Serie, verbrauchte Freezes, ob gerettet. *Warum:* sonst gäbe es vier Wahrheiten, und der Fehler mit der Zeitumstellung müsste viermal behoben werden.
2. **Alles am Server, in einem Schritt mit dem Speichern der Runde.** Serie, Freeze-Abzug und Bonus werden gemeinsam gespeichert, ganz oder gar nicht. *Warum:* kein halber Zustand (Freeze weg, Serie trotzdem gerissen), und der Browser kann nichts schummeln.
3. **Gutschrift „nachholend“ beim ersten Besuch der Woche**, nicht per Zeitplan. Kein Cron nötig. *Warum:* die Rückkehr-Erinnerung (PROJ-18) hat schon Zeitfenster-Probleme, noch ein Zeitplan wäre eine neue Fehlerquelle. Die Regel „höchstens 2“ gilt beim Nachholen, es wird pro verpasster Woche nichts angespart.
4. **Freeze-Kauf als eigene Datenbank-Funktion, nicht über den Shop-Katalog.** Prüft Münzen und Vorrat (unter 2) und bucht beides in einem Schritt. Zwei Tabs gleichzeitig können den Vorrat nicht über 2 treiben. *Warum:* Der Katalog kennt nur Einmalbesitz, und die Prüfung „Münzen genug“ muss in derselben Sekunde wie die Abbuchung stattfinden.
5. **Tage zählen als Kalendertage in Berlin**, nicht als 24 Stunden. Der bekannte Fehler in `getBerlinDateStr(-1)` wird dabei behoben.
6. **Frühbonus als Stufen, nicht addiert:** Serie 2–6 gibt +2 XP, ab 7 gibt +5 XP (halb: +1 / +2). Die Zahlen stehen an einer einzigen Stelle, damit man sie nach der Messung leicht anpassen kann.
7. **Anzeige der Serie** (`activeStreak`) rechnet verpasste Tage gegen den Vorrat. Reichen die Freezes, bleibt die Flamme an (mit Hinweis, dass morgen ein Freeze verbraucht wird); reichen sie nicht, zeigt sie wie bisher 0. Verbraucht wird erst beim nächsten Lernen, nie beim bloßen Anschauen.
8. **Rückkehr-Erinnerung** bleibt unverändert, der Freeze kommt dort nicht vor.

### D) Entscheidungen vom 2026-12-15
- **Zählen Blitzrunde und Duell als Lerntag?** Heute ja (beide berechnen die Serie). Entschieden 2026-12-15: so lassen und den Bonus nur dort geben, wo er heute schon gilt (Quiz, Lücken schließen).
- **Freeze-Preis 30 Frachtmünzen** (vom Nutzer am 2026-12-15 bestätigt). Er steht als Einstellung, nicht fest im Code, und lässt sich ohne neue Version ändern. Im Tourismus-Bereich heißt die Währung anders; der Text nimmt den Namen aus dem Bereich.

### E) Neue Pakete
Keine. Alles mit vorhandenen Mitteln (Supabase-Funktionen, bestehende Komponenten, Konfetti aus PROJ-157 beim neuen Badge).

### F) Reihenfolge
1. **Backend:** Datenbank (Vorrat, Freeze-Buch, Gutschrift, Kauf-Funktion, Badge + Rückwirkung), gemeinsame Serien-Regel mit Tests (reicht / reicht nicht / mehrere Tage / Zeitumstellung / Wochengrenze / Obergrenze 2), Umstellung der vier Stellen.
2. **Frontend:** Freeze-Anzeige, Shop-Karte, Rettungs-Hinweis, Bonus-Zeile, Badge.
3. **QA:** Randfälle, besonders Zeitumstellung, zwei Tabs, Lange Pause.

Empfohlene Modelle: Backend und QA mit Opus (Datums- und Geldlogik), Frontend mit Sonnet.

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
