# PROJ-140: Erste Schritte und „?“-Hilfe (Phase 6, Teil 3a)

## Status: In Progress
**Created:** 2026-12-01
**Last Updated:** 2026-12-01

## Worum es geht
Phase 6 aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md), Teil 3 von 6, erste Hälfte. Eine neue Lehrkraft bekommt heute ein einmaliges Begrüßungsfenster mit einem langen Absatz und danach einen Start mit fester Linkliste, die für alle gleich ist. Hilfe gibt es nur in den Abläufen der Werkzeugkiste.

Dieses Feature bringt drei Dinge: **„Erste Schritte“** und **„Weitermachen“** auf dem Start, dazu **„?“-Hilfe** im Seitenkopf. Inhalte und Rechte ändern sich nicht.

**Befunde:** B10, B16. Die Schnellsuche (B7) ist [PROJ-141](PROJ-141-schnellsuche-inhalte.md).

## Entscheidungen (Nutzer, 2026-12-01)
- **E1 – Zuschnitt:** Teil 3 wird zwei Features: dieses und PROJ-141.
- **E2 – Erste Schritte:** haken sich selbst ab und verschwinden, wenn alles erledigt ist oder die Lehrkraft sie ausblendet.
- **E3 – Für wen:** alle Lehrkräfte, bei denen noch etwas offen ist, auch bestehende. „Ausblenden“ gilt dauerhaft für das Konto, zurückholen geht über die Hilfe. Der Super-Admin sieht die Karte nicht.
- **E4 – Linkliste:** „Das kannst du als Nächstes tun“ entfällt. An ihre Stelle tritt „Weitermachen“ mit bis zu 4 zuletzt bearbeiteten eigenen Sachen.
- **E5 – Hilfe:** Seitenfeld auf Knopfdruck, am Handy Schublade von unten. Öffnet sich nie von selbst.

## Annahmen (bestätigt bei der Freigabe, 2026-12-01)
- **A1:** Das Begrüßungsfenster entfällt. Es nennt dasselbe wie die Karte, und sein Text ist überholt (seit PROJ-70 braucht man keine eingetragenen Fächer). Die Karte begrüßt stattdessen.
- **A2:** „Weitermachen“ steht auch dann da, wenn „Erste Schritte“ noch sichtbar ist, sofern es etwas zum Weitermachen gibt.
- **A3:** Ein einmal erreichter Schritt bleibt abgehakt, auch wenn Nachweis, Material oder Testlauf später gelöscht wird.

## Dependencies
- PROJ-81 („Zu erledigen“), PROJ-134 („Als Azubi ausprobieren“), PROJ-48 (Meine Fächer), PROJ-52 (Meine Materialien), PROJ-122 (Checklisten): live
- PROJ-135 (Farbregel, eine grüne Aktion), PROJ-130 (Wörterliste): Regeln gelten
- Berührt: PROJ-44 (Begrüßungsfenster), PROJ-87 (Hilfe im Werkzeug-Ablauf, bleibt unverändert)

## User Stories
- Als **neue Lehrkraft** will ich auf dem Start sehen, womit ich anfange, damit ich nicht vor einem leeren Bereich stehe.
- Als **neue Lehrkraft** will ich sehen, was ich schon geschafft habe, damit ich weiß, was noch fehlt.
- Als **neue Lehrkraft** will ich einen Nachweis gefahrlos ausprobieren, damit ich keine Angst habe, etwas kaputt zu machen.
- Als **erfahrene Lehrkraft** will ich die Karte mit einem Klick loswerden, auf allen Geräten.
- Als **Lehrkraft** will ich dort weitermachen, wo ich aufgehört habe, statt den Entwurf zu suchen.
- Als **Lehrkraft** will ich auf jeder Seite nachlesen, wozu sie da ist und wie die häufigsten Aufgaben gehen, ohne die Seite zu verlassen.

## Acceptance Criteria

### A. Erste Schritte
- [ ] Karte „Erste Schritte“ auf dem Start, mit Fortschritt in Worten („2 von 5 erledigt“). Sie steht unter „Zu erledigen“.
- [ ] Die Schritte, jeder mit einem Satz Erklärung und einem Ziel:

| # | Schritt | Führt zu | Erledigt, wenn |
|---|---|---|---|
| 1 | Deine Fächer eintragen | Meine Fächer | mindestens ein Fach eingetragen |
| 2 | Fragen ansehen | Lerninhalte | Lerninhalte einmal geöffnet oder schon eine Frage angelegt/geändert |
| 3 | Ersten Leistungsnachweis anlegen | Nachweis anlegen | ein eigener Nachweis angelegt (Entwurf genügt) |
| 4 | Als Azubi ausprobieren | neuester eigener Nachweis, sonst Schritt 3 | ein Testlauf gestartet |
| 5 | Material mit der Werkzeugkiste machen | Werkzeugkiste | ein eigenes Material vorhanden |

- [ ] Schritt 1 erscheint nur für die Rolle Lehrkraft. Die Anzahl im Fortschritt passt sich an.
- [ ] Schritt 4 sagt ausdrücklich, dass nichts zählt und Azubis nichts davon sehen. Solange es keinen eigenen Nachweis gibt, steht „Erst nach Schritt 3“ da und der Schritt ist nicht anklickbar. Ist der neueste Nachweis geschlossen, gilt der neueste, bei dem ein Testlauf noch geht.
- [ ] Erledigte Schritte sind abgehakt, auch ohne Farbe erkennbar, und bleiben anklickbar. Der nächste offene Schritt ist hervorgehoben. Alle Knöpfe sind Umriss, die eine grüne Aktion bleibt „Neuer Leistungsnachweis“.
- [ ] Der Stand ist nach der Rückkehr auf den Start aktuell, ohne Neuladen von Hand.
- [ ] Ist alles erledigt, steht einmal „Geschafft!“ mit „Schließen“. Danach erscheint die Karte nicht mehr.
- [ ] „Ausblenden“ wirkt sofort, zeigt einen Toast mit „Rückgängig“ und gilt für das Konto auf allen Geräten.
- [ ] Nach dem Ausblenden lässt sich die Karte in der Hilfe der Startseite wieder einblenden (auch wenn alles erledigt ist).
- [ ] Super-Admin sieht weder Karte noch diesen Punkt.
- [ ] Bestehende Lehrkräfte, die schon alles erledigt haben, sehen die Karte nie.

### B. Weitermachen
- [ ] „Das kannst du als Nächstes tun“ ist weg. Die Ziele bleiben über Menü und Schnellsuche erreichbar.
- [ ] „Weitermachen“ zeigt bis zu 4 eigene Sachen, zuletzt bearbeitete zuerst: Nachweise im Entwurf, unfertige Abläufe der Werkzeugkiste und Materialien mit nicht übernommenem Entwurf im Baukasten, angefangene und nicht fertige Checklisten.
- [ ] Jede Zeile: Titel, was es ist, wann zuletzt bearbeitet („gestern“). Ein Klick führt direkt an die Arbeitsstelle.
- [ ] Nachweise richten sich nach dem Bereichs-Umschalter, Materialien und Checklisten nicht.
- [ ] Nur eigene Sachen, nie Material oder Nachweise anderer. Gelöschtes erscheint nicht.
- [ ] Gibt es nichts, fehlt der Abschnitt ganz.

