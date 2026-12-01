# PROJ-140: Erste Schritte und „?“-Hilfe (Phase 6, Teil 3a)

## Status: Deployed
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

### Schritt 2 – gebaut am 2026-12-01, vom Nutzer freigegeben
- **Gebaut:** 21 Hilfetexte für alle Seiten aus Abschnitt C. Die Beiträge im Lehrerzimmer (auch Schreiben und Bearbeiten), die einzelne Checkliste und die Fragen eines Nachweises erben. Seiten nur für den Super-Admin, Druckansichten, Abläufe, Baukasten und Aktennotiz haben keinen Text.
- **Werkzeugkiste (T5):** Die Seite nennt ihren Reiter über `hilfe` am `AdminPageHeader`. Ein offenes Feld folgt dem Reiterwechsel.
- **Tests:** `src/lib/hilfe-texte.test.ts` prüft Seiten, Längen und Anzahlen, Wörterliste, Technik-Wörter und jeden gekennzeichneten Namen. Die Wörterliste (`begriffe.test.ts`) liest die Datei jetzt auch. Die Text-Hilfen der drei Wächter liegen gemeinsam in `src/test/sichtbare-texte.ts`.
- **Grenze des Knopf-Tests:** Er prüft, dass ein Name irgendwo in der Oberfläche steht, nicht auf welcher Seite. Die Zuordnung zur richtigen Seite ist einmal von Hand geprüft. Zeichen wie ⋯ und der Stift sind Symbole und nicht gekennzeichnet.
- **Leseseite:** `docs/vorschau/proj140-hilfetexte.html`, neu erzeugen mit `npm run hilfe:leseseite`.
- **Texte je Rolle:** Es gibt eine Fassung für alle. Sie beschreibt, was die Rolle Lehrkraft sieht; was nur der Super-Admin darf, ist so benannt.
- **Fund (nicht geändert):** Beim Löschen einer Übungsprüfung sagt die Rückfrage, sie werde dauerhaft gelöscht. Tatsächlich kommt sie in den Papierkorb. Die Hilfe beschreibt das tatsächliche Verhalten.

### Schritt 3 – gebaut am 2026-12-01, Vorschaubild zur Freigabe
- **Gebaut:** „Erste Schritte“ (unter „Zu erledigen“) und „Weitermachen“ (unter „Läuft gerade“). Die feste Linkliste samt `ADMIN_HOME_ACTIONS` ist weg, ebenso Begrüßungsfenster und `/api/profile/teacher-welcome` (T10; das Feld im Profil bleibt stehen).
- **Hilfe auf dem Start:** „Erste Schritte wieder einblenden“ erscheint nur, wenn die Karte ausgeblendet ist, nie für den Super-Admin. Der Start-Text beschreibt jetzt den neuen Start.
- **„Fragen ansehen“ (T2):** Die Lerninhalte melden ihr Öffnen einmal je geladener App; nach einem Fehlschlag beim nächsten Öffnen erneut.
- **Vorschau:** `docs/vorschau/proj140-start.png` (echte Bausteine, Beispieldaten, ohne Menü und Kopfzeile; 375, 1440 hell, 1440 dunkel mit „Geschafft!“). Am Bild gefunden und behoben: Die Trennlinien-Farbe überschrieb den Strich am nächsten Schritt; am Handy standen die Knöpfe nicht bündig.
- **Nicht im Browser geprüft.** Ohne Schritt 4 gibt es beide Schnittstellen noch nicht, die Karten fehlen dann. Erst Schritt 4 macht sie sichtbar.

**Vorgabe für das Backend (Schritt 4)** – Typen und Prüfung stehen in `src/lib/erste-schritte.ts` und `src/lib/weitermachen.ts`:

| Aufruf | Inhalt |
|---|---|
| `GET /api/admin/erste-schritte` | `{ ausgeblendet, schritte: [{ id, erledigt }], testlaufNachweisId }`; `faecher` nur für die Rolle Lehrkraft; `testlaufNachweisId` = neuester eigener Nachweis, bei dem ein Testlauf geht, sonst der neueste ungeschlossene ohne Fragen, sonst `null`; `testlaufHindernis` = `null`, `'geschlossen'` oder `'ohne-fragen'` (BUG-1) |
| `POST /api/admin/erste-schritte` | `{ aktion: 'ausblenden' \| 'einblenden' \| 'fragen-angesehen' }` |
| `GET /api/admin/weitermachen` | `{ eintraege: [{ art, id, titel, zuletzt, href }] }`; `art` = `nachweis`, `ablauf`, `seite` oder `checkliste`; höchstens 4; `href` beginnt mit `/admin/` |

- Beim Super-Admin fragt die Oberfläche „Erste Schritte“ nicht an; die Schnittstelle muss ihn trotzdem abweisen.
- Hat noch niemand eine Zeile und ist alles erledigt, liefert `GET` `ausgeblendet: true` (Tabelle „Wann die Karte erscheint“).

## Implementation Notes (Backend)

### Schritt 4 – gebaut am 2026-12-01, Migration eingespielt, Probe bestanden
- **Datenbank:** `supabase/migrations/20261201_proj140_erste_schritte.sql` (Rückweg daneben): Tabelle `erste_schritte` und `graded_assessments.last_edited_at`. Probe: `supabase/tests/proj140_erste_schritte_probe.sql`.
- **Bleibt abgehakt (A3):** Ein Datenbank-Trigger behält den ersten Zeitpunkt. Auch zwei Geräte oder ein direkter Zugriff können einen Schritt nicht leeren.
- **Zuletzt bearbeitet (T3):** Ein Trigger setzt den Zeitpunkt, von Hand geht es nicht. Nicht als Bearbeiten zählen: Ansehen der Auswertung, Beitritte, Konto der Ersteller gelöscht, Vorlage einer Kopie gelöscht. Als Bearbeiten zählen dagegen das automatische Schließen (es ändert den Status; ohne Folge, weil „Weitermachen“ nur Entwürfe zeigt) und das Löschen eines Fachs (seine Nachweise verlieren das Fach, Entwürfe rücken dadurch in „Weitermachen“ nach oben).
- **Schnittstellen:** `GET`/`POST /api/admin/erste-schritte`, `GET /api/admin/weitermachen`, beide in der Freigabeliste (`roles.ts`). Logik in `src/lib/erste-schritte-server.ts` und `src/lib/weitermachen-server.ts`.
- **Testlauf (T2):** Der Start merkt „Als Azubi ausprobieren“. Scheitert das, startet der Testlauf trotzdem.
- **Über die Vorgabe hinaus:** Meldet eine Lehrkraft einen Schritt, bevor sie den Start je geöffnet hat, läuft der volle Abgleich. Sonst sähe eine Bestandslehrkraft, die schon alles erledigt hat, doch „Geschafft!“.
- **Auslegung „Fächer“:** Auch ein Eintrag nur für einen Bereich (ohne Fach) zählt, weil es in Bereichen ohne Fächer nichts anderes gibt.
- **Bereich bei „Weitermachen“:** aus der Bereichsleiste, wie bei „Zu erledigen“.
- **Vor dem Livegang:** Migration einspielen, dann Probe, dann veröffentlichen. Ohne Migration fehlen „Erste Schritte“ und die Nachweise in „Weitermachen“, der Start läuft normal.
- **Nicht im Browser geprüft.** Offen bleibt Schritt 5 (Plan, DESIGN.md).

### Schritt 5 – erledigt am 2026-12-01
- `docs/DESIGN.md`: neuer Abschnitt „Hilfe und Start“. Plan: B10 und B16 abgehakt.

