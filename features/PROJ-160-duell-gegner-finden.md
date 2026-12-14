# PROJ-160: Duell – Gegner finden (Zufallsgegner, offene Herausforderung, aus der Rangliste)

## Status: Deployed
**Created:** 2026-12-14
**Last Updated:** 2026-12-14

## Dependencies
- Requires: PROJ-159 (Duell – Grundablauf) – Duell, Ergebnis, Belohnung, Hinweise
- Requires: PROJ-8 (Leaderboard) – Knopf „Duell“ in der Rangliste, Namensregeln, Opt-out
- Requires: PROJ-4 (XP & Level) – Level für die Zufallssuche

## Hintergrund
Es gibt noch keine Klassen. Wer niemanden per Link einladen kann, braucht andere
Wege zu einem Gegner. Mit 265 Schülerkonten, von denen nur wenige täglich aktiv sind,
darf kein Weg davon abhängen, dass gerade jemand online ist – deshalb sind alle
drei Wege asynchron.

## Entscheidungen (mit dem Nutzer am 2026-12-14 festgelegt)
- Drei zusätzliche Wege: **Zufallsgegner**, **offene Herausforderung**, **aus der Rangliste**.
- Alles nur im eigenen Bereich (wie PROJ-159).
- **Jeden herausfordern** (2026-12-14, bei der Architektur): Direkt herausfordern lässt sich jede Person im eigenen Bereich, die Azubi ist, nicht gesperrt ist und Duelle erlaubt. Ein früheres Duell braucht es nicht mehr (löst die Sperre aus PROJ-159 BUG-1 ab; Schutz kommt jetzt über den Schalter und die Grenzen).
- Dazu ein vierter Weg: Liste **„Gegner suchen“** auf der Duell-Seite.

## User Stories
- Als **Azubi** möchte ich mit einem Tipp gegen einen **zufälligen** Azubi auf meinem Niveau spielen, damit ich ohne Kontakte ein Duell bekomme.
- Als **Azubi** möchte ich eine **offene Herausforderung** stellen, die der Erste annimmt, damit ich nicht auf eine bestimmte Person warten muss.
- Als **Azubi** möchte ich offene Herausforderungen anderer sehen und annehmen.
- Als **Azubi** möchte ich jemanden **direkt aus der Rangliste** herausfordern, besonders die Person knapp vor mir, damit ich aufholen kann.
- Als **Azubi** möchte ich nicht herausgefordert werden, wenn ich das nicht will.

## Acceptance Criteria

### Zufallsgegner
- [ ] „Neues Duell“ bietet nach der Fachwahl: **Zufallsgegner**, **Offene Herausforderung**, **Link teilen** (aus PROJ-159).
- [ ] Zufallsgegner: Die App wählt eine Person aus dem eigenen Bereich, die in den **letzten 14 Tagen aktiv** war, Duelle erlaubt und möglichst nah am eigenen Level ist (± 3 Level, sonst weiter suchen).
- [ ] Nicht gewählt werden: man selbst, Lehrkräfte, Personen mit offenem Duell von mir, Personen, gegen die ich heute schon 2 Duelle hatte.
- [ ] Die gewählte Person bekommt die Herausforderung wie in PROJ-159 (Karte, Zahl, Push).
- [ ] Findet die App niemanden, wird automatisch eine **offene Herausforderung** daraus, mit dem Satz „Gerade ist niemand frei – deine Herausforderung steht jetzt für alle offen.“
- [ ] Je Azubi höchstens **3 offene Zufalls-Herausforderungen** gleichzeitig, damit niemand andere zuschüttet.

### Offene Herausforderung
- [ ] Der Herausforderer spielt seine 5 Fragen; danach steht das Duell in der Liste **„Offene Herausforderungen“** seines Bereichs.
- [ ] Die Liste zeigt je Eintrag: Name, Level, Fach, Restzeit. **Nicht** die Punkte.
- [ ] Wer „Annehmen“ tippt, wird Gegner; der Eintrag verschwindet für alle anderen sofort.
- [ ] Eine offene Herausforderung, die **24 h** niemand annimmt, verfällt wie ein unbenutzter Link (normale Runden-Belohnung, kein Sieg).
- [ ] Je Azubi höchstens **1 offene Herausforderung** gleichzeitig.
- [ ] Die Liste steht auf der Duell-Seite; „Heute“ zeigt höchstens einen Hinweis „2 offene Herausforderungen in deinem Bereich“.

