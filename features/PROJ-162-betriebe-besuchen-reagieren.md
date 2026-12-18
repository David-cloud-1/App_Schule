# PROJ-162: Betriebe besuchen & reagieren

## Status: Deployed
**Created:** 2026-12-18
**Last Updated:** 2026-12-18

## Dependencies
- Requires: PROJ-34 (Mein Betrieb – isometrische Ansicht, Spedition) – Welt, die angesehen wird
- Requires: PROJ-35 (Mein Resort – Tourismus) – dasselbe für Tourismus
- Requires: PROJ-8 (Leaderboard) – Einstieg über die Rangliste, Namensregeln, Opt-out
- Requires: PROJ-42 („Heute“-Screen) – Karte mit Besuchen und Reaktionen
- Verwandt: PROJ-160 (Duell – Gegner finden) – gleiche Regeln für „nur eigener Bereich“ und Schalter „Andere dürfen …“
- Folgt später: PROJ-163 (Helfen gegen Fragen, „Lkw beladen“) – eigenes Feature, noch nicht angelegt

## Hintergrund
Das Rückkehrproblem ist größer als das Spaßproblem: Wer spielt, spielt gern, aber die meisten kommen nicht wieder. Der Betrieb ist der persönlichste Teil der App und bisher nur für den Besitzer sichtbar. Wenn andere ihn ansehen und mit einem Daumen oder einer Flamme reagieren können, gibt es einen **sozialen Anlass, wieder hereinzuschauen** – ohne Chat, ohne Klassen, ohne Wettbewerb ums Geld.

## Entscheidungen (mit dem Nutzer am 2026-12-18 festgelegt)
- **Aufteilung:** Nur „Besuchen & reagieren“ ist dieses Feature. „Helfen gegen Fragen“ (Frachtmünzen für beide) wird später ein eigenes Feature (PROJ-163), das „Lkw beladen“-Minispiel ein weiteres.
- **Wer sieht wen:** Jede Azubi-Person im **eigenen Bereich**. Standard ist „sichtbar“, ein Schalter im Profil macht den eigenen Betrieb nur für sich sichtbar.
- **Reaktionen:** feste Auswahl 👍 🔥 😮 🚛, **eine Reaktion je Besucher, Betrieb und Tag**, die man am selben Tag ändern darf. Der Besitzer sieht, wer reagiert hat (mit dem angezeigten Namen).
- **Belohnung:** keine (weder Münzen noch XP) für Besuch oder Reaktion. Das verhindert Klick-Farming.
- **Leer-Grenze:** Ein Betrieb mit **weniger als 5 platzierten Gegenständen** ist nicht besuchbar.
- **Push:** keine eigene Meldung. Die Besuche erscheinen als Karte auf „Heute“. Push bleibt bei den zwei Erinnerungen pro Woche (PROJ-18).
- **Einstieg:** nur über die **Rangliste** (Knopf je Zeile). Keine eigene Entdecken-Seite, kein Einstieg über Duell-Ergebnisse. Die Rangliste bekommt dafür „Mehr zeigen“ (je 20 Plätze), damit nicht nur die Top 10 erreichbar sind (Architektur, 2026-12-18).
- **Keine Klassen, keine Freundesliste** – „Bereich“ ist die einzige Gruppe ([[keine-klassen-kein-unterricht]]).

## User Stories
- Als **Azubi** möchte ich in der Rangliste den Betrieb einer anderen Person ansehen, damit ich Ideen für meinen eigenen bekomme und sehe, wie weit andere sind.
- Als **Azubi** möchte ich mit einer festen Reaktion (👍 🔥 😮 🚛) antworten, damit die Person sich freut, ohne dass ich etwas schreiben muss.
- Als **Betriebsbesitzer** möchte ich auf „Heute“ sehen, wer meinen Betrieb besucht und wie reagiert hat, damit ich einen Grund habe, wieder hereinzuschauen.
- Als **Azubi** möchte ich meinen Betrieb für andere **ausblenden** können, wenn ich das nicht will.
- Als **Azubi mit leerem Betrieb** möchte ich verstehen, warum mich noch niemand besuchen kann, und was ich tun muss.
- Als **Lehrkraft** möchte ich sicher sein, dass in diesem Bereich nichts Freies geschrieben werden kann, damit es kein Mobbing-Risiko gibt.

## Acceptance Criteria

### Einstieg & Ansicht
- [ ] In der Rangliste hat jede andere Azubi-Person, die besuchbar ist, einen Knopf **„Betrieb ansehen“** (Umriss, Icon mit `aria-label` „Betrieb von Lena ansehen“; Tippfläche mindestens 44 px).
- [ ] Der Knopf steht neben dem Duell-Knopf (PROJ-160), ohne dass die Zeile die Zwei-Knöpfe-Breite am Handy sprengt.
- [ ] Der Besuch zeigt die Welt der Person **nur zum Ansehen**: kein Platzieren, kein Verschieben, kein Lager, keine Preise, keine Münzstände.
- [ ] Oben stehen der **angezeigte** Name (nie der Klarname, wenn die Person ihn nicht zeigt, wie in PROJ-8), das Level und der Bereichsname des Betriebs („Betrieb“ bzw. „Resort“).
- [ ] Ein Zurück-Pfeil führt zur Rangliste.
- [ ] Der Besuch zeigt auch die **belebte Welt** (Tiere, Gäste, Arbeiter, PROJ-37), soweit sie auch beim Besitzer sichtbar ist.
- [ ] Der eigene Betrieb wird über die Rangliste nicht als Besuch geöffnet; die eigene Zeile hat den Knopf nicht.