### C. Hilfe „?“
- [ ] Knopf „Hilfe“ (Fragezeichen, 44 px, beschriftet) im Seitenkopf, überall an derselben Stelle, immer Umriss. Er fehlt, wenn es für die Seite keinen Text gibt; nie ein leeres Feld.
- [ ] Laptop: Feld am rechten Rand, die Seite bleibt lesbar und bedienbar. Handy: Schublade von unten. Schließt mit ×, Esc und (Handy) Wischen; der Fokus kehrt zum Knopf zurück.
- [ ] Das Feld öffnet sich nie von selbst und schließt beim Seitenwechsel.
- [ ] Aufbau immer gleich: **Wozu?** (1–2 Sätze) · **So geht’s** (2–5 Aufgaben, aufklappbar, je höchstens 5 kurze Schritte) · **Begriffe** (0–5, nur wo nötig) · „Weitere Hilfe: im Lehrerzimmer fragen“.
- [ ] Knopfnamen in den Texten stimmen wörtlich mit der Oberfläche überein und sind als solche erkennbar.
- [ ] Hilfe gibt es für: Start, Leistungsnachweise (Liste, Anlegen, Detailseite, Notenschlüssel), Übungsprüfungen, Lerninhalte, Werkzeugkiste (Werkzeuge, Meine Materialien, Regal), Abwesenheiten, Nachschlagen, Schulrecht, Checklisten, Lehrerzimmer, Nutzer, Einstellungen des Bereichs, Shop-Gegenstände, Änderungsprotokoll, Mein Konto, Meine Fächer.
- [ ] Die Detailseite des Nachweises erklärt die vier Zustände, Freigeben, Verlängern, Testlauf und „Trennschärfe“. Lerninhalte erklären ausblenden und löschen.
- [ ] Werkzeug-Abläufe und Baukasten behalten ihre eigene Hilfe; es gibt dort keinen zweiten Hilfe-Knopf.

### D. Texte
- [ ] Alle Hilfetexte stehen zentral an einer Stelle, ohne Oberflächen-Code, damit sie als Ganzes gegengelesen werden können.
- [ ] Duzen, einfaches Deutsch, Wörterliste (PROJ-130), keine Technik-Wörter. Ein Test prüft Wörterliste, Längen (Schritt höchstens 20 Wörter) und dass jede Seite aus C einen Text hat.
- [ ] Vor dem Livegang liest der Nutzer alle Texte gegen.

### E. Absicherung
- [ ] Tests: Schritte je Rolle, Erkennung je Schritt, A3 (bleibt abgehakt), Ausblenden und Zurückholen, Reihenfolge und Grenze von „Weitermachen“, nur eigene Sachen.
- [ ] Im Plan sind B10 und B16 abgehakt.

## Edge Cases
- **Stand lässt sich nicht laden:** Die Karte fehlt, der Start funktioniert normal. Nie ein falscher Stand.
- **Ausblenden schlägt fehl** (offline): Die Karte kommt zurück, ein Toast sagt es.
- **Zwei Geräte:** Das zuletzt Gespeicherte gilt; erledigte Schritte werden nie zurückgesetzt.
- **Lehrkraft sieht sich selbst bei „Alle Bereiche“:** Schritte zählen über alle Bereiche, nicht je Bereich.
- **Nachweis aus Schritt 3 gelöscht, Schritt 4 offen:** Schritt 3 bleibt abgehakt (A3), Schritt 4 nennt „Lege erst einen Nachweis an“.
- **Testlauf von jemand anderem:** zählt nicht.
- **Nutzer wird später Super-Admin:** Karte verschwindet.
- **Sehr lange Titel bei „Weitermachen“:** höchstens zwei Zeilen, voller Text im `title`.
- **Ein Eintrag ist inzwischen gelöscht:** Klick zeigt die normale Seite „nicht gefunden“, kein Absturz.
- **Feld offen und Dialog öffnet sich:** Das Feld liegt nie über dem Dialog und fängt den Fokus nicht.
- **Ungespeichertes (PROJ-135):** Das Öffnen der Hilfe fragt nie nach, Links darin schon.
- **Druck:** Karte, Feld und Hilfe-Knopf werden nicht gedruckt.
- **Seitenkopf am Handy mit zwei Aktionen:** „Hilfe“ verdrängt die Hauptaktion nicht, kein Seitwärtsscrollen bei 375 px.

## Technical Requirements
- Je Konto wird nur gespeichert, welche Schritte erledigt sind und ob die Karte ausgeblendet ist. Nur die eigene Zeile ist les- und schreibbar, beim Löschen des Kontos verschwindet sie (PROJ-60).
- Neue Schnittstellen in den Freigabelisten für Lehrkräfte (Proxy).
- Der Start wird nicht langsamer: Die Karten laden nebenher und verschieben beim Erscheinen nicht, was darüber steht.
- Keine bezahlte KI, keine neuen Dienste. WCAG AA, nur `ws-*`-Farben, Hell und Dunkel.