### Aus der Rangliste
- [ ] In der Rangliste hat jede andere Person einen Knopf **„Duell“** (Umriss, Icon mit `aria-label` „Lena zum Duell herausfordern“).
- [ ] Der Knopf führt zur Fachwahl und startet dann ein Duell direkt gegen diese Person (wie „Herausfordern“ aus „Zuletzt gespielt“).
- [ ] Bei der Person **direkt vor mir** steht zusätzlich der Hinweis **„Überhol im Duell“**.
- [ ] Ist schon ein Duell gegen diese Person offen, zeigt der Knopf „Wartet“ und ist gesperrt.
- [ ] Personen mit Ranglisten-Opt-out erscheinen dort ohnehin nicht und sind darüber nicht herausforderbar.

### Gegner suchen
- [ ] Auf der Duell-Seite gibt es **„Gegner suchen“**: eine Liste der Azubis meines Bereichs mit Name, Level und Knopf **„Herausfordern“**.
- [ ] Zuerst stehen die zuletzt Aktiven (letzte 14 Tage), dann alle übrigen. Es werden höchstens 30 auf einmal gezeigt, dazu „Mehr zeigen“.
- [ ] Ein Suchfeld filtert nach dem **angezeigten** Namen. Ein Klarname, den die Person nicht zeigt, ist nicht suchbar.
- [ ] Nicht in der Liste: ich selbst, Lehrkräfte, gesperrte Konten, Personen mit „Andere dürfen mich herausfordern“ aus.
- [ ] Personen mit Ranglisten-Opt-out erscheinen mit Pseudonym (wie überall im Duell).
- [ ] Läuft schon ein Duell von mir gegen die Person, zeigt der Knopf „Wartet“ und ist gesperrt.
- [ ] Ohne Treffer: „Niemand gefunden“ und der Hinweis auf Zufallsgegner und offene Herausforderung.

### Duelle erlauben
- [ ] Im Profil gibt es den Schalter **„Andere dürfen mich herausfordern“** (Standard: an).
- [ ] Aus: Ich werde nicht als Zufallsgegner gewählt, erscheine nicht in „Gegner suchen“, in der Rangliste fehlt bei mir der Knopf, Revanche gegen mich ist nicht möglich, Einladungslinks und offene Herausforderungen kann ich weiter selbst annehmen und erstellen. Bereits offene Duelle gegen mich bleiben bestehen.
- [ ] „Zuletzt gespielt“ anderer zeigt bei mir „Nimmt gerade keine Duelle an“ statt des Knopfs.

## Edge Cases
- **Bereich mit sehr wenigen aktiven Azubis** (z. B. Tourismus): Zufallssuche findet oft niemanden → wird zur offenen Herausforderung; kein Fehler, kein leerer Bildschirm.
- **Zwei Personen nehmen dieselbe offene Herausforderung gleichzeitig an:** Nur die erste gilt; die zweite sieht „Schon vergeben“ und die aktualisierte Liste.
- **Herausforderer nimmt die eigene offene Herausforderung an:** nicht möglich, Knopf fehlt.
- **Person wird nach der Zufallswahl gelöscht oder schaltet Duelle ab:** offenes Duell bleibt bis Fristende bzw. endet wie in PROJ-159.
- **Ranglisten-Zeitraum „Woche“ vs. „Gesamt“:** Der Knopf steht in allen Ansichten.
- **Missbrauch durch Dauer-Herausfordern derselben Person** aus der Rangliste: Je Paar nur ein offenes Duell pro Richtung (PROJ-159) und Belohnung höchstens 2× pro Tag.

## Technical Requirements
- Sicherheit: Auswahl der Zufallsgegner und die Liste offener Herausforderungen nur serverseitig und nur für den eigenen Bereich; die Liste liefert keine Punkte aus.
- Datenschutz: Namen nach den Regeln der Rangliste (PROJ-8, PROJ-44).
- Kosten: keine Echtzeit; Liste wird beim Öffnen und per Ziehen-zum-Aktualisieren geladen.

## Nicht Teil dieses Features
- Klassen oder feste Gruppen
- Freundschaftsanfragen / Freundesliste (über „Zuletzt gespielt“ und „Gegner suchen“ abgedeckt)
- Münz-Einsatz → PROJ-161

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Stand:** 2026-12-14 · **Status:** freigegeben am 2026-12-14