## QA Test Results
**Getestet:** 2026-12-01 · Arbeitsstand (Schritte 3 und 4 noch nicht committet) · QA Engineer (AI)
**Wie:** Code gelesen, automatische Tests, Build, nur lesende Abfragen an der Produktions-Datenbank, Vorschaubilder. **Nicht im Browser geprüft** und keine E2E-Tests (kein Dev-Server auf diesem Rechner). Chrome, Firefox, Safari und die drei Breiten sind damit offen.

### Kriterien
| Abschnitt | Ergebnis |
|---|---|
| A. Erste Schritte (11) | 10 bestanden, 1 mit Fehler (Schritt 4, BUG-1). „Stand nach Rückkehr aktuell“ bestanden, mit Randfall BUG-2 |
| B. Weitermachen (6) | 6 bestanden |
| C. Hilfe (8) | 8 bestanden (Code, Tests, Vorschaubild) |
| D. Texte (3) | 2 bestanden, 1 offen: Der Start-Text wurde nach deiner Freigabe geändert und braucht noch einmal dein Gegenlesen |
| E. Absicherung (2) | 1 bestanden, 1 offen: B10 und B16 sind im Plan noch nicht abgehakt (Bauschritt 5, ebenso DESIGN.md) |

**Gesamt: 27 von 30 bestanden, 1 mit Fehler, 2 offen.**

### Edge Cases
Alle 13 durchgesehen, kein Fehler. Beim gelöschten Eintrag zeigt die Nachweis-Seite wie bisher „konnte gerade nicht geladen werden“ statt „nicht gefunden“ (bestand vorher). Zusätzlich gefunden: BUG-1 bis BUG-4.

### Datenbank (Produktion, nur gelesen)
- [x] **Die Migration ist eingespielt.** Tabelle, Zeilenschutz, Rechte (`anon` keine, `authenticated` lesen/anlegen/ändern), Löschen mit dem Konto, beide Trigger: wie in der Datei.
- [x] Beide vorhandenen Nachweise haben `last_edited_at` = Anlegedatum; beide Trigger sind aktiv; keine Reste der Probe.
- [x] Spalten und Verknüpfungen, die die neuen Schnittstellen abfragen, gibt es; die Verbindung Nachweis → Übungsprüfung ist eindeutig.
- [x] **Probe** vom Nutzer ausgeführt (2026-12-01): T1–T9 alle wie erwartet, alles zurückgerollt.
- Derzeit 20 Lehrkräfte, keine hat alles erledigt. Alle 20 sehen die Karte.

### Sicherheit
- [x] Ohne Anmeldung 401, Azubi 403, Super-Admin bei „Erste Schritte“ 403
- [x] Nur Eigenes: Zeilenschutz und zusätzlich Bedingung auf das eigene Konto in jeder Abfrage, auch beim Super-Admin
- [x] Von außen nur drei Aktionen (`strict`), keine Schritte frei setzbar über die Schnittstelle. Direkt an der Datenbank kann eine Lehrkraft nur ihre eigenen Häkchen setzen (harmlos)
- [x] Keine Inhalte, kein Prompt und keine technischen Fehlertexte in den Antworten; `no-store`
- [x] Ziele in „Weitermachen“ nur unter `/admin/`; Titel werden als Text ausgegeben (kein XSS)
- Keine Mengenbegrenzung an `POST`. Unkritisch: höchstens eine Zeile je Konto.

### Automatische Tests
- `tsc` und `build` ohne Fehler; ESLint für die geänderten Dateien 0 Fehler, 17 Warnungen (auch aus bestehendem Code).
- Gesamtlauf: 5497 grün, 1 rot: `baukasten-editor.test.tsx`, „Wechsel zu ‚Ausprobieren‘ vor dem Neubau“ (20 s Zeitgrenze). Einzeln zweimal grün. Nicht von PROJ-140 berührt (wackelig). Ein Lauf der ganzen Datei allein hing länger als 5 Minuten und wurde abgebrochen; Ursache nicht untersucht.
- Die 9 Testdateien zu PROJ-140 und Umfeld allein: 291 grün. Neue Unit-Tests waren nicht nötig.
- Leseseite der Hilfetexte ist aktuell. `proj140-start.png` zeigt am nächsten Schritt noch einen hellen Zusatzrand, den der Code nicht mehr hat.

