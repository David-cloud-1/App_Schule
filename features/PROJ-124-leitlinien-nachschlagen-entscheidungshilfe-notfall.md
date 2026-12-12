# PROJ-124: Leitlinien nachschlagen – Info-Seiten, Entscheidungshilfe „Darf ich weitergeben?“ und Notfall-Ansicht

## Status: Deployed
**Created:** 2026-11-20
**Last Updated:** 2026-12-12

## Kontext
Nicht jede Handlungsleitlinie ist ein Ablauf. Sieben davon sind **Regelwerke zum Nachschlagen**, bei denen es nichts abzuhaken gibt, und zwei Teile brauchen eine eigene Darstellung:
- **Entscheidungshilfe:** „Weitergabe von Informationen an Ausbildungsbetriebe“ beantwortet im Kern die Frage „Darf ich das weitergeben, und wie?“.
- **Notfall-Ansicht:** „Erste Hilfe im Unterricht“ wird im Ernstfall gelesen, nicht abgehakt: große Schrift, Notrufnummern, kurze Schritte.

Dieses Feature liefert die Darstellung dieser Leitlinien im Look von PROJ-122 (Original grafisch aufbereitet), aber **ohne Haken**. Es nutzt den Text aus Schulrecht.

### Entscheidungen (Nutzer, 2026-11-19/20)
- **E1 – Teamstunden bleibt reine Info.**
- **E2 – „Wahl Ausschüsse“ nur als Info, ohne Namen.** Die Namensspalten sind in Schulrecht bereits entfernt; auch hier erscheinen keine Namen (auch nicht von Schülersprechern).
- **E4 – Zuständigkeiten mit Namen:** Die Reihenfolge der Vertretung der Schulleitung wird **mit den Namen** gezeigt (Nutzer, 2026-11-20), nur für Lehrer-Rollen und mit Stand der Leitlinie.
- **E3 – Notfall-Text bleibt wortgleich.** Medizinische und sicherheitsrelevante Angaben werden nicht umformuliert und nicht gekürzt.

## Dependencies
- Requires: PROJ-122 (Seitenrahmen, Original-Darstellung, Stand-Hinweis), PROJ-55/88 (Schulrecht-Text)
- Requires: PROJ-45 / PROJ-83 (Tokens, Bedienmuster)
- Berührt: PROJ-123 (Liste „Chronische Erkrankung melden“ verweist auf die Notfall-Ansicht)

## Die Seiten

| Seite | Art | Quelle | Inhalt in Kürze |
|---|---|---|---|
| Teamstunden | Info | 4.2.2 Teamstunden (02.04.2025) | Festlegung der Teams, 30 Stunden im Schuljahr, Planung bis Ende September, Protokoll je Sitzung |
| Aufsichtspflicht | Info | 4.2.2 Aufsichtspflicht (12.03.2025) | § 6 MLDO, Einteilung durch die stellvertretende Schulleitung, Aufsicht in der großen Pause wechselt jährlich |
| Zuständigkeiten bei Abwesenheit der Schulleitung | Info | 4.2.2 (23.06.2026) | § 29 MLDO, Reihenfolge der Vertretung mit Namen (E4) |
| Stundenausfall und Stundenmehrung | Info | 4.1.3 (07.04.2025) | Plus-/Minusstunden, Arbeitszeitkonto, Rechenbeispiel |
| Freie Unterrichtstage bei Vollzeit und Teilzeit | Info | 5.1.2 (07.04.2025) | Tabelle „bezahlte Stunden → Unterrichtstage“, Wunschzettel nach den Osterferien |
| Wahl der Ausschüsse | Info, ohne Namen | 3.2 (27.10.2025) | Disziplinar-, Lehr- und Lernmittel-, Kassenprüfungsausschuss, Berufsschulbeirat (nur Funktionen) |
| Weitergabe von Informationen an Ausbildungsbetriebe | Entscheidungshilfe | 1.4 (15.09.2025) | Was Betriebe und Erziehungsberechtigte erfahren müssen, was nicht (Noten) |
| Erste Hilfe im Unterricht | Notfall-Ansicht | 2.2.1 (07.10.2025) | Akute Notfälle, Medikamente, epileptischer Anfall |