### Besuchbar oder nicht
- [ ] Besuchbar ist nur, wer: Azubi ist (keine Lehrkraft), im **gleichen Bereich** ist wie ich, nicht gesperrt ist, **Besuche erlaubt** und **mindestens 5 platzierte Gegenstände** hat.
- [ ] Personen mit Ranglisten-Opt-out erscheinen dort nicht und sind darüber nicht besuchbar.
- [ ] Bei Personen, die nicht besuchbar sind, fehlt der Knopf (kein ausgegrauter Knopf mit Erklärung).
- [ ] Ein direkter Aufruf der Besuchsadresse für eine nicht besuchbare Person zeigt „Dieser Betrieb ist gerade nicht zu besuchen.“ und einen Link zurück, nie Daten der Welt.
- [ ] Ein Bereichsfremder (z. B. Tourismus ruft Spedition-Betrieb auf) bekommt dieselbe Meldung.

### Reaktionen
- [ ] Unter der Welt stehen **vier Knöpfe**: 👍 🔥 😮 🚛, jeder mit Text für Screenreader („Daumen hoch“, „Feuer“, „Wow“, „Lkw“).
- [ ] Ein Tipp setzt die Reaktion. Ein zweiter Tipp auf eine **andere** Reaktion am selben Tag **ersetzt** die erste. Ein zweiter Tipp auf **dieselbe** Reaktion nimmt sie zurück.
- [ ] Je Besucher, besuchtem Betrieb und Kalendertag (Berlin) gibt es **höchstens eine** Reaktion.
- [ ] Die eigene Reaktion ist sichtbar hervorgehoben (Fläche + Rand, nicht nur Farbe).
- [ ] Ein Besuch ohne Reaktion zählt trotzdem als Besuch.
- [ ] Es gibt **kein** Textfeld, keine Emoji-Tastatur, kein Freitext – weder beim Besuch noch bei der Reaktion.
- [ ] Nach der Reaktion erscheint ein kurzer Toast „Reaktion geschickt“ (kein Münz- oder XP-Hinweis).

### Besitzer sieht Besuche
- [ ] Auf **„Heute“** erscheint eine Karte **„Besuch in deinem Betrieb“** (bzw. „Resort“) mit Zahl der Besuche der **letzten 7 Tage** und den Reaktionen („3 Besuche, 2× 🔥, 1× 👍“).
- [ ] Ein Tipp auf die Karte öffnet eine Liste der Besucher der letzten 7 Tage mit angezeigtem Namen, Reaktion und „heute“/„gestern“/Wochentag.
- [ ] Die Karte erscheint **nur, wenn es Besuche gab**. Ohne Besuche zeigt „Heute“ nichts (kein „0 Besuche“, siehe Heute-Regel).
- [ ] Neue Besuche seit dem letzten Öffnen der Liste zeigen ein „Neu“ an der Karte. Das Öffnen setzt den Stand zurück.
- [ ] Besuche und Reaktionen werden **nach 30 Tagen gelöscht** (Datenminimierung); die Liste zeigt ohnehin nur 7 Tage.
- [ ] Wer **mehrmals am selben Tag** besucht, zählt als **ein** Besuch.

### Datenschutz-Schalter
- [ ] Im Profil gibt es einen Schalter **„Andere dürfen meinen Betrieb ansehen“** (an = Standard). Ist er aus, ist der Betrieb sofort nicht mehr besuchbar.
- [ ] Der Schalter steht direkt neben dem bestehenden Duell-Schalter („Andere dürfen mich herausfordern“, PROJ-160) mit gleicher Optik und Erklärsatz.
- [ ] Wer ausschaltet, **sieht weiterhin seine bisherigen Besucher** der letzten 7 Tage, bekommt aber keine neuen.
- [ ] Ein Besucher, der gerade die Seite offen hat, wenn der Besitzer ausschaltet, bekommt beim nächsten Nachladen die Meldung „Dieser Betrieb ist gerade nicht zu besuchen.“.

### Schutz & Missbrauch
- [ ] Höchstens **20 Besuche je Person und Tag** (verhindert Durchklicken der ganzen Rangliste als Zählermaschine); danach „Für heute hast du genug besucht – morgen geht’s weiter.“
- [ ] Gesperrte Konten erscheinen nicht und können nicht besuchen.
- [ ] Wird ein Konto gelöscht (DSGVO, PROJ-60), verschwinden dessen Besuche und Reaktionen **in beide Richtungen** (als Besucher und als Besitzer).
- [ ] Es gibt **keine** Rangliste nach Besuchen oder Reaktionen und keine Vergleichszahlen („du hast mehr als 80 %“).
- [ ] Es gibt keinen Weg, eine Person über die Reaktionen zu „melden“ oder zu blockieren; wegen fehlendem Freitext besteht dafür kein Anlass. Auffälligkeiten gehen über die Lehrkraft.

### Lehrkräfte
- [ ] Lehrkräfte können Betriebe in der **Schüleransicht** (PROJ-144) nicht besuchen und lösen dort keine Besuche aus.
- [ ] In der Verwaltung gibt es **keine** neue Oberfläche. Besuche und Reaktionen sind in der Nutzer-Detailseite (PROJ-59) für den Super-Admin als Zahl sichtbar („Besuche gesamt: 12, Reaktionen gesendet: 4“).