### Kurz gesagt
Die Duelle aus PROJ-159 bleiben, wie sie sind. Neu sind nur **vier Wege zu einem Gegner**
und ein Schalter im Profil. Spielen, Ergebnis, Belohnung, Frist und Push ändern sich nicht.

### A) Seiten und Bausteine
```
/duell/neu
+-- 1. Fach wählen (wie bisher)
+-- 2. Gegner finden (nur ohne vorgewählten Gegner)
    +-- „Zufallsgegner“ (grün, Hauptaktion)
    +-- „Offene Herausforderung“
    +-- „Link teilen“

/duell
+-- neuer Abschnitt „Offene Herausforderungen“
    +-- je Eintrag: Name, Level, Fach, Restzeit, „Annehmen“ (keine Punkte)
    +-- Knopf „Aktualisieren“
+-- neuer Abschnitt „Gegner suchen“
    +-- Suchfeld (angezeigter Name)
    +-- je Person: Name, Level, „Herausfordern“ / „Wartet“
    +-- „Mehr zeigen“, Leerzustand mit Hinweis auf Zufall und offene Herausforderung

„Heute“        +-- höchstens ein Hinweis „2 offene Herausforderungen in deinem Bereich“
Rangliste      +-- je Zeile Knopf „Duell“ / „Wartet“; bei der Person direkt vor mir „Überhol im Duell“
Ich (Profil)   +-- Schalter „Andere dürfen mich herausfordern“ (Standard: an)
```

### B) Daten (in Worten)
- **Duell** bekommt die Angabe, **wie der Gegner gefunden wird**: Link, offen, Zufall oder direkt.
  Nur „offen“ erscheint in der Liste; Grenzen (1 offene, 3 Zufalls-Herausforderungen) zählen darüber.
  Bisherige Duelle gelten als Link bzw. direkt.
- **Profil** bekommt „Andere dürfen mich herausfordern“. Geschrieben wird nur über den Server.
- Keine neue Tabelle, keine neuen Zugriffsrechte für den Browser.

### C) Technische Entscheidungen
1. **Zufallsgegner steht beim Anlegen fest**, nicht erst nach der Runde. So sieht man sofort,
   gegen wen man spielt, und der Ersatzsatz („Gerade ist niemand frei …“) kommt vor der Runde.
   Auswahl nur auf dem Server: eigener Bereich, Azubi, in den letzten 14 Tagen aktiv, erlaubt
   Duelle, nicht gesperrt, kein laufendes Duell, heute noch keine 2 Duelle. Erst ± 3 Level,
   sonst die nächstgelegene Stufe; unter gleich guten entscheidet der Zufall.
2. **Offene Herausforderung = Duell ohne Gegner**, wie beim Link. Annehmen setzt den Gegner nur,
   wenn noch keiner da ist („Schon vergeben“). Verfall nach 24 h läuft über die vorhandene Abrechnung.
3. **Jeden im eigenen Bereich direkt herausfordern.** Die Sperre aus PROJ-159 (BUG-1: nur nach
   einem früheren Duell) fällt weg. Der Server prüft stattdessen: eigener Bereich, Azubi, nicht
   gesperrt, Duelle erlaubt. Der Schalter gilt für **alle** direkten Wege, auch Revanche und
   „Zuletzt gespielt“. Gegen Zuschütten bleiben: ein laufendes Duell je Paar und Richtung,
   höchstens 10 laufende Duelle je Person, Belohnung höchstens 2× am Tag gegen dieselbe Person.
4. **„Gegner suchen“ sucht nur im angezeigten Namen.** Der Server lädt die Azubis des Bereichs,
   bildet den Namen nach der Duell-Regel (Pseudonym oder erlaubter Klarname) und sucht erst
   darin. So lässt sich niemand über einen verborgenen Klarnamen finden. Bei rund 265 Konten
   geht das ohne Suchindex.
5. **Rangliste liefert eine Zeile mehr.** Stehe ich außerhalb der Top 10, fehlt heute die Person
   direkt vor mir. Sie wird über meiner Zeile mit angezeigt, sonst gäbe es „Überhol im Duell“ nicht.
