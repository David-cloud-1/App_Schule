# PROJ-159: Duell – Grundablauf (asynchron, Einladungslink, Revanche, Zuletzt gespielt)

## Status: Deployed
**Created:** 2026-12-14
**Last Updated:** 2026-12-14

## Dependencies
- Requires: PROJ-1 (User Authentication) – nur angemeldete Azubis spielen
- Requires: PROJ-2 / PROJ-12 (Fächer, Fragen, Themen) – Fragen kommen aus einem Fach
- Requires: PROJ-4 (XP & Level System) – XP für Antworten und Sieg
- Requires: PROJ-19 (Frachtmünzen) – Münzen für Antworten, Sieg und Trostpreis
- Requires: PROJ-23 (Bereichs-Zuordnung) – Duelle nur im eigenen Bereich
- Requires: PROJ-129 (Rundenzettel) – eine Duell-Runde nutzt dieselbe Antwort-Logik wie eine normale Runde
- Nutzt: PROJ-18 (Web-Push) – Hinweis „Du wurdest herausgefordert“
- Nutzt: PROJ-41 / PROJ-42 (Bottom-Navigation, „Heute“-Screen) – Karte und Zahl für offene Duelle
- Nutzt: PROJ-157 (Ton, Vibration, Konfetti) – Sieg-Feedback
- Wird erweitert durch: PROJ-160 (Gegner finden), PROJ-161 (Einsatz)

## Hintergrund
Die App hat bisher nur Wettbewerb über die Rangliste. Ein direktes Duell gibt einen
Grund, **wegen einer bestimmten Person** zurückzukommen („Lena hat dich
herausgefordert“). Das PRD schließt Echtzeit-Funktionen zwischen Azubis aus;
deshalb läuft das Duell **asynchron**: Wer herausfordert, spielt zuerst, der Gegner
spielt dieselben Fragen später.

Klassen gibt es noch nicht. Die ersten Wege zum Gegner sind deshalb der
**Einladungslink**, die **Revanche** und die Liste **„Zuletzt gespielt“**. Weitere
Wege (Zufallsgegner, offene Herausforderung, Rangliste) folgen in PROJ-160.

## Entscheidungen (mit dem Nutzer am 2026-12-14 festgelegt)
- **Asynchron.** Herausforderer spielt zuerst, Gegner hat **24 Stunden** Zeit.
- **5 Fragen aus einem Fach**, das der Herausforderer wählt. Beide bekommen **dieselben** Fragen in derselben Reihenfolge.
- **Punkte = richtig + Tempo.**
- **Frist abgelaufen:** Herausforderer gewinnt **kampflos**, mit **halber** Sieg-Belohnung.
- **Nur im eigenen Bereich** (Spedition gegen Spedition, Tourismus gegen Tourismus), wie die Rangliste.
- **Belohnung:** XP + Frachtmünzen für den Sieger, kleiner Trostpreis für den Verlierer.
- **Grenze gegen Farmen:** höchstens **5 belohnte Duelle pro Tag** und höchstens **2 belohnte pro Tag gegen denselben Gegner**. Danach geht Spielen weiter, aber ohne Belohnung.
- **Hinweis an den Gegner:** Karte auf „Heute“, Web-Push (wenn erlaubt) und Zahl an der Navigation.
- **Kein Erinnerungs-Push vor Fristende** (2026-12-14, bei der Architektur): braucht einen stündlichen Zeitplan, den der Vercel-Gratistarif nicht erlaubt.

## Begriffe
- **Duell:** ein Spiel zwischen zwei Azubis mit 5 gleichen Fragen.
- **Herausforderer:** wer das Duell startet und zuerst spielt.
- **Gegner:** wer herausgefordert wird und als Zweiter spielt.
- **Offen:** der Herausforderer hat gespielt, der Gegner noch nicht.
- **Beendet:** beide haben gespielt oder die Frist ist abgelaufen.

## User Stories
- Als **Azubi** möchte ich jemanden per Link zum Duell herausfordern, damit ich gegen Leute spielen kann, die ich kenne.
- Als **Azubi** möchte ich das Fach für das Duell wählen, damit ich mich in meinem Lieblingsfach messen kann.
- Als **herausgeforderter Azubi** möchte ich auf „Heute“, per Push und an der Navigation sehen, dass ein Duell auf mich wartet und wie viel Zeit bleibt, damit ich es nicht verpasse.
- Als **herausgeforderter Azubi** möchte ich dieselben Fragen spielen und danach Frage für Frage sehen, wie ich im Vergleich war, damit das Ergebnis fair und spannend ist.
- Als **Herausforderer** möchte ich erfahren, wenn mein Gegner gespielt hat, und das Ergebnis sehen.
- Als **Azubi** möchte ich nach einem Duell mit einem Tipp eine **Revanche** starten, damit aus einem Spiel eine Rivalität wird.
- Als **Azubi** möchte ich eine Liste **„Zuletzt gespielt“** sehen und daraus direkt herausfordern, damit ich Gegner wiederfinde, ohne neue Links zu verschicken.
- Als **Azubi** möchte ich meine Bilanz (Siege, Niederlagen, Unentschieden) sehen.

## Acceptance Criteria

### Einstieg
- [ ] Es gibt eine Duell-Seite (`/duell`), erreichbar über eine Karte auf „Heute“ und aus dem Profil („Ich“).
- [ ] Die Seite zeigt: **Neues Duell**, **Wartet auf dich** (offene Duelle, in denen ich Gegner bin), **Wartet auf Gegner** (offene, die ich gestartet habe), **Zuletzt gespielt** und meine **Bilanz**.
- [ ] Lehrkräfte in der Schüleransicht (PROJ-144) sehen die Seite, können aber nicht herausfordern und werden nicht als Gegner angeboten.

### Duell starten (per Link)
- [ ] „Neues Duell“ fragt nur nach dem **Fach** (Fächer des eigenen Bereichs). Danach startet sofort die Runde des Herausforderers.
- [ ] Die App wählt **5 Fragen** aus dem Fach, nur freigegebene Fragen, Typen wie in der normalen Runde. Fragen, die der Herausforderer in den letzten 7 Tagen gesehen hat, werden nach Möglichkeit gemieden.
- [ ] Nach der Runde sieht der Herausforderer seine Punkte und den Knopf **„Link teilen“** (Teilen-Menü des Handys, sonst Kopieren).
- [ ] Der Link öffnet das Duell für die **erste** Person, die ihn annimmt. Danach ist er verbraucht; weitere Personen sehen „Dieses Duell hat schon einen Gegner“ und den Knopf „Selbst herausfordern“.
- [ ] Wer den Link ohne Konto öffnet, wird zur Anmeldung geleitet und landet danach wieder beim Duell.
- [ ] Wer den Link aus dem **anderen Bereich** öffnet, sieht: „Dieses Duell ist für Azubis aus Spedition / Tourismus. Fordere jemanden aus deinem Bereich heraus.“ Es wird nicht angenommen.
- [ ] Man kann sich nicht selbst herausfordern (eigener Link zeigt „Das ist dein eigenes Duell“).
- [ ] Ein Link, der 24 Stunden niemand angenommen hat, verfällt. Der Herausforderer bekommt dann die **normalen Runden-XP und -Münzen** für seine Antworten, aber keinen Sieg.

