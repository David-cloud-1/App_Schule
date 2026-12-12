# PROJ-123: Checklisten – die übrigen Leitlinien (14 Listen)

## Status: Deployed
**Created:** 2026-11-20
**Last Updated:** 2026-12-11

## Kontext
PROJ-122 liefert das Grundgerüst (Liste, Haken, Durchläufe, Original daneben, Stand-Warnung) und die Pilot-Listen „Dienstreise beantragen“ und „Reisekosten abrechnen“. Dieses Feature bringt die **übrigen 14 Checklisten** auf dieses Gerüst. Es ist reine **Inhaltsarbeit** plus Filter in der Übersicht; am Gerüst ändert sich nichts.

Quellen sind die PDFs in `docs/HLL/` (Stand 2026-11-19) und der geprüfte Text in Schulrecht. Eine Liste wird nur aus dem geschrieben, was die Leitlinie ausdrücklich sagt. Was fehlt, wird nicht ergänzt, sondern als offene Frage notiert.

### Entscheidungen (Nutzer, 2026-11-19/20)
- **E1 – Zielgruppe:** Lehrkräfte, Klassenleitungen **und Sekretariat** (sowie Fachbetreuung und Mentor/in, wo die Leitlinie sie nennt). Je Liste steht „Für wen“.
- **E2 – Teilzeit nur in der neuen Fassung** (Januar 2026, digitaler Antrag). Die Fassung von 2025 ist überholt und kommt nicht vor.
- **E3 – Teamstunden bleibt reine Info** (kommt in PROJ-124), keine Checkliste.
- **E4 – Onboarding** hat ein eigenes Feature (PROJ-125), da dort jemand anderes abhakt.
- **E5 – Der Horde-Kalender entfällt** (Nutzer, 2026-11-20): keine Checkliste zu „Eintragung Kalender“ und „Anleitung Horde“. Die Abwesenheit trägt man im Kalender der App ein (PROJ-120).
- **E6 – Fächerbefreiung: beide Fristen nennen.** Leitlinie (15. Oktober) und Formular (10. Oktober) widersprechen sich; der Nutzer weiß es nicht. Die Liste nennt **beide** Daten mit dem Hinweis, dass die Unterlagen Unterschiedliches nennen, und empfiehlt das frühere.
- **E7 – Rollen:** Fachbetreuung und Mentor/in haben Lehrkräfte-Status; das Sekretariat bekommt eine eigene Rolle (siehe PROJ-122).

### Zuschnitt in kleinen Schritten (Nutzer, 2026-12-11)
- **E8 – In Paketen liefern:** Jedes Paket hat 3–4 Listen und geht einzeln live: Claude schreibt die Listen, Opus prüft sie gegen das Original, der Nutzer prüft fachlich, dann folgt der Livegang. Datenbank und Kern bleiben unverändert. Eine Liste besteht aus einer Datei in `src/lib/checklisten/listen/` und je einem Eintrag in `listen/index.ts` und `katalog.ts`. Die Leitlinientexte liegen seit PROJ-122/152 schon in `daten/leitlinien.json`.
- **E9 – Krankmeldung nennt die Adresse** des gemeinsamen Postfachs der Schule. Die Leitlinie verlangt sie ausdrücklich, es ist keine Person. Die Liste trägt den Stand der Leitlinie.
- **E10 – Seit PROJ-152 überholt:** Die eigene Checklisten-Übersicht mit dem Filter „Für wen“ gibt es nicht mehr. Die Übersicht ist `/admin/leitlinien`, und jede Liste hängt an ihrer Leitlinie. „Für wen“ steht nur noch an der Liste selbst. Die Abwesenheit wird **nicht** im App-Kalender eingetragen (PROJ-120), weil die Schule einen anderen Kalender nutzt. Keine Liste verweist dorthin.

| Paket | Listen (Nr. aus der Tabelle unten) | Wann |
|---|---|---|
| 1 – Alltag | 4 Krank- und Gesundmeldung · 5 Mangel melden · 7 Vertretung abgeben | jetzt |
| 2 – Klassenleitung | 11 Attestpflicht · 14 Chronische Erkrankung · 12 Fächerbefreiung | danach |
| 3 – Dienstliches | 6 Teilzeitantrag · 8 Betriebspraktikum · 9 Wahlhelfer · 10 Prüfungswesen | danach |
| 4 – Unterwegs | 13 Klassenfahrt/Erasmus/Auslandspraktikum | danach |
| 5 – Schuljahresende | 1 Zeugnisse · 2 Abschlussfeier · 3 Klassentagebuch | bis spätestens Mai 2027 |