### Fehler
#### BUG-1: Schritt 4 sagt „Lege erst einen Nachweis an“, obwohl es einen gibt
- **Schwere:** Medium
- **Schritte:** Lehrkraft hat nur geschlossene Nachweise → Start. Schritt 3 ist abgehakt, Schritt 4 gesperrt mit „Lege erst einen Nachweis an.“
- **Erwartet:** Ein passender Satz („Dein Nachweis ist geschlossen. Lege einen neuen an.“). Laut Kriterium ist der Schritt nur gesperrt, solange es keinen eigenen Nachweis gibt.
- **Betroffen:** In der Produktion sind derzeit alle Nachweise geschlossen, es trifft also vom ersten Tag an eine Lehrkraft. Ursache: `src/lib/erste-schritte.ts`, `schrittZeilen`.
- **Priorität:** vor dem Livegang

#### BUG-2: „Fragen ansehen“ kann bei sehr schneller Rückkehr noch offen sein
- **Schwere:** Low (aus dem Code abgeleitet, nicht nachgestellt)
- **Schritte:** Lerninhalte öffnen und sofort zurück auf den Start, bevor die Meldung gespeichert ist. Das Häkchen erscheint erst beim nächsten Neulesen.
- **Ursache:** Die Meldung läuft nicht durch die Warteschlange, auf die der Start wartet, und löst danach kein Neulesen aus (`use-erste-schritte.ts`).

#### BUG-3: Fokus geht nach „Ausblenden“ und „Schließen“ verloren
- **Schwere:** Low
- **Schritte:** Karte mit der Tastatur ausblenden. Der Knopf verschwindet, der Fokus springt an den Seitenanfang.

#### BUG-4: Automatisches Schließen zählt doch als Bearbeiten
- **Schwere:** Low, ohne sichtbare Folge („Weitermachen“ zeigt nur Entwürfe)
- **Ursache:** Beim automatischen Schließen ändert sich auch `status`; ausgenommen ist nur `auto_closed_at`. Die Notiz zu Schritt 4 behauptet das Gegenteil. Notiz berichtigen genügt. Ebenso: Wird ein Fach gelöscht, gelten seine Entwürfe als gerade bearbeitet.

### Ergebnis
- **Fehler:** 4 (0 Critical, 0 High, 1 Medium, 3 Low) · **Sicherheit:** keine Befunde
- **Bereit für den Livegang: noch nicht.** Kein Fehler blockiert, es fehlen aber: BUG-1, Bauschritt 5, Gegenlesen des Start-Texts. Danach genügt eine kurze Nachprüfung. Browser-Durchgang (Laptop und Handy) nach dem Livegang.

### Behoben am 2026-12-01 (nachgeprüft, siehe unten)
| Fehler | Lösung |
|---|---|
| BUG-1 | Der Server meldet mit `testlaufHindernis`, warum kein Testlauf geht. Nur geschlossene Nachweise: gesperrt mit „Bei geschlossenen Nachweisen geht kein Testlauf. Lege einen neuen an.“ Nur Entwürfe ohne Fragen (gleiche Ursache): Der Knopf führt zum Entwurf, dazu „Dein Nachweis braucht zuerst mindestens eine Frage.“ „Lege erst einen Nachweis an.“ steht nur noch, wenn es keinen eigenen gibt. |
| BUG-2 | Die Meldung läuft durch dieselbe Warteschlange wie „Ausblenden“. Der Start liest erst danach, eine schon offene Karte liest neu. |
| BUG-3 | Nach „Ausblenden“ und „Schließen“ liegt der Fokus auf dem Knopf „Hilfe“. Dort holt man die Karte zurück. |
| BUG-4 | Notiz zu Schritt 4 berichtigt. Code und Datenbank unverändert, keine neue Migration. |

