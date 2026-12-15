# PROJ-158: Die Serie verzeiht – Frühbonus, Badge „Zweiter Tag“ und Freeze

## Status: Deployed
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
- **Zwei Runden am selben Tag:** Freeze-Prüfung nur einmal je Tag; die zweite Runde ändert die Serie nicht. Der Serien-Bonus gilt in **jeder** Runde des Tages, wie bisher der 7-Tage-Bonus (entschieden 2026-12-15 nach QA BUG-2).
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

## Backend-Umsetzung (2026-12-15)

**Stand:** Code und Tests fertig. Die Migration hat der Nutzer am 2026-12-15 in der Produktion eingespielt. Die Probe war in allen Punkten grün, und eine Nachprüfung ergab: alle 286 Konten mit 1 Freeze, das Badge „Zweiter Tag“ an 43 Konten (= alle mit `longest_streak ≥ 2`), alle Funktionen vorhanden. Der Code ist noch nicht gepusht. Der alte Code läuft weiter, weil `book_round_reward` bestehen bleibt.

### Dateien
- `src/lib/streak-rules.ts` (neu, rein, auch im Browser nutzbar): Kalendertage in Berlin, Gratis-Woche (`applyWeeklyCredit`), Lerntag (`planLearningDay`), Bonus-Stufen (`streakBonusXp`), Anzeige (`availableFreezes`, `streakStatus`), Antwort-Typen für `/api/streak/freeze`.
- `src/lib/streak-server.ts` (neu): `recordLearningDay` ist die **einzige** Stelle, die die Serie schreibt. Sie liest, rechnet und speichert per Vergleichen-und-Setzen und versucht es höchstens viermal. Dazu `takeFreezeNotice`.
- Umgestellt sind alle vier Stellen: `quiz/rounds/[id]/finish` (Quiz und Blitz), `quiz/sessions`, `quiz/blitz/finish` und `duell/[id]/abschluss`. Die zwei Kopien von `calcNewStreak` und die lokalen `getBerlinDateStr` dort sind entfernt.
- `getBerlinDateStr(offset)` in `quiz-round-rules.ts` rechnet jetzt nach Kalendertagen. Damit ist der Fehler mit der Zeitumstellung behoben.
- `settleQuiz(slip, streak)` nimmt jetzt die Serie statt eines Wahrheitswerts. Das Ergebnis enthält `streak_bonus_xp`.
- `bookRoundReward` ruft die neue Funktion `book_reward` auf: nur XP und Münzen, die Serie wird dort nicht mehr angefasst.
- Anzeige: Startseite, Profil und `/api/profile/stats` rechnen die Serie mit dem Freeze-Vorrat (`activeStreak(…, freezes)`). `/api/profile/stats` liefert zusätzlich `streak_freezes`.
- Neue Schnittstelle `GET/POST /api/streak/freeze`: GET liefert Vorrat, Preis, Münzen und Währungsname, außerdem `can_buy`, `blocked_reason` (`full`/`too_poor`), `streak` und `freezes_needed`. POST kauft und nimmt keine Eingaben an.
- Antworten: `QuizRoundResult` hat neu `streak_bonus_xp` und `freeze_rescued`, `BlitzRoundResult` und `/api/quiz/sessions` haben `freeze_rescued`. Das Duell gibt den Hinweis nicht aus, er erscheint am nächsten Rundenende in Quiz oder Blitzrunde.

### Datenbank (`20261220_proj158_serie_verzeiht.sql`)
- `profiles`: `streak_freezes` (0–2, Vorgabe 1), `freeze_credit_week` (Vorgabe: laufende Woche, Berlin) und `freeze_rescue_notice`. Nutzer können sie nicht selbst schreiben (spaltenweise Rechte seit 20260924).
- `departments.freeze_price` (Vorgabe 30), änderbar ohne neue Version.
- `streak_freeze_ledger`: RLS an, Nutzer lesen nur die eigenen Zeilen, schreiben dürfen nur die Funktionen. Die Zeilen hängen an `auth.users` mit Cascade, Konto löschen nimmt sie also mit.
- Funktionen: `apply_learning_day` (nur Service), `take_freeze_notice` (nur Service), `book_reward` (nur Service) und `buy_streak_freeze` (Azubi, SECURITY DEFINER, sperrt die Zeile, holt die Gratis-Woche nach, prüft Vorrat und Münzen, bucht beides auf einmal).
- Badge `second_day` „Zweiter Tag“ 🌱 auf Platz 4, die übrigen rücken auf. Es wird rückwirkend und still an alle mit `longest_streak ≥ 2` vergeben.
- `book_round_reward` bleibt für den alten Code bis zum Deploy bestehen. Eine spätere Aufräum-Migration entfernt es.
- Probe: `supabase/tests/proj158_serie_verzeiht_probe.sql`. Down: `…_down.sql`.

