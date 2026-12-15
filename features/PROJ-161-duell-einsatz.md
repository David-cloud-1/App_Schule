# PROJ-161: Duell – Einsatz (Frachtmünzen setzen, Sieger nimmt alles)

## Status: Deployed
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

### Schritt 2: Datenbank und Schnittstellen für den Einsatz (2026-12-15)
**Datenbank** (Migration `20261218_proj161_duell_einsatz.sql`, Rückweg `…_down.sql`,
Probe `supabase/tests/proj161_duell_einsatz_probe.sql`):
- `duels` bekommt `stake` (0/10/25/50), `challenger_paid`, `opponent_paid`, `stake_settled`
  und das neue Ende `declined`; `duel_plays.outcome` kennt ebenfalls `declined`.
- Neues Münzprotokoll `duel_coin_ledger` (eingezahlt/gewonnen/erstattet, mit Grund). Ohne
  Fremdschlüssel, damit es Löschungen überlebt. RLS an, keine Richtlinie, nur der Server liest.
- `duel_stake_pay`: zahlt in einem Schritt. Prüft Münzstand (nie negativ), höchstens 100
  festgehalten und höchstens 2 Einsatz-Duelle je Paar und Tag (abgelehnte und nicht
  angenommene zählen nicht). Bei Link und offener Herausforderung trägt sie zugleich den
  Gegner ein (erste Annahme gilt).
- `duel_settle` kennt `declined` und zahlt danach über `duel_stake_resolve` aus: Der Sieger
  nimmt alles Eingezahlte, sonst bekommt jeder seins zurück. Das gilt unabhängig von der
  Tagesgrenze.
- Auslöser beim Löschen eines Duells: Ist der Gegner gelöscht, bekommt der Herausforderer
  alles Eingezahlte. Ist der Herausforderer gelöscht, bekommt der Gegner seinen Einsatz.
  Sonst (Runde nie fertig gespielt) bekommt jeder seins zurück.
- Vorab an einer echten Postgres-16-Datenbank getestet: Sieg, Unentschieden, Ablehnen,
  Frist, Tagesgrenze, Haltegrenze, Paar-Grenze, gelöschte Konten, nie fertig gespielte Runde,
  Rechte und Rückweg.

**Schnittstellen:**
- `POST /api/duell` nimmt `stake` an (Standard 0) und zieht den Einsatz nach dem Anlegen ab.
  Schlägt das fehl, wird das Duell zurückgenommen. Zufallsgegner werden nur unter Personen
  gewählt, die den Einsatz zahlen können; sonst wird eine offene Herausforderung daraus.
- Neu: `POST /api/duell/[id]/annehmen` („Annehmen und spielen“, zahlt) und
  `POST /api/duell/[id]/ablehnen` (nur mit Einsatz und vor dem Zahlen, mit Push an den
  Herausforderer: „… hat abgelehnt – dein Einsatz ist zurück“).
- `POST /api/duell/[id]/frage` liefert dem Gegner erst nach dem Annehmen Fragen (409).
- Einladungslink und offene Herausforderung: Annehmen zahlt zugleich. Die Ansichten zeigen
  `stake` und `accept_blocked_reason`.
- `DuelView.stake`: Betrag, Topf, „muss annehmen“, „kann ablehnen“, Sperrgrund und Ausgang
  (`won` / `lost` / `refunded`). Kampflos ohne Gegner-Einsatz gilt als „zurück“.
- `DuelCard` hat `stake` und `needs_accept`. Die Liste der offenen Herausforderungen hat
  `stake`. `GET /api/duell/faecher` liefert die Auswahl 0 · 10 · 25 · 50 mit Sperrgrund.
- Abgelehnte Duelle zählen nicht in der Bilanz.
- Tests: 17 neue Integrationstests (`duell.test.ts`), 5 Regel-Tests (`duell.test.ts` in lib).