### Spielen
- [ ] Jede Frage hat **20 Sekunden**. Eine Uhr zeigt die Restzeit. Ohne Antwort zählt die Frage als falsch.
- [ ] Punkte je Frage: richtig = **100**, plus **Tempo-Bonus** bis **50** (linear: sofort = 50, nach 20 s = 0). Falsch = 0.
- [ ] Die Zeit misst der Server (Start beim Ausliefern der Frage, Ende beim Eingang der Antwort). Ein Neuladen setzt die Uhr nicht zurück.
- [ ] Joker und Wette aus PROJ-129 gibt es im Duell **nicht**.
- [ ] Bricht jemand die Runde ab (App schließen), läuft die Uhr weiter. Beim Wiederkommen geht es mit der nächsten offenen Frage weiter; abgelaufene Fragen zählen als falsch.
- [ ] Der Gegner sieht vor dem Start, gegen wen er spielt und welches Fach, aber **nicht** die Punkte des Herausforderers.

### Ergebnis
- [ ] Nach der Runde des Gegners sehen **beide** dasselbe Ergebnis: Gesamtpunkte, Sieger, und je Frage „richtig/falsch + Zeit“ beider Spieler nebeneinander.
- [ ] Gleiche Punkte = **Unentschieden**.
- [ ] Sieg zeigt Konfetti und Ton (PROJ-157), sofern im Profil nicht abgeschaltet.
- [ ] Der Herausforderer bekommt einen Hinweis (Karte auf „Heute“, Push wenn erlaubt): „Lena hat gespielt – sieh dir das Ergebnis an“.
- [ ] Unter dem Ergebnis ist **„Revanche“** die Hauptaktion. Sie startet ein neues Duell gegen dieselbe Person im selben Fach (Fach änderbar) – ohne Link, direkt als Herausforderung.
- [ ] Die richtigen Antworten mit Erklärung sind nach dem Ergebnis einsehbar, wie nach einer normalen Runde.

### Belohnung
- [ ] Jede richtige Antwort bringt dieselben **XP und Münzen wie in einer normalen Runde** (10 XP, 1 Münze).
- [ ] Zusätzlich (Vorschlag, in `/architecture` an PROJ-19 kalibrieren):

  | Ausgang | XP | Münzen |
  |---|---|---|
  | Sieg | +20 | +15 |
  | Unentschieden | +10 | +8 |
  | Niederlage (Trostpreis) | +5 | +3 |
  | Kampfloser Sieg (Frist abgelaufen) | +10 | +8 |

- [ ] Belohnt werden höchstens **5 Duelle je Azubi und Tag** (Europe/Berlin) und höchstens **2 gegen denselben Gegner**. Gezählt wird beim Ergebnis. Danach zeigt das Ergebnis „Heute keine Belohnung mehr für Duelle – spielen geht weiter“.
- [ ] Ein Duell zählt für die **Tagesserie** (PROJ-5) wie eine normale Runde.
- [ ] Duell-XP zählen in Rangliste und Level wie normale XP.

### Hinweise auf offene Duelle
- [ ] „Heute“ zeigt eine Karte je offenem Duell, in dem ich Gegner bin: Name, Fach, Restzeit, Knopf „Jetzt spielen“. Mehr als 2 werden zu „3 Duelle warten auf dich“ zusammengefasst.
- [ ] Der Eintrag „Heute“ der Bottom-Navigation zeigt die **Anzahl** offener Duelle, in denen ich Gegner bin (Zahl mit Vorlesetext „3 offene Duelle“). Ohne offene Duelle keine Zahl.
- [ ] Wer Push erlaubt hat, bekommt beim Herausfordern **einen** Push („Lena fordert dich in STG heraus – 24 h Zeit“). Es gibt **keinen** Erinnerungs-Push vor Fristende (Entscheidung 2026-12-14: der Gratistarif erlaubt keinen stündlichen Zeitplan). Zwischen 21 und 7 Uhr wird kein Push geschickt; die Karte auf „Heute“ reicht dann.

### Namen und Datenschutz
- [ ] Überall im Duell wird der Name so gezeigt wie in der Rangliste (Pseudonym oder Klarname nach eigener Einstellung). Der Klarname erreicht den Browser nur, wenn die Person das erlaubt hat.
- [ ] Azubis mit Ranglisten-Opt-out können Duelle spielen; ihr Name erscheint im Duell trotzdem (als Pseudonym), sonst wäre ein Duell sinnlos. Darauf weist ein Satz in den Profil-Einstellungen hin.

### Zuletzt gespielt und Bilanz
- [ ] „Zuletzt gespielt“ zeigt bis zu **10** Personen, gegen die ich in den letzten 30 Tagen ein Duell beendet habe, neueste zuerst, mit Bilanz gegen diese Person („3 : 1“) und Knopf **„Herausfordern“**.
- [ ] „Herausfordern“ aus der Liste startet ein Duell direkt gegen diese Person (Fach wählen, spielen, Person bekommt den Hinweis).
- [ ] Je Paar gibt es höchstens **ein offenes Duell pro Richtung**. Steht schon eins offen, zeigt der Knopf „Wartet auf Lena“ und ist gesperrt.
- [ ] Die Bilanz im Profil zeigt Siege, Niederlagen und Unentschieden über alle Duelle.

## Edge Cases
- **Gegner wird gelöscht (PROJ-60) oder deaktiviert**, während das Duell offen ist: Duell endet als kampfloser Sieg ohne Belohnung; in „Zuletzt gespielt“ erscheint die Person nicht mehr.
- **Herausforderer bricht die eigene Runde ab:** Das Duell ist erst „offen“, wenn er alle 5 Fragen gespielt hat (oder die Zeit abgelaufen ist). Ein Link entsteht erst danach.
- **Frage wird während eines offenen Duells gesperrt oder gelöscht** (z. B. nach Meldung, PROJ-73): Der Gegner spielt sie trotzdem in der gespeicherten Fassung, damit beide dieselben Fragen haben. Die Fragen werden beim Start eingefroren.
- **Zu wenige Fragen im Fach** (< 5 freigegebene): Das Fach ist in der Auswahl gesperrt mit „Zu wenige Fragen für ein Duell“.
- **Beide spielen gleichzeitig** (Revanche in beide Richtungen): Es sind zwei getrennte Duelle; das ist erlaubt, je Richtung aber nur eins.
- **Gleicher Link wird auf zwei Geräten gleichzeitig angenommen:** Nur die erste Annahme gilt, die zweite sieht „hat schon einen Gegner“.
- **Uhr am Gerät falsch gestellt:** Egal, der Server misst.
- **Schlechtes Netz:** Eine Antwort, die nach Ablauf der 20 s ankommt, zählt als falsch; die Oberfläche sagt „Zeit abgelaufen“ statt eines technischen Fehlers.
- **Tageswechsel zwischen Start und Ergebnis:** Die Belohnungsgrenze zählt am Tag des Ergebnisses.
- **Frist läuft ab, während der Gegner gerade spielt:** Hat er vor Fristende begonnen, darf er die Runde beenden (höchstens 5 × 20 s).

