# PROJ-161: Duell – Einsatz (Frachtmünzen setzen, Sieger nimmt alles)

## Status: In Progress
**Created:** 2026-12-14
**Last Updated:** 2026-12-15

## Dependencies
- Requires: PROJ-159 (Duell – Grundablauf) – Duell, Ergebnis, Frist, kampfloser Sieg
- Requires: PROJ-19 (Frachtmünzen) – Münzstand, nie negativ
- Nutzt: PROJ-160 (Gegner finden) – Einsatz gilt auch für Zufallsgegner und offene Herausforderung

## Hintergrund
Der Nutzer wünscht „Einsatz erhöhen“ als zusätzlichen Reiz. Münzen sind die
Spielwährung für Hof und Shop; XP werden nie eingesetzt (Trennung aus PROJ-19).

## Entscheidungen (mit dem Nutzer am 2026-12-14 festgelegt)
- Der Einsatz wird **beim Herausfordern** festgelegt. Der Gegner muss **gleich viel** setzen, um anzunehmen. **Sieger nimmt alles.**
- Kein Verdoppeln während der Runde.

## User Stories
- Als **Azubi** möchte ich beim Herausfordern Münzen setzen, damit das Duell spannender wird.
- Als **herausgeforderter Azubi** möchte ich vor dem Spielen sehen, wie viel auf dem Spiel steht, und selbst entscheiden, ob ich annehme.
- Als **Azubi** möchte ich ein Duell mit Einsatz ablehnen können, ohne es zu verlieren.
- Als **Azubi** möchte ich meine Münzen zurückbekommen, wenn das Duell nicht zustande kommt.

## Acceptance Criteria

### Einsatz wählen
- [ ] Bei der Fachwahl gibt es die Auswahl **Einsatz: 0 · 10 · 25 · 50 Münzen** (Segmente, Standard 0).
- [ ] Werte über dem eigenen Münzstand sind gesperrt mit „Dafür fehlen dir Münzen“.
- [ ] Beim Start der eigenen Runde wird der Einsatz vom Münzstand **abgezogen und zurückgehalten**. Der Münzstand zeigt das sofort.

### Annehmen oder ablehnen
- [ ] Der Gegner sieht vor dem Start groß: „Einsatz: 25 Münzen – wer gewinnt, bekommt 50“.
- [ ] Hat er genug Münzen: **„Annehmen und spielen“** (zieht seinen Einsatz ab) oder **„Ablehnen“**.
- [ ] Hat er zu wenige: „Annehmen“ ist gesperrt mit Grund; nur „Ablehnen“.
- [ ] **Ablehnen** beendet das Duell ohne Sieger. Der Herausforderer bekommt seinen Einsatz zurück und die normalen Runden-Belohnungen für seine Antworten. Er bekommt den Hinweis „Lena hat abgelehnt – dein Einsatz ist zurück“.
- [ ] Ablehnen ist nur bei Duellen **mit** Einsatz möglich. Ohne Einsatz bleibt es wie in PROJ-159.

### Auszahlung
- [ ] **Sieg:** Der Sieger bekommt **beide Einsätze** zusätzlich zur normalen Sieg-Belohnung aus PROJ-159.
- [ ] **Unentschieden:** Jeder bekommt seinen Einsatz zurück.
- [ ] **Frist abgelaufen** (Gegner hat nicht reagiert): Herausforderer bekommt **nur seinen eigenen Einsatz zurück** plus den kampflosen Sieg aus PROJ-159. Es wird nichts vom Gegner abgezogen, weil er nie gesetzt hat.
- [ ] **Link/offene Herausforderung verfällt ohne Annahme:** Einsatz zurück.
- [ ] Das Ergebnis zeigt den Einsatz-Ausgang in einer eigenen Zeile („+50 Münzen Einsatz gewonnen“ / „−25 Münzen Einsatz verloren“).