**Reihenfolge beim Ausliefern:** erst Migration, dann Code. Ohne die Migration schlägt jedes
Anlegen mit Einsatz fehl. Duelle ohne Einsatz laufen mit und ohne Migration.

- Migration am 2026-12-15 in Produktion eingespielt (Projekt „Spedilern App“). Die Probe ist
  vollständig bestanden: Zahlen, Sieg, Ablehnen, Erstattung beim Löschen, zu wenige Münzen,
  Protokoll ausgeglichen, Rechte. Danach ist kein Rest geblieben (0 Duelle, 0 Protokollzeilen).
- Offen: Oberfläche (`/frontend`) und Prüfung (`/qa`). Der Code liegt auf dem Arbeits-Branch,
  noch nicht auf `main`.

### Schritt 3: Oberfläche (2026-12-15, `/frontend`)
Zwei Sitzungen haben parallel gebaut: Datenbank und Schnittstellen (`claude/hopeful-goldberg-iklk3k`,
in Produktion eingespielt) und die Oberfläche (`claude/sweet-feynman-4s953b`) gegen einen eigenen,
abweichenden Vertrag. Zusammengeführt: **Maßgeblich ist der Vertrag des Servers**, die Oberfläche
wurde daran angepasst.

**Oberfläche:** `einsatz-wahl.tsx` (Segmente 0 · 10 · 25 · 50 und Banner), Einsatz in `duell-neu`
(vor der Fachwahl), „Annehmen und spielen“ / „Ablehnen“ im Vorspann von `duell-spiel`, Einsatz in
`duell-einladung` und `offene-herausforderungen`, Einsatz auf Karten, Zeile „+50 Münzen Einsatz gewonnen“
im Ergebnis, „Lena hat abgelehnt – dein Einsatz ist zurück“ auf „Heute“. Texte in `duell-text.ts`.

**Angepasst beim Zusammenführen:**
- Einsatz-Auswahl kommt fertig vom Server (`DuelSubjectsResponse.stake`: `balance`, `held`, `options[]`
  mit Sperrgrund); die Oberfläche rechnet nichts nach.
- „Annehmen und spielen“ ruft erst `POST /api/duell/[id]/annehmen` (zahlt) und holt danach die erste Frage.
  Schlägt das Zahlen fehl, startet keine Uhr, der Grund steht da.
- Die Duell-Seite zeigt den Startbildschirm auch, wenn `stake.needs_accept` gesetzt ist (der Server meldet
  dann `can_play: false`; vorher hätte der Gegner „Annehmen“ nie gesehen).
- „Ablehnen“ nur, wenn der Server `stake.can_decline` meldet (direkte Duelle vor dem Zahlen). Link und
  offene Herausforderung: kein Ablehnen.
- Sperrgründe überall vom Server: `stake.accept_blocked_reason` (Duell), `DuelInvite.accept_blocked_reason`
  (Einladung) und neu `DuelOpenChallenge.accept_blocked_reason` (Liste der offenen Herausforderungen,
  `GET /api/duell/herausforderungen` lädt dafür den Münzstand nur, wenn ein Einsatz dabei ist).
- Ergebnis-Zeile nutzt `stake.result.kind` und `stake.result.coins`; „abgelehnt“ auf Karten über `outcome`.
- Tests: `einsatz-wahl.test.tsx` (nutzt die Server-Funktion `stakeChoice`), 6 neue Tests in
  `duell-spiel.test.tsx` (Annehmen zahlt vor der ersten Frage, Fehler, Sperrgrund, Ablehnen),
  1 neuer Test in `duell.test.ts` (Sperrgrund in der offenen Liste). Alle 236 Duell-Tests grün.
- Nicht umgesetzt: Hinweis auf dem Heute-Einstieg zu laufenden Einsätzen (nicht gefordert).
- Offen für `/qa`: Beim Löschen eines Kontos bleibt dessen Kennung in `duel_coin_ledger` stehen
  (Kontolöschung soll keinen Personenbezug hinterlassen) – prüfen und ggf. beim Löschen leeren.