## Edge Cases
- **Besitzer baut gerade um, während jemand besucht:** Der Besucher sieht den Stand beim Laden. Kein Echtzeit-Abgleich nötig. „Aktualisieren“ ist ein Neuladen der Seite.
- **Besuchter fällt unter 5 Gegenstände (Verkauf/Lager):** Er ist ab dem nächsten Laden nicht mehr besuchbar. Die Besuche und Reaktionen der letzten 7 Tage bleiben sichtbar.
- **Bereichswechsel der besuchten Person (Spedition ↔ Tourismus):** Ab dem Wechsel ist sie für den alten Bereich nicht mehr besuchbar, alte Besuche bleiben in ihrer Liste.
- **Besucher wechselt den Bereich nach einem Besuch:** Alte Besuche bleiben beim Besitzer sichtbar, neue sind nur im neuen Bereich möglich.
- **Zwei Reaktionen kurz hintereinander (Doppeltipp, Netzfehler):** Es zählt der letzte gespeicherte Stand je Besucher, Betrieb und Tag; nie zwei Zeilen.
- **Person ohne angezeigten Namen (Klarname versteckt):** Die Liste zeigt den Ersatznamen aus PROJ-8, nicht den Klarnamen.
- **Offline:** Besuch und Reaktion brauchen Netz. Ohne Netz: „Gerade nicht möglich – prüf deine Verbindung.“ Keine Warteschlange.
- **Langsames Laden der Welt:** Wie beim eigenen Betrieb ein Skelett (PROJ-34), kein Drehkreis über die ganze Seite.
- **Tag wechselt um Mitternacht (Berlin) während der Besucher auf der Seite ist:** Die nächste Reaktion zählt für den neuen Tag.
- **Sehr viele Besucher (z. B. 40 in einer Woche):** Karte zeigt die Zahl, die Liste die letzten 50 Einträge mit „Mehr zeigen“.
- **Der Besitzer ist inaktiv/gesperrt:** nicht besuchbar wie jedes gesperrte Konto.
- **Spedition und Tourismus unterschiedliche Welten:** Besuch lädt die Welt passend zum Bereich der besuchten Person; Texte sagen „Betrieb“ bzw. „Resort“.

## Technical Requirements
- Performance: Besuchsseite lädt in unter 1,5 s auf dem Handy (kein Mehrfachladen der Sprites; Cache wie beim eigenen Betrieb, PROJ-145).
- Security: Anmeldung nötig; Bereichsprüfung und „besuchbar“-Prüfung **serverseitig** (nicht nur im Knopf); Besitzer-Karte nur für den Besitzer; RLS für Besuchs- und Reaktions-Tabelle; Rate-Limit über den bestehenden Mechanismus (`rate_limits`, siehe `docs/production/rate-limiting.md`).
- Datenschutz: keine Klarnamen außerhalb des angezeigten Namens; automatische Löschung nach 30 Tagen; Löschung bei Kontolöschung.
- Barrierefreiheit: Reaktionsknöpfe mit Text-Alternative, Zustand auch ohne Farbe erkennbar, mindestens 44 px, `prefers-reduced-motion` respektieren.
- Design: Schülerseite bleibt dunkel und mobile-first; keine neuen Farben, Reaktionen als Pillen (`rounded-full`), wie in DESIGN.md.
- Kein Dev-Server nötig; Prüfung über Tests und statische Vorschau.

## Nicht Teil dieses Features
- „Helfen gegen Fragen“ / Frachtmünzen für beide (PROJ-163, noch nicht angelegt).
- Minispiel „Lkw beladen“.
- Push-Meldung bei Besuch.
- Freie Texte, Kommentare, Chat.
- Eigene Seite „Betriebe entdecken“.
- Belohnungen für Besuch oder Reaktion.
- Reichtums- oder Beliebtheits-Rangliste.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Stand:** 2026-12-18 · **Status:** freigegeben am 2026-12-18

### Kurz gesagt
Der eigene Betrieb bleibt, wie er ist. Neu sind eine **Besuchsseite nur zum Ansehen**, eine
**Besuchs-Tabelle** (ein Eintrag je Besucher, Betrieb und Tag, darin die Reaktion), ein
**Schalter im Profil**, eine **Karte auf „Heute“** mit Besucherliste und ein Knopf je Zeile in
der Rangliste. Die Rangliste bekommt dafür **„Mehr zeigen“** (Entscheidung 2026-12-18, siehe C 1).

### A) Seiten und Bausteine
```
Rangliste (/leaderboard)
+-- je Zeile (nicht bei mir): Knopf „Betrieb ansehen“ (Laden-Icon, Umriss) neben „Duell“
+-- NEU unter den Top 10: „Mehr zeigen“ → lädt die nächsten 20 Plätze des Bereichs
    (gleiche Zeilen, gleiche Knöpfe, gleicher Zeitraum Woche/Monat/Gesamt)

Besuchsseite (/betrieb/besuch/[Person])
+-- Kopf: Zurück-Pfeil zur Rangliste · angezeigter Name · Level · „Betrieb“ bzw. „Resort“
+-- Welt (dieselbe Zeichnung wie beim eigenen Betrieb, mit Tieren/Gästen/Arbeitern)
|   +-- nur ansehen: verschieben/zoomen ja; kein Lager, keine Auswahl, keine Preise, keine Münzen
|   +-- Skelett beim Laden (wie beim eigenen Betrieb)
+-- Reaktionsleiste: 👍 🔥 😮 🚛 als runde Pillen mit Screenreader-Text, eigene Wahl
|   hervorgehoben (Fläche + Rand); Tipp setzt/ersetzt, zweiter Tipp nimmt zurück; Toast „Reaktion geschickt“
+-- Ersatzzustände: „Dieser Betrieb ist gerade nicht zu besuchen.“ + Link zurück
                    „Für heute hast du genug besucht – morgen geht’s weiter.“
                    „Gerade nicht möglich – prüf deine Verbindung.“

„Heute“ (/)
+-- Karte „Besuch in deinem Betrieb/Resort“ (nur wenn es in 7 Tagen Besuche gab)
    +-- „3 Besuche, 2× 🔥, 1× 👍“ · Marke „Neu“ bei neuen Besuchen seit dem letzten Öffnen
    +-- Tipp → Besucherliste

Besucherliste (/betrieb/besucher)
+-- Zurück zu „Heute“
+-- je Eintrag: angezeigter Name · Reaktion (oder „ohne Reaktion“) · heute/gestern/Wochentag
+-- „Mehr zeigen“ ab 50 Einträgen
+-- Öffnen setzt „Neu“ zurück

Profil (/profile)
+-- Schalter „Andere dürfen meinen Betrieb ansehen“ direkt unter „Andere dürfen mich
    herausfordern“, gleiche Optik, ein Erklärsatz (Standard: an)

Verwaltung – Nutzer-Detailseite (nur Super-Admin)
+-- eine Zeile „Besuche gesamt: 12, Reaktionen gesendet: 4“ (letzte 30 Tage, mehr wird nicht aufbewahrt)
```