## Dependencies
- Requires: PROJ-122 (Grundgerüst, Varianten, Durchläufe, Stand-Warnung)
- Berührt: PROJ-55/88 (Schulrecht: Text und Stand), PROJ-120 (Abwesenheitskalender, siehe Offene Fragen)
- Folge: PROJ-126 (Fristen aus Termin) nutzt die hier hinterlegten Fristen

## Die 14 Listen

| # | Liste | Für wen | Quelle (Stand) | Besonderheiten |
|---|---|---|---|---|
| 1 | Zeugnisse abgeben | Klassenleitung | 4.2.4 Zeugniserstellung (06.07.2026) | Frist: spätestens 3 Tage vor Ausgabe. Unterlagen: unterschriebene Zeugnisse, Notenblätter mit Fehlzeiten/Bemerkungen/Unterschrift, Blatt „Kontrolle der Zeugnisse“. Varianten: Jahreszeugnis / Abschlusszeugnis / Entlassungszeugnis; Reiseverkehr / Spedition. Gesiegelte Kopie in den Schülerbogen. Die Regeln (Bemerkungsnummern, Voraussetzungen Entlassungszeugnis, Mittlerer Bildungsabschluss, Urkunde) stehen im Original und in PROJ-124, nicht als Haken. |
| 2 | Abschlussfeier vorbereiten | Klassenleitung | 4.2.1 Zeugnisvergabe/Abschlussfeier (15.06.2026) | Zwei Wochen vorher: Namen und Schnitt der Urkunden-Schüler (Schnitt 1,5 oder besser) an das Sekretariat, Liedwünsche erfragen. Eine Woche vorher: Liedwünsche melden, Zeugnisse im Sekretariat abgeben (werden gesiegelt und unterschrieben). Ablaufplan der Feier als Tabelle im Original. |
| 3 | Klassentagebuch abgeben | Klassenleitung | 4.2.1 Abgabe Klassentagebücher (28.07.2025), mit WebUntis-Jahresabschluss | Abgabe frühestens am letzten Schultag der Klasse. Klarsichtfolien entfernen. Grüne Mappe, **14 Punkte in fester Reihenfolge**. Zweiter Teil: 5 WebUntis-Schritte (offene Stunden prüfen, Abwesenheiten, Klassenbucheinträge, Unterrichtsinhalte, Deckblatt; „gesamtes Schuljahr“ auswählen). |
| 4 | Krank- und Gesundmeldung | Lehrkraft | 4.2.1 Krank-/Gesundmeldung Personal (30.04.2025) | Nur schriftlich an das Postfach der Schule, Eingang bis 07:30 Uhr. Ab Tag 4 Attest ans Sekretariat (bei Kopie/Scan das Original unaufgefordert nachreichen). Wenn möglich Arbeitsaufträge für die Vertretung mitschicken. Krankmeldung gilt bis zur schriftlichen Gesundmeldung. |
| 5 | Mangel an die Hausverwaltung melden | Lehrkraft | 4.2.1 Meldung Mängel THV (22.09.2025) | Foto machen, Mail an die Technische Hausverwaltung mit Raum, Entstehungsdatum und Foto. Welche Mängel gemeldet werden können, steht als Hinweis dabei. |
| 6 | Teilzeitantrag stellen | Lehrkraft; Schulleitung | 4.1.3 Lehrkräfte – Anträge und Stundenmeldungen (26.01.2026) | Antrag am Verwaltungsrechner im Sekretariat, Link aus dem E-Mail-Konto öffnen. Nach Genehmigung per E-Mail an die Schulleitung, **keine Unterschrift nötig**. Nach dem 20. Oktober wird der Antrag mit der Stundenmeldung angepasst. |
| 7 | Vertretung abgeben (außerordentlich) | Lehrkraft | 4.2.1 außerordentliche Befreiung/Vertretungen (31.03.2025) | Absprache mit der Schulleitung, Formular ausfüllen und unterschreiben, Genehmigung durch die Schulleitung. Hinweis: Die Stunden werden bei der vertretenden Person als Mehrarbeit abgerechnet und müssen im Schuljahr wieder eingebracht werden. |
| 8 | Betriebspraktikum für Lehrkräfte | Lehrkraft; Sekretariat | 4.2.1 Betriebspraktikum für Lehrkräfte (08.04.2025) | Sekretariat fragt per Mail ab, die ersten Meldungen bekommen die Zusage, Warteliste möglich. Mindestens acht volle Arbeitstage. **Kein Antrag vorher**; die Bestätigung des Betriebs zeitnah im Sekretariat abgeben. In der unterrichtsfreien Zeit: Entlastung von einer Jahreswochenstunde. |
| 9 | Freier Tag für Wahlhelfer/innen | Lehrkraft | 4.2.1 Umsetzung freie Tage für WahlhelferInnen (12.03.2025) | Nachweise über die Wahlteilnahme zeitnah im Sekretariat abgeben; Antrag über das Sekretariat bei der Schulleitung. Wahlsonntag: ein Tag Ausgleich, Rest als Mehrarbeit; Wahlmontag und Schulung getrennt geregelt; höchstens 3 Wahltage ins nächste Schuljahr. Die Rechenregeln stehen im Original. |
| 10 | Teilnahme am Prüfungswesen melden | Fachbetreuung; Lehrkraft | 4.2.1 Verfahren externe Prüfungen (08.12.2021) | Vertretungen vorher absprechen und den Vertretungsplanern mitteilen. Liste der teilnehmenden Lehrkräfte (Wann, Wohin, Wer, Ausfall) spätestens **zwei Wochen vorher** an die Schulleitung. Ausfallende Stunden zählen nicht als Minusstunden. |
| 11 | Außerordentliche Attestpflicht anordnen | Klassenleitung | 1.3.1 Außerordentliche Attestpflicht (12.11.2025) | Vier Schritte: Formular ausfüllen, Schüler/in aushändigen und gegenzeichnen lassen, in WebUntis bei den Stammdaten eintragen, Kopie in den Schülerbogen. Voraussetzung: gehäufte Fehlzeiten oder Zweifel an der Erkrankung; gilt bis Schuljahresende. Atteste innerhalb von zehn Tagen. |
| 12 | Fächerbefreiung/Wahlunterricht erfassen | Klassenleitung | 1.3.1 Fächerbefreiungen/Wahlunterricht (09.09.2024) + Formular | Voraussetzungen je Befreiung prüfen (Variante: Deutsch / Religion–Ethik / Sport / ungünstige Zugverbindung). Anträge gesammelt an die stellvertretende Schulleitung. Befreiungen im Notenblatt und in WebUntis eintragen. **Zwei Fristen (E6):** Leitlinie 15. Oktober, Formular 10. Oktober; beide stehen in der Liste. |
| 13 | Klassenfahrt, Erasmus-Fahrt oder Auslandspraktikum planen | Lehrkraft; Sekretariat | 2.1 Voraussetzungen Klassenfahrt, Erasmus, Auslandspraktika (SJ25/26) | Varianten: Klassenfahrt / Erasmus / Auslandspraktikum. Teilnehmerlisten (auch Nichtteilnehmende bei Klassenfahrten) vorlegen und im Sekretariat hinterlegen; Genehmigung durch die Schulleitung; Zeiträume (nicht zwischen Osterferien und Ende Juni; Erasmus höchstens eine Fahrt zwischen Oster- und Pfingstferien; Praktika dort gar nicht); mindestens 80 % der Klasse. Verweist auf „Dienstreise beantragen“ und „Reisekosten abrechnen“ (PROJ-122). |
| 14 | Chronische Erkrankung oder Allergie melden | Lehrkraft; Sekretariat; Klassenleitung | 2.2.1 Erste Hilfe im Unterricht (07.10.2025) + Formular | Sechs Schritte: Information am ersten Schultag, Formular vom Sekretariat, Abgabe im Sekretariat, Information an die Klassenleitung, Information an das Lehrerteam durch die Klassenleitung, Ablage im Schülerbogen. Der Notfallteil („Akute Notfälle“, Epilepsie) ist **keine** Checkliste, sondern eine Notfall-Ansicht (PROJ-124). |