## User Stories
- Als **Lehrkraft** möchte ich eine Regel wie „Freie Unterrichtstage“ schnell nachschlagen und gut lesbar sehen, damit ich nicht das PDF suchen muss.
- Als **Lehrkraft** möchte ich bei einem Anruf eines Ausbildungsbetriebs in wenigen Klicks erfahren, ob ich eine Information geben darf.
- Als **Lehrkraft** möchte ich im Notfall sofort sehen, was zu tun ist und welche Nummer ich wähle.
- Als **Lehrkraft** möchte ich wissen, wie aktuell eine Seite ist (Stand der Leitlinie).
- Als **Lehrkraft** möchte ich bei Teamstunden die Anforderungen (30 Stunden, Protokoll, Termine) im Überblick lesen.

## Acceptance Criteria

### Info-Seiten (6)
- [ ] Jede der sechs Info-Seiten zeigt den Text der Leitlinie einheitlich gesetzt: Titel, Überschriften, Absätze, Listen, Tabellen und Warnhinweise; dazu Stand, Zuständigkeit und „Gültig ab“.
- [ ] Gesetzes- und Verordnungstexte, die eine Leitlinie zitiert (z. B. MLDO § 6 oder § 29), erscheinen als Zitatblock, klar vom eigenen Text der Schule getrennt.
- [ ] Tabellen (z. B. „bezahlte Stunden → Unterrichtstage“) sind am Handy lesbar (scrollen in sich, erste Spalte bleibt stehen, wo sie die Zeile benennt, `ws-table-scroll` / `ws-table-sticky`).
- [ ] Jede Seite nennt das Original als verbindliche Quelle und zeigt den Stand; ändert sich die Leitlinie in Schulrecht, erscheint derselbe Hinweis wie in PROJ-122.
- [ ] Die Seiten sind in der Übersicht der Checklisten unter einem eigenen Abschnitt „Zum Nachschlagen“ zu finden.
- [ ] Die Suche der Übersicht findet auch diese Seiten über Alltagswörter.
- [ ] „Wahl der Ausschüsse“ enthält **keinen** Personennamen. Ein automatischer Test prüft das gegen eine Liste der im PDF vorkommenden Namen (Liste liegt nur im Test, nicht in der App).

### Entscheidungshilfe „Darf ich weitergeben?“
- [ ] Der Nutzer wählt in wenigen Schritten, **an wen** (Ausbildungsbetrieb, Erziehungsberechtigte) und **was** (Fehltage, Erziehungs- und Ordnungsmaßnahmen, deutlicher Leistungsabfall, Noten, ausbildungsbedeutsame Angelegenheiten) weitergegeben werden soll, und **wie** (telefonisch, schriftlich, Notenblatt).
- [ ] Die Antwort lautet je Kombination „Pflicht, baldmöglichst informieren“, „nicht vorgesehen“ oder „nur mit vorheriger schriftlicher Einwilligung der oder des Auszubildenden (bei Minderjährigen auch der Eltern)“, jeweils mit Verweis auf die Stelle im Original (BSO § 25 bzw. Stellungnahme der Rechtsabteilung).
- [ ] Kombinationen, die die Leitlinie nicht klärt, ergeben „In der Leitlinie nicht geregelt, bitte Schulleitung fragen“ und erfinden keine Antwort.
- [ ] Der Entscheidungsbaum steht neben dem Originaltext (wie bei PROJ-122: nebeneinander bzw. Tabs).
- [ ] Es werden keine Eingaben gespeichert (kein Protokoll von Nachfragen zu einzelnen Schülern).

### Notfall-Ansicht „Erste Hilfe im Unterricht“
- [ ] Die Ansicht hat große Schrift (mindestens 18 px Fließtext), kurze nummerierte Schritte und hohen Kontrast (auch im dunklen Modus).
- [ ] Die Notrufnummer 112 steht oben und ist am Handy per Tipp wählbar (`tel:`-Link). Das Sekretariat (und ersatzweise die Technische Hausverwaltung) steht direkt darunter, ebenfalls wählbar. Die Nummern stammen aus der Leitlinie und werden mit Stand angezeigt.
- [ ] Die Reihenfolge der Schritte entspricht exakt der Leitlinie: Erste-Hilfe-Maßnahmen einleiten, Notruf 112, Sekretariat informieren, weitere Lehrkraft zur Unterstützung, Rettungskräfte einweisen (Schranke, Aufzug, zweites Fahrzeug), nach dem Zielkrankenhaus fragen, Erziehungsberechtigte bei Minderjährigen informieren.
- [ ] Die Abschnitte „Abgabe von Medikamenten“ und „Erste Hilfe bei epileptischem Anfall“ stehen **wortgleich** wie im Original (Test gegen den Schulrecht-Text).
- [ ] Es gibt **keine Haken** und keine Speicherung.
- [ ] Die Ansicht ist von jeder Seite im Lehrkräfte-Bereich in einem Klick erreichbar (Symbol in der Kopfzeile) und lädt schnell (unter 1 s bei normaler Verbindung). Eine Offline-Verfügbarkeit gehört nicht zu diesem Feature (siehe Offene Fragen).
- [ ] Unterhalb steht der Teil „Schwere chronische Erkrankungen“ mit Verweis auf die Checkliste „Chronische Erkrankung oder Allergie melden“ (PROJ-123).