### B) Daten (in Worten)
- **Neue Tabelle „Betriebsbesuche“.** Ein Eintrag je **Besucher, besuchter Person und Berliner
  Kalendertag**, das ist zugleich die Sperre gegen Doppelzählung. Darin:
  - wer besucht hat, wessen Betrieb, welcher Tag, wann zuerst und zuletzt besucht
  - die Reaktion (leer, 👍, 🔥, 😮 oder 🚛), nur diese vier Werte sind erlaubt
  - kein Freitext-Feld, nirgends
  
  Weil Besuch und Reaktion **ein** Eintrag sind, gibt es nie zwei Reaktionen am Tag; ein
  zweiter Tipp ändert nur das Feld. Beide Personen hängen am Profil, wird ein Konto gelöscht,
  verschwinden alle Einträge **in beide Richtungen** von selbst.
- **Profil** bekommt zwei Angaben:
  - „Andere dürfen meinen Betrieb ansehen“ (Standard an)
  - „Besucherliste zuletzt geöffnet“ (für die Marke „Neu“)
  
  Beide werden nur über den Server geschrieben, wie der Duell-Schalter.
- **Zugriffsrechte:** Der Browser darf die Tabelle weder lesen noch schreiben. Alles läuft über
  den Server, der jede Regel selbst prüft (wie bei Duellen).
- **Aufräumen:** Einträge älter als 30 Tage löscht die **vorhandene nächtliche Aufgabe** mit
  (kein neuer Zeitplan nötig).

### C) Technische Entscheidungen
1. **Rangliste mit „Mehr zeigen“** (Entscheidung 2026-12-18). Bisher sind nur die Top 10
   sichtbar, also wären nur rund 12 Betriebe erreichbar, und die Besuche gingen fast nur an die
   Fleißigsten. Mit „Mehr zeigen“ (je 20 Plätze) ist jede Person des Bereichs über die Rangliste
   erreichbar. Die Spec-Regel „Einstieg nur über die Rangliste“ bleibt. Davon profitiert auch der
   Duell-Knopf.
2. **„Besuchbar“ ist eine Regel an einer Stelle, auf dem Server.** Sie gilt für den Knopf in der
   Rangliste, das Laden der Besuchsseite und jede Reaktion: Besucher und Besitzer sind Azubis,
   gleicher Bereich, Besitzer erlaubt Besuche, Besitzer hat mindestens 5 **platzierte**
   Gegenstände, Besitzer erscheint in der Rangliste (kein Opt-out), nicht ich selbst.
   Der Knopf ist nur ein Hinweis; wer die Adresse direkt aufruft, wird genauso geprüft und sieht
   bei „nein“ immer denselben Satz, ohne zu erfahren, warum.
3. **Gesperrte Konten werden beim Öffnen geprüft, nicht in der Rangliste.** Die Sperre steht in
   der Anmeldung, nicht im Profil; sie für jede Ranglistenzeile nachzusehen kostet je Zeile eine
   Abfrage. Deshalb: beim Öffnen eines Besuchs und bei jeder Reaktion wird nachgesehen (Besitzer
   und Besucher). **Kleine Abweichung von der Spec:** Ein gesperrtes Konto kann in der Rangliste
   noch einen Knopf haben, der Besuch zeigt dann „gerade nicht zu besuchen“. Gesperrte sind selten.
4. **Der Besuch zählt beim Laden der Welt.** Dieselbe Anfrage, die dem Besucher die Welt liefert,
   trägt den Besuch für heute ein (oder setzt nur „zuletzt besucht“). Die Tagesgrenze von 20
   zählt die Einträge des Besuchers für heute; ein erneuter Besuch desselben Betriebs am selben
   Tag zählt nicht neu. Gegen schnelles Dauertippen bei Reaktionen greift zusätzlich die
   vorhandene Bremse (`rate_limits`).
5. **Der Besucher bekommt nur, was er sehen soll.** Die Besuchs-Schnittstelle liefert nur die
   platzierten Gegenstände mit Platz und Aussehen, dazu Name, Level und Bereich. Kein Lager,
   keine Preise, keine Münzen, kein Klarname, keine Kontodaten. Der eigene Betrieb nutzt weiter
   seine bisherige Schnittstelle.
6. **Zeichnung wiederverwenden, Bedienung weglassen.** Die Welt-Zeichnung und die laufenden
   Figuren gibt es schon als eigenständige Bausteine. Die Besuchsseite setzt sie mit Verschieben
   und Zoomen zusammen, aber ohne Lager-Leiste, Auswahl und Platzieren. Damit die Kamera nicht
   doppelt gebaut wird, wird sie aus dem eigenen Betrieb herausgelöst und von beiden benutzt;
   die vorhandenen Tests des eigenen Betriebs sichern ab, dass sich dort nichts ändert.
   Bilder kommen aus demselben Zwischenspeicher wie beim eigenen Betrieb (PROJ-145).
7. **„Heute“ bleibt schnell.** Die Besuchskarte lädt nach dem Seitenaufbau für sich (wie die
   Duell-Karten) und zeigt bis dahin und ohne Besuche nichts. So verzögert sie „Heute“ nicht.
8. **Namen immer nach der Ranglisten-Regel.** Besuchsseite und Besucherliste zeigen den Namen so,
   wie die Rangliste ihn zeigt (Pseudonym oder erlaubter Klarname), nie den Klarnamen dahinter.
   Hat ein Besucher inzwischen Opt-out, bleibt er in der Liste, aber nur mit dem angezeigten Namen.