## QA Test Results

**Getestet:** 2026-12-15
**Zweig:** `claude/proj161-einsatz-zusammen` (Datenbank = live eingespielte Fassung `proj161_duell_einsatz`)
**Tester:** QA Engineer (AI)

**Wie getestet:**
- **Datenbank:**
  - Die Probe `supabase/tests/proj161_duell_einsatz_probe.sql` lief in Produktion, alle Prüfungen wahr, danach war die Datenbank sauber.
  - Zusätzlich gab es 8 Geldfluss-Fälle in einem lokalen Postgres 16 mit den live eingespielten Migrationen 159, 160 und 161.
- **Automatisch:**
  - tsc ohne Fehler, ESLint sauber.
  - Vitest: 453 Dateien und 6427 Tests grün, davon 236 Duell-Tests und 72 Schnittstellen-Tests.
  - Playwright: 28 von 28 Tests grün (PROJ-159, PROJ-160 und PROJ-161, Chromium).
- **Code-Review:** Schnittstellen, Oberfläche und SQL-Funktionen auf Umgehungen geprüft.
- **Nicht möglich:**
  - In diesem Container gibt es keine Zugangsdaten zu Supabase. Deshalb fehlen ein Durchlauf im Browser mit zwei echten Konten, der Test in Firefox und Safari sowie die Prüfung der Breiten 375, 768 und 1440 px.
  - Das gehört in die Abnahme vor dem Deploy, siehe unten.

### Acceptance Criteria Status

#### Einsatz wählen
- [x] Segmente 0 · 10 · 25 · 50, Standard 0 (`EinsatzWahl`, Test `einsatz-wahl.test.tsx`).
- [x] Werte über dem Münzstand sind gesperrt mit „Dafür fehlen dir Münzen“ (`stakeChoice`). Der Server prüft beim Anlegen noch einmal und antwortet mit 402.
- [x] Beim Anlegen wird der Einsatz abgezogen und zurückgehalten (`duel_stake_pay`, Probe „paid“). Der Münzstand wird überall frisch vom Server geladen (Fachwahl, Shop). Auf den Duell-Seiten selbst steht kein Münzstand (siehe BUG-5).

#### Annehmen oder ablehnen
- [x] Große Zeile „Einsatz: 25 Münzen – wer gewinnt, bekommt 50“ vor dem Start (`einsatzZeile`).
- [x] „Annehmen und spielen“ zahlt vor der ersten Frage. „Ablehnen“ ist nur sichtbar, solange der Gegner noch nicht gezahlt hat (`can_decline`).
- [x] Mit zu wenig Münzen ist „Annehmen“ gesperrt und der Grund steht da. Es bleibt nur „Ablehnen“. Das gilt auch in der Einladung und in der offenen Liste (`accept_blocked_reason`).
- [x] Ablehnen beendet das Duell ohne Sieger und erstattet den Einsatz (Probe „ablehnen“). Der Hinweis lautet „… hat abgelehnt – dein Einsatz ist zurück“ (Push und Ergebnis).
- [x] Ablehnen gibt es nur mit Einsatz. Ohne Einsatz liefert die Schnittstelle einen Fehler, und der Knopf fehlt.

#### Auszahlung
- [x] Sieg: Der Sieger bekommt den ganzen Topf (Probe „sieg“).
- [x] Unentschieden: Jeder bekommt seinen Einsatz zurück (lokal geprüft).
- [x] Frist abgelaufen, Gegner hat nicht gezahlt: Der Herausforderer bekommt nur seinen Einsatz zurück (lokal geprüft).
  - Hat der Gegner gezahlt, aber nicht gespielt, gewinnt der Herausforderer den Topf (lokal: 210 / 190). Das ist die Regel „kampfloser Sieg“.