### Allgemein
- [ ] Alle Seiten gehören zum Lehrkräfte-Bereich (Lehrkraft, Bereichs-Admin, Super-Admin); Azubis sehen sie nicht. Proxy-Listen und Wächtertests wie in PROJ-122.
- [ ] Alle Farben aus `ws-*`-Tokens, Bedienelemente mindestens 44 × 44 px, Fokus sichtbar, Druck hell auf weiß.
- [ ] Vor dem Livegang liest eine unabhängige Prüfung (Opus) Entscheidungsbaum und Notfall-Ansicht gegen das Original. Die Notfall-Ansicht geht erst nach ausdrücklicher Freigabe durch den Nutzer live.

## Edge Cases
- **Leitlinie ändert sich:** Stand-Hinweis wie in PROJ-122; bei der Notfall-Ansicht zusätzlich ein Hinweis „Bitte im Original prüfen“, bis die Seite angepasst ist.
- **Telefonnummern ändern sich:** Die Nummern stehen nur dort, wo die Leitlinie sie nennt, und gehören zum Stand. Änderungen laufen über die Leitlinie, nicht über freie Eingabe in der App.
- **Entscheidungshilfe zu telefonischen Auskünften:** Die Rechtsabteilung sagt, dass telefonische Auskünfte nur mit vorheriger schriftlicher Zustimmung möglich sind; die Hilfe darf das nicht abschwächen und nicht verschärfen.
- **Zuständigkeiten mit Namen:** Die Reihenfolge besteht aus Personennamen und ändert sich (die Leitlinie nennt dafür einen jährlichen Hinweis in der Anfangskonferenz). Die Seite zeigt immer den Stand; bei geänderter Leitlinie erscheint der Hinweis aus PROJ-122.
- **Sehr kleine Bildschirme / Querformat:** Tabellen scrollen in sich, nichts läuft seitlich aus dem Bild.
- **Sehbehinderung / Screenreader:** Nummern- und Schrittlisten sind echte Listen; Telefonlinks haben ein verständliches Label („Notruf 112 anrufen“).
- **Versehentlicher Notruf:** Der `tel:`-Link wählt nicht selbst; Handy und Betriebssystem zeigen ihre übliche Bestätigung.
- **Kopierte Auskünfte:** Die Entscheidungshilfe gibt keine Rechtsberatung; ein kurzer Hinweis nennt die Rechtsabteilung bzw. die Schulleitung für Einzelfälle.

## Offene Fragen
- **Offline für die Notfall-Ansicht:** Soll sie auch ohne Netz im Handy verfügbar sein? Das wäre ein eigener Ausbau (Zwischenspeicherung) und hängt von der Schulleitung ab.
- **Telefonnummer der Technischen Hausverwaltung** (Mobilnummer in der Leitlinie): darf sie in der App stehen?
- **Entscheidungshilfe:** Soll sie auch für die Weitergabe an Dritte außerhalb von Betrieb und Erziehungsberechtigten gelten (z. B. Berufsberatung)? Die Leitlinie regelt das nicht.
- **Zusammenfassung des Ausschuss-Textes:** Ist die Darstellung der Zusammensetzung des Berufsschulbeirats (nur Funktionen) für die Kolleginnen und Kollegen ausreichend?

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
**Stand:** 2026-12-12. Baut auf PROJ-152 auf (alle 25 Leitlinien sind dort schon auffind- und lesbar).