## Technical Requirements
- Sicherheit: Alle Duell-Aktionen nur angemeldet; Bereich, Teilnahme und Zeiten prüft der Server. Ein Gegner kann vor seiner eigenen Runde weder Antworten noch Punkte des Herausforderers abrufen.
- Datenschutz: Keine Klarnamen ohne Erlaubnis im Browser; Links enthalten keine Namen, nur eine zufällige Kennung.
- Kosten: Läuft im Supabase-Gratistarif und Vercel Hobby. Keine Echtzeit-Verbindung; Fristende wird beim nächsten Aufruf und in einem nächtlichen Lauf abgerechnet.
- Mobile-First, Dark Mode, Touch-Ziele ≥ 44 px (siehe `docs/DESIGN.md`).

## Nicht Teil dieses Features
- Zufallsgegner, offene Herausforderung, Herausfordern aus der Rangliste → **PROJ-160**
- Münz-Einsatz → **PROJ-161**
- Live-Duell mit gleichzeitigem Spielen (PRD Non-Goal)
- Klassen / Gruppen-Duelle

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)

**Stand:** 2026-12-14 · **Status:** freigegeben am 2026-12-14

### Kurz gesagt
Das Duell baut auf dem **Rundenzettel** aus PROJ-129 auf: Der Server hält Fragen und
Lösungen, der Browser bekommt nie eine Lösung. Neu ist eine Tabelle **„Duelle“**, die
beide Spieler, die eingefrorenen 5 Fragen, die Frist und die Ergebnisse festhält.
Es gibt keine Echtzeit-Verbindung: Alles passiert, wenn jemand die App öffnet, plus
ein Lauf pro Nacht.

### A) Seiten und Bausteine (Schülerseite, Dark Mode, Mobile-First)

```
/duell  (Duell-Übersicht)
+-- Kopf: Bilanz („12 Siege · 5 Niederlagen · 1 Unentschieden“)
+-- Knopf „Neues Duell“ (grün, Hauptaktion)
+-- Abschnitt „Wartet auf dich“      → Duell-Karten mit Restzeit + „Jetzt spielen“
+-- Abschnitt „Wartet auf Gegner“    → Duell-Karten mit „Link teilen“
+-- Abschnitt „Zuletzt gespielt“     → bis 10 Personen, Bilanz „3 : 1“, „Herausfordern“
+-- Leerzustand: ein Satz + „Neues Duell“

/duell/neu  (Fach wählen)
+-- Fach-Kacheln des eigenen Bereichs (gesperrt mit Grund bei < 5 Fragen)
+-- [optional: Gegner aus „Zuletzt gespielt“ / Revanche schon vorgewählt]

/duell/[id]  (eine Seite, drei Zustände)
+-- Vor dem Spielen: Gegner, Fach, Restzeit, „Los geht's“
+-- Spielen: Duell-Runde (eine Frage nach der anderen, 20-s-Uhr, Punkte-Zähler)
+-- Danach:
    +-- Herausforderer, noch kein Gegner → „Link teilen“
    +-- Warten auf Gegner → eigene Punkte, Restzeit
    +-- Ergebnis → Sieger, Konfetti, Frage-für-Frage-Vergleich,
                   Belohnung, „Revanche“ (Hauptaktion), „Lösungen ansehen“

/duell/einladung/[code]  (Link öffnen)
+-- Annehmen-Seite oder freundliche Meldung (verbraucht, anderer Bereich, eigenes Duell)

Bestehende Seiten, ergänzt:
+-- „Heute“: Duell-Karte(n) „Wartet auf dich“ + Einstieg „Duell“
+-- Bottom-Navigation: Zahl am Eintrag „Heute“
+-- „Ich“ (Profil): Bilanz + Link zur Duell-Übersicht
```

Die Duell-Runde ist eine **eigene, schlanke Spielansicht**, kein Umbau des normalen
Quiz: Joker, Wette und Varianten fehlen dort ohnehin, dafür kommen Uhr und
Punkte dazu. Antwort-Knöpfe, Richtig/Falsch-Flash, Ton und Konfetti werden aus dem
Quiz bzw. PROJ-157 übernommen.

### B) Daten (in Worten)

**Neue Tabelle „Duelle“** – je Duell eine Zeile:
- Kennung, Bereich, Fach
- Herausforderer, Gegner (leer, solange niemand per Link angenommen hat)
- Einladungscode (zufällig, nicht erratbar, ohne Namen)
- Die **5 eingefrorenen Fragen** samt Antworten und Lösungen (Kopie zum Startzeitpunkt)
- Status: *wird gespielt* → *offen* → *beendet* / *verfallen* / *aufgelöst*
- Frist (24 h ab „offen“)
- Ergebnis je Spieler und Frage: richtig/falsch, Zeit, Punkte; Summe je Spieler
- Sieger (oder Unentschieden), Art des Endes (gespielt, kampflos, verfallen)
- Je Spieler: Belohnung bekommen ja/nein, an welchem Tag, wie viel
- Zeitpunkte: angelegt, offen, angenommen, beendet

**Wer sieht was:** Wie beim Rundenzettel liest und schreibt **nur der Server** diese
Tabelle (Datenbank-Schutz an, keine Leserechte für Browser). Die Schnittstellen
geben jedem Spieler nur das Erlaubte heraus: die eigene aktuelle Frage ohne Lösung;
die Punkte des anderen erst, wenn man selbst fertig ist.

**Spielen** läuft über einen normalen Rundenzettel der Art „Duell“ je Spieler
(Kopie der eingefrorenen Fragen). Das tägliche Aufräumen alter Zettel lässt
Duell-Zettel so lange stehen, bis das Duell beendet ist.

**Gespielte Antworten** werden wie bei jeder Runde gespeichert (Lernsitzung +
Antworten). Damit zählen sie für Fortschritt, Lücken, Statistik „Was fällt allen
schwer?“ und Tagesserie, ohne dass dort etwas geändert werden muss.

**Bilanz und „Zuletzt gespielt“** werden aus der Duell-Tabelle berechnet, nicht
extra gespeichert.

### C) Technische Entscheidungen (mit Begründung)

**1. Fragen einzeln ausliefern statt alle auf einmal**
- *Gewählt:* Der Browser holt jede Frage einzeln; der Server merkt sich den
  Zeitpunkt der Auslieferung und misst die Zeit bis zur Antwort.
- *Verworfen:* alle 5 Fragen auf einmal (wie Quiz/Blitzrunde). Dann könnte jemand
  die Fragen vorab lesen und nur das Tempo würde gemessen – unfair, weil beide
  dieselben Fragen haben und es um Tempo geht.