6. **Kein eigenes „Ziehen zum Aktualisieren“.** Die Liste lädt beim Öffnen und beim Zurückkehren
   in die App, dazu ein Knopf „Aktualisieren“. Abweichung von der Spec, spart eine eigene Geste.

### D) Schnittstellen
| Zweck | Änderung |
|---|---|
| Duell anlegen | nimmt den Weg mit (Zufall, offen, Link, direkt) |
| Offene Herausforderungen lesen / annehmen | neu |
| Gegner suchen (Name, Level, „wartet“) | neu |
| Rangliste | liefert „herausforderbar“, „wartet“ und die Person vor mir |
| Profil-Schalter | neu |

### E) Neue Pakete
Keine.

### F) Reihenfolge
1. Datenbank und Schnittstellen (`/backend`) 2. Oberfläche (`/frontend`) 3. `/qa`

## Implementation Notes (Backend, 2026-12-14)

**Datenbank** ([Migration](../supabase/migrations/20261216_proj160_duell_gegner_finden.sql), Rückweg `…_down.sql`, [Probe](../supabase/tests/proj160_duell_gegner_finden_probe.sql)), rein ergänzend:
- `duels.match_kind` (`link | direct | random | open`, Standard `link`). Bestand: Duelle mit Gegner ohne Annahme per Link werden `direct`.
- Eindeutiger Index `uq_duels_one_open_challenge`: je Azubi höchstens eine offene Herausforderung, die noch niemand angenommen hat. Index `idx_duels_open_challenges` für die Liste.
- `profiles.duel_challenges_allowed` (Standard an). Kein Spaltenrecht für angemeldete Nutzer, geschrieben nur über den Server.

**Schnittstellen** (Regeln in `src/lib/duell.ts`, Datenzugriff in `src/lib/duell-server.ts`):
- `POST /api/duell` nimmt `mode` (`link`, `open`, `random`) oder `opponent_id` (direkt; beides zusammen = 400). Antwort: `duel_id`, `match_kind`, `fell_back_to_open`, `opponent_name`.
  - **Direkt:** jede Person im eigenen Bereich, die Azubi ist, nicht gesperrt ist und Duelle erlaubt (`checkDirectOpponent`). Die Regel „nur nach früherem Duell“ aus PROJ-159 BUG-1 ist entfernt. „Duelle aus“ → 403 „Diese Person nimmt gerade keine Duelle an“, auch bei Revanche.
  - **Zufall:** `findRandomOpponent` – in den letzten 14 Tagen gespielt (`last_session_date`), Duelle erlaubt, kein laufendes Duell von mir gegen die Person, heute (Berliner Tag) noch keine 2 angelegten Duelle mit mir, nicht gesperrt. Erst ± 3 Level (zufällig), dann nach Abstand. Niemand frei → offene Herausforderung (`fell_back_to_open: true`). Höchstens 3 laufende Zufalls-Duelle (429).
  - **Offen:** höchstens eine noch nicht angenommene (409, zusätzlich durch den Index abgesichert).
- `GET /api/duell/herausforderungen`: offene Herausforderungen anderer im Bereich, bald ablaufende zuerst, höchstens 50; Name, Level, Fach, Frist, **keine Punkte**.
- `POST /api/duell/herausforderungen/[id]`: annehmen. Nur die erste Annahme gilt (409 „Schon vergeben“), wiederholbar für die Person selbst; fremder Bereich, Link-Duelle und unbekannte IDs 404, abgelaufen 410, Lehrkräfte 403.
- `GET /api/duell/gegner?q=&offset=`: „Gegner suchen“. Sucht nur im angezeigten Namen (nach `duelName`, also nie in einem verborgenen Klarnamen; ohne Groß-/Kleinschreibung und Akzente). Zuletzt Aktive zuerst, dann alphabetisch, je Seite 30 mit `has_more`; `open_duel_id` für „Wartet“. Gesperrte werden nur für die gezeigte Seite nachgesehen.
- `PATCH /api/profile/duelle { allowed }`: Schalter im eigenen Profil.
- `GET /api/duell`: neu `open_challenges_count` (Hinweis auf „Heute“), `match_kind` je Karte, `accepts_challenges` je Person in „Zuletzt gespielt“.
- `GET /api/duell/[id]`: neu `match_kind`.
- `GET /api/leaderboard`: je Zeile `can_challenge`, `duel_waiting`, `is_ahead`; dazu `ahead` (Person direkt vor mir), wenn sie nicht in den Top 10 steht.
- Annehmen per Link und offene Herausforderung teilen sich `acceptDuel` (ein bedingtes Update „noch kein Gegner, Frist läuft, nicht ich selbst“).