## Nicht in diesem Feature
- Schnellsuche über Inhalte (PROJ-141) · KI-Weg erklären und Werkzeugkiste aufräumen (Teil 4: B51–B54) · Schüleransicht (Teil 5) · langsamer Start (B8, Teil 6)
- Geführte Tour, „Zeig mir die Stelle“, Hilfe auf der Schülerseite, Videos
- Änderungen an den Abwesenheiten (zurückgestellt; nur ein kurzer Hilfetext)

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
**Stand:** 2026-12-01, freigegeben (A1–A3 bestätigt). Überwiegend Oberfläche und Texte. Dazu eine kleine neue Tabelle, ein neues Feld am Nachweis und zwei Schnittstellen. Keine neuen Pakete.

### Befunde aus dem Code, die die Spec berühren
| Befund | Folge |
|---|---|
| Nachweise merken sich nicht, wann sie zuletzt bearbeitet wurden (nur „angelegt am“); das Protokoll erfasst nicht jede Änderung am Entwurf | neues Feld am Nachweis (T3) |
| Testläufe werden nach 30 Tagen automatisch gelöscht | Schritt 4 wird beim Start des Testlaufs sofort gemerkt (T2), sonst ginge er verloren |
| „Lerninhalte geöffnet“ hinterlässt heute keine Spur | die Seite meldet es einmalig (T2) |
| Testlauf geht nur bei Entwurf und Offen und mit mindestens einer Frage | gilt für das Ziel von Schritt 4 |
| Ein Checklisten-Durchlauf kann offen sein, ohne dass etwas abgehakt ist (vgl. B75) | „Weitermachen“ verlangt mindestens einen Haken |
| Nicht fertige Abläufe der Werkzeugkiste verfallen nach 7 Tagen | verfallene erscheinen nicht in „Weitermachen“ |
| Das vorhandene Seitenfeld (`Sheet`) dunkelt die Seite ab und sperrt sie; am Handy kennt es kein Wischen | Laptop bekommt ein eigenes, nicht sperrendes Feld nach dem Vorbild des Werkzeug-Assistenten (PROJ-87). Die Wischgeste kommt aus der Menü-Schublade |
| Die Werkzeugkiste hat drei Reiter unter einer Adresse | Hilfe richtet sich dort nach dem Reiter (T5) |

### Entscheidungen
- **T1 – Stand wird erkannt, dann gemerkt.** Beim Öffnen des Starts prüft der Server nur die noch offenen Schritte an den echten Daten und hält Erreichtes dauerhaft fest. *Warum:* Bestehende Lehrkräfte bekommen ohne Datenumzug sofort den richtigen Stand, und Gelöschtes hakt nichts wieder auf (A3).
- **T2 – Zwei Schritte werden am Ort gemerkt:** „Fragen ansehen“ beim Öffnen der Lerninhalte, „Als Azubi ausprobieren“ beim Start des Testlaufs. Scheitert das Merken, läuft die eigentliche Aktion normal weiter.
- **T3 – „Zuletzt bearbeitet“ am Nachweis** pflegt die Datenbank selbst. Reines Ansehen zählt nicht als Bearbeiten. Für den Bestand gilt das Anlegedatum.
- **T4 – Was als eigenes Material zählt:** jedes fertige Material in „Meine Materialien“, auch eine Kopie aus dem Regal oder eine mit „Eigene Seite bauen“ angelegte Seite (Nutzer, 2026-12-01).
- **T5 – Hilfe hängt an der Seitenadresse.** Der gemeinsame Seitenkopf findet den passenden Text selbst, keine Seite muss umgebaut werden. Ausnahme: Die Werkzeugkiste nennt ihren Reiter. Unterseiten erben nur, wo es passt (einzelne Checkliste, Beitrag im Lehrerzimmer, Fragen eines Nachweises). Seiten nur für den Super-Admin haben keinen Text und damit keinen Knopf.
- **T6 – Lage des Knopfs:** im Seitenkopf immer ganz rechts oben. Am Laptop steht „Hilfe“ hinter den Aktionen, am Handy nur das „?“ neben dem Titel (Vorlesetext „Hilfe“), die Aktionen darunter (Nutzer, 2026-12-01). So verdrängt er die Hauptaktion nie.
- **T7 – Breite am Laptop:** Ab 1280 px rückt der Inhalt zur Seite. Zwischen 1024 und 1279 px liegt das Feld ohne Abdunkeln über dem rechten Rand, weil daneben zu wenig Platz bliebe. Darunter Schublade von unten.
- **T8 – Feld liegt unter jedem Dialog** und hält den Fokus nie fest. Esc schließt zuerst einen offenen Dialog, erst danach die Hilfe.
- **T9 – Texte werden erst beim ersten Öffnen geladen.** Vorab ist nur bekannt, welche Seiten Hilfe haben.
- **T10 – Begrüßungsfenster** samt Schnittstelle entfällt (A1). Das Merkfeld im Profil bleibt ungenutzt stehen. *Warum:* Während des Livegangs läuft die alte Fassung noch kurz weiter.