- *Folge:* Neuladen setzt die Uhr nicht zurück; eine abgelaufene Frage zählt als falsch.

**2. Fragen beim Start einfrieren**
- *Gewählt:* Kopie von Frage, Antworten und Lösung in die Duell-Zeile.
- *Verworfen:* nur Verweise auf die Fragen. Wird eine Frage zwischendurch geändert
  oder gesperrt, hätten beide Spieler verschiedene Fragen gesehen.

**3. Frist ohne Echtzeit und ohne stündlichen Zeitplan**
- *Gewählt:* Abgelaufene Duelle werden **beim nächsten Aufruf** der Duell-Seite,
  von „Heute“ oder der Navigation abgerechnet, und zusätzlich in einem **nächtlichen
  Lauf** (passt in den Gratistarif: ein Lauf pro Tag).
- *Verworfen:* stündlicher Lauf (Vercel Hobby erlaubt nur täglich), Echtzeit-Server
  (PRD Non-Goal, Kosten).
- *Folge:* Ein kampfloser Sieg erscheint spätestens beim nächsten Öffnen der App –
  für den Spieler sieht es pünktlich aus.

**4. Belohnung sicher verbuchen**
- Heute addieren Quiz und Blitzrunde XP und Münzen per „lesen, rechnen, schreiben“.
  Beim Duell können zwei Abrechnungen fast gleichzeitig laufen (Ergebnis des Gegners
  + Fristende im nächtlichen Lauf). Deshalb verbucht eine **Datenbank-Funktion** XP
  und Münzen in einem Schritt und nur **einmal je Spieler und Duell**.
- Die Tagesgrenze (5 belohnte Duelle, 2 gegen dieselbe Person) wird in derselben
  Funktion geprüft, damit sie auch bei gleichzeitigen Abrechnungen hält.
- Diese Funktion ist auch die Grundlage für den Einsatz in PROJ-161.

**5. Link annehmen ohne Doppel-Gegner**
- Annehmen setzt den Gegner nur, **wenn noch keiner eingetragen ist** (ein Schritt in
  der Datenbank). Die zweite Person bekommt „hat schon einen Gegner“.

**6. Namen**
- Die Regel „Pseudonym oder Klarname“ steckt heute in der Ranglisten-Schnittstelle.
  Sie wird in eine gemeinsame Hilfsfunktion verschoben und vom Duell mitbenutzt;
  Klarnamen verlassen den Server nur mit Erlaubnis.

**7. Push**
- Der vorhandene Push-Versand (PROJ-18) wird für zwei **Ereignis-Pushes** genutzt:
  „Du wurdest herausgefordert“ und „Ergebnis ist da“. Nur an Geräte mit Erlaubnis,
  nicht zwischen 21 und 7 Uhr, kein Erinnerungs-Push (Entscheidung 2026-12-14).

**8. Bereich und Rollen**
- Jede Duell-Aktion prüft auf dem Server: gleicher Bereich, Rolle Azubi, Teilnehmer
  des Duells. Lehrkräfte in der Schüleransicht sehen die Seiten nur.

### D) Schnittstellen (Überblick)
| Zweck | Wer |
|---|---|
| Duell anlegen (Fach, optional Gegner) und eigene Runde starten | Herausforderer |
| Nächste Frage holen / Antwort schicken | beide Spieler |
| Runde abschließen (macht das Duell „offen“ oder rechnet ab) | beide Spieler |
| Einladung ansehen und annehmen | Gegner per Link |
| Übersicht: offene, wartende, zuletzt gespielte Duelle, Bilanz, Zahl für die Navigation | alle Azubis |
| Ergebnis eines Duells | beide Spieler |
| Nächtlicher Lauf: abgelaufene Duelle abrechnen, Duell-Zettel aufräumen | Zeitplan |

Alle Eingaben werden auf dem Server mit Zod geprüft; jede Schnittstelle verlangt
eine Anmeldung.

### E) Neue Pakete
Keine. Push (`web-push`), Konfetti und Ton (PROJ-157) und alle UI-Bausteine sind schon da.

### F) Was leichter, was schwerer wird
- **Leichter:** PROJ-160 (Zufallsgegner, offene Herausforderung, Rangliste) setzt nur
  andere Wege zum Gegner auf dieselbe Duell-Tabelle. PROJ-161 (Einsatz) nutzt die
  sichere Verbuchung aus Entscheidung 4.
- **Schwerer:** Eine zweite Spielansicht neben dem Quiz muss gepflegt werden. Bewusst
  in Kauf genommen, weil Uhr, Einzel-Auslieferung und Punkte das Quiz sonst
  verkomplizieren würden.
- **Später prüfen:** Wenn die Abrechnung „lesen, rechnen, schreiben“ im normalen Quiz
  auch auf die sichere Datenbank-Funktion umgestellt wird, wäre das eine Verbesserung
  für alle Runden (eigenes Feature, nicht Teil hiervon).

### G) Reihenfolge beim Bauen
1. Datenbank: Tabelle „Duelle“, Verbuchungs-Funktion, Aufräumen anpassen (`/backend`)
2. Schnittstellen für Anlegen, Spielen, Annehmen, Übersicht, Ergebnis (`/backend`)
3. Seiten `/duell`, `/duell/neu`, `/duell/[id]`, Einladung; Karte auf „Heute“, Zahl an der Navigation (`/frontend`)
4. Push-Ereignisse und nächtlicher Lauf
5. `/qa` gegen die Akzeptanzkriterien

## Implementation Notes (Backend, 2026-12-14)

**Datenbank** (`supabase/migrations/20261215_proj159_duell.sql`, Rückweg `…_down.sql`, Probe `supabase/tests/proj159_duell_probe.sql`):
- Tabelle `duels` (Bereich, Fach, Herausforderer, Gegner, Einladungscode, eingefrorene 5 Fragen mit Lösung, Status `preparing → open → finished`, Ende `played | walkover | unclaimed`, Sieger, Frist).
- Tabelle `duel_plays`, eine Zeile je Person und Duell (Antworten, Punkte, Ausgang, Belohnung `pending | granted | limited`, gesehen am).
- Beide Tabellen: RLS an, **keine Policies**, Rechte für `anon`/`authenticated` entzogen. Nur der Server (Service-Schlüssel) liest und schreibt, wie beim Rundenzettel (PROJ-129). Lösungen erreichen den Browser so nie.
- Eindeutig: höchstens ein laufendes Duell je Richtung zwischen zwei Personen (`uq_duels_open_pair`).
- Funktion `duel_settle(duel, ende, regeln)`: rechnet ein Duell in einem Zug ab. Sie sperrt die Zeile, ist wiederholbar, prüft die Tagesgrenzen (5 am Tag, 2 gegen dieselbe Person, Berliner Tag), bucht XP und Frachtmünzen, legt eine Lernrunde (`quiz_sessions`) samt Antworten an (zählt für Rangliste und Lernstand) und darf nur vom Service-Schlüssel aufgerufen werden.