**Abweichungen / Entscheidungen:**
- Aktiv = `last_session_date` in den letzten 14 Tagen (zählt Quiz, Blitzrunde und Duell).
- „Heute schon 2 Duelle“ zählt beim Zufallsgegner alle Duelle mit dieser Person, die heute angelegt wurden, in beiden Richtungen.
- Die Liste der offenen Herausforderungen prüft nicht, ob der Herausforderer gesperrt ist (kostet je Eintrag eine Abfrage). Nimmt jemand an, läuft das Duell normal.
- In der Rangliste verrät `can_challenge: false` nicht, warum (Lehrkraft oder „Duelle aus“); Rolle und Einstellungen verlassen den Server weiterhin nicht.

**Tests:** 22 neue Schnittstellen-Tests in `src/app/api/duell/duell.test.ts` (direkt, Zufall, offen, Suche, Schalter; die 5 BUG-1-Tests sind ersetzt), 6 Regel-Tests in `src/lib/duell.test.ts`, Ranglisten-Test um die Duell-Felder erweitert. Ganze Suite **450 Dateien, 6368 Tests grün**, `tsc` und ESLint sauber.

**Datenbank live:** Migration am 2026-12-14 vom Nutzer im Supabase-SQL-Editor eingespielt. Prüfabfrage: alle 10 Werte wie erwartet (beide Spalten da, Schalter standardmäßig an, kein Duell mit falschem Weg, Bestand richtig als „direkt“ markiert, Sperre „eine offene Herausforderung“ und Listen-Index da, angemeldete Nutzer können den Schalter nicht selbst setzen und Duelle nicht lesen, unbekannter Weg wird abgelehnt). Der Code liegt auf `claude/proj-160-gegner-finden` und geht mit der Oberfläche live.

## Implementation Notes (Frontend, 2026-12-14)

**Gebaut:**
- `/duell/neu`: erst das Fach, dann „Gegen wen?“ mit **Zufallsgegner** (grün), **Offene Herausforderung** und **Link teilen**; „Fach ändern“ führt zurück. Mit vorgewähltem Gegner (Revanche, Zuletzt gespielt, Rangliste, Suche) startet das Fach sofort das Duell.
- Niemand frei: eigener Zwischenschritt mit dem Satz aus der Spec, die Runde beginnt erst per „Deine Runde spielen“.
- `/duell`: neue Abschnitte [Offene Herausforderungen](../src/components/duell/offene-herausforderungen.tsx) (mit „Aktualisieren“, lädt auch beim Zurückkehren in die App) und [Gegner suchen](../src/components/duell/gegner-suchen.tsx) (Suche, „Mehr zeigen“, „Wartet“, Leerzustand). „Zuletzt gespielt“ zeigt „Nimmt gerade keine Duelle an“.
- „Heute“: höchstens ein Hinweis auf offene Herausforderungen.
- Rangliste: Schwerter-Knopf je Zeile, „Wartet“, „Überhol im Duell“, Person direkt vor mir über der eigenen Zeile.
- Profil: Schalter [„Andere dürfen mich herausfordern“](../src/components/duell/duell-erlauben-toggle.tsx) (eigene Abfrage, damit ein Fehler nie das Profil leert).
- Offene Herausforderungen zeigen in Karte, Wartebildschirm, Startbildschirm und Ergebnis keine Link-Texte und keinen „Link teilen“.

**Abweichungen:**
- Kleine Backend-Ergänzung: `GET /api/duell/gegner?id=` liefert nur diese Person. Ohne sie fehlt beim Herausfordern aus Rangliste oder Suche der Name des Gegners.
- Lehrkräfte sehen die offenen Herausforderungen ohne „Annehmen“; „Gegner suchen“ ist für sie ausgeblendet.

**Tests:** `tsc` sauber, ESLint auf den geänderten Dateien sauber, ganze Suite 452 Dateien, 6381 Tests grün. **Nicht im Browser geprüft** (kein Dev-Server auf diesem Rechner).

## QA Test Results