### Grenzen
- [ ] Zurückgehaltene Münzen aus allen offenen Duellen zusammen höchstens **100** je Azubi. Darüber sind höhere Einsätze gesperrt mit Grund.
- [ ] Einsätze sind von der Belohnungsgrenze aus PROJ-159 **ausgenommen**: Auch nach 5 belohnten Duellen wird der Einsatz korrekt ausgezahlt bzw. erstattet (Münzen werden nur umverteilt, nicht erzeugt).
- [ ] Gegen dieselbe Person sind pro Tag höchstens **2 Duelle mit Einsatz** möglich (gegen Verschieben von Münzen auf ein Zweitkonto).
- [ ] Der Münzstand wird durch Einsätze **nie negativ**.

## Edge Cases
- **Gleichzeitig ausgegeben:** Herausforderer kauft im Shop, während der Einsatz abgezogen wird → der Server prüft beides in einem Schritt; eins schlägt mit klarer Meldung fehl, nie ein negativer Stand.
- **Gegner wird gelöscht** während eines Duells mit Einsatz: Der Herausforderer bekommt seinen Einsatz zurück; ein schon gezahlter Einsatz des Gegners geht ebenfalls an den Herausforderer.
- **Herausforderer wird gelöscht:** Duell endet; ein bereits gezahlter Einsatz des Gegners geht an den Gegner zurück.
- **Frage im Duell wird nachträglich als fehlerhaft gemeldet:** Ergebnis und Auszahlung bleiben; keine nachträgliche Umbuchung (bewusst einfach).
- **Zufallsgegner mit Einsatz** (PROJ-160): Wird nur aus Personen mit ausreichendem Münzstand gewählt; sonst offene Herausforderung.
- **Einsatz 0:** verhält sich exakt wie PROJ-159, kein Ablehnen-Knopf.

## Technical Requirements
- Sicherheit: Abziehen, Zurückhalten und Auszahlen nur serverseitig, atomar und protokolliert (wer, wann, welches Duell, Betrag), damit Münzstände nachvollziehbar bleiben.
- Jede Münzbewegung eines Duells lässt sich einem Duell zuordnen; die Summe aller Einsätze eines beendeten Duells ist ausgezahlt oder erstattet (nichts bleibt hängen).

## Nicht Teil dieses Features
- Verdoppeln während der Runde
- XP als Einsatz (nie)
- Einsatz mit Shop-Gegenständen

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Stand:** 2026-12-14 · **Status:** freigegeben am 2026-12-14 · **Bau nach PROJ-160**

### Kurz gesagt
Der Einsatz ist eine **Umbuchung von Frachtmünzen**, die ausschließlich die Datenbank ausführt:
abziehen, festhalten, auszahlen oder erstatten. Jede Bewegung wird protokolliert.

### A) Seiten und Bausteine
```
/duell/neu          +-- Segmente „Einsatz 0 · 10 · 25 · 50“ (zu teuer = gesperrt mit Grund)
Vor dem Spielen     +-- groß: „Einsatz: 25 Münzen – wer gewinnt, bekommt 50“
(auch Einladung)    +-- „Annehmen und spielen“ / „Ablehnen“
Offene Liste        +-- Einsatz steht beim Eintrag
Ergebnis            +-- eigene Zeile „+50 Münzen Einsatz gewonnen“ / „−25 … verloren“
„Heute“             +-- Hinweis „Lena hat abgelehnt – dein Einsatz ist zurück“
```

### B) Daten (in Worten)
- **Duell** bekommt die Höhe des Einsatzes und das neue Ende „abgelehnt“.
- **Runde je Spieler** bekommt: eingezahlt ja/nein und Ausgang des Einsatzes.
- **Neues Münzprotokoll:** wer, wann, welches Duell, Betrag, Art (eingezahlt, gewonnen,
  erstattet). Es bleibt erhalten, auch wenn Duell oder Gegner gelöscht werden.
  Nur der Server liest es.