### Entscheidungen und Abweichungen
- **Eine Regel statt zwei:** Die Regel liegt in TypeScript (getestet). Die Datenbank prüft nur, ob sich der Stand seit dem Lesen geändert hat. Ausnahme ist der Kauf: Er holt die Gratis-Woche in SQL nach, mit derselben Regel wie `applyWeeklyCredit`, ein Dreizeiler.
- **Reihenfolge bei einer Rückkehr:** Erst wird die Gratis-Woche nachgeholt, dann werden Freezes verbraucht. Wer am Sonntag fehlt und am Montag zurückkommt, wird also auch mit 0 Freezes gerettet.
- **Woche abgerechnet, auch wenn der Vorrat voll war:** Bei 2 Freezes verfällt die Gratis-Gutschrift dieser Woche und wird nicht nachgeholt, sobald einer verbraucht ist. Das hält die Regel einfach und vorhersagbar.
- **Gerissene Serie wird nicht gerettet:** Ist die gespeicherte Serie 0 (z. B. nach „Fortschritt zurücksetzen“), wird kein Freeze verbraucht.
- **Lerntag vor dem Speichern der Runde:** Im Quiz wird der Lerntag vor dem Eintrag der Runde gebucht, weil der Bonus von der neuen Serie abhängt. Scheitert danach das Speichern der Runde, bleibt der Lerntag gezählt. Ein erneuter Versuch am selben Tag ändert nichts mehr.
- **Datenbankfehler beim Lerntag:** Die Runde zählt trotzdem. Angezeigt wird der alte Stand ohne Bonus und ohne Rettung, versprochen wird nichts.
- **Duell und Blitzrunde** zählen weiter als Lerntag, den Frühbonus gibt es nur in Quiz und „Lücken schließen“ (Entscheidung vom 2026-12-15).
- ~~**Nicht umgestellt:** In der Verwaltung wird die Serie ohne Freeze angezeigt.~~ Behoben nach QA (BUG-5): Nutzerliste, Detailseite und CSV rechnen jetzt mit dem Freeze-Vorrat.

### Tests
- `streak-rules.test.ts` (31): Freeze reicht oder reicht nicht, mehrere Tage, Zeitumstellung (März/Oktober), Wochengrenze, Obergrenze 2, lange Pause, Bonus-Stufen, Anzeige.
- `streak-server.test.ts` (7): gleichzeitiger Kauf, zwei Runden gleichzeitig (Freeze nur einmal verbraucht), Abbruch nach Konflikten, Datenbankfehler.
- `api/streak/freeze/route.test.ts` (11): 401, Vorrat und Preis, Sperrgründe, Kauf, Vorrat voll, zu wenig Münzen, Fehler ohne Technik-Text.
- Angepasst: `quiz/sessions` (+3 Fälle: Frühbonus, Rettung, zweite Runde), `quiz/blitz/finish`, `quiz/rounds`, `duell`, `quiz-round-rules` (+2).
- Gesamtlauf: 457 Testdateien, 6491 Tests grün. `tsc` und `eslint` sauber.

### Offen für Frontend und Messung
- Freeze-Anzeige neben der Flamme (Startseite: Wert `streakFreezes` liegt in `page.tsx` schon vor), Freeze-Karte im Shop (`/api/streak/freeze`), Rettungs-Hinweis und Bonus-Zeile am Rundenende, Badge in der Galerie.
- Fun-Audit (`npm run fun:audit`): Kennzahl „verbrauchte Freezes und gerettete Serien“ aus `streak_freeze_ledger` (`reason = 'rescue'`) ergänzen.

## Frontend-Umsetzung (2026-12-15)