**Getestet:** 2026-12-14
**Wie:** Code-Prüfung aller vier Wege (Zufall, offen, Rangliste, Gegner suchen) und des Schalters gegen Akzeptanzkriterien und Edge Cases; Migration und Probe gelesen (Prüfabfrage live: alle 10 Werte wie erwartet); Vitest (ganze Suite); `tsc` und ESLint.
**Tester:** QA Engineer (AI)
**Nicht möglich in dieser Sitzung:** Browser-Durchlauf (kein Dev-Server auf diesem Rechner, Vorschau-Umgebung kaputt), Durchlauf mit zwei echten Konten, Push auf einem Gerät, Safari/Firefox, Screenreader. Die neue E2E-Datei `tests/PROJ-160-duell-gegner-finden.spec.ts` (Schutz ohne Anmeldung) ist geschrieben und typgeprüft, aber **nicht ausgeführt**. Diese Punkte gehören in die Abnahme nach dem Livegang.

### Acceptance Criteria (✅ erfüllt mit Test · 👁 nur Code geprüft · ❌ Befund)

**Zufallsgegner (6):** 👁 nach der Fachwahl Zufallsgegner (grün), Offene Herausforderung, Link teilen · ✅ eigener Bereich, 14 Tage aktiv, Duelle erlaubt, erst ± 3 Level (Grenze genau 3 getestet), dann nach Abstand · ✅ nicht: ich, Lehrkräfte, laufendes Duell von mir, heute schon 2 Duelle mit mir, gesperrte · 👁 Karte, Zahl und Push wie PROJ-159 (Push in `abschluss` für jeden eingetragenen Gegner) · ✅ niemand frei → offene Herausforderung mit dem Satz aus der Spec (eigener Zwischenschritt) · ✅ höchstens 3 laufende Zufalls-Duelle (429).

**Offene Herausforderung (6):** 👁 erst nach der eigenen Runde in der Liste (`status = open`) · ✅ Name, Level, Fach, Restzeit, keine Punkte · ✅ nur die erste Annahme gilt (bedingtes Update), danach „Schon vergeben“; „sofort“ = beim nächsten Laden (keine Echtzeit, laut Tech Design) · 👁 Verfall nach 24 h über die vorhandene Abrechnung (`unclaimed`) · ✅ höchstens 1 je Azubi (Server + eindeutiger Index) · 👁 Liste auf `/duell`, auf „Heute“ höchstens ein Hinweis.

**Aus der Rangliste (5):** 👁 Schwerter-Knopf (Umriss, `aria-label` „… zum Duell herausfordern“) · 👁 führt zur Fachwahl und startet direkt · 👁 „Überhol im Duell“ bei der Person direkt vor mir, auch außerhalb der Top 10 · 👁 „Wartet“ gesperrt · 👁 Opt-out erscheint nicht. Siehe BUG-3.

**Gegner suchen (7):** 👁 Liste mit Name, Level, „Herausfordern“ · ✅ zuletzt Aktive zuerst, je Seite 30, „Mehr zeigen“ · ✅ Suche nur im angezeigten Namen (verborgener Klarname nicht suchbar) · ✅ ohne mich, Lehrkräfte, „Duelle aus“; gesperrte je gezeigter Seite · 👁 Opt-out mit Pseudonym (`duelName`) · 👁 „Wartet“ · 👁 „Niemand gefunden“ mit Hinweis auf Zufall und offene Herausforderung.

**Duelle erlauben (3):** 👁 Schalter im Profil, Standard an (Spalte für Nutzer lesbar, nur über den Server schreibbar) · ✅ aus: nicht als Zufallsgegner, nicht in der Suche, kein Knopf in der Rangliste, Revanche 403, Link und offene Herausforderung weiter möglich, laufende Duelle bleiben · ✅ „Nimmt gerade keine Duelle an“ in „Zuletzt gespielt“. Siehe BUG-2.