**Schnittstellen** (`src/app/api/duell/…`, Regeln in `src/lib/duell.ts`, Datenzugriff in `src/lib/duell-server.ts`):
- `GET /api/duell`: Übersicht mit Bilanz, „Du bist dran“, „Wartet auf …“, neuen Ergebnissen und „Zuletzt gespielt“. `POST /api/duell`: Duell anlegen (direkt oder per Link).
- `GET /api/duell/faecher` (Fächer des Bereichs mit genug Fragen), `GET /api/duell/offen` (Zahl für die Navigation).
- `GET /api/duell/[id]`, `POST …/frage`, `POST …/antwort`, `POST …/abschluss`.
- `GET|POST /api/duell/einladung/[code]`: Einladung ansehen bzw. annehmen.
- Cron `/api/cron/duell-abrechnen`, täglich 02:10 UTC. Zusätzlich wird bei jedem Aufruf der eigenen Duelle fällig Gewordenes sofort abgerechnet, sodass niemand bis zur Nacht wartet.
- Push (`src/lib/duell-push.ts`): „Du wurdest herausgefordert“ und „Ergebnis da“, nicht zwischen 21 und 7 Uhr. Eine Push-Nachricht scheitert nie das Spiel.
- `shownName` aus der Rangliste nach `src/lib/display-name.ts` verschoben (gemeinsam genutzt).

**Abweichungen vom Tech Design:**
- Runden liegen in `duel_plays` statt als Rundenzettel der Art „Duell“ in `quiz_rounds`. Das Aufräumen der Rundenzettel bleibt so unberührt, und ein Duell darf länger als ein Rundenzettel leben.
- Wird ein Konto gelöscht, verschwinden seine Duelle mit (Kaskade). Die andere Seite bekommt dafür keinen kampflosen Sieg, behält aber bereits gutgeschriebene Belohnungen.
- Ein Einladungslink, den niemand annimmt, zählt bei der Abrechnung zu den 5 belohnten Duellen am Tag.
- Hat der Herausforderer seine Runde nach 24 Stunden nicht beendet, wird das Duell ohne Belohnung verworfen.

**Tests:** `src/lib/duell.test.ts` (35, Regeln) und `src/app/api/duell/duell.test.ts` (16, Schnittstellen mit nachgebauter Datenbank `src/lib/__fixtures__/fake-supabase.ts`). Die Migration ist lokal gegen Postgres 16 geprüft: hin, zurück, hin, Abrechnung, Grenzen, Kaskade.

**Datenbank live:** Migration am 2026-12-14 mit Freigabe in Supabase (Spedilern App) eingespielt. Prüfabfrage: alle 10 Werte wie erwartet (RLS an, keine Richtlinien, kein Zugriff für anon/angemeldet, Abrechnung nur für den Service-Schlüssel, Paar- und Selbst-Sperre greifen). Sicherheitshinweise von Supabase: nur „RLS an, keine Richtlinie“ (gewollt).

**Offen:** `/qa`. (Frontend siehe unten.)

## Implementation Notes (Frontend, 2026-12-14)

**Seiten** (Schülerseite, dunkel, mobile-first, Bausteine in `src/components/duell/`):
- `/duell` Übersicht: Bilanz, **Neues Duell**, Wartet auf dich, Neue Ergebnisse, Wartet auf Gegner (mit „Link teilen“), Zuletzt gespielt (Bilanz „3 : 1“, „Herausfordern“, gesperrt als „Wartet auf Lena“). Leerzustand: ein Satz.
- `/duell/neu` Fach wählen (Fächer mit < 5 Fragen gesperrt mit Grund). `?gegner=<id>` (aus „Zuletzt gespielt“) und `?revanche=<duelId>` (Gegner und Fach des letzten Duells, Fach änderbar, „Wie im letzten Duell“) legen mit einem Tippen auf das Fach das Duell an.
- `/duell/[id]` eine Seite, vier Zustände: Vorab-Karte (Gegner, Fach, Restzeit, Regeln) → Spielen → Warten (Herausforderer: „Link teilen“ oder „Jetzt ist Lena dran“) → Ergebnis. Beim Zurückkehren in die App wird ein offenes Duell neu geladen.
- `/duell/einladung/[code]` Einladung annehmen oder freundliche Meldung (eigenes Duell, schon angenommen, schon ein Gegner → „Selbst herausfordern“, abgelaufen, anderer Bereich, unbekannt). Ohne Konto leitet der Rahmen zu `/login?redirect=…` und danach zurück (geprüft).
- Ergänzt: **„Heute“** (Karten je wartendem Duell mit Restzeit und „Jetzt spielen“, ab 3 eine Sammelkarte „3 Duelle warten auf dich“, ebenso neue Ergebnisse; dazu fester Einstieg „Duell“ mit Bilanz), **Navigation** (Zahl am Eintrag „Heute“ mit Vorlesetext „3 offene Duelle“, ab 10 „9+“, keine Zahl bei 0 oder Fehler), **Profil „Ich“** (Bilanz-Karte mit Link, Satz zum Ranglisten-Opt-out).
- Navigation: sichtbar auf `/duell` und `/duell/neu` (aktiv: „Heute“), nicht in der laufenden Runde `/duell/[id]` und bei Einladungen.

**Spielansicht** (`duell-spiel.tsx`): eine Frage nach der anderen vom Server, Uhr zeigt die vom Server gemeldete Restzeit (Neuladen setzt sie nicht zurück), Punkte-Zähler, Antwort-Knöpfe und Flash aus dem Quiz, Ton-Knopf und Ton/Vibration aus PROJ-157. Nach der Antwort bleibt die Wertung 1,1 s (falsch 1,7 s) stehen, dann kommt die nächste Frage. Verlassen mitten in der Runde fragt nach (Uhr läuft weiter). Ergebnis: Sieg → Konfetti und Ton (einmal je Duell und Sitzung), Niederlage/Unentschieden nur der Rundenende-Ton direkt nach der eigenen Runde. Neue Badges über den vorhandenen Badge-Dialog.

**Abweichungen / Entscheidungen:**
- **Zeitablauf:** Es gibt keinen eigenen Weg „Zeit abgelaufen“. Der Server schließt die Frage ab, wenn die nächste geholt wird, und liefert im Netz-Puffer (2 s) noch einmal dieselbe Frage mit 0 Restzeit. Die Oberfläche zeigt bei 0 sofort „Zeit abgelaufen – zählt als falsch“, sperrt die Antworten und fragt im Abstand von 0,7 s (höchstens 8-mal) nach, bis eine neue Frage oder das Ende kommt. Meldet der Server noch Restzeit (Uhr des Geräts geht vor), gilt seine Uhr.
- **Revanche** führt über `/duell/neu?revanche=…` statt direkt ins Duell, damit das Fach änderbar bleibt (Spec). Der Name steht nie in der Adresse.
- „Link teilen“: Teilen-Menü des Handys, sonst Kopieren, sonst Link zum Markieren. Der Link enthält nur den zufälligen Code.
- Lehrkräfte in der Schüleransicht sehen alle Seiten; Herausfordern, Annehmen, Spielen und Revanche fehlen, `/duell/neu` leitet zur Übersicht (die Schnittstellen verbieten es zusätzlich).
- Die Duell-Übersicht lädt über `GET /api/duell` (rechnet Fälliges ab); die Zahl an der Navigation über das billige `GET /api/duell/offen`.