### Aufbau
```
Rahmen des Lehrkräfte-Bereichs
+-- Seiteninhalt
|   +-- Seitenkopf: Titel · Aktionen · „Hilfe“ (NEU)
+-- Hilfe (NEU): Laptop Feld rechts · Handy Schublade von unten
    +-- Wozu?
    +-- So geht’s (aufklappbare Aufgaben mit Schritten)
    +-- Begriffe (nur wo nötig)
    +-- nur auf dem Start: „Erste Schritte wieder einblenden“
    +-- „Weitere Hilfe: im Lehrerzimmer fragen“

Start
+-- Seitenkopf mit „Neuer Leistungsnachweis“ (grün)
+-- Hinweise zu Abwesenheiten (unverändert)
+-- Zu erledigen (unverändert)
+-- Erste Schritte (NEU)
|   +-- „2 von 5 erledigt“ · Ausblenden
|   +-- 4 oder 5 Zeilen: Häkchen · Titel · Satz · Ziel
|   +-- wenn alles erledigt: „Geschafft!“ · Schließen
+-- Läuft gerade (unverändert)
+-- Weitermachen (NEU, ersetzt die feste Linkliste)
+-- Meine Fächer (unverändert)
```

### Daten
**Neue Tabelle, eine Zeile je Konto:**
- je Schritt: wann erledigt (leer = offen)
- wann ausgeblendet (leer = sichtbar)

Nur die eigene Zeile ist les- und schreibbar, und nur mit Lehrer-Rolle. Auch der Super-Admin sieht fremde nicht. Mit dem Konto verschwindet sie (PROJ-60). Die App füllt nur leere Schritte und leert nie einen. Schritte und Ausblenden sind getrennte Felder, deshalb stören sich zwei Geräte nicht.

**Neues Feld am Nachweis:** zuletzt bearbeitet (T3).

**Wann die Karte erscheint**
| Lage | Anzeige |
|---|---|
| Super-Admin | nie |
| noch keine Zeile, alles schon erledigt | nie, wird gleich als ausgeblendet gemerkt |
| etwas offen, nicht ausgeblendet | Karte |
| letzter Schritt gerade erledigt | „Geschafft!“ bis „Schließen“ |
| ausgeblendet oder geschlossen | nichts, zurück über die Hilfe |
| wieder eingeblendet, alles erledigt | Karte mit allen Häkchen und „Schließen“ |

**Woran ein Schritt erkannt wird**
| Schritt | Quelle |
|---|---|
| Fächer | eigene Fach-Zuständigkeit |
| Fragen ansehen | Meldung der Seite (T2) oder eigener Eintrag im Änderungsverlauf der Fragen |
| Nachweis | selbst angelegter Nachweis, jeder Bereich (auch Kopie) |
| Ausprobieren | Start des Testlaufs (T2) oder vorhandener eigener Testlauf |
| Material | eigenes fertiges Material (T4) |