### Edge Cases
- ✅ Bereich mit wenigen Aktiven: Zufall wird zur offenen Herausforderung, kein Fehler. Ausnahme siehe BUG-1.
- ✅ Zwei nehmen gleichzeitig an: bedingtes Update, die zweite Person bekommt 409 „Schon vergeben“, die Liste lädt neu.
- ✅ Eigene Herausforderung annehmen: Server 409, in der Liste fehlt sie (`neq challenger_id`).
- 👁 Gegner nach der Zufallswahl gesperrt oder „Duelle aus“: Duell bleibt, endet wie in PROJ-159 (gesperrt → kampflos).
- 👁 Ranglisten-Zeitraum Woche/Monat/Gesamt: Knopf in allen drei Wegen der Schnittstelle.
- ✅ Dauer-Herausfordern: ein laufendes Duell je Paar und Richtung (Index), höchstens 10 laufende, Belohnung 2× am Tag (PROJ-159).

### Security Audit
- ✅ Alle neuen Schnittstellen verlangen Anmeldung; Anlegen und Annehmen nur für Azubis (403 für Lehrkräfte).
- ✅ Fremder Bereich: Annehmen 404 (verrät nichts), Liste und Suche filtern auf den eigenen Bereich, direktes Herausfordern 403.
- ✅ Liste der offenen Herausforderungen liefert keine Punkte, keine Einladungscodes, keine Rolle.
- ✅ Suche: Eingaben per Zod begrenzt (q ≤ 50 Zeichen, offset ≥ 0, id = UUID); gesucht wird in JavaScript, keine Abfrage-Einschleusung möglich.
- ✅ Schalter: nur das eigene Profil, nur `true/false`, Spalte für angemeldete Nutzer nicht direkt schreibbar.
- ✅ Rangliste gibt nur `can_challenge` aus, nicht den Grund (Rolle, Einstellung).
- Hinweis: „Gegner suchen“ zeigt Level und Pseudonym auch von Personen mit Ranglisten-Opt-out (so in der Spec gewollt).

### Bugs Found

#### BUG-1: Zufallsgegner mit schon offener Herausforderung endet in einer Fehlermeldung
- **Severity:** Low
- **Steps:** 1. Offene Herausforderung stellen. 2. Im Bereich ist niemand frei. 3. „Zufallsgegner“ tippen.
- **Expected:** Verständliche Antwort, z. B. „Gerade ist niemand frei. Deine offene Herausforderung steht schon für alle.“
- **Actual:** 409 „Du hast schon eine offene Herausforderung. Warte, bis sie jemand annimmt …“, obwohl man gar keine neue stellen wollte. Gerade im Bereich Tourismus häufig.

#### BUG-2: Revanche-Knopf bleibt sichtbar, wenn der Gegner Duelle abgeschaltet hat
- **Severity:** Low
- **Steps:** 1. Duell gegen Lena beenden. 2. Lena schaltet „Andere dürfen mich herausfordern“ aus. 3. Im Ergebnis „Revanche“ tippen, Fach wählen.
- **Expected:** Statt „Revanche“ der Satz „Nimmt gerade keine Duelle an“ (wie in „Zuletzt gespielt“).
- **Actual:** Erst nach der Fachwahl kommt die Fehlermeldung (Server 403). Der Server schützt richtig, nur die Oberfläche verspricht zu viel.

#### BUG-3: Rangliste „Gesamt“ mit eigenem Opt-out: falsche oder fehlende „Person vor mir“
- **Severity:** Low
- **Steps:** 1. Ranglisten-Opt-out an. 2. Andere im Bereich haben ebenfalls Opt-out und mehr XP. 3. Rangliste „Gesamt“ öffnen.
- **Expected:** Die sichtbare Person direkt vor mir trägt „Überhol im Duell“.
- **Actual:** Der eigene Rang zählt in diesem Fall auch versteckte Personen (Alt-Rechnung aus PROJ-8), deshalb zeigt `ahead` auf eine Person weiter oben oder fehlt. Woche/Monat rechnen richtig.

#### BUG-4: Zahl auf „Heute“ kann größer sein als die Liste
- **Severity:** Low
- **Steps:** Eine offene Herausforderung stammt von jemandem, der inzwischen Lehrkraft ist oder den Bereich gewechselt hat.
- **Expected:** „Heute“ und Liste nennen dieselbe Zahl.
- **Actual:** `countOpenChallenges` zählt alle Einträge, die Liste filtert solche Personen heraus („2 offene Herausforderungen“, Liste zeigt eine).