- **Rundenende:** neue gemeinsame Karte `src/components/streak-result-card.tsx` (Tagesserie, Zeile „+2 XP Serien-Bonus · 3 Tage in Folge“, einmaliger Hinweis „❄️ Dein Freeze hat deine Serie gerettet“ mit `role="status"`). Eingebaut in Quiz (`quiz-round-client.tsx`), Lücken schließen (`quiz-client.tsx`) und Blitzrunde (`blitz-round-client.tsx`). Bonus-Zeile nur, wo der Server `streak_bonus_xp` liefert (Quiz, Lücken schließen).
- **Heute-Screen:** vierte Pille „Freeze“ (Schneeflocke + Zahl, Vorlesetext „1 von 2 Freezes“) neben der Flamme, mit Erklärfenster. Hält ein Freeze die Serie, sagt das Fenster, wie viele morgen verbraucht werden.
- **Shop:** eigene Karte „Freeze“ oben (`shop-client.tsx`) mit Vorrat, Preis aus `/api/streak/freeze`, Kaufen-Knopf. Gesperrt mit Begründung bei „voll“ oder zu wenig Münzen (Währungsname aus dem Bereich). Fällt die Schnittstelle aus, bleibt der Katalog nutzbar.
- **Badge „Zweiter Tag“:** kommt aus der Datenbank (Migration), die Galerie braucht keine Änderung.
- **Texte:** `streak-text.ts` (Freeze-Zähler, Rettung, Bonus-Zeile).
- **Tests:** `streak-result-card.test.tsx` (4). Gesamtlauf 6495 Tests grün, `tsc` sauber. Der Lint-Fehler in `quiz-round-client.tsx` (React-Compiler-Memoisierung) bestand schon vorher.
- **Nicht im Browser geprüft** (kein Dev-Server auf diesem Rechner).

## QA Test Results

**Geprüft:** 2026-12-15 · **Wie:** Code-Durchsicht aller vier Abrechnungsstellen, der Anzeige und der Migration, Unit-Tests, Datenbank-Prüfung in Produktion (nur lesend). **Nicht** im Browser und ohne Playwright (kein Dev-Server auf diesem Rechner); Handy-, Tablet- und Browserprüfung muss der Nutzer von Hand machen (Liste unten).

### Akzeptanzkriterien

| # | Kriterium | Ergebnis |
|---|---|---|
| F1 | Bonus ab Serie 2 (+2, halb +1) | ✅ `streakBonusXp`, Quiz und Lücken schließen |
| F2 | Ab 7 Tagen +5/+2, nicht addiert | ✅ |
| F3 | Ergebnisbildschirm zeigt Bonus mit Grund | ✅ `StreakResultCard`; zeigt die Summe der Runde („+16 XP Serien-Bonus · 3 Tage in Folge“), nicht den Betrag je Antwort |
| F4 | Nur Quiz und Lücken schließen, nicht Übungsprüfung/Nachweis/Blitz/Duell | ✅ |
| B1 | Badge „Zweiter Tag“ vor „Feuerstarter“ | ✅ Produktion: Platz 4, Feuerstarter 5 |
| B2 | Vergabe beim ersten Erreichen von 2 | ✅ Regel `streak` ≥ 2 über `checkAndAwardBadges` (Quiz, Lücken schließen, Duell) |
| B3 | Rückwirkend still an `longest_streak ≥ 2` | ✅ Produktion: 43 Badges = 43 Konten |
| Z1 | 1 Gratis-Freeze je Woche (Mo–So, Berlin), nur unter 2 | ✅ nachholend beim Lernen/Kauf |
| Z2 | Shop-Kauf, gesperrt bei 2 mit Grund | ⚠️ Kauf ✅, Sperre ✅ – aber nach einem Kauf bleibt der Knopf ohne Grund gesperrt (BUG-1) |
| Z3 | Vorrat immer 0–2 | ✅ CHECK in der DB + Begrenzung im Code |
| Z4 | Verpasste Tage automatisch abdecken, wenn genug da | ✅ |
| Z5 | Reicht es nicht, wird keiner verbraucht, Serie 1 | ✅ |
| Z6 | Geretteter Tag erhöht die Serie nicht | ✅ Mo 4 → Di verpasst → Mi 5 |
| Z7 | Rettungs-Hinweis einmalig mit Anzahl | ✅ `take_freeze_notice`, nach Duell am nächsten Rundenende |
| Z8 | Freeze-Anzeige auf „Heute“ mit Screenreader-Text | ✅ „1 von 2 Freezes – Erklärung öffnen“ |
| Z9 | Bestandskonten starten mit 1 | ✅ Produktion: alle 286 Konten mit 1 |
| E1 | Erinnerung erwähnt den Freeze nicht | ✅ `push-reminder.ts` unverändert |

