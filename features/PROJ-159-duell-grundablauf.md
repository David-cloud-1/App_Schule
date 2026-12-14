# PROJ-159: Duell – Grundablauf (asynchron, Einladungslink, Revanche, Zuletzt gespielt)

## Status: Planned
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
- [ ] Wer Push erlaubt hat, bekommt beim Herausfordern **einen** Push („Lena fordert dich in STG heraus – 24 h Zeit“) und **einen** Erinnerungs-Push ca. 3 Stunden vor Fristende. Nicht mehr. Ruhezeiten aus PROJ-18 gelten.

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
- Kosten: Läuft im Supabase-Gratistarif und Vercel Hobby. Keine Echtzeit-Verbindung; Fristende über den bestehenden täglichen/stündlichen Cron oder beim nächsten Aufruf.
- Mobile-First, Dark Mode, Touch-Ziele ≥ 44 px (siehe `docs/DESIGN.md`).

## Nicht Teil dieses Features
- Zufallsgegner, offene Herausforderung, Herausfordern aus der Rangliste → **PROJ-160**
- Münz-Einsatz → **PROJ-161**
- Live-Duell mit gleichzeitigem Spielen (PRD Non-Goal)
- Klassen / Gruppen-Duelle

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_To be added by /architecture_

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