## User Stories
- Als **Klassenleitung** möchte ich beim Zeugnisabgeben eine Liste mit Frist und Unterlagen sehen, damit ich nichts vergesse.
- Als **Klassenleitung** möchte ich beim Klassentagebuch die 14 Mappenpunkte in der richtigen Reihenfolge abhaken.
- Als **Lehrkraft** möchte ich bei Krankheit schnell sehen, wohin und bis wann ich mich melde.
- Als **Sekretariat** möchte ich zu den Abläufen, an denen ich beteiligt bin (z. B. Praktikum, Teilnehmerlisten), meine Schritte sehen.
- Als **Lehrkraft** möchte ich in der Übersicht nach „Für wen“ filtern, damit ich nur meine Listen sehe.
- Als **Fachbetreuung** möchte ich bei Prüfungen die Frist für die Teilnehmerliste im Blick haben.

## Acceptance Criteria

### Übersicht
> Seit PROJ-152 überholt (E10): Jede neue Liste erscheint auf der Seite ihrer Leitlinie unter `/admin/leitlinien`. Die Suche dort findet sie über die Suchwörter der Leitlinie. Die drei Punkte unten entfallen.
- [ ] (entfällt) Die Übersicht zeigt alle 16 Listen (2 aus PROJ-122 plus 14 hier) und lässt sich nach „Für wen“ filtern (`AdminSegmented` bis 4 Werte, sonst Dropdown: Alle, Lehrkraft, Klassenleitung, Sekretariat, Fachbetreuung).
- [ ] (entfällt) Zusätzlich eine Gruppierung oder Sortierung nach Anlass (z. B. „Schuljahresende“, „Unterwegs“, „Krank und Abwesenheit“) – Gruppennamen aus dem Alltag, nicht nach QF-Nummern.
- [ ] (entfällt) Die Suche der Übersicht findet Listen auch über Alltagswörter („Attest“, „Zeugnis“, „Reise“).