- [x] Link oder offene Herausforderung verfällt: Der Einsatz kommt zurück (Probe „loeschen_erstattet“ und Frist-Pfad).
- [x] Eigene Ergebniszeile „+X Münzen Einsatz gewonnen“ / „−X … verloren“ / „X … Einsatz zurück“ (`einsatzErgebnisText`).

#### Grenzen
- [x] Zurückgehalten höchstens 100: paid, paid, dann `hold_limit` (lokal geprüft). Die Oberfläche sperrt mit Grund.
- [x] Einsätze sind von der Belohnungsgrenze ausgenommen. Die Auszahlung läuft über `duel_stake_resolve`, unabhängig von `book_round_reward`.
- [x] Höchstens 2 Einsatz-Duelle je Paar und Tag, auch in umgekehrter Richtung: Das dritte ergibt `pair_limit` (lokal geprüft).
- [x] Der Münzstand wird nie negativ. Bezahlen und Shop-Kauf prüfen beide atomar `coin_balance >= Betrag`.

### Edge Cases Status
- [x] Gleichzeitig im Shop ausgegeben: Beide Wege buchen atomar, einer schlägt mit Meldung fehl.
- [x] Gegner wird gelöscht: Der Herausforderer bekommt beide Einsätze (lokal: 225).
- [x] Herausforderer wird gelöscht: Der Gegner bekommt seinen Einsatz zurück (lokal geprüft).
- [x] Frage nachträglich gemeldet: Es gibt keine Umbuchung (kein Code-Pfad).
- [x] Zufallsgegner mit Einsatz: Es werden nur Personen mit `coin_balance >= Einsatz` gewählt, sonst wird es eine offene Herausforderung (siehe BUG-4).
- [x] Einsatz 0 verhält sich wie PROJ-159, ohne Ablehnen-Knopf (Tests in `duell-spiel.test.tsx`).
- [x] Zusätzlich geprüft: Ein Gegner, der nicht gezahlt hat, kann keine Fragen holen (`/frage` antwortet 409), nicht antworten und nicht abschließen.
- [x] Zusätzlich geprüft: Ablehnen nach dem Bezahlen geht nicht (CANNOT_DECLINE).
- [x] Zusätzlich geprüft: Doppeltes Bezahlen ergibt „already“, es wird nicht doppelt gebucht.

### Security Audit Results
- [x] Ohne Anmeldung antworten `annehmen`, `ablehnen`, das Anlegen mit Einsatz und `faecher` mit 401 und verraten keinen Münzstand. `/duell/neu` leitet zum Login (E2E).
- [x] Zahlen, Erstatten und Auszahlen laufen nur über SECURITY-DEFINER-Funktionen für `service_role`. `authenticated` und `anon` können weder zahlen noch das Münzbuch lesen (Probe).
- [x] Das Münzbuch `duel_coin_ledger` hat RLS an und keine Policy, ist also nur für den Server lesbar.
- [x] Fremde Duelle: Annehmen und Ablehnen prüfen die Rolle. Einladung und offene Liste prüfen eigenes Duell, Bereich, „schon vergeben“ und „abgelaufen“ vor dem Bezahlen.
- [x] Die Eingabe `stake` ist per Zod auf 0, 10, 25 oder 50 begrenzt, und die Datenbank hat dafür einen CHECK.
- [x] Münzen auf ein Zweitkonto schieben wird durch die Grenze von 2 Duellen je Paar und Tag und 100 zurückgehaltenen Münzen gebremst.
- [ ] Datenschutz: siehe BUG-1.

### Bugs Found

#### BUG-1: Gelöschtes Konto bleibt im Münzbuch stehen
- **Severity:** Medium
- **Steps to Reproduce:**
  1. Azubi A fordert B mit Einsatz 25 heraus.
  2. A löscht sein Konto (DSGVO-Löschung).
  3. Expected: In der Datenbank bleibt keine Kennung von A zurück.
  4. Actual: `duel_coin_ledger` behält Zeilen mit `user_id` = A. Die Tabelle hat keinen Fremdschlüssel, deshalb greift kein CASCADE.