**„Weitermachen“** fragt drei Quellen ab, mischt sie nach „zuletzt bearbeitet“ und liefert höchstens 4:
| Quelle | Was | Führt zu |
|---|---|---|
| Nachweise | selbst angelegt, Entwurf, gewählter Bereich | Detailseite |
| Werkzeugkiste | laufender Ablauf mit eingelesenem Skript · Material mit nicht übernommenem Entwurf | Ablauf · Baukasten |
| Checklisten | offener Durchlauf, mindestens ein Haken, nicht fertig; Zeit des letzten Hakens | Checkliste |

Fällt eine Quelle aus, erscheinen die anderen. Fallen alle aus, fehlt der Abschnitt. Übertragen werden nur Titel, Art, Zeit und Ziel, nie Inhalte. Der Super-Admin sieht „Weitermachen“ auch, mit eigenen Sachen.

### Schnittstellen
| Zweck | Wer |
|---|---|
| Erste Schritte: Stand lesen, ausblenden, einblenden, „Fragen angesehen“ melden | alle Lehrkräfte, nur eigenes Konto |
| Weitermachen: Liste lesen | alle Lehrer-Rollen, nur Eigenes |

Beide kommen in die Freigabeliste für Lehrkräfte; der vorhandene Wächter-Test prüft das. Von außen lässt sich nur „Fragen angesehen“ setzen, die übrigen Schritte erkennt allein der Server.

**Aktuell bleiben:** Der Start fragt beim Öffnen, beim Zurückkehren in den Tab und nach „Einblenden“ neu an. Solange Antworten fehlen, ist dort nichts. Die Karte schiebt beim Erscheinen nur, was unter ihr steht.

### Hilfetexte
- **Eine Datei nur mit Text**, Aufbau wie bei der Werkzeugkiste (PROJ-87). Rund 19 Seiten, dazu eine kleine Zuordnung Adresse → Text.
- **Knopfnamen** werden im Text als solche gekennzeichnet und fett gezeigt.
- **Tests:** jede Seite aus Abschnitt C hat einen Text · Längen und Anzahlen · Wörterliste und verbotene Technik-Wörter · **jeder gekennzeichnete Knopfname kommt wörtlich in der Oberfläche vor**. So veraltet die Hilfe nicht unbemerkt.
- **Gegenlesen:** Aus der Datei entsteht eine Leseseite unter `docs/vorschau`, die du am Stück lesen kannst.

### Absicherung
- Server: Schritte je Rolle, Erkennung je Quelle, bleibt abgehakt, Ausblenden und Zurückholen, Reihenfolge und Grenze 4, nur Eigenes, Ausfall einer Quelle
- Oberfläche: Hilfe öffnet nie von selbst, schließt beim Seitenwechsel, Fokus zurück, Esc-Reihenfolge, kein Knopf ohne Text, Ausblenden mit „Rückgängig“ und bei Fehler
- Datenbank: Probe zum Einspielen (eigene Zeile ja, fremde nein, Azubi nein; Ansehen ändert „zuletzt bearbeitet“ nicht)

### Bauschritte (je ein Commit)
1. **Hilfe (Frontend):** Knopf, Feld, Schublade und zwei Mustertexte (Start, Nachweis-Detailseite). Vorschaubild zur Freigabe.
2. **Alle Hilfetexte** mit Tests und Leseseite. Du liest gegen.
3. **Start (Frontend):** Erste Schritte und Weitermachen, Begrüßungsfenster und Linkliste entfallen.
4. **Backend:** Tabelle, Feld, beide Schnittstellen, Merken beim Testlauf. Du spielst die Migration ein, vor dem Livegang.
5. Plan abhaken (B10, B16), DESIGN.md um die Hilfe-Regel ergänzen.

### Risiken
- **Seitenkopf auf rund 25 Seiten:** Eine Änderung wirkt überall. Gegenmittel: Vorschaubild in Schritt 1 bei 375, 1024 und 1440 px, mit langem Titel und zwei Aktionen.
- **Textmenge:** Die Qualität hängt an den Texten. Gegenmittel: eigener Bauschritt und Gegenlesen.
- **Ein Nachweis oder Material, das vor der nächsten Rückkehr auf den Start wieder gelöscht wird,** war nie abgehakt und zählt nicht. Bewusst so, sonst müssten viele Stellen einzeln melden.

### Pakete
Keine neuen.