### Inhalt jeder Liste
- [ ] Jede Liste enthält **nur** Schritte, Fristen und Hinweise, die in der Quelle stehen. Ein automatischer Test oder eine Prüfliste belegt jeden Schritt mit der Fundstelle (Absatz im Original).
- [ ] Jede Liste hat Titel, „Für wen“, Stand der Quelle und Verweis auf das Original (aus PROJ-122).
- [ ] Reihenfolgen, die die Leitlinie vorgibt (z. B. die 14 Punkte der Klassentagebuch-Mappe), stehen **in genau dieser Reihenfolge** und mit denselben Bezeichnungen.
- [ ] Varianten (siehe Tabelle) werden zu Beginn abgefragt; Listen ohne Varianten starten sofort.
- [ ] Bedingte Schritte erscheinen nur in der passenden Variante (z. B. Entlassungszeugnis nur bei Abschlusszeugnissen).
- [ ] Regelwerk, das kein Schritt ist (Bemerkungsnummern, Rechenbeispiele, Voraussetzungen), steht im Original-Tab bzw. in PROJ-124, nicht als Haken.
- [ ] Verknüpfungen: „Zeugnisse abgeben“ verweist auf „Abschlussfeier vorbereiten“ (Leitlinie nennt das), „Klassenfahrt planen“ auf „Dienstreise beantragen“ und „Reisekosten abrechnen“.

### Qualität
- [ ] Alle 14 Listen werden vor dem Livegang von einer unabhängigen Prüfung (Opus) gegen das Original gelesen; Befunde stehen in der Spezifikation (analog PROJ-88).
- [ ] Der Nutzer prüft jede Liste fachlich (Dienstweg stimmt, Zuständigkeiten aktuell).
- [ ] Personenbezogene Daten (Namen, E-Mail, Telefon) stehen nicht fest in den Listen; die Funktion („Technische Hausverwaltung“, „Sekretariat“) genügt. Ausnahme nur, wenn die Leitlinie ausdrücklich eine Adresse verlangt (z. B. gemeinsames Postfach der Schule), dann mit Stand.
- [ ] Alle Listen bestehen dieselben Barrierefreiheits-, Kontrast- und Druck-Kriterien wie in PROJ-122.

## Edge Cases
- **Leitlinie fehlt oder ist überholt:** Die Fassung der Teilzeit-Leitlinie von 2025 wird nicht verwendet. Fehlt zu einer Liste die Quelle (z. B. Reisekostenabrechnung), entsteht keine Liste, nur eine offene Frage.
- **Widersprüche in den Leitlinien** (z. B. Frist 15. oder 10. Oktober bei Fächerbefreiungen): Die Liste nennt beide Angaben mit dem Hinweis „In den Unterlagen steht Unterschiedliches“ (E6), bis die Schulleitung entschieden hat; dann bleibt nur eine Angabe.
- **Leitlinie beschreibt Altes:** Die Liste folgt dem Wortlaut der Leitlinie und trägt einen Hinweis, bis die Leitlinie aktualisiert ist. Der Horde-Kalender ist ein bekanntes Beispiel; er bekommt keine Liste (E5).
- **Mehrere Rollen in einer Liste** (Klassenleitung gibt ab, Sekretariat siegelt): Die Liste führt nur die Schritte der angesprochenen Person; Schritte anderer stehen als Hinweis („Das Sekretariat siegelt und unterschreibt“).
- **Frist schon vorbei beim Start:** Die Liste zeigt die Frist als Text; berechnet wird erst in PROJ-126.
- **Jährlich wiederkehrende Listen** (Zeugnisse, Klassentagebuch): „Neu starten“ pro Schuljahr; alte Durchläufe bleiben als Verlauf.
- **Nummernlücken oder Tippfehler im Original:** werden nicht still korrigiert, sondern bei der Prüfung gemeldet.

