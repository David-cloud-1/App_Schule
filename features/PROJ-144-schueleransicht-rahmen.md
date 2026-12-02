# PROJ-144: Schüleransicht für Lehrkräfte – Rahmen mit Rückweg (Phase 6, Teil 5)

## Status: Deployed
**Created:** 2026-12-02
**Last Updated:** 2026-12-02

## Ausgangslage
Über „Als Azubi ansehen“ landet eine Lehrkraft auf der Schülerseite. Dort sieht nichts anders aus als sonst, und der Rückweg steckt im Profil-Menü oben rechts auf „Heute“. Dieses Feature schließt den ersten Teil von Befund **B89** aus [docs/plan-uebersichtlichkeit.md](../docs/plan-uebersichtlichkeit.md).

## Dependencies
- Requires: PROJ-44 (Lehrkraft-Rolle), PROJ-45 (Lehrkräfte-Bereich), PROJ-50 (Spielansicht für Lehrkräfte)

## Entscheidungen (2026-12-02)
- **E1 – Rangliste bleibt:** Lehrkräfte stehen weiter unter Pseudonym in der Azubi-Rangliste (möglicher Ansporn). Kann später geändert werden. Der zweite Teil von B89 wird damit bewusst nicht umgesetzt.
- **E2 – Alle Seiten:** Der Hinweis erscheint auch in Quiz, Blitzrunde und Übungsprüfung.
- **E3 – Eigener Spielstand:** Die Lehrkraft spielt weiter mit eigenem XP-Stand, Streak und Betrieb. Keine leere Probe-Ansicht.
- **E4 – „Schwierig“ unverändert:** Die Frage, ob Lehrkraft-Antworten aus der Auswertung fallen sollen, blieb ohne Antwort und ist nicht Teil dieses Features.

## User Stories
- Als Lehrkraft möchte ich auf der Schülerseite erkennen, dass ich die Azubi-Ansicht benutze, damit ich sie nicht mit meinem Arbeitsbereich verwechsle.
- Als Lehrkraft möchte ich von jeder Schülerseite mit einem Klick zurück in den Lehrkräfte-Bereich.
- Als Lehrkraft möchte ich wissen, dass mein Spielstand mein eigener ist, damit ich nicht glaube, so sehe es bei jedem Azubi aus.
- Als Lehrkraft, die selbst mitspielt, möchte ich, dass der Hinweis wenig Platz braucht und beim Spielen nichts verdeckt.
- Als Azubi möchte ich von all dem nichts sehen.

## Acceptance Criteria

### Wer sieht den Hinweis
- [ ] Lehrkraft, Bereichs-Admin und Super-Admin sehen ihn auf jeder Schülerseite, egal ob sie über „Als Azubi ansehen“, die Schnellsuche, einen Link oder die Adresszeile dorthin kamen.
- [ ] Azubis sehen ihn nie, auch nicht kurz beim Laden.
- [ ] Nicht angemeldete Personen sehen ihn nie.

### Wo
- [ ] Auf Heute, Lernen (samt Fach- und Themenseiten), Betrieb/Resort, Shop, Rangliste, Ich, Quiz, Blitzrunde, Übungsprüfung (samt Verlauf) und Leistungsnachweis-Beitritt.
- [ ] Nicht im Lehrkräfte-Bereich, nicht auf öffentlichen Links (`/s/…`), nicht auf Anmelde-, Registrierungs-, Passwort- und Namensseiten, nicht in Druckansichten.

### Aussehen und Text
- [ ] Schmale Leiste oben mit dem Text „Du siehst die App wie ein Azubi“ und dem Knopf „Zurück“.
- [ ] Wo der Platz reicht, steht dabei „mit deinem eigenen Spielstand“. Am Handy darf der Zusatz entfallen; die Leiste bleibt einzeilig ab 320 px Breite.
- [ ] Die Leiste lässt sich nicht wegklicken.
- [ ] Sie bleibt beim Scrollen sichtbar und verdeckt nichts: keine Kopfzeile, keinen Zurück- oder Abbrechen-Knopf, keine Zeitanzeige, keine Antwort und kein „Weiter“.
- [ ] Sie folgt dem Stil der Schülerseite (dunkel) und ist als Hinweis erkennbar (Blau = Info), nicht als Warnung oder Fehler.
- [ ] Der Knopf hat eine Tippfläche von mindestens 44 px, ist per Tastatur erreichbar und der Text erfüllt den Kontrast 4,5 : 1.