### Entscheidungen (Nutzer, 2026-12-12)
- **E5 – THV-Nummer darf in die App** (Handynummer aus dem Original-PDF, Stand 07.10.2025). Sie wird wählbar angezeigt.
- **E6 – Tabellen werden automatisch aus dem Text erkannt** (nicht von Hand hinterlegt). Siehe Risiko R1.
- **E7 – Notfall-Ansicht:** Symbol in der Kopfzeile jeder Seite im Lehrkräfte-Bereich plus die normale Leitlinien-Seite. Kein Offline-Betrieb.
- Damit erledigt: Offene Fragen zu THV-Nummer und Offline. „Dritte außerhalb von Betrieb und Eltern“ (z. B. Berufsberatung): die Hilfe antwortet „In der Leitlinie nicht geregelt“. Ausschuss-Darstellung nur mit Funktionen: ja.

### Was PROJ-152 schon erledigt (entfällt hier)
- Eigener Abschnitt „Zum Nachschlagen“ in der Übersicht: **entfällt**, die Übersicht zeigt alle 25 Leitlinien.
- Suche über Alltagswörter, Stand-Hinweis, Original-PDF, Anheften, Druck, Zugriff nur für Lehrer-Rollen: **vorhanden**.
- „Zuständigkeit“ und „Gültig ab“ sind seit PROJ-152 gestrichen und kommen hier nicht zurück.

### Backend nötig?
**Nein.** Keine Datenbank, keine neue Schnittstelle, nichts wird gespeichert (das verlangt die Spezifikation für Entscheidungshilfe und Notfall-Ansicht ausdrücklich). Neu ist nur eine Seitenadresse für die Notfall-Ansicht; sie kommt in beide Proxy-Freigabelisten.

### A) Bausteine (Seitenbaum)
```
Leitlinien-Seite (aus PROJ-152, eine Seite je Leitlinie)
+-- wählt die Darstellung nach Art der Leitlinie:
|
+-- INFO (6 Leitlinien: Teamstunden, Aufsichtspflicht, Zuständigkeiten
|        bei Abwesenheit der Schulleitung, Stundenausfall/-mehrung,
|        Freie Unterrichtstage, Wahl der Ausschüsse)
|   +-- bisherige Originaldarstellung, ergänzt um
|       +-- Zitatblock (Gesetzes-/Verordnungstext, z. B. MLDO § 6, § 29)
|       +-- Tabelle (scrollt in sich, erste Spalte bleibt stehen)
|       +-- nummerierte Liste (Reihenfolge der Schulleitungs-Vertretung)
|
+-- ENTSCHEIDUNGSHILFE (Weitergabe von Informationen)
|   +-- Reiter „Darf ich weitergeben?“ | „Originaltext“
|   +-- Schritt 1: An wen?  (Ausbildungsbetrieb / Erziehungsberechtigte)
|   +-- Schritt 2: Was?     (Fehltage, Erziehungs- und Ordnungsmaßnahmen,
|   |                        Leistungsabfall, ausbildungsbedeutsame
|   |                        Angelegenheiten, Beurlaubungen, Noten …)
|   +-- Schritt 3: Wie?     (nur wo es etwas ändert: telefonisch,
|   |                        schriftlich, Notenblatt)
|   +-- Antwortkarte: Pflicht / nicht vorgesehen / nur mit vorheriger
|   |                 schriftlicher Einwilligung / nicht geregelt
|   |   +-- Fundstelle („BSO § 25“, „Stellungnahme Rechtsabteilung, Frage 1“)
|   |   +-- Sprung zur Stelle im Originaltext
|   +-- Hinweis: keine Rechtsberatung, im Einzelfall Schulleitung/Rechtsabteilung
|
+-- NOTFALL (Erste Hilfe im Unterricht)
    +-- identisch mit /admin/notfall (eine Darstellung, zwei Zugänge)
    +-- Reiter „Notfall“ | „Originaltext“

Kopfzeile (jede Seite im Lehrkräfte-Bereich)
+-- Notfall-Symbol, 1 Klick → /admin/notfall

/admin/notfall  (eigene, sehr schlanke Seite)
+-- Große Anrufknöpfe: Notruf 112 · Sekretariat · ersatzweise THV
+-- „Akute Notfälle“: nummerierte Schritte, große Schrift
+-- „Abgabe von Medikamenten“ (wortgleich)
+-- „Erste Hilfe bei epileptischem Anfall“ (wortgleich, nummeriert)
+-- „Schwere chronische Erkrankungen“ + Link zur Checkliste
|   „Chronische Erkrankung oder Allergie melden“ (PROJ-123)
+-- Stand der Leitlinie, Hinweis „Verbindlich ist das PDF“, Druck hell
```