## Offene Fragen
- **Fächerbefreiung:** Welche Frist gilt, 15. oder 10. Oktober? Bei der stellvertretenden Schulleitung klären; danach nur noch eine Angabe in der Liste.
- **Leitlinien zum Horde-Kalender in Schulrecht:** „Eintragung Kalender“ und „Anleitung Horde“ stehen noch in der Suche. Entfernen oder mit Hinweis behalten? (kleine Änderung an Schulrecht, nicht Teil dieses Features)
- **Gemeinsames Postfach** der Schule (Krankmeldung): Darf es in der Liste stehen, oder soll nur „Postfach der Schule“ stehen?
- **Sekretariat:** Die Rolle wird separat gebaut (PROJ-122). Bis dahin sehen alle Lehrer-Rollen auch die Listen für das Sekretariat.
- **Zeugniserstellung:** Die Seite 3 (Abschlusszeugnisse) ist vor allem Regelwerk. Soll sie ganz in PROJ-124 (Nachschlagen) liegen oder bleibt ein kleiner Prüfschritt „Voraussetzungen geprüft“ in der Liste?

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
_Stand 2026-12-11. Gilt für alle fünf Pakete, gebaut wird Paket für Paket (E8)._

### Überblick in einem Absatz
Es wird **nichts Neues gebaut, nur Inhalt nachgezogen**. Das Gerüst aus PROJ-122 (Haken, Durchläufe, Varianten, Original daneben, Stand-Warnung) und die Leitlinien-Seiten aus PROJ-152 tragen alle 14 Listen ohne Umbau. Jede Liste ist eine feste Datei in der App; Haken landen wie bisher privat in der Datenbank. Datenbank, Schnittstellen und Python-Kern bleiben unverändert.

### A) Seiten und Bausteine
```
/admin/leitlinien                      (Übersicht aus PROJ-152, unverändert)
+-- Karte je Leitlinie
|   +-- Hinweis „Checkliste vorhanden“ + Fortschritt (kommt automatisch, sobald eine Liste an der Leitlinie hängt)
|
/admin/leitlinien/[slug]               (Seite einer Leitlinie, unverändert)
+-- „Auf einen Blick“, Original, Checkliste(n) der Leitlinie
    +-- Checklisten-Seite (PROJ-122): Varianten · Schritte · Hinweise · Frist als Text · Original daneben · Neu starten · Verlauf
```
**Wirklich neu ist nur:** 14 Listen-Dateien (je eine) und die Eintragung jeder Liste an zwei Stellen (Katalog der Kennungen, Liste der Listen). Keine neue Seite, kein neuer Baustein. Eine Liste kann mehrere Quellen haben (z. B. „Zeugnisse abgeben“ nutzt zwei Leitlinien, „Chronische Erkrankung“ Leitlinie plus Formular).

### B) Daten
- **Inhalt der Listen:** fest in der App (wie PROJ-122, E4). Pro Liste: Kennung, Titel, Beschreibung, „Für wen“, Quellen mit Prüfsumme und Stand, Varianten, Hinweise, Schritte. Jeder Schritt hat eine feste, nie umbenannte Kennung, optional Zusatzzeile und Frist als Text, die Varianten, in denen er gilt, und einen **Textanker** (wörtliche Wendung im Original, damit „Im Original ansehen“ zur Stelle springt).
- **Haken und Durchläufe:** unverändert privat in der Datenbank. Die Datenbank prüft nur die Form der Kennung, **keine Migration nötig**. Pro Liste und Person ein offener Durchlauf; „Neu starten“ archiviert.
- **Jährlich wiederkehrende Listen** (Zeugnisse, Klassentagebuch): „Neu starten“ pro Schuljahr, alte Durchläufe bleiben im Verlauf.
- Keine Freitexte, keine Namen oder Telefonnummern in den Listen. Einzige Ausnahme: die Adresse des gemeinsamen Schul-Postfachs bei der Krankmeldung (E9), mit Stand.