**Neue Dateien:** `src/app/duell/**` (4 Seiten), `src/components/duell/*` (Übersicht, Neu, Spiel, Ergebnis, Einladung, Karte, Teilen-Knopf, Restzeit, Heute, Bilanz-Karte), `src/lib/duell-api.ts` (Browser-Aufrufe), `src/lib/duell-text.ts` (Texte und Rechnungen, `heuteHinweise`), `src/lib/duell-viewer.ts`, `src/hooks/use-offene-duelle.ts`. Geändert: `bottom-nav` (Komponente und Regeln), `src/app/page.tsx`, `src/app/profile/page.tsx`.

**Tests:** 90 neue Tests in 7 Dateien (`duell-text` 36, Spiel 13, Ergebnis 12, Einladung 9, Übersicht 7, Heute 7, Neu 6), dazu erweiterte Tests der Navigation (Zahl an „Heute“, Duell-Adressen). Gesamtsuite 6323 grün, `tsc` sauber, Lint ohne neue Meldungen (2 bestehende Fehler in `shop-items/[id]/route.test.ts` und `quiz-round-client.tsx`, unabhängig von diesem Feature).

**Sicht-Prüfung (Handybreite 390 px, mit nachgebauter Anmeldung und festen Beispieldaten für die Schnittstellen):** Übersicht, Neues Duell (auch mit langem Fachnamen), Vorab-Karte, Frage, richtige Antwort, Warten mit Link, Ergebnis mit aufgeklappter Lösung und Konfetti, Einladung, „Heute“ und Profil gesehen. **Nicht geprüft:** echter Durchlauf mit zwei Konten gegen die Datenbank, Push auf einem Gerät, Teilen-Menü auf einem Handy, Screenreader. Das gehört in `/qa`.

## QA Test Results

**Getestet:** 2026-12-14
**Wie:** Code-Prüfung aller Duell-Wege gegen Akzeptanzkriterien und Edge Cases; Vitest (ganze Suite); Migration und `duel_settle` gegen ein lokales Postgres 16 mit nachgebauten Nachbartabellen (hin, zurück, hin; Sieg/Niederlage/Unentschieden, kampflos, niemand angenommen, doppelte Abrechnung, Tagesgrenze, Paargrenze, Rechte, zwei gleichzeitige Abrechnungen); Playwright-E2E gegen den lokalen Dev-Server in Chromium bei 375 und 1440 px.
**Tester:** QA Engineer (AI)
**Nicht möglich in dieser Sitzung:** angemeldeter Durchlauf mit zwei echten Konten gegen die Datenbank (keine Zugangsdaten), Push auf einem Gerät, Teilen-Menü am Handy, Safari/WebKit (nicht installiert), Firefox, Screenreader. Diese Punkte gehören in die Abnahme vor `/deploy`.

### Acceptance Criteria (✅ erfüllt · 👁 nur Code/Unit-Test, kein Durchlauf mit echten Konten · ❌ Befund)

**Einstieg (3):** 👁 `/duell` mit Karte auf „Heute“ und Link im Profil · 👁 Neues Duell, Wartet auf dich, Wartet auf Gegner, Zuletzt gespielt, Bilanz · 👁 Lehrkräfte sehen alles; Schnittstellen verlangen `role = student` für Anlegen, Annehmen, Spielen, Abschluss.

**Duell starten (8):** 👁 nur Fach, danach direkt die Runde · 👁 5 freigegebene Fragen, 7-Tage-Meiden (gesehene Fragen kommen nur ans Ende) · 👁 „Link teilen“ erst nach der eigenen Runde · 👁 erste Annahme gewinnt (bedingtes Update „Gegner noch leer“), danach „hat schon einen Gegner“ · ✅ ohne Konto → `/login?redirect=/duell/einladung/…` (E2E) · 👁 anderer Bereich: Meldung, keine Annahme, kein Name · 👁 eigenes Duell: „Das ist dein eigenes Duell“ · ✅ niemand nimmt an: verfällt, Runden-XP und -Münzen ohne Sieg (Datenbank-Test: 10 XP für 1 richtige Antwort, Ausgang `unclaimed`).

**Spielen (6):** 👁 20 s mit Uhr, ohne Antwort falsch · ✅ Punkte 100 + bis zu 50 Tempo, linear (Unit-Tests) · 👁 Zeit misst der Server, Neuladen liefert dieselbe Frage mit Restzeit · 👁 kein Joker, keine Wette · 👁 Abbrechen: Uhr läuft weiter, abgelaufene Fragen zählen falsch · 👁 Gegner sieht vorher Name und Fach, nicht die Punkte. ❌ Antworten zwischen 20 und 22 s zählen noch als richtig (BUG-4).

**Ergebnis (6):** 👁 beide sehen dasselbe Ergebnis mit Frage-für-Frage-Vergleich · ✅ gleiche Punkte = Unentschieden (Datenbank-Test) · 👁 Konfetti und Ton beim Sieg · 👁 Karte und Push „… hat gespielt“ für den Herausforderer · 👁 „Revanche“ als Hauptaktion (über `/duell/neu?revanche=…`, Fach änderbar) · 👁 Lösungen mit Erklärung nach dem Ergebnis.

**Belohnung (5):** ✅ je richtige Antwort 10 XP / 1 Münze · ✅ Sieg +20/+15, Unentschieden +10/+8, Niederlage +5/+3, kampflos +10/+8 (Datenbank-Test) · ✅ höchstens 5 belohnte Duelle am Tag und 2 gegen dieselbe Person, danach `limited` (Datenbank-Test) · 👁 zählt für die Tagesserie (Serie wird beim eigenen Abschluss fortgeschrieben) · 👁 Duell-XP in Level und Rangliste (über `total_xp` und `quiz_sessions`); siehe BUG-7.

**Hinweise (3):** 👁 Karte je wartendem Duell, ab 3 Sammelkarte · 👁 Zahl an „Heute“ mit Vorlesetext · 👁 ein Push beim Herausfordern, keiner zwischen 21 und 7 Uhr, kein Erinnerungs-Push.

**Namen (2):** 👁 Namen über dieselbe Regel wie die Rangliste, Klarname nur mit Erlaubnis · ❌ Ranglisten-Opt-out mit erlaubtem Klarnamen erscheint mit Klarnamen statt Pseudonym (BUG-6).