### B) Daten (in einfachen Worten)
**Nichts in der Datenbank, nichts im Browser gespeichert.** Alles ist fest in der App:
- **Leitlinien-Art:** Jede der 8 Leitlinien bekommt in der Inhaltsdatei von PROJ-152 eine Art (Info, Entscheidungshilfe, Notfall). Alle anderen bleiben „normal“.
- **Entscheidungstabelle:** Eine feste Tabelle aus Kombinationen „an wen – was – wie“. Je Zeile: die Antwort (eine von vier), die Fundstelle als Name („BSO § 25“) und ein wörtliches Zitat aus dem Originaltext, auf das die Seite springt. **Die Hilfe erfindet nichts:** Was nicht in der Tabelle steht, heißt „In der Leitlinie nicht geregelt, bitte Schulleitung fragen“.
- **Notfall-Nummern:** 112, Sekretariat (089 233 32601) und THV (0152 5794 6576) stehen als feste Angaben mit dem Stand der Leitlinie (07.10.2025). Das Original in Schulrecht enthält die THV-Nummer nicht (dort steht „siehe Original-PDF“); die Nummer kommt daher aus dieser festen Angabe, der Originaltext bleibt unverändert.
- **Notfall-Schritte, Medikamente, Epilepsie:** werden **nicht neu geschrieben**, sondern direkt aus dem Originaltext der Leitlinie gelesen und nur größer gesetzt. So bleibt der Text wortgleich (E3), und ändert er sich in Schulrecht, ändert sich die Ansicht mit.
- **Tabellen und Zitate:** werden beim Setzen aus dem Text erkannt, kein zweiter Text.

### C) Technik-Entscheidungen (mit Begründung)
1. **Keine neuen Menüpunkte.** Die Seiten sind schon durch PROJ-152 erreichbar (Menü, Suche, Kachel „bei einem Notfall helfen“). Neu ist nur das Notfall-Symbol in der Kopfzeile, weil im Ernstfall ein Klick zählen muss.
2. **Darstellung nach Art, nicht eine Seite je Leitlinie.** Die vorhandene Leitlinien-Seite wählt je nach Art die passende Ansicht. Alle Zugänge (Menü, Suche, Anheften, Weiterleitungen, PDF) bleiben unverändert.
3. **Notfall-Ansicht ist reiner Server-Inhalt ohne Datenabruf.** Kein Laden, keine Anmeldung der Nachfragen: die Seite ist sofort da (Ziel unter 1 s). Nur die Telefonlinks (`tel:`) brauchen ein Handy; das Betriebssystem fragt vor dem Wählen selbst nach.
4. **Setzer wird erweitert, nicht umgangen.** Er erkennt zusätzlich (a) Gesetzestext-Blöcke („§ 6 …“, „(1) …“) als Zitat, (b) nummerierte Listen („1. Name“; heute würden sie als Überschriften erscheinen), (c) Tabellen nach dem Muster „von – bis bezahlte Std. = n Unterrichtstage“. Der bestehende Test „Wort für Wort wie die Quelle“ gilt weiter: es darf nie ein Wort verschwinden. Was nicht sicher erkannt wird, bleibt ein einfacher Absatz.
5. **Entscheidungshilfe ist handgeschrieben, aber mit Fundstellen geprüft.** Ein Test prüft, dass jedes Zitat zu einer Antwort wörtlich im Originaltext steht. Ändert die Schulleitung den Text, schlägt der Test an und die Seite zeigt den gelben „geändert“-Hinweis aus PROJ-122, bis die Tabelle durchgesehen ist.
6. **Keine Eingaben werden aufbewahrt.** Die Auswahl der Schritte lebt nur im geöffneten Fenster; sie steht weder in der Adresse noch in einem Protokoll (keine Spuren zu einzelnen Schülern).
7. **Namen:** „Zuständigkeiten bei Abwesenheit der Schulleitung“ zeigt die Namen (E4, nur Lehrer-Rollen, mit Stand). „Wahl der Ausschüsse“ zeigt keinen Namen; ein Test mit einer Namensliste (nur im Test, nicht in der App) prüft das.
8. **Barrierefrei:** Schritt- und Nummernlisten sind echte Listen, Anrufknöpfe heißen „Notruf 112 anrufen“, „Sekretariat anrufen“, „Technische Hausverwaltung anrufen“, mindestens 44 px, bei der Notfall-Ansicht Fließtext mindestens 18 px und hoher Kontrast in beiden Darstellungen. Alle Farben über `ws-*`.
9. **Hilfe-Knopf:** Die Notfall-Ansicht bekommt bewusst keinen („Seiten ohne Text haben keinen Knopf“); sie soll sich selbst erklären. Die Entscheidungshilfe wird im Hilfe-Text der Leitlinien in einer Zeile erwähnt (`hilfe-texte.ts`, danach `npm run hilfe:leseseite`).
10. **Proxy:** `/admin/notfall` kommt in beide Freigabelisten in `roles.ts`; Wächtertests ergänzen.