Geprüft: `tsc` und `build` ohne Fehler, ESLint der geänderten Dateien 0 Fehler (2 Warnungen aus bestehendem Code), Gesamtlauf 5506 von 5506 grün. Nicht im Browser geprüft.

### Nachprüfung am 2026-12-01 (Commit `3bf2c81`)
**Wie:** Code gelesen, Tests, Build, eine lesende Abfrage an der Produktions-Datenbank. Nicht im Browser geprüft, keine E2E-Tests (kein Dev-Server auf diesem Rechner). Geprüft hat dieselbe Sitzung, die die Fehler behoben hat.
- [x] BUG-1, BUG-2, BUG-3: behoben, je mit Test. BUG-4: Notiz stimmt mit der Datenbank überein.
- [x] Bauschritt 5: DESIGN.md ergänzt, B10 und B16 abgehakt (Kriterium E erfüllt).
- [x] `tsc`, `build` ohne Fehler, ESLint 0 Fehler, 5506 von 5506 Tests grün, Leseseite aktuell.
- [x] Produktion: Tabelle mit Zeilenschutz (3 Regeln), `anon` ohne Rechte, beide Trigger aktiv, `last_edited_at` Pflicht. Alte Schnittstelle und Begrüßungsfenster ohne Reste im Code.
- [x] Sicherheit: Die neue Abfrage zu Schritt 4 ist ebenfalls auf das eigene Konto begrenzt. Keine Befunde.
- [ ] Offen: Ob der Nutzer den Start-Text und die zwei Sätze aus BUG-1 gegengelesen hat, ist nicht bestätigt. Livegang vom Nutzer beauftragt.

#### BUG-5: Eine hängende Meldung hält die Karte zurück
- **Schwere:** Low (aus dem Code abgeleitet, Folge der Lösung zu BUG-2)
- **Schritte:** Lerninhalte öffnen, die Verbindung bleibt ohne Fehler hängen, zurück auf den Start. Die Karte erscheint erst, wenn die Anfrage endet. Nie ein falscher Stand; der übrige Start ist nicht betroffen.

**Ergebnis:** 29 von 30 Kriterien bestanden, 1 offen (Gegenlesen). 0 Critical, 0 High, 0 Medium, 1 Low offen (BUG-5). **Bereit für den Livegang: ja.**

## Deployment
- **Datum:** 2026-12-01
- **App:** https://spedilern.vercel.app, Commit `809af24`, Deployment `spedilern-eggiai44m`. Migration vorher eingespielt, keine neuen Umgebungsvariablen, keine neuen Pakete.
- **Zum Zurückrollen:** `spedilern-gq6dmdx74` (die Datenbank kann bleiben, sie ist nur ergänzt)
- **Ohne Anmeldung geprüft:** Start und Lerninhalte leiten zum Login; beide neuen Schnittstellen (auch `POST`) antworten 401.
- **Im Browser geprüft (Chrome, 1100 px breit, Hell, Super-Admin, nichts gespeichert):** „Hilfe“ im Seitenkopf, Feld öffnet mit Start-Text und schließt mit Esc, „Weitermachen“ zeigt vier eigene Einträge mit Art und Zeit, keine Karte „Erste Schritte“ für den Super-Admin. Keine Konsolenfehler nach Start der Aufzeichnung.
- **Noch offen:** „Erste Schritte“ mit einem Lehrkraft-Konto (Häkchen, Ausblenden, Wieder einblenden), Handy-Schublade mit Wischen, ab 1280 px, Dunkel, Safari, Firefox. Gegenlesen von Start-Text und den zwei Sätzen aus BUG-1. BUG-5 (Low).