**Zuletzt gespielt und Bilanz (4):** ✅ bis 10 Personen der letzten 30 Tage, neueste zuerst, Bilanz je Person (Unit-Tests) · 👁 „Herausfordern“ startet direkt · ✅ höchstens ein laufendes Duell je Richtung (eindeutiger Index, Datenbank-Test) · ✅ Bilanz über alle Duelle (Unit-Tests). ❌ Der Server erlaubt das direkte Herausfordern jeder Person, nicht nur aus dieser Liste (BUG-1).

### Edge Cases
- ❌ Gegner gelöscht: Duell verschwindet per Kaskade (als Abweichung dokumentiert). Gegner **gesperrt/deaktiviert**: nicht behandelt (BUG-2).
- ✅ Herausforderer bricht ab: Duell bleibt `preparing`, Link erst danach sichtbar; nach 24 h ohne Belohnung verworfen.
- ✅ Frage wird gesperrt oder gelöscht: Fragen samt Lösung eingefroren; Antworten nur übernommen, wenn die Option noch existiert.
- ❌ Zu wenige Fragen: gesperrt nur, wenn weniger als 5 **aktive** Fragen da sind; gesperrte Fragen zählen mit (BUG-5).
- ✅ Revanche in beide Richtungen: zwei getrennte Duelle erlaubt. Gleichzeitig abgerechnet → Deadlock (BUG-3).
- ✅ Gleicher Link auf zwei Geräten: nur die erste Annahme gilt.
- ✅ Uhr am Gerät falsch: der Server misst.
- ❌ Schlechtes Netz: Antwort nach 20 s zählt erst ab 22 s als falsch (BUG-4).
- ✅ Tageswechsel: Grenze zählt am Tag der Abrechnung (Berliner Datum).
- ✅ Frist läuft während des Spiels ab: wer vorher begonnen hat, darf fertig spielen (5 × 22 s + 1 min), danach wird zu Ende gewertet.

### Sicherheits-Audit (Red Team)
- ✅ Ohne Anmeldung: alle Duell-Seiten leiten zum Login, alle 10 Schnittstellen antworten 401 ohne Inhalt, der nächtliche Lauf verlangt das `CRON_SECRET` mit Vergleich in konstanter Zeit (E2E).
- ✅ `duels` und `duel_plays`: RLS an, keine Richtlinie, kein Zugriff für `anon`/`authenticated` (lokal geprüft: „permission denied“); `duel_settle` nur für den Service-Schlüssel, `SECURITY DEFINER` mit festem `search_path`.
- ✅ Fremde Duelle: wer nicht teilnimmt, bekommt 404 (keine Bestätigung, dass es die ID gibt).
- ✅ Lösungen und Punkte des anderen: der Browser bekommt nie `correct_option_id` vor der eigenen Antwort, die Punkte des anderen erst nach dem Ende, Vergleich erst nach der eigenen Runde.
- ✅ Einladungscode: 96 Bit Zufall, ohne Namen; fremder Bereich erfährt keinen Namen.
- ✅ Eingaben mit Zod geprüft (UUIDs, Index 0–4, Code-Format); Doppelt- und Parallel-Anfragen über Versionsprüfung abgefangen.
- ✅ Anlegen begrenzt auf 10 laufende Duelle je Person.
- ✅ Direktes Herausfordern beliebiger Azubis des Bereichs per ID (BUG-1, behoben).
- Hinweis (bestehend, nicht neu): `questions.explanation` ist für Azubis lesbar. Wer die Frage-ID aus der Antwort nimmt, kann in den 20 s die Erklärung nachschlagen. Gilt genauso für das normale Quiz; im Duell zählt es mehr.

### Bugs

| ID | Schwere | Befund | Status |
|---|---|---|---|
| BUG-1 | Medium | **Direktes Herausfordern ohne Bezug.** `POST /api/duell` mit `opponent_id` prüft nur „Azubi im selben Bereich“. Die IDs stehen in der Antwort von `/api/leaderboard`. So kann jede Person jede andere direkt herausfordern und ihr einen Push schicken (bis zu 10 gleichzeitig, ohne Ablehnen). Laut Spec gibt es Direkt-Duelle nur als Revanche oder aus „Zuletzt gespielt“; die Rangliste kommt erst mit PROJ-160. **Schritte:** 1. `GET /api/leaderboard` → `id` einer fremden Person. 2. `POST /api/duell {subject_id, opponent_id}`. 3. Erwartet: 403. Tatsächlich: 201, nach der eigenen Runde bekommt die Person einen Push. **Vorschlag:** Direkt-Duell nur erlauben, wenn ein beendetes Duell der beiden in den letzten 30 Tagen existiert. | ✅ behoben: Direkt-Duell nur, wenn die beiden in den letzten 30 Tagen ein Duell beendet haben (gespielt oder kampflos, egal in welcher Richtung; ein verfallener Link zählt nicht). Sonst 403 mit Hinweis auf den Link. `hasRecentDuel` in `duell-server.ts`, 5 Tests. |
| BUG-2 | Medium | **Gesperrte Konten nicht behandelt.** Wird ein Gegner gesperrt (`banned_until`), läuft das Duell bis zur Frist und endet als kampfloser Sieg **mit** Belohnung. Die Person bleibt in „Zuletzt gespielt“ und kann weiter herausgefordert werden. Spec: kampfloser Sieg ohne Belohnung, Person verschwindet aus der Liste. | ✅ behoben: Jede Abrechnung prüft bei offenen Duellen, deren Gegner noch nicht fertig ist, ob das Konto gesperrt ist (`loadBannedIds`, Supabase-Auth; in der Übersicht einmal für alle). Dann sofort kampfloser Sieg mit `DUEL_NO_REWARD_RULES` (0 XP, 0 Münzen). Gesperrte fehlen in „Zuletzt gespielt“ und können nicht direkt herausgefordert werden. 5 Tests. Rest: Der belohnungslose Ausgang zählt beim Herausforderer als eins der 5 Duelle des Tages (selten, ohne Migration nicht anders lösbar). |
| BUG-3 | Low | **Deadlock bei gleichzeitiger Abrechnung.** Werden A→B und B→A gleichzeitig abgerechnet, nimmt `duel_settle` die Sperren der Spieler in unterschiedlicher Reihenfolge. Lokal nachgestellt: „deadlock detected“, eine Abrechnung bricht ab. Keine Daten gehen verloren, der nächste Aufruf rechnet ab (lokal geprüft). Wer gerade fertig gespielt hat, sieht aber „Warten“ statt des Ergebnisses. **Vorschlag:** vor der Schleife beide Sperren nach `user_id` sortiert nehmen. | ✅ behoben ohne Datenbank-Änderung: Der Server wiederholt eine Abrechnung, die mit Deadlock (`40P01`) abbricht, bis zu zweimal nach kurzer Pause (`callSettle`). Das Ergebnis ist damit sofort da. 2 Tests. Die Sperr-Reihenfolge in `duel_settle` bleibt; sie lässt sich bei der nächsten Migration ordnen. |
| BUG-4 | Low | **Puffer nach 20 s.** Antworten bis 22 s zählen noch als richtig (100 Punkte, kein Tempo-Bonus). Die Oberfläche sperrt bei 0, ein direkter Aufruf der Schnittstelle nicht. Spec: nach 20 s falsch. **Entscheidung nötig:** Puffer behalten und Spec anpassen, oder Antworten nach 20 s (Eingang) als falsch werten. | ✅ behoben wie in der Spec: Eine Antwort, die nach 20 s ankommt, zählt als „zu spät“ (falsch, 0 Punkte). Der Puffer von 2 s bleibt nur, damit sie als „zu spät“ statt als Fehler gewertet wird. Die Oberfläche zeigt dafür schon „Zeit abgelaufen“. 2 Tests. |
| BUG-5 | Low | **Fächerauswahl zählt gesperrte Fragen mit.** `/api/duell/faecher` zählt alle aktiven Fragen, die Auswahl beim Anlegen lässt Fragen aus laufenden Leistungsnachweisen und `assessment_only` weg. Ein Fach kann wählbar sein, das Anlegen meldet dann „Zu wenige Fragen für ein Duell“. | ✅ behoben: Die Fächerauswahl zählt mit derselben Funktion wie das Anlegen (aktiv, ohne gesperrte Fragen); die Sperrliste wird einmal je Aufruf geladen. 1 Test. Rest: Fragen ohne genau eine richtige Antwort fallen erst beim Anlegen heraus (sehr selten). |
| BUG-6 | Low | **Opt-out mit Klarnamen.** `shownName` berücksichtigt das Ranglisten-Opt-out nicht. Wer ausgetragen ist, aber „Mit Klarnamen erscheinen“ an hat, erscheint im Duell mit Klarnamen. Spec: „als Pseudonym“. | ✅ behoben: `duelName` in `display-name.ts`. Opt-out zeigt immer das Pseudonym, ohne Pseudonym „Unbekannt“, nie den Klarnamen. 5 Unit- und 2 Schnittstellen-Tests. |
| BUG-7 | Low | **XP des Herausforderers landen später in der Rangliste.** Die Lernsitzung entsteht erst bei der Abrechnung (bis zu 24 h nach dem Spielen). Woche und Monat der Rangliste zählen nach `completed_at`, die XP können also in die nächste Woche rutschen. | ✅ behoben: Nach jeder Abrechnung bekommt jede Lernsitzung als `completed_at` das Ende der eigenen Runde (`backdateSessions`). Die Tagesgrenze zählt weiter am Tag des Ergebnisses (Spec). 1 Test. |