**15 von 16 bestanden, 1 mit Fehler (Z2).**

### Randfälle
- Zwei Runden am selben Tag: Serie und Freeze nur einmal ✅. Der **Bonus** kommt aber in jeder Runde des Tages (siehe BUG-2).
- Zeitumstellung März/Oktober ✅ (Tests), `getBerlinDateStr(-1)` behoben ✅.
- Lange Pause 10 Tage ✅, Gutschrift nachgeholt und nie über 2 ✅, Jahreswechsel ✅ (neuer QA-Test).
- Kauf in zwei Tabs ✅: `buy_streak_freeze` sperrt die Zeile (`FOR UPDATE`); ein gleichzeitiger Lerntag scheitert am Vergleichen-und-Setzen und rechnet neu.
- Konto ohne Lerntag ✅, Lehrkräfte wie bisher ✅.

### Sicherheit (Red Team)
- `apply_learning_day`, `take_freeze_notice`, `book_reward`: in Produktion nur `service_role` ✅. `buy_streak_freeze`: nur `authenticated`, nicht `anon` ✅.
- `profiles.streak_freezes`, `freeze_credit_week`, `freeze_rescue_notice`: kein UPDATE-Recht für Nutzer ✅. Es gibt INSERT-Rechte auf Spaltenebene, aber keine INSERT-Regel auf `profiles` → kein Weg, einen Vorrat anzulegen ✅.
- `streak_freeze_ledger`: RLS an, nur eigene Zeilen lesbar, kein Schreibrecht ✅. Konto löschen nimmt die Zeilen mit (Cascade an `auth.users`) ✅.
- `POST /api/streak/freeze` nimmt keine Eingaben; Preis, Vorrat und Münzen bestimmt die DB. Fehlertexte ohne Technik ✅. Mehrfaches Klicken kann höchstens bis zur Obergrenze kaufen, Münzen nie negativ ✅.
- Der Browser schickt keine Serien- oder Freeze-Werte ✅.

### Gefundene Fehler

**BUG-1 (Medium) – Shop: Nach dem Kauf bleibt der Knopf grundlos gesperrt**
`shop-client.tsx` setzt nach erfolgreichem Kauf `can_buy: false` fest, auch wenn danach noch Platz und genug Münzen da sind.
1. Vorrat 0 von 2 (z. B. nach einer Rettung mit 2 Freezes), mindestens 60 Münzen.
2. Freeze kaufen → „1 von 2 Freezes“.
3. Erwartet: Knopf bleibt aktiv. Tatsächlich: Knopf grau, kein Grundtext, erst nach Neuladen wieder kaufbar.
Lösung: `can_buy` aus `blocked_reason === null` ableiten.

**BUG-2 (Medium, Klärung nötig) – Bonus in jeder Runde statt „einmal je Tag“**
Der Randfall in der Spec sagt „Freeze-Prüfung und Bonus nur einmal je Tag“. Gebaut ist der Bonus je richtiger Antwort in **jeder** Runde, wie bisher beim 7-Tage-Bonus (F4: „genau wo heute der 7-Tage-Bonus gilt“). Die Spec widerspricht sich; der Nutzer entscheidet: (a) wie gebaut lassen und den Randfall-Satz anpassen, oder (b) Bonus nur in der ersten Runde des Tages.

**BUG-3 (Low) – Bonus trotz Datenbankfehler beim Lerntag**
Laut Backend-Notiz zeigt ein gescheiterter Lerntag „den alten Stand ohne Bonus“. `recordLearningDay` liefert dann aber die alte Serie (z. B. 3, wenn gestern gelernt), und `settleQuiz`/`streakBonusXp` geben darauf den Bonus. Nur bei Datenbankfehlern, Schaden höchstens ein paar XP. Lösung: Bonus nur, wenn `day.saved`.