9. **Lehrkräfte**, auch in der Azubi-Ansicht (PROJ-144): kein Knopf in der Rangliste, die
   Besuchsseite antwortet mit „gerade nicht zu besuchen“, es wird nie ein Besuch eingetragen.
   Lehrkräfte selbst haben keinen besuchbaren Betrieb.
10. **Schalter aus, Besuche bleiben.** Wer ausschaltet, ist sofort nicht mehr besuchbar, sieht
    seine Besucher der letzten 7 Tage aber weiter. Wer die Seite gerade offen hat, bekommt bei
    der nächsten Reaktion oder beim Neuladen den Satz „gerade nicht zu besuchen“.
11. **Kein Echtzeit-Abgleich, keine Push-Meldung.** Neu laden = aktueller Stand.

### D) Schnittstellen
| Zweck | Änderung |
|---|---|
| Rangliste | liefert je Zeile zusätzlich „besuchbar“; nimmt einen Versatz für „Mehr zeigen“ (je 20) |
| Betrieb einer Person ansehen | neu: prüft „besuchbar“, trägt den Besuch ein, liefert nur die Welt + Name, Level, eigene Reaktion von heute |
| Reaktion setzen / ändern / zurücknehmen | neu: nur die vier Werte, nur für einen heute eingetragenen Besuch |
| Meine Besuche (Karte + Liste) | neu: Zahlen der letzten 7 Tage, „Neu“, Liste seitenweise; Öffnen der Liste setzt „Neu“ zurück |
| Profil-Schalter | neu, wie beim Duell-Schalter |
| Nutzer-Detail (Super-Admin) | zwei Zahlen mehr |
| Nächtliche Aufgabe | löscht Besuche älter als 30 Tage |

### E) Neue Pakete
Keine.

### F) Reihenfolge
1. `/backend`: Tabelle, Profil-Angaben, Regel „besuchbar“, Schnittstellen, Rangliste mit Versatz,
   Aufräumen, Tests (Bereich, Opt-out, < 5 Gegenstände, Schalter, Lehrkraft, Tagesgrenze,
   Doppeltipp, Kontolöschung). Migration vor dem Push einspielen.
2. `/frontend`: Knopf + „Mehr zeigen“ in der Rangliste, Besuchsseite mit herausgelöster Kamera,
   Karte auf „Heute“, Besucherliste, Profil-Schalter, Zahl in der Nutzer-Detailseite.
3. `/qa`

**Empfohlenes Modell:** Opus für `/backend` (Rechte- und Datenschutzregeln), Sonnet reicht für `/frontend`.

## Implementation Notes (Backend, 2026-12-18)

**Datenbank** ([Migration](../supabase/migrations/20261218_proj162_betriebsbesuche.sql), Rückweg [`…_down.sql`](../supabase/migrations/20261218_proj162_betriebsbesuche_down.sql), [Probe](../supabase/tests/proj162_betriebsbesuche_probe.sql)), rein ergänzend:
- Tabelle `betrieb_besuche`: Schlüssel (Besucher, Besitzer, Berliner Tag), `reaktion` nur `daumen | feuer | wow | lkw` oder leer, `erster_besuch_at`, `letzter_besuch_at`, `reaktion_at`. Kein Freitext-Feld. Besucher ≠ Besitzer. Beide Personen `ON DELETE CASCADE` an `auth.users` → Kontolöschung entfernt alles in beide Richtungen. RLS an, keine Policy, `REVOKE ALL` für anon/authenticated (wie bei Duellen). Indizes für die Besitzer-Liste und das Aufräumen.
- `profiles.betrieb_besuche_erlaubt` (Standard an) und `profiles.betrieb_besucher_gesehen_at` (Marke „Neu“). Kein Schreibrecht für angemeldete Nutzer.
- Funktion `betrieb_platziert_anzahl(uuid[])`: zählt platzierte Gegenstände je Person, nur für den Service-Schlüssel.

**Regeln** in [`src/lib/betrieb-besuch.ts`](../src/lib/betrieb-besuch.ts) (`istBesuchbar`, Grenzen, Sätze, Zusammenfassung, „heute/gestern/Wochentag“), Datenzugriff in [`src/lib/betrieb-besuch-server.ts`](../src/lib/betrieb-besuch-server.ts). Das Laden der Welt ist nach [`src/lib/betrieb-stand-server.ts`](../src/lib/betrieb-stand-server.ts) gewandert; `GET /api/betrieb` benutzt es unverändert.

**Schnittstellen:**
- `GET /api/betrieb/besuch/[id]`: prüft „besuchbar“ (beide Azubis, gleicher Bereich, Schalter an, kein Opt-out, ≥ 5 platzierte Gegenstände, niemand gesperrt), trägt den Besuch für heute ein (Upsert auf den Schlüssel, Reaktion bleibt erhalten) und liefert `besitzer {id, name, level}`, `welt` (nur Gesetztes und Tiere, ohne Beschreibung, ohne Lager, ohne Land-Fortschritt) und `reaktion` (meine von heute). Nicht besuchbar → 404 „Dieser Betrieb ist gerade nicht zu besuchen.“ ohne Grund. 21. Betrieb am Tag → 429 „Für heute hast du genug besucht – morgen geht’s weiter.“
- `PUT /api/betrieb/besuch/[id]/reaktion { reaktion: 'daumen'|'feuer'|'wow'|'lkw'|null }`: setzt, ersetzt oder nimmt zurück (`null`). Prüft „besuchbar“ jedes Mal neu. Nach Mitternacht entsteht der Eintrag für den neuen Tag (mit Tagesgrenze). Antwort `{ reaktion }`.
- `GET /api/betrieb/besucher`: Karte auf „Heute“ → `{ besuche, reaktionen: [{reaktion, anzahl}], neu }` (letzte 7 Tage). Mit `?liste=1&offset=` → `{ eintraege: [{name, reaktion, tag, tag_wort, neu}], has_more }`, 50 je Seite, neueste zuerst. Nur das eigene Konto, auch bei Schalter aus.
- `POST /api/betrieb/besucher/gesehen`: Liste geöffnet, setzt „Neu“ zurück.
- `PATCH /api/profile/betrieb-besuche { erlaubt }`: Schalter. Den Anfangswert liest das Profil selbst aus `profiles.betrieb_besuche_erlaubt` (wie beim Duell-Schalter).
- `GET /api/leaderboard`: je Zeile `can_visit`; neu `has_more`. Mit `?offset=N` (N ≥ 10) die nächsten 20 Plätze (`entries`, `has_more`), ohne `current_user` und `ahead`. Ungültiger Versatz → 400.
- Nächtliche Aufgabe `GET /api/cron/duell-abrechnen` löscht zusätzlich Besuche älter als 30 Tage (`besuche_aufgeraeumt` in der Antwort).
- Nutzer-Detail (Super-Admin), Abschnitt „Übersicht“: `betriebBesuche { besucheBekommen, besucheGemacht, reaktionenGesendet }` (letzte 30 Tage).