### Nachtest nach den Korrekturen (2026-12-14)
Alle 7 Befunde behoben (siehe Tabelle). Keine Datenbank-Änderung nötig. 22 neue Tests: 17 in `src/app/api/duell/duell.test.ts`, 5 in `src/lib/display-name.test.ts`; Puffer-Tests in `src/lib/duell.test.ts` angepasst. Bestehende Tests mit Direkt-Duellen legen jetzt vorher ein früheres Duell an (`pastDuel`). Ganze Suite: **450 Dateien, 6345 Tests grün**, `tsc` und ESLint sauber. Weiter offen für die Abnahme: Durchlauf mit zwei echten Konten, Push am Gerät, Teilen-Menü am Handy, iPhone-Safari.

### Automatische Tests (erster Durchlauf)
- Vitest: **449 Dateien, 6323 Tests grün** (davon neu für PROJ-159: `duell.test.ts`, `duell-text.test.ts`, `api/duell/duell.test.ts` und 6 Bausteintests). `tsc --noEmit` sauber, ESLint über alle Duell-Dateien ohne Meldung.
- Datenbank (lokal, Postgres 16): Migration hin/zurück/hin, alle Ausgänge, doppelte Abrechnung (`already`/kein zweites Buchen), Tages- und Paargrenze, Rechte, Deadlock (BUG-3).
- Playwright: neu `tests/PROJ-159-duell-grundablauf.spec.ts` (15 Tests: Seiten nur mit Anmeldung, Einladungslink merkt sich das Ziel, 10 Schnittstellen 401, Cron ohne Geheimnis 401). Grün in Chromium bei 375 und 1440 px. Das Repo pinnt Playwright 1.58.2, in dieser Umgebung fehlen dazu die Browser; gelaufen mit dem vorhandenen Chromium.

### Zusammenfassung
- **Acceptance Criteria:** 37 Kriterien geprüft; 3 mit Befund (BUG-1, BUG-4, BUG-6), Rest erfüllt. Die meisten nur per Code und Unit-Test, ohne Durchlauf mit echten Konten.
- **Bugs:** 7 (0 Critical, 0 High, 2 Medium, 5 Low), alle behoben
- **Sicherheit:** Grundschutz in Ordnung; BUG-1 öffnet unerwünschte Push-Herausforderungen.
- **Production Ready:** JA. **Empfehlung:** vor dem Deploy einen Durchlauf mit zwei echten Konten machen (Push, Teilen-Menü, iPhone-Safari).

## Deployment
- **Datum:** 2026-12-14
- **Produktion:** https://spedilern.vercel.app (auch https://touristiklern.vercel.app)
- **Vercel-Deployment:** `dpl_Cu2jg7Jf6nAinM9n5QycCLaoB2Hi`, Status READY, Commit `15cfaec` auf `main` (Fast-Forward von `claude/duell-specs`)
- **Datenbank:** Migration `20261215_proj159_duell.sql` war schon vorher live eingespielt; vor dem Deploy erneut geprüft (2 Tabellen, RLS an, keine Policies, `duel_settle` nur für den Server, Tabellen leer).
- **Keine neuen Umgebungsvariablen.** Neuer nächtlicher Lauf `/api/cron/duell-abrechnen` (02:10 UTC) nutzt das vorhandene `CRON_SECRET`.

### Prüfungen vor dem Deploy
- `npm run build` ohne Fehler, `tsc` sauber.
- Vitest: 6345 Tests grün; E2E PROJ-159 30/30 (Chromium, 375 und 1440 px).
- Lint: keine Befunde in den Duell-Dateien (die 2 vorhandenen Fehler in `admin/shop-items/[id]/route.test.ts` und `quiz-round-client.tsx` bestehen schon auf `main`).
- Keine Schlüssel im Diff.

### Prüfungen nach dem Deploy
- `/duell` leitet ohne Anmeldung auf `/login?redirect=/duell` um; Sicherheits-Kopfzeilen vorhanden.
- `/api/duell` ohne Anmeldung → 401; `/api/cron/duell-abrechnen` ohne Schlüssel → 401.
- Vercel-Laufzeitfehler der letzten Stunde: keine.

### Noch offen (von Hand)
- Ein Duell mit zwei echten Konten durchspielen (Einladungslink, Push, Revanche, Belohnung).
- Teilen-Menü am Handy, iPhone-Safari, Firefox, Bildschirmleser.