### C) Technische Entscheidungen
1. **Alle Münzbewegungen in einem Schritt in der Datenbank.** Abziehen prüft zugleich
   Münzstand, höchstens 100 festgehalten und höchstens 2 Einsatz-Duelle je Paar und Tag.
   Die Auszahlung gehört zur vorhandenen Abrechnung und läuft dadurch nur einmal.
2. **Voraussetzung: Quiz und Blitzrunde müssen Münzen anders buchen.** Sie lesen heute den
   Stand, rechnen und schreiben das Ergebnis zurück. Fällt ein Einsatz dazwischen, wird der
   Abzug überschrieben und es entstehen Münzen aus dem Nichts. Künftig buchen sie nur noch
   „plus X / minus X“. Für Azubis ändert sich nichts.
3. **Erstattung bei gelöschten Konten sichert die Datenbank selbst.** Heute verschwindet ein
   Duell einfach mit dem Konto; der Einsatz wäre weg. Beim Löschen eines laufenden
   Einsatz-Duells erstattet die Datenbank: Gegner gelöscht → Herausforderer bekommt alles
   Eingezahlte; Herausforderer gelöscht → Gegner bekommt seinen Einsatz. Gesperrter Gegner
   wird wie gelöscht behandelt.
4. **Nie fertig gespielte Runde des Herausforderers:** Einsatz zurück (niemand wurde eingeladen).
5. **Ablehnen** rechnet wie „niemand hat angenommen“ ab: Herausforderer bekommt Einsatz und
   normale Runden-Belohnung, kein Sieg. Geht nur vor dem Einzahlen.
6. **Einsatz 0** verhält sich exakt wie PROJ-159.

### D) Schnittstellen
| Zweck | Änderung |
|---|---|
| Duell anlegen | nimmt den Einsatz mit |
| Annehmen (Karte, Link, offene Liste) | zieht den Einsatz ab |
| Ablehnen | neu |
| Ansicht, Übersicht, Ergebnis | zeigen Einsatz und Ausgang |

### E) Neue Pakete
Keine.

### F) Reihenfolge
1. Münzbuchung in Quiz und Blitzrunde umstellen (für sich testbar und auslieferbar)
2. Datenbank: Einsatz, Protokoll, Abrechnung 3. Schnittstellen und Oberfläche 4. `/qa`

## Implementation Notes

### Schritt 1: Münzbuchung in Quiz und Blitzrunde (2026-12-14)
- Neue Datenbankfunktion `book_round_reward` (Migration `20261217_proj161_muenzbuchung.sql`,
  Probe `supabase/tests/proj161_muenzbuchung_probe.sql`): addiert Münzen und XP in einem Schritt,
  Münzstand nie unter 0, nur für den Server.
- `src/lib/book-reward.ts` wird von `quiz/sessions`, `quiz/blitz/finish` und
  `quiz/rounds/[id]/finish` (Quiz und Blitz) genutzt.
- Abweichung: Auch **XP** werden addiert statt überschrieben (gleiche Lücke gegenüber dem Duell).
- Reihenfolge beim Ausliefern: **erst Migration, dann Code**. Ohne die Funktion würde kein
  Rundenlohn gebucht.
- Migration am 2026-12-14 in Produktion eingespielt, Probe vollständig bestanden.
### Schritt 2: Datenbank für Einsatz, Protokoll und Abrechnung (2026-12-15)
Migration `20261218_proj161_duell_einsatz.sql` (Rückweg `…_down.sql`, Probe
`supabase/tests/proj161_duell_einsatz_probe.sql`). Rein ergänzend: Einsatz 0 = alles wie in PROJ-159/160.
- **Daten:** `duels.stake` (nur 0 · 10 · 25 · 50), neues Ende `declined`; `duel_plays.stake_paid_at`,
  `stake_result` (won · lost · refunded), `stake_payout`; Ausgang `declined`.