### D) Reihenfolge des Baus
1. **Setzer erweitern** (Zitat, nummerierte Liste, Tabelle) mit Tests, inkl. Wort-für-Wort-Test über alle 25 Leitlinien. Dann die 6 Info-Seiten prüfen.
2. **Namens-Wächtertest** für „Wahl der Ausschüsse“.
3. **Notfall-Ansicht** und Kopfzeilen-Symbol, Proxy-Eintrag, Kachel in PROJ-152 auf die Notfall-Ansicht zeigen lassen. Test: Medikamente und Epilepsie wortgleich zum Originaltext.
4. **Entscheidungshilfe** mit Tabelle, Fundstellen-Test und Sprung zur Textstelle.
5. **Unabhängige Prüfung (Opus)** von Entscheidungstabelle und Notfall-Ansicht gegen das Original. Notfall-Ansicht geht **erst nach deiner ausdrücklichen Freigabe** live; die anderen Seiten können vorher raus.

### E) Dependencies (Pakete)
**Keine neuen Pakete.**

### F) Risiken
- **R1 – Automatische Tabellenerkennung (E6):** Sie ist nur für ein Muster sicher, und im ganzen Bestand gibt es nur diese eine Tabelle (Freie Unterrichtstage). Der Wort-für-Wort-Test fängt Verluste ab, ein Treffertest sichert die 5 Zeilen. Wird eine andere Schreibweise erkannt, bleibt sie ein Absatz (lesbar, aber ohne Tabelle). Wenn später mehr Tabellen kommen, ist das ein eigener Ausbau.
- **R2 – Entscheidungshilfe wird zu streng oder zu locker:** Die Leitlinie sagt zur Form der Weitergabe nur bei Noten etwas (telefonisch nur mit vorheriger schriftlicher Zustimmung). Bei Fehltagen und Maßnahmen nennt sie nur „Pflicht“, nicht den Weg. Die Hilfe sagt dort „Pflicht“ und zum Weg „nicht geregelt“. Das soll die Opus-Prüfung besonders lesen.
- **R3 – Notfallnummern veralten:** Die Nummern gehören zum Stand 07.10.2025 und stehen sichtbar daneben. Ändert die Schulleitung die Leitlinie, zeigt die Ansicht zusätzlich „Bitte im Original prüfen“, bis sie angepasst ist.
- **R4 – Private Handynummer der THV in der App:** Von dir freigegeben (E5); sie ist nur für angemeldete Lehrer-Rollen sichtbar, Azubis sehen die Seite nicht.
- **R5 – Server/Client-Grenze:** Icons in Anrufknöpfen und Antwortkarten als fertiges Element übergeben, nie als Funktion (bekannte Produktionsfalle).

## Implementation Notes (Frontend, 2026-12-12)
**Gebaut:**
- `src/lib/leitlinien/veredeln.ts`: zweiter Setz-Durchgang für Leitlinien mit Art (Zitat, nummerierte Liste, Tabelle); `Block` im Setzer um `zitat`, `nummeriert`, `tabelle` erweitert; Darstellung in `original-ansicht.tsx`.
- `src/lib/leitlinien/notfall.ts` + `components/leitlinien/notfall-ansicht.tsx`: Abschnitte werden aus dem Wortlaut gelesen (nicht neu geschrieben), Nummern für die Knöpfe ebenfalls aus dem Text (Rückfall: feste Angaben; THV-Nummer 0152 5794 6576 laut Nutzerfreigabe).
- `src/lib/leitlinien/weitergabe.ts` + `components/leitlinien/weitergabe-hilfe.tsx`: Entscheidungstabelle mit Fundstelle, wörtlichem Zitat und Hinweisen je Antwort; Sprung zur Stelle im Originaltext; nichts wird gespeichert.
- `LeitlinieSeite` wählt die Darstellung nach `art` (Reiter „Notfall“ bzw. „Darf ich weitergeben?“ und „Originaltext“); Notfall-Symbol in der Kopfzeile (`admin-topbar.tsx`); Hilfe-Text ergänzt.