### C) Besonderheiten je Paket
| Paket | Worauf zu achten ist |
|---|---|
| 1 Alltag | Krankmeldung: Eingang bis 07:30 Uhr, Attest ab Tag 4, Gesundmeldung schriftlich. Mangel melden: Hinweistext, welche Mängel gemeldet werden können, bleibt Hinweis. Vertretung: Mehrarbeit-Hinweis. Keine Varianten. |
| 2 Klassenleitung | Fächerbefreiung: Variante je Befreiung; **beide Fristen** (15. und 10. Oktober) mit Hinweis auf den Widerspruch (E6). Chronische Erkrankung: sechs Schritte, der Notfallteil bleibt draußen (PROJ-124). Mehrere Rollen: Schritte anderer nur als Hinweis. |
| 3 Dienstliches | Teilzeit: nur Fassung Januar 2026 (E2), „keine Unterschrift“ als Hinweis. Betriebspraktikum: „kein Antrag vorher“. Wahlhelfer: Rechenregeln bleiben im Original. Prüfungswesen: Frist „zwei Wochen vorher“. |
| 4 Unterwegs | Varianten Klassenfahrt/Erasmus/Auslandspraktikum; Zeiträume und 80 %-Regel als Hinweise; „Weiter mit“ zu Dienstreise und Reisekosten. |
| 5 Schuljahresende | Zeugnisse: Varianten (Zeugnisart × Reiseverkehr/Spedition), bedingte Schritte; verweist auf Abschlussfeier. Klassentagebuch: **14 Mappenpunkte in genau der Reihenfolge und mit den Bezeichnungen des Originals**, dazu 5 WebUntis-Schritte. |

### D) Sicherungen (wie PROJ-122, gelten automatisch)
- Test: Prüfsumme jeder Quelle gleicht der Momentaufnahme; wird eine Leitlinie geändert, schlägt er fehl, bis die Liste geprüft ist.
- Test: Jeder Textanker steht wörtlich im Original.
- Test: Schritt-Kennungen sind eindeutig und die Katalog-Einträge stimmen mit den Listen überein (vorhandene Tests erweitern, falls sie die Kennungen nicht schon abdecken).
- Im Betrieb: gelber Hinweis, wenn Schulrecht den Text inzwischen geändert hat.
- Rechte, Datenschutz, Druck, Kontrast: wie PROJ-122, keine neuen Freigaben nötig.

### E) Tech-Entscheidungen
| Entscheidung | Warum |
|---|---|
| Pakete statt alles auf einmal (E8) | Jede Liste braucht fachliche Prüfung durch dich; kleine Pakete lassen sich prüfen und früh nutzen. |
| Kein Umbau am Gerüst | Alle 14 Listen passen in das bestehende Modell (Varianten, bedingte Schritte, Hinweise, Weiter-mit). Sollte eine Liste etwas nicht abbilden können, wird das gemeldet und nicht still umgangen. |
| Keine Übersicht/Filter in diesem Feature | PROJ-152 liefert Übersicht und Suche; Suchwörter der Leitlinien werden bei Lücken dort ergänzt. |
| Nur Wortlaut der Leitlinie | Jeder Schritt hat eine Fundstelle; was fehlt, wird Frage, nicht Ergänzung. |

### F) Bauschritte und Modellwahl (je Paket)
1. **`/frontend` (Listen schreiben) – Sonnet:** Listen-Dateien, Einträge, Test-Anpassung. `/backend` entfällt.
2. **Abgleich gegen das Original – Opus**, Befunde in diese Spec.
3. **Fachliche Prüfung – du:** Dienstweg und Zuständigkeiten aktuell?
4. **`/qa` kurz – Sonnet:** Tests, Build, ein Blick auf Varianten und Druck; **`/deploy`**.

### G) Dependencies
Keine neuen Pakete, keine Migration, kein Kern-Deploy.