**Entscheidungen / Abweichungen:**
- Reaktionen werden als Wörter gespeichert (`feuer`), nicht als Emoji; Zeichen und Screenreader-Text stehen in `REAKTION_ANZEIGE`.
- Gesperrte Konten prüft nur die Besuchsseite bzw. die Reaktion (Tech Design C 3), die Rangliste nicht.
- Namen: Besitzer wie in der Rangliste (`shownName`), Besucher in der Liste wie im Duell (`duelName`: wer inzwischen Opt-out hat, erscheint als Pseudonym).
- „Mehr zeigen“ bei Woche/Monat enthält, wie die Rangliste selbst, nur Personen mit XP im Zeitraum. Jede Person ist über „Gesamt“ erreichbar.
- Die Super-Admin-Zahlen gibt es dreifach (bekommen, gemacht, Reaktionen gesendet). Welche davon die Oberfläche zeigt, entscheidet `/frontend`; laut Spec „Besuche gesamt“ (bekommen) und „Reaktionen gesendet“.
- Gegen Dauertippen greift die vorhandene Schreib-Bremse (120 Schreibanfragen je Minute); eine eigene war nicht nötig, weil jede Reaktion denselben Eintrag überschreibt.

**Tests:** [`src/lib/betrieb-besuch.test.ts`](../src/lib/betrieb-besuch.test.ts) (Regel, Eingaben, Welt für Besucher, Zusammenfassung, Tage) und [`src/app/api/betrieb/besuch/besuch.test.ts`](../src/app/api/betrieb/besuch/besuch.test.ts) (28 Fälle: Anmeldung, alle Gründe für „nicht besuchbar“, Lehrkraft, Tagesgrenze, ein Besuch je Tag, Reaktion setzen/ersetzen/zurücknehmen, Doppeltipp, Freitext abgelehnt, Schalter aus, Mitternacht, Karte/Liste/„Neu“, 7-Tage-Fenster, Seiten, Aufräumen, Detailzahlen). Ranglisten-Test um `can_visit` und „Mehr zeigen“ erweitert. Ganze Suite **460 Dateien, 6559 Tests grün**, `tsc` und ESLint sauber.

**Noch offen vor dem Livegang:** Migration im Supabase-SQL-Editor einspielen und mit der Probe prüfen. Die Rangliste liest die neue Spalte; ohne Migration liefert sie einen Fehler. Deshalb liegt der Code auf dem Zweig `claude/proj-162-betriebe-besuchen` und geht erst mit der Oberfläche live.

## Implementation Notes (Frontend, 2026-12-18)

**Neu:**
- `/betrieb/besuch/[id]` → [`besuch-client.tsx`](../src/components/betrieb-besuch/besuch-client.tsx): Zurück-Pfeil zur Rangliste, angezeigter Name, Level, „Betrieb/Resort ansehen“, Skelett beim Laden, Welt, Reaktionsleiste. „Nicht besuchbar“ und „Für heute genug“ zeigen den Satz der Spec (nie Welt-Daten); bei Netzfehler „Gerade nicht möglich – prüf deine Verbindung.“ mit „Erneut versuchen“.
- [`betrieb-ansicht.tsx`](../src/components/betrieb-besuch/betrieb-ansicht.tsx): Welt nur zum Ansehen (Verschieben, Zoomen, laufende Figuren; kein Lager, keine Auswahl, kein Platzieren, kein Tier-Antippen).
- [`reaktions-leiste.tsx`](../src/components/betrieb-besuch/reaktions-leiste.tsx): vier Pillen 👍 🔥 😮 🚛, `aria-label` („Daumen hoch“ …), `aria-pressed` + Fläche/Rand für die eigene Wahl, 44 px, kein Textfeld. Tipp setzt/ersetzt, gleicher Tipp nimmt zurück (optimistisch mit Rückfall); Toast „Reaktion geschickt“.
- `/betrieb/besucher` → [`besucher-liste.tsx`](../src/components/betrieb-besuch/besucher-liste.tsx): Name, Reaktion oder „ohne Reaktion“, heute/gestern/Wochentag, „Neu“, „Mehr zeigen“; Öffnen ruft `POST …/gesehen`.
- [`heute-besuche.tsx`](../src/components/betrieb-besuch/heute-besuche.tsx): Karte „Besuch in deinem Betrieb/Resort“ auf „Heute“ (nur Azubis, lädt nach, nichts ohne Besuche/bei Fehler, Marke „Neu“).
- [`besuche-erlauben-toggle.tsx`](../src/components/betrieb-besuch/besuche-erlauben-toggle.tsx): Schalter im Profil direkt unter dem Duell-Schalter, gleiche Optik; Anfangswert aus `profiles.betrieb_besuche_erlaubt` (eigene Abfrage, ein Fehler leert das Profil nie).
- [`betrieb-besuch-api.ts`](../src/lib/betrieb-besuch-api.ts): Browser-Aufrufe ohne stille Wiederholung.