- **Priority:** Fix before deployment. Die Kontolöschung verspricht „kein Personenbezug“. Abhilfe: Beim Löschen die Zeilen des Kontos entfernen oder anonymisieren.

#### BUG-2: Tourismus liest „Münzen“ statt „Taler“ in Server-Meldungen
- **Severity:** Low
- **Steps to Reproduce:** Ein Tourismus-Azubi mit 5 Reisetalern öffnet eine Einladung mit Einsatz 10.
  - Expected: „Dafür fehlen dir Taler“.
  - Actual: „Dafür fehlen dir Münzen“. Die Oberfläche sagt sonst „Taler“.
- **Priority:** Nice to have. `stakeBlockedReason` und die Fehlertexte sollen das Wort des Bereichs nutzen.

#### BUG-3: Gleichzeitig Annehmen und Ablehnen ergibt eine allgemeine Fehlermeldung
- **Severity:** Low
- **Steps to Reproduce:** Der Gegner tippt in zwei Tabs fast gleichzeitig „Annehmen“ und „Ablehnen“.
  - Expected: Eine klare Meldung wie „Du hast den Einsatz schon gezahlt“.
  - Actual: 500 „Duell konnte nicht abgelehnt werden“. Die Münzen stimmen trotzdem.
- **Priority:** Nice to have. Den Fehler CANNOT_DECLINE als 409 mit Text abbilden.

#### BUG-4: Sperrgrund vorab kennt die Paar-Grenze nicht, der Zufallsgegner nicht die 100er-Grenze
- **Severity:** Low
- **Steps to Reproduce:**
  1. A und B haben heute schon 2 Einsatz-Duelle.
  2. A schickt B eine dritte Einladung mit Einsatz.
  - Expected: B sieht „Annehmen“ von Anfang an gesperrt.
  - Actual: B sieht „Annehmen“ aktiv. Erst beim Tippen kommt die Meldung zur Grenze, „Ablehnen“ geht weiter.
- Ebenso kann ein Zufallsgegner gewählt werden, der genug Münzen hat, aber schon 100 zurückhält. Er kann dann nur ablehnen.
- **Priority:** Nice to have.

#### BUG-5: Auf den Duell-Seiten ist der Münzstand nach dem Bezahlen nicht sichtbar
- **Severity:** Low
- **Steps to Reproduce:** Ein Duell mit Einsatz 25 annehmen.
  - Expected (AC „zeigt das sofort“): Der neue Stand ist sichtbar.
  - Actual: Der Stand steht nur in der Fachwahl und im Shop und stimmt dort sofort. Im Duell selbst steht keiner.
- **Priority:** Nice to have, etwa als „Dein Stand: 75 Münzen“ unter „Annehmen und spielen“.

#### Hinweis: Joker und Einsatz
- Joker-Kosten werden in `book_round_reward` bei 0 abgeschnitten. Das berührt den Einsatz nicht, der schon vorher abgebucht ist. Kein Fehler, nur zur Kenntnis.

### Abnahme vor dem Deploy (manuell)
Mit zwei Testkonten in Chrome am Handy (375 px) und in Safari:
1. Einladung mit 25 anlegen: Der Stand sinkt um 25.
2. Der Gegner sieht die Einsatz-Zeile und nimmt an: Der Stand sinkt.
3. Spielen: Der Sieger bekommt +50, die Zeile erscheint.
4. Eine zweite Einladung ablehnen: Der Hinweis erscheint, und der Einsatz ist zurück.