- **Münzprotokoll `coin_ledger`:** wer, wann, welches Duell, Betrag, Art (stake_paid · stake_won ·
  stake_refunded). RLS an, keine Richtlinie, nur der Server. `duel_id` ohne Fremdschlüssel, damit es das
  Duell überlebt. Beim Löschen eines Kontos wird `user_id` geleert (kein Personenbezug), die Zeile bleibt.
  Das Protokoll ist die Quelle für festgehaltene Münzen.
- **`duel_stake_pay(duel, user, max_held, pair_per_day)`:** zieht den Einsatz in einem Schritt ab und
  prüft dabei Münzstand (nie negativ, wie der Shop), höchstens 100 festgehalten und höchstens
  2 Einsatz-Duelle je Paar und Berliner Tag (beide Richtungen; abgelehnte und nicht angenommene zählen
  nicht). Herausforderer: während seiner Runde. Gegner: solange die Frist läuft. Bei Link oder offener
  Herausforderung ohne Gegner nimmt das Einzahlen das Duell zugleich an. Doppelte Aufrufe sind harmlos.
- **`duel_settle`:** zahlt zusätzlich aus, ohne Tagesgrenze. Sieger (gespielt oder kampflos) bekommt
  alles Eingezahlte. Unentschieden, nicht angenommen oder abgelehnt: jeder bekommt seins zurück.
- **`duel_decline(duel, user, rules)`:** nur Gegner, nur mit Einsatz, nur vor dem Einzahlen bzw. Start
  und vor Fristende. Rechnet sofort ab: Herausforderer bekommt Einsatz und Rundenlohn, kein Sieger.
- **Lösch-Trigger an `duels`:** erstattet bei laufenden Einsatz-Duellen (Verwerfen, Konto gelöscht).
  Gegner gelöscht → Herausforderer bekommt alles. Herausforderer gelöscht → Gegner bekommt seinen Einsatz.
- **TypeScript:** Typen und Zahlen in `src/lib/duell.ts` (`DUEL_STAKES`, `DUEL_STAKE_MAX_HELD`,
  `DUEL_STAKE_PAIR_PER_DAY`), Aufrufe `payStake` / `declineDuel` mit verständlichen Meldungen in
  `src/lib/duell-server.ts` (Tests: `duell-server.test.ts`). Die Duell-Karte kennt „Abgelehnt“.
- **Entscheidungen beim Bau:**
  - Ablehnen geht bei direkten Duellen, Zufallsgegnern und Einladungslinks (die ablehnende Person wird
    dann als Gegner eingetragen, damit der Name erscheint). Offene Herausforderungen lehnt man nicht ab,
    man nimmt sie einfach nicht an. Sonst könnte eine Person sie für alle beenden.
  - Hat der Gegner eingezahlt, aber nie begonnen (kampflos): Der Herausforderer bekommt beide Einsätze.
    Schritt 3 soll Einzahlen und Start der ersten Frage direkt hintereinander ausführen.
  - Der Einsatz eines gelöschten Herausforderers verfällt mit seinem Konto (laut Spec geht nur der Einsatz
    des Gegners zurück). Das ist der einzige Fall, in dem die Summe eines Duells nicht null ist.
- **Geprüft:** Probe und Rückweg lokal gegen Postgres 16 mit nachgebautem Schema. Alle 28 Prüfungen
  wahr. Echtes Löschen von Konten per Cascade ausprobiert: Erstattung korrekt, Protokoll ohne Personenbezug.
- **Reihenfolge beim Ausliefern:** erst Migration, dann Code (die Spaltenlisten lesen `stake` usw.).
- Bekannte Kleinigkeit: Joker (PROJ-129) prüft den Münzstand beim Einsatz und bucht erst am Rundenende.
  Fällt ein Einsatz dazwischen, kappt `book_round_reward` bei 0. Es entstehen keine negativen Stände,
  aber höchstens die Joker-Kosten gehen verloren.
- Offen: Schritt 3 (Schnittstellen und Oberfläche).

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