**Geändert:** Rangliste (Knopf „Betrieb von … ansehen“ mit Laden-Icon neben „Duell“, „Mehr zeigen“ je 20 Plätze), „Heute“, Profil, Nutzer-Detailseite (Spielstand: „Betriebsbesuche“ = Besuche gesamt der letzten 30 Tage, Hinweis „Reaktionen gesendet: n“).

**Abweichung vom Tech Design (C 6):** Die Kamera wurde **nicht** aus dem eigenen Betrieb herausgelöst. `betrieb-client.tsx` bleibt unverändert (kein Risiko für Platzieren/Lager); die Besuchsansicht nutzt dieselben Rechenbausteine (`betrieb-kamera`, `betrieb-figuren`, `betrieb-wandern`, `BetriebWelt`) und hat nur die Gesten/Figuren-Schleife nachgebaut. Das Herauslösen in einen gemeinsamen Hook ist als Aufräumen später möglich.

**Tests:** neu `reaktions-leiste`, `besuch-client` (Welt, „nicht besuchbar“, setzen/ersetzen/zurücknehmen, Netzfehler), `heute-besuche`, `besuche-erlauben-toggle`; Ranglisten-Eintrag um den Besuchsknopf erweitert. Gesamt **464 Dateien, 6571 Tests grün**, `tsc` und ESLint sauber. Nicht im Browser geprüft (kein Dev-Server, siehe Projektregel).

**Offen vor dem Livegang:** Migration einspielen ([Migration](../supabase/migrations/20261218_proj162_betriebsbesuche.sql), [Probe](../supabase/tests/proj162_betriebsbesuche_probe.sql)); Sicht- und Handyprüfung (Zeilenbreite mit zwei Knöpfen bei 360 px) in `/qa`.

## QA Test Results

**Datum:** 2026-12-18 · **Prüfweg:** Code-Durchsicht aller 44 geänderten Dateien, Testsuite, `tsc`, ESLint. **Kein Browser- und kein E2E-Lauf** (Projektregel: kein Dev-Server, kein Playwright auf diesem Rechner). Die Migration ist **noch nicht** eingespielt; die Probe muss nach dem Einspielen laufen.

**Automatische Tests:** ganze Suite **464 Dateien, 6571 Tests grün** (keine Regression); Feature-Tests (Regel, API, Rangliste, Komponenten, Nutzer-Detail) 120/120. `tsc --noEmit` und ESLint sauber. Neue Unit-Tests waren nicht nötig: `istBesuchbar`, `fasseZusammen`, `tagWort`, `weltFuerBesucher` und alle API-Fälle sind schon abgedeckt.

### Abnahmekriterien (per Code und Test geprüft)
| Bereich | Ergebnis |
|---|---|
| Einstieg & Ansicht (7) | ✅ Knopf mit `aria-label` „Betrieb von … ansehen“, 44 px, Umriss, neben Duell, nicht in der eigenen Zeile; Welt nur zum Ansehen (kein Lager, keine Preise, keine Münzen, keine Beschreibung); angezeigter Name, Level, „Betrieb/Resort“; Zurück zur Rangliste; Tiere laufen wie beim Besitzer. ⚠️ Zeilenbreite bei 360 px mit zwei Knöpfen **nur am Handy prüfbar** (offen) |
| Besuchbar oder nicht (5) | ✅ Regel an einer Stelle (`istBesuchbar`), serverseitig bei Seite und Reaktion; ein Satz ohne Grund (404); bereichsfremd = gleicher Satz. Abweichung „Gesperrte in der Rangliste mit Knopf“ ist im Tech Design (C 3) begründet |
| Reaktionen (7) | ✅ vier Pillen mit Screenreader-Text, setzen/ersetzen/zurücknehmen, ein Eintrag je Besucher/Betrieb/Berliner Tag (Primärschlüssel), Fläche + Rand + `aria-pressed`, Besuch ohne Reaktion zählt, kein Freitext (DB-Check + Zod-Enum), Toast „Reaktion geschickt“ ohne Belohnung |
| Besitzer sieht Besuche (6) | ✅ Karte nur bei Besuchen, Text „3 Besuche, 2× 🔥 …“, Liste mit heute/gestern/Wochentag, „Neu“ und Zurücksetzen, 30-Tage-Löschung in der nächtlichen Aufgabe, ein Besuch je Tag |
| Datenschutz-Schalter (4) | ✅ Schalter unter dem Duell-Schalter, Standard an, sofort wirksam (jede Anfrage prüft neu), eigene Besucherliste bleibt lesbar, offene Seite bekommt bei der nächsten Reaktion den Satz |
| Schutz & Missbrauch (5) | ✅ 20 Betriebe/Tag (429 mit Spec-Satz), Gesperrte können weder besuchen noch besucht werden, `ON DELETE CASCADE` in beide Richtungen, keine Besuchs-Rangliste, kein Melden |
| Lehrkräfte (2) | ✅ kein Knopf, Seite antwortet „nicht zu besuchen“, kein Eintrag; Nutzer-Detail zeigt „Betriebsbesuche“ + „Reaktionen gesendet“ |

**Ergebnis:** 36 von 36 Kriterien im Code erfüllt, 1 davon (Zeilenbreite am Handy) zusätzlich von Hand zu prüfen.