### Zurück
- [ ] „Zurück“ führt in den Lehrkräfte-Bereich (Start). Danach öffnet `/` wieder den Lehrkräfte-Bereich, nicht die Spielansicht.
- [ ] Während Quiz, Blitzrunde oder Übungsprüfung mit begonnenen Antworten fragt „Zurück“ genauso nach wie der vorhandene Abbrechen-Weg der Seite. Ohne Antworten geht es ohne Rückfrage zurück.
- [ ] Während eines laufenden Leistungsnachweises gilt dasselbe: nicht ohne Rückfrage verlassen.

## Edge Cases
- Rolle wird entzogen, während die Seite offen ist: Beim nächsten Laden ist die Leiste weg.
- Verknüpftes Test-Konto bzw. „Als Azubi ausprobieren“ beim Nachweis (Konto mit Rolle Azubi): keine Leiste, denn dort ist die Person wirklich als Azubi angemeldet.
- Rolle lässt sich nicht ermitteln (Fehler, offline): keine Leiste, die Seite funktioniert normal.
- Anderer Hinweis oben (falsche Adresse): Beide stehen untereinander, keiner verdeckt den anderen.
- iPhone als Home-Bildschirm-App: Die Leiste liegt nicht unter Statusleiste oder Notch.
- Vollbild-Ansichten (Betrieb): Die Fläche wird um die Leiste kleiner, nichts rutscht unter die untere Navigation.

## Nicht Teil dieses Features
- Änderungen an der Rangliste (E1)
- Leere Probe-Ansicht ohne Speichern (E3)
- Herausrechnen von Lehrkraft-Antworten aus Auswertungen (E4)
- Tempo (Phase 6, Teil 6)

## Technical Requirements
- Die Leiste darf das Laden der Schülerseiten für Azubis nicht spürbar verlangsamen.

---
<!-- Sections below are added by subsequent skills -->

## Tech Design (Solution Architect)
Keine Datenbankänderung, keine neue Schnittstelle, kein neues Paket.

- **Rolle:** Das Grundlayout fragt den Server, ob eine Lehrer-Rolle angemeldet ist. Die Rolle kommt aus der Profil-Abfrage, die dort ohnehin läuft. Azubis kostet das nichts.
- **Leiste:** Ein Baustein im Grundlayout, ganz oben, 48 px, bleibt beim Scrollen stehen. Er entscheidet anhand der Adresse (`src/lib/azubi-ansicht.ts`), ob er erscheint. Kopfzeilen der Schülerseiten rücken nur dann um seine Höhe nach unten (`globals.css`).
- **Zurück:** ein normaler Seitenaufruf von `/admin` (kein Vorausladen, das den Merker „Spielansicht“ zu früh löschen würde; Zwischenstände einer Prüfung werden beim Verlassen gesichert).
- **Rückfrage:** Laufende Runden melden der Leiste, dass beim Verlassen etwas verloren geht oder weiterläuft (`useVerlassenFrage`). Ohne Meldung geht es direkt zurück.

## QA Test Results
**2026-12-02 – Prüfung durch Tests, Build und Code-Durchsicht (kein Dev-Server).** 5689 Tests grün (davon 31 neu: Seitenauswahl, Rückweg, Rückfrage), Build läuft. Keine Critical/High-Befunde.

- Azubis: Die Leiste wird für sie auf dem Server gar nicht gerendert.
- Rückfrage: gemeldet von beiden Quiz-Varianten, beiden Blitzrunden und der Prüfung. Die Meldung an den fünf Seiten selbst hat keinen eigenen Test.
- Sicherheit: keine neue Schnittstelle, keine neuen Daten im Browser.
- Nicht prüfbar ohne Browser: Aussehen bei 320 px, Betrieb/Resort, iPhone-Home-Bildschirm. Sichtprüfung nach dem Deploy.

## Deployment
**Live seit 2026-12-02** (Tag v1.144.0-PROJ-144, Rollback spedilern-2tsiwo71u, keine Migration).

In Chrome (Laptop, Super-Admin) geprüft: Leiste auf Heute und Rangliste, Kopfzeile klebt darunter, „Zurück“ führt zum Start des Lehrkräfte-Bereichs. Nach dem ersten Deploy war der Zusatz „eigener Spielstand“ abgeschnitten; Leiste verbreitert und neu deployt.

**Offen:** Handy (320 px, Home-Bildschirm), Betrieb/Resort, Quiz- und Prüfungs-Rückfrage von Hand, Azubi-Konto (keine Leiste).