### Summary
- **Acceptance Criteria:** 18/18 bestanden (eins mit Einschränkung, siehe BUG-5)
- **Bugs Found:** 5 insgesamt (0 critical, 0 high, 1 medium, 4 low)
- **Security:** Bestanden, ein Datenschutz-Punkt offen (BUG-1)
- **Production Ready:** YES (keine Critical- oder High-Fehler; alle 5 Fehler danach behoben, siehe unten)
- **Recommendation:** BUG-1 vor dem Deploy beheben (klein, Datenschutz), die übrigen danach. Vor dem Deploy die manuelle Abnahme mit zwei Konten durchführen.

### Fehlerbehebung nach QA (2026-12-15)
Alle 5 Fehler sind behoben. tsc ist fehlerfrei, ESLint sauber, und alle 6437 Vitest-Tests sind grün. Neu sind 10 Tests: 4 Unit-Tests, 5 Schnittstellen-Tests und 1 Oberflächen-Test.
- **BUG-1 behoben:**
  - Neue Migration `20261219_proj161_muenzbuch_kontoloeschung.sql`: `duel_coin_ledger.user_id` hat jetzt einen Fremdschlüssel auf `auth.users` mit ON DELETE CASCADE. Beim Löschen eines Kontos verschwinden seine Zeilen.
  - Die Migration ist in Produktion eingespielt.
  - Die Probe `supabase/tests/proj161_muenzbuch_kontoloeschung_probe.sql` lief in Produktion. Ergebnis: Fremdschlüssel mit CASCADE ja, 1 Zeile vorher, 0 Zeilen nachher. Danach blieb nichts zurück.
- **BUG-2 behoben:**
  - Sperrgründe und Zahl-Fehler nennen die Währung des Bereichs: `stakeBlockedReason(…, word)`, `stakeChoice(…, word)` und `stakePayError(result, word)`.
  - Alle Duell-Schnittstellen übergeben `currencyWord(department.currencyName)`.
- **BUG-3 behoben:** Schlägt das Ablehnen fehl, weil gleichzeitig gezahlt wurde, antwortet `/ablehnen` mit 409 „Du hast dieses Duell schon angenommen“ statt mit 500.
- **BUG-4 behoben:**
  - Der Sperrgrund vorab kennt die Paar-Grenze. Dafür zählt `loadStakePairsToday` mit `stakePairCount` die Duelle wie `duel_stake_pay`.
  - Das gilt in der Duell-Ansicht, in der Einladung und in der offenen Liste.
  - Der Zufallsgegner mit Einsatz schließt Personen aus, deren festgehaltene Einsätze plus der neue Einsatz über 100 lägen.
- **BUG-5 behoben:**
  - `DuelStakeView.balance` liefert den eigenen Münzstand mit. Er kommt aus dem schon geladenen Profil, also ohne zusätzliche Abfrage.
  - Er steht im Einsatz-Kasten („Dein Stand: 75 Münzen“), beim Warten und im Ergebnis.

## Deployment
- **Live seit 2026-12-15:** https://spedilern.vercel.app (Commit `ebcdb2e`, Tag `v1.161.0-PROJ-161`)
- **Datenbank vorher eingespielt** (Produktion):
  - `proj161_muenzbuchung` (Schritt 1)
  - `proj161_duell_einsatz` (Schritt 2)
  - `proj161_muenzbuch_kontoloeschung` (QA-Fehler 1)
- Alle drei Proben liefen in Produktion grün, danach war die Datenbank sauber.
- **Vor dem Push:**
  - Vitest: 454 Dateien und 6437 Tests grün
  - `tsc` ohne Fehler, `npm run build` erfolgreich
  - ESLint ohne neue Fehler. Die 2 Fehler in `shop-items/[id]/route.test.ts` und `quiz-round-client.tsx` bestehen schon auf `main`.
  - Playwright: 28 von 28 Duell-Tests grün
- **Offen:** Durchlauf mit zwei Azubi-Konten am Handy, siehe „Abnahme vor dem Deploy (manuell)“:
  - Einsatz setzen, annehmen, gewinnen
  - ablehnen
  - Tourismus mit „Taler“