**BUG-4 (Low) – „2 Freeze“ unter der Zahl**
Die Pille auf „Heute“ zeigt immer das Wort „Freeze“, auch bei 0 und 2. Die Flamme nutzt `daysWord`. Vorlesetext stimmt („2 von 2 Freezes“).

**BUG-5 (Low, bekannt) – Verwaltung zeigt Serie ohne Freeze**
Nutzerliste, Detailseite und CSV zeigen 0 für Azubis, die gerade ein Freeze hält. Als Abweichung dokumentiert.

**Hinweis (kein Fehler):** Die Kennzahl „verbrauchte Freezes / gerettete Serien“ fehlt noch im Fun-Audit (`engagement-metrics.ts`). Braucht es erst für die Messung in 4 Wochen.

### Automatische Tests
- Neu (QA): 3 Tests in `src/lib/streak-rules.test.ts`. Anzeige und Abrechnung stimmen in allen 189 Kombinationen aus Lücke, Vorrat, Gutschrift-Woche und Serie überein, dazu der Jahreswechsel und eine Rettung über zwei Wochen.
- E2E (Playwright): nicht geschrieben und nicht ausgeführt (kein Dev-Server auf diesem Rechner).
- Gesamtlauf (vor den QA-Tests): 458 Testdateien, 6495 Tests grün. Die 3 neuen QA-Tests laufen einzeln grün (34 von 34 in der Datei). `tsc` ist sauber. `eslint` meldet 1 Fehler in `quiz-round-client.tsx` (React-Compiler-Memoisierung); er bestand nachweislich schon vor PROJ-158 (gegen Commit 4ae9877 geprüft). Dazu kommt 1 alte Warnung in `blitz-client.tsx`.

### Von Hand zu prüfen (Handy, 375 px)
1. „Heute“: vier Pillen plus Menü passen in eine Zeile (gerechnet ≈ 245 von 343 px), Freeze-Fenster öffnet sich.
2. Shop: Freeze-Karte oben, Kaufen, Sperrtext bei 2 von 2.
3. Rundenende im Quiz: Bonus-Zeile ab Serie 2.

### Empfehlung
**Nicht freigabefertig, aber knapp:** Es gibt keine kritischen und keine hohen Fehler. BUG-1 ist schnell behoben, und für BUG-2 braucht es eine Entscheidung. Danach kann der Deploy folgen.

### Fehlerbehebung (2026-12-15)
Der Nutzer hat entschieden, alle Fehler zu beheben. Beim Serien-Bonus bleibt es bei „jede Runde“.
- **BUG-1 behoben:** Der Shop leitet `can_buy` nach dem Kauf aus dem Sperrgrund ab. Die Regel `freezeBlockReason` steht jetzt einmal in `streak-rules.ts` und gilt für Server und Shop. Dazu gibt es 3 Tests.
- **BUG-2 erledigt durch Entscheidung:** Der Bonus kommt in jeder Runde. Der Randfall ist in der Spec angepasst.
- **BUG-3 behoben:** Den Bonus gibt es nur, wenn der Lerntag gespeichert ist (`day.saved`). Das gilt im Rundenzettel und in `/api/quiz/sessions`. Dazu gibt es einen Regressionstest.
- **BUG-4 behoben:** `freezeWord(n)` schreibt „Freeze“ nur bei 1, sonst „Freezes“. Dazu gibt es einen Test.
- **BUG-5 behoben:** `/api/admin/users` (Liste und CSV) und die Detailseite rechnen die Serie mit `availableFreezes`. Dazu gibt es einen Regressionstest.
- **Nachprüfung:** 458 Testdateien, 6504 Tests grün (9 neu). `tsc` und `eslint` der geänderten Dateien sind sauber. Es ist kein Fehler mehr offen → **Approved**. Die Prüfung am Handy von Hand (Liste oben) steht noch aus.

## Deployment
_To be added by /deploy_

## Deployment

- **Live:** 2026-12-15, https://spedilern.vercel.app (Migration vorher eingespielt, Build Ready, Routen geben ohne Login 401).
- **Offen:** Prüfung am Handy von Hand (Liste im QA-Bericht).
