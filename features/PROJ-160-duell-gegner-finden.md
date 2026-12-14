# PROJ-160: Duell – Gegner finden (Zufallsgegner, offene Herausforderung, aus der Rangliste)

## Status: Architected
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

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