## Implementation Notes
### Paket 1 – Alltag (gebaut 2026-12-11, noch nicht live)
- Neue Listen: `krank-und-gesundmeldung` (4 Schritte), `mangel-melden` (2 Schritte), `vertretung-abgeben` (5 Schritte), alle ohne Varianten. Dateien in `src/lib/checklisten/listen/`, Einträge in `listen/index.ts` und `katalog.ts`.
- Abweichung: Der Katalog-Test verlangte bisher mindestens eine Variante je Liste; er erlaubt jetzt Listen ohne Varianten.
- **Opus-Abgleich (2026-12-11) eingearbeitet:** „ausschließlich schriftlich“ wörtlich übernommen; Gesundmeldung „bis 07:30 Uhr“ statt „Eingang bis“; paul@-Hinweis ergänzt; Formular bei der Vertretung als „kann beantragt werden“ statt Pflicht; „Fach/Klasse“ als „in dem Fach bzw. der Klasse“; Amtsdeutsch „Entstehungsdatum“ umformuliert. Alle Textanker stehen wörtlich im Original.
- **Offene Fragen an den Nutzer (Paket 1):**
  1. Vertretung: Wohin geht das Formular nach der Unterschrift? Ist es Pflicht oder genügt die Absprache? Wo findet man es?
  2. Vertretung: „Fach/der Klasse“ – beides oder eines?
  3. Krankmeldung: Gilt 07:30 Uhr nur am ersten Tag? Wann ist die Gesundmeldung fällig? „Ab Tag 4“ nach Kalender- oder Arbeitstagen?
  4. Mängel: Gibt es eine Funktionsadresse der Hausverwaltung, die in die App darf? Was gilt für Mängel außerhalb der Liste (Beamer, Heizung, IT)?
- Offen vor dem Livegang: fachliche Prüfung durch den Nutzer, danach `/qa` kurz und `/deploy`.
  → erledigt, live seit 2026-12-11 (siehe Deployment).

### Paket 2 – Klassenleitung (geschrieben 2026-12-11 mit Opus, live)
- Neue Listen: `attestpflicht-anordnen` (4 Schritte, 4 Hinweise, keine Varianten), `faecherbefreiung-erfassen` (5 Varianten, 13 Schritte, 3 Hinweise), `chronische-erkrankung-melden` (3 Rollen als Varianten, 6 Schritte, 6 Hinweise). 141 Tests und Typprüfung grün.
- **Abweichungen:** Fächerbefreiung hat eine fünfte Variante „Wahlunterricht“ (die Leitlinie unterscheidet sie). Bei der chronischen Erkrankung wählt man zu Beginn die eigene Rolle (Lehrkraft, Sekretariat, Klassenleitung), weil mehrere Rollen beteiligt sind. Der Titel lautet „Schwere chronische Erkrankung erfassen“, so nennt es die Leitlinie.
- **E6 umgesetzt:** Der Hinweis nennt 10. Oktober (Formular, Seite 1 des PDFs) und 15. Oktober (Leitlinie), sagt „In den Unterlagen steht Unterschiedliches“ und empfiehlt den 10. Oktober. Der Hinweis hat keinen Anker, weil das Formular keine eigene Quelle ist.
- **Offene Fragen an den Nutzer (Paket 2):** Wo liegt das Attest-Formular, und ab wann laufen die zehn Tage? · Stimmt „stellvertretende Schulleitung“ als Empfänger? · Gelten die allgemeinen Voraussetzungen auch für Sport? · Gibt es für die Zugverbindung einen Antrag, und wer bekommt die Nachweise? · Sollen die Schritte aus dem Formular hinein (Stellungnahme Betrieb, Stellungnahme Klassenleitung bei Deutsch, Genehmigung Schulleitung, Kenntnisnahme der Schülerin/des Schülers)? · Wer informiert am ersten Schultag wen, und wer legt im Schülerbogen ab? Sind Allergien mitgemeint?


### Paket 3 – Dienstliches (geschrieben 2026-12-12, Opus-Abgleich eingearbeitet, live)
- Neue Listen (alle ohne Varianten): `teilzeitantrag-stellen` (4 Schritte, 5 Hinweise, nur Fassung Januar 2026), `betriebspraktikum-lehrkraefte` (4 Schritte, 3 Hinweise), `wahlhelfer-freier-tag` (2 Schritte, 3 Hinweise; Rechenregeln nur als Kurzhinweis, Rest im Original), `pruefungsteilnahme-melden` (4 Schritte, 3 Hinweise).
- Eingearbeitet: Warteliste als „kann“ statt Pflicht; „am Ende des Schuljahres“ beim Übertrag; Einstiegshinweis zum digitalen Teilzeitantrag; Höchstzahl der Lehrkräfte beim Prüfungswesen; Paarformen statt Sternchen.
- Abweichung: Betriebspraktikum zeigt nur die Schritte der Lehrkraft (Zielgruppe „Lehrkraft“); was das Sekretariat tut, steht als Hinweis.
- **Offene Fragen an den Nutzer (Paket 3):** Teilzeit: Wird der Antrag erst mit der Schulleitung besprochen und genehmigt und dann gesendet, oder ist die Genehmigung das Weiterleiten nach dem Senden? · Praktikum: Muss man sich aktiv auf die Warteliste setzen lassen? · Wahlhelfer: Werden bei mehr als 3 Wahltagen nur die Tage über 3 oder alle gutgeschrieben? Worauf bezieht sich der Antrag (freier Tag, Mehrarbeit oder beides)? · Prüfungswesen: Gilt die Reihenfolge Liste → Schulleitung entscheidet → Vertretungen? Wer gibt die Liste ab (Fachbetreuung oder jede Lehrkraft)? Heißt „max. 2 Wochen im Vorfeld“ „spätestens“ oder „frühestens“?