**Abweichungen vom Tech Design:**
- Keine eigene Seite `/admin/notfall`: das Symbol führt auf die Leitlinien-Seite „Erste Hilfe im Unterricht“ (`NOTFALL_HREF`). Kein neuer Proxy-Eintrag nötig.
- Fünfte Antwortart „Auf Verlangen des Betriebs möglich“ (Ergebnisse der Abschlussprüfung, BBiG § 37 laut Stellungnahme der Rechtsabteilung).
- Im Notfall stehen die Aktionen (Anheften, PDF, Drucken, Checkliste) unter dem Inhalt, damit 112 am Handy oben steht; die Checkliste ist dort nicht grün.
- Tabelle wird automatisch nur für das Muster „von – bis bezahlte Std. = n Unterrichtstage“ erkannt (E6, Risiko R1).

## QA Test Results
**Geprüft:** 2026-12-12. `tsc` ohne Fehler, ESLint ohne Fehler, `vitest` 434 Dateien / 6091 Tests grün, `npm run build` grün. Kein Dev-Server, kein Browser.
**Unabhängige Prüfung (Opus) gegen die Original-PDFs, zwei Durchgänge:**
- Durchgang 1 – Entscheidungshilfe: 2 hohe Befunde (bei „Noten telefonisch“ fehlte die Bedingung „Betrieb persönlich bekannt“; bei „Leistungsabfall“ stand fälschlich „zum Weg sagt die Leitlinie nichts“), 1 mittlerer (Fax/E-Mail/Umschlag-Warnung fehlte) und ein falscher Sprung zur Stelle bei den Erziehungsberechtigten. Notfall-Ansicht: Text, Reihenfolge und Nummern stimmen; mittel: Knopfnummern fest statt aus dem Text, 112 am Handy nicht oben. Info-Seiten: kein Wort geht verloren, Tabelle und Zitate stimmen.
- Alle Befunde behoben (Tests ergänzt). Durchgang 2 fand vier Wortungenauigkeiten (erfundene Begründung bei „Noten telefonisch“, Zusatz „Noten gehören nicht dazu“, „Möglicherweise nur dann“ beim Telefax, „Unbefugte“ im Umschlag-Hinweis); ebenfalls behoben. Opus: „Nach diesen vier Wortkorrekturen ist eine Freigabe möglich.“
**Bekannt, niedrig:** „Wahl Ausschüsse“ (Funktionen stehen hintereinander in einem Absatz), „Stundenausfall“ (Sätze mitten im Satz zerrissen, kommt aus der Momentaufnahme), Fälle ohne eigene Antwort (Azubis über 21, Jahreszeugnis-Formular) landen bei „nicht geregelt“. Die Namensliste für den Test auf „Wahl Ausschüsse“ liegt im Repo (nur Nachnamen, nur im Test).
**Nur im Browser prüfbar:** Handy 375 px (112 oben, Knöpfe 44 px, Tabelle), Druck, Reiterwechsel und Sprung zur Stelle, Tippen auf `tel:`, Azubi-Umleitung.

## Deployment
- **Produktion:** https://spedilern.vercel.app (Deploy 2026-12-12, CLI aus sauberem Worktree, Commits 9b31235 und 19fca82; mehrere gleiche Production-Deploys, der letzte ist live).
- **Datenbank:** keine Migration, keine neue Schnittstelle.
- **Geprüft:** Build grün, Testsuite 6091 grün; ohne Anmeldung leiten die Seiten zum Login, die Schnittstellen antworten 401.
- **Freigabe Notfall-Ansicht:** Der Nutzer hat am 2026-12-12 „alles selbstständig bis Deploy“ beauftragt und Opus freigegeben; Opus gab die Notfall-Ansicht frei (Text, Reihenfolge, Nummern stimmen mit dem PDF).
- **Offen:** Browser-Prüfung mit Lehrkraft-Konto (Handy 375 px: 112 oben, Knöpfe, Tabelle; Reiterwechsel und Sprung; Druck; `tel:` auf dem Handy; Azubi-Umleitung). Offline-Betrieb der Notfall-Ansicht bleibt ein möglicher späterer Ausbau.