### Sicherheit (Red Team)
- ✅ Anmeldung in allen fünf neuen Schnittstellen; Besitzer-ID als UUID geprüft, ungültig = 404.
- ✅ Tabelle `betrieb_besuche`: RLS an, keine Policy, `REVOKE ALL` für anon/authenticated; Zählfunktion nur für `service_role`.
- ✅ Neue Profil-Spalten sind für angemeldete Nutzer **nicht** beschreibbar (Spaltenrechte seit `20260924_lock_profile_columns.sql`, neue Spalten bekommen kein `GRANT UPDATE`).
- ✅ Kein Datenleck: Besuch liefert nur gesetzte Gegenstände/Tiere ohne Beschreibung, Name nach Ranglisten-Regel, Level. Keine Münzen, kein Lager, kein Klarname. Besucherliste nur fürs eigene Konto.
- ✅ Fremde Bereiche: ID-Raten liefert immer denselben 404-Satz, kein Rückschluss auf den Grund.
- ✅ Reaktionen: nur vier Werte (Zod + DB-Check), Dauertippen über die vorhandene Schreib-Bremse.
- ℹ️ Siehe BUG-3 (Tagesgrenze ist nicht atomar).

### Gefundene Fehler
**BUG-1 (Low) – „Mehr zeigen“ zeigt die eigene Zeile doppelt.** Steht man z. B. auf Platz 15, erscheint die eigene Zeile nach „Mehr zeigen“ in der Liste **und** unten unter „Deine Position“ (dort auch die Person davor ein zweites Mal).
Schritte: Rangliste → Person außerhalb der Top 10 → „Mehr zeigen“. Erwartet: eigene Zeile nur einmal (z. B. „Deine Position“ ausblenden, sobald sie in den nachgeladenen Plätzen steht).

**BUG-2 (Low) – Zeitraum wechseln während „Mehr zeigen“ lädt.** `showMore` hängt die Antwort an, auch wenn inzwischen auf Woche/Monat/Gesamt gewechselt wurde. Dann stehen Plätze des alten Zeitraums in der neuen Liste. Selten (Antwort kommt schnell), aber möglich. Lösung: Antwort verwerfen, wenn sich `period` geändert hat.

**BUG-3 (Low) – Tagesgrenze 20 nicht atomar.** `trageBesuchEin` zählt erst und schreibt dann. Gleichzeitige Aufrufe (Skript, viele Tabs) können ein paar Besuche über 20 eintragen. Folge gering, weil es keine Belohnung gibt. Annehmbar, sonst über eine Datenbank-Funktion lösen.

**BUG-4 (Low) – Wörter für Tourismus.** Profil-Schalter („Andere dürfen meinen **Betrieb** ansehen“), Erklärsatz und `aria-label` des Ranglisten-Knopfs („**Betrieb** von … ansehen“) sagen auch im Tourismus „Betrieb“ statt „Resort“. Die Spec nennt den Schalter wörtlich so; Karte und Besuchsseite nutzen schon `hofShortName`. Vorschlag: auch hier `hofShortName`.

**Hinweis (kein Fehler):** Die Besucherliste blättert nach `letzter_besuch_at` mit Versatz. Kommt zwischen zwei Seiten ein Besuch dazu, kann ein Eintrag doppelt erscheinen. Bei 50 je Seite praktisch bedeutungslos.

### Offen (von Hand, nach dem Einspielen der Migration)
1. Migration + [Probe](../supabase/tests/proj162_betriebsbesuche_probe.sql) im SQL-Editor.
2. Am Handy (360–375 px): Ranglistenzeile mit Duell- und Besuchsknopf, Besuchsseite (Skelett, Welt, Reaktionen), Karte auf „Heute“, Besucherliste.
3. Tourismus-Konto: Resort wird richtig gezeichnet.

### Behebungen (2026-12-18, nach der QA)
Alle vier Fehler behoben:
- **BUG-1 ✅** `leaderboard-client.tsx`: Stehe ich (oder die Person vor mir) in den nachgeladenen Plätzen, zeigt „Deine Position“ die Zeile nicht noch einmal.
- **BUG-2 ✅** Jede Liste bekommt eine Nummer; Antworten für einen alten Zeitraum werden verworfen (gilt auch für den normalen Wechsel Woche/Monat/Gesamt).
- **BUG-3 ✅** Neue Datenbank-Funktion `betrieb_besuch_eintragen` in **derselben** (noch nicht eingespielten) Migration: zählen und schreiben unter einer Sperre je Besucher und Tag (`pg_advisory_xact_lock`), nur für `service_role`. `trageBesuchEin` ruft nur noch sie auf. Rückweg und Probe ergänzt (`eintragen_funktion`, `angemeldet_traegt_ein`).
- **BUG-4 ✅** Ranglistenknopf („Resort von … ansehen“) und Profil-Schalter („Andere dürfen mein Resort ansehen“) nutzen den Namen des Bereichs, richtig gebeugt über `hofAkkusativ`.

Tests: neu `leaderboard-client.test.tsx` (doppelte Zeile, Zeitraumwechsel), `hofAkkusativ`, „Resort“ an Knopf und Schalter; der Test-Nachbau der Datenbank-Funktion steckt in `besuch.test.ts`. Ganze Suite **465 Dateien, 6576 Tests grün**, `tsc` und ESLint sauber.

### Entscheidung
**Produktionsreif: JA** (keine Critical/High-Fehler; die 4 Low-Fehler sind behoben). Bedingung: Migration vor dem Push einspielen, weil die Rangliste sonst ausfällt.

## Deployment
- **Production-URL:** https://spedilern.vercel.app
- **Deployed:** 2026-12-18 (Push auf `main`, Vercel-Build Ready, Deployment `spedilern-2dx9fgnex`)
- **Migration:** `20261218_proj162_betriebsbesuche.sql` war vor dem Push in der Produktions-DB (Tabelle, 2 Profilspalten, 2 Funktionen geprüft).
- **Prüfung nach dem Livegang:** `/api/betrieb/besuch` und `/api/profile/betrieb-besuche` antworten ohne Login mit 401. Browser-Prüfung mit Konto steht noch aus.