### Pakete 4 und 5 – Unterwegs und Schuljahresende (geschrieben 2026-12-12 mit Opus, zweiter Opus-Durchgang eingearbeitet)
- Neue Listen: `klassenfahrt-planen` (Varianten Klassenfahrt/Erasmus/Auslandspraktikum, Zeiträume und 80 % als Hinweise, Teilnehmerlisten als Schritte, `weiter` zu „Dienstreise beantragen“), `zeugnisse-abgeben` (Varianten Jahres-/Abschlusszeugnis; Jahreszeugnis: drei Tage vor der Ausgabe, Abschlusszeugnis: eine Woche vor der Feier im Sekretariat; `weiter` zu „Abschlussfeier vorbereiten“), `abschlussfeier-vorbereiten` (zwei Wochen / eine Woche vorher), `klassentagebuch-abgeben` (Folien entfernen → 5 WebUntis-Schritte → 14 Mappenpunkte in Originalreihenfolge → Abgabe).
- **Abweichungen von der Spec:** Zeugnisse nur zwei Varianten (Reiseverkehr/Spedition und Entlassungszeugnis ändern im Original keine Schritte; sie stehen als Hinweis „im Original“). Beim Klassentagebuch steht WebUntis vor der Mappe, weil die Mappe die Ausdrucke braucht. Der Knopf „Weiter mit …“ erscheint bei Zeugnissen auch bei Jahreszeugnissen.
- **Offene Fragen an den Nutzer:** Zeugnisse: Welche Funktion hat die Person aus „Zeugnisabgabe“? Wer siegelt und legt die Kopie im Schülerbogen ab? Gilt „mehr als 4,0 Stunden“ je Tag oder summiert? Werden bei Abschlusszeugnissen auch Fehlzeiten ermittelt? · Abschlussfeier: Wird das Lied bei der Urkunde auf der Bühne gespielt? · Klassenfahrt: Wie werden Erasmus-Fahrten und Auslandspraktika genehmigt? Welcher „Ordner“ ist bei Änderungen gemeint? Gelten die 80 % auch für Studienfahrten? Soll „weiter“ zur Dienstreise auch bei Erasmus/Praktikum erscheinen? · Klassentagebuch: Wo gibt man es ab (Sekretariat?)?
- Tippfehler im Original (bewusst nicht korrigiert, im Test-/Prüfbericht gemeldet): „des Zeugnissen“, „Absprach“, „teil des Klassentagebuchs“, „hat … nicht erfolgreich beendet hat“.
- `src/lib/leitlinien/anlaesse.ts` verknüpft die neuen Listen nicht mit den Anlässen; die Listen erscheinen trotzdem auf der Seite ihrer Leitlinie.

## QA Test Results
_To be added by /qa_

## Deployment
- **Paket 1 – Alltag:** live 2026-12-11 (https://spedilern.vercel.app), Tag `v1.123.0-PROJ-123`. Keine Migration, kein Kern-Deploy. Build und 136 Tests grün; Browser-Prüfung mit Lehrkraft-Konto offen.
- **Paket 2 – Klassenleitung:** live 2026-12-11, Tag `v1.123.1-PROJ-123`. Keine Migration. Build und 155 Tests grün; Browser-Prüfung offen.
- **Paket 3 – Dienstliches:** live 2026-12-12, Tag `v1.123.2-PROJ-123`. Keine Migration. Build und 179 Tests grün; Browser-Prüfung offen.
- **Pakete 4 und 5 – Unterwegs, Schuljahresende:** live 2026-12-12, Tag `v1.123.3-PROJ-123`. Keine Migration. Build und 212 Tests grün; Browser-Prüfung offen.
- Damit sind alle 14 Listen live. Status „Deployed“; offene fachliche Fragen stehen in den Implementation Notes.