#### BUG-5: Liste zeigt Herausforderungen, die ich nicht annehmen kann
- **Severity:** Low
- **Steps:** 1. Tom hat schon ein laufendes Duell gegen mich gestartet. 2. Tom stellt zusätzlich eine offene Herausforderung. 3. Ich tippe „Annehmen“.
- **Expected:** Eintrag erscheint nicht oder erklärt sich vorher.
- **Actual:** 409 „Zwischen euch läuft schon ein Duell“. Ebenso stehen Herausforderungen gesperrter Konten in der Liste (als Abweichung dokumentiert).

#### BUG-6: Grenzen „3 Zufalls-Duelle“ und „10 laufende“ lassen sich mit gleichzeitigen Anfragen überschreiten
- **Severity:** Low
- **Steps:** Mehrere `POST /api/duell { mode: "random" }` gleichzeitig senden.
- **Expected:** Höchstens 3 laufende Zufalls-Duelle.
- **Actual:** Zählen und Anlegen sind getrennt; parallele Anfragen können 4–5 anlegen. Nur mit Werkzeugen außerhalb der App möglich, Schaden gering (Belohnung bleibt begrenzt).

### Regression
- ✅ Ganze Vitest-Suite: 452 Dateien, 6385 Tests grün (inkl. PROJ-159-Duell, Rangliste PROJ-8, Profil). `tsc` und ESLint sauber.
- 👁 Einladungslink (PROJ-159) nutzt jetzt `acceptDuel`; gleiches Verhalten, Tests grün.
- 👁 Rangliste: neue Felder sind zusätzlich, bestehende Felder unverändert.

### Neue Tests
- `src/lib/duell.test.ts`: 4 Grenzfall-Tests (Level-Abstand genau 3, Such-Eingaben, Sonderzeichen in der Suche, Schalter-Eingabe).
- `tests/PROJ-160-duell-gegner-finden.spec.ts`: 8 E2E-Tests (neue Schnittstellen und Seite nur mit Anmeldung), noch nicht ausgeführt.

### Summary
- **Acceptance Criteria:** 27 von 27 im Code erfüllt, davon viele nur per Code-Prüfung (👁), kein Browser-Durchlauf.
- **Bugs:** 0 Critical, 0 High, 0 Medium, 6 Low.
- **Security:** keine Befunde.
- **Production Ready:** YES (keine Critical/High). Vor oder direkt nach dem Livegang: Durchlauf mit zwei Azubi-Konten (Zufall, offen annehmen, Rangliste, Schalter) am Handy.

## Bugfixes nach der QA (2026-12-14)

Alle 6 Befunde behoben, ohne neue Migration:

- **BUG-1:** Ist beim Zufallsgegner niemand frei und steht schon eine offene Herausforderung, heißt es jetzt „Gerade ist niemand frei. Deine offene Herausforderung steht schon für alle.“
- **BUG-2:** Das Ergebnis zeigt „… nimmt gerade keine Duelle an“ statt „Revanche“ (`DuelView.other.accepts_challenges`).
- **BUG-3:** Der eigene Rang in „Gesamt“ zählt bei eigenem Opt-out keine versteckten Personen mehr (wie Woche/Monat); „Person vor mir“ stimmt.
- **BUG-4 / BUG-5:** Liste und Zahl auf „Heute“ nutzen dieselbe Funktion (`loadOpenChallenges`). Es fehlen Nicht-Azubis, Bereichswechsler, gesperrte Konten und Personen, deren Duell gegen mich schon läuft.
- **BUG-6:** Nach dem Anlegen wird noch einmal gezählt; liegt die Zahl über der Grenze, wird das eigene Duell zurückgenommen (429). Bei gleichzeitigen Anfragen können so eher zu viele abgelehnt werden, nie zu viele bleiben.

## Deployment
- **Live seit 2026-12-14:** https://spedilern.vercel.app (Commit `8c10f58`, Tag `v1.160.0-PROJ-160`)
- Migration `20261216_proj160_duell_gegner_finden.sql` war vorher eingespielt.
- Vor dem Push: 452 Testdateien (eine angepasste Erwartung danach einzeln grün), `tsc`, `npm run build`, ESLint auf den geänderten Dateien.
- Nach dem Deploy: `/api/duell`, `/api/duell/gegner`, `/api/duell/herausforderungen`, `/api/leaderboard` antworten ohne Anmeldung mit 401, die Startseite mit 200.
- **Offen:** Durchlauf mit zwei Azubi-Konten am Handy (Zufall, offene Herausforderung annehmen, Rangliste, Schalter).