## Implementation Notes (Frontend)

### Schritt 1 – gebaut am 2026-12-01, Vorschaubild zur Freigabe
- **Gebaut:** Knopf „Hilfe“ im gemeinsamen Seitenkopf, Feld rechts (ab 1024 px) bzw. Schublade von unten, zwei Mustertexte (Start, Nachweis-Detailseite; die Fragen eines Nachweises erben sie).
- **Dateien:** `src/lib/hilfe-seiten.ts` (Adresse → Text, immer geladen), `src/lib/hilfe-texte.ts` (nur Text, erst beim ersten Öffnen geladen), `src/components/admin/hilfe/` (Knopf, Feld, Inhalt, Tests). Der offene Zustand liegt im `WorkspaceProvider` (Adresse, auf der geöffnet wurde).
- **Seitenkopf:** Nur Seiten mit Hilfetext bekommen den neuen Aufbau, dort dürfen die Aktionen umbrechen. Alle anderen Seiten sind unverändert.
- **Nebenbei:** Der Druck-Innenabstand im Rahmen heißt jetzt `print:!p-0`, sonst hätte der neue Abstand neben dem Feld beim Drucken gewonnen.
- **Vorschau:** `docs/vorschau/proj140-hilfe.png` (echte Bausteine, Beispieldaten; Menü und Kopfzeile sind Platzhalter). 375 px ohne Überlauf. Bei 1024 px bricht ein sehr langer Titel neben zwei Aktionen auf fünf Zeilen um.
- **Geprüft:** `tsc`, ESLint (geänderte Dateien) und `build` ohne Fehler, 10 neue Tests. Gesamtlauf: 5348 grün, 1 wackeliger Test (`bulk-account-import`, „warnt beim Neuladen“), allein dreimal 20/20 grün. **Nicht im Browser geprüft.**
- **Noch offen:** Werkzeugkiste je Reiter (T5) und die übrigen Texte (Schritt 2), „Erste Schritte wieder einblenden“ in der Hilfe der Startseite (Schritt 3). Der Start-Text wird in Schritt 3 an den neuen Start angepasst.

### Schritt 2 – gebaut am 2026-12-01, Gegenlesen durch den Nutzer offen
- **Gebaut:** 21 Hilfetexte für alle Seiten aus Abschnitt C. Die Beiträge im Lehrerzimmer (auch Schreiben und Bearbeiten), die einzelne Checkliste und die Fragen eines Nachweises erben. Seiten nur für den Super-Admin, Druckansichten, Abläufe, Baukasten und Aktennotiz haben keinen Text.
- **Werkzeugkiste (T5):** Die Seite nennt ihren Reiter über `hilfe` am `AdminPageHeader`. Ein offenes Feld folgt dem Reiterwechsel.
- **Tests:** `src/lib/hilfe-texte.test.ts` prüft Seiten, Längen und Anzahlen, Wörterliste, Technik-Wörter und jeden gekennzeichneten Namen. Die Wörterliste (`begriffe.test.ts`) liest die Datei jetzt auch. Die Text-Hilfen der drei Wächter liegen gemeinsam in `src/test/sichtbare-texte.ts`.
- **Grenze des Knopf-Tests:** Er prüft, dass ein Name irgendwo in der Oberfläche steht, nicht auf welcher Seite. Die Zuordnung zur richtigen Seite ist einmal von Hand geprüft. Zeichen wie ⋯ und der Stift sind Symbole und nicht gekennzeichnet.
- **Leseseite:** `docs/vorschau/proj140-hilfetexte.html`, neu erzeugen mit `npm run hilfe:leseseite`.
- **Texte je Rolle:** Es gibt eine Fassung für alle. Sie beschreibt, was die Rolle Lehrkraft sieht; was nur der Super-Admin darf, ist so benannt.
- **Fund (nicht geändert):** Beim Löschen einer Übungsprüfung sagt die Rückfrage, sie werde dauerhaft gelöscht. Tatsächlich kommt sie in den Papierkorb. Die Hilfe beschreibt das tatsächliche Verhalten.

## QA Test Results
_To be added by /qa_

## Deployment
_To be added by /deploy_
