# PROJ-138: Werkzeugkiste – Offene Fragen: Musterlösung erst nach Freigabe

## Status: Planned
**Created:** 2026-11-29
**Last Updated:** 2026-11-29

## Anlass
Heute wird „Musterlösung anzeigen“ aktiv, sobald genug Zeichen im Feld stehen, auch bei beliebigem Text. Beim Drucken oder Speichern als PDF werden die Musterlösungen der offenen Fragen außerdem immer mit ausgegeben (im Code geprüft, nicht im Browser).

## Idee in einem Satz
Die Lehrkraft wählt je Einheit, ob Schüler die Musterlösung offener Fragen **nach eigener Antwort** (wie heute) oder **erst nach Freigabe** sehen.

## Dependencies
- Requires: PROJ-136 (Lösungsdatei)
- Requires: PROJ-137 (Freigabe am Link)

## User Stories
- Als **Lehrkraft** möchte ich je Einheit entscheiden, ob sich die Klasse die Musterlösung selbst holen kann.
- Als **Lehrkraft** möchte ich sicher sein, dass die gesperrte Musterlösung nicht über den Druck oder die heruntergeladene Datei herauskommt.
- Als **Schüler/in** möchte ich verstehen, warum es keinen Knopf gibt und dass die Lehrkraft die Lösung später freigeben kann.

## Acceptance Criteria
- [ ] Je Einheit wählbar: **„Nach eigener Antwort“** (Standard, wie heute) oder **„Erst nach Freigabe durch mich“**.
- [ ] Die Wahl lässt sich auch bei bestehenden Einheiten nachträglich ändern, soweit sie sich neu bauen lassen.
- [ ] Bei „Erst nach Freigabe“ steht die Musterlösung **nicht** in der Schülerfassung: nicht in der heruntergeladenen Datei, nicht im Quelltext des Links, nicht im Ausdruck.
- [ ] Statt des Knopfs steht ein kurzer Hinweis in der Sie-Form, dass die Musterlösung später von der Lehrkraft kommt.
- [ ] Die Aufgabe gilt als bearbeitet, sobald eine eigene Antwort mit der Mindestlänge dasteht.
- [ ] Nach der Freigabe am Link (PROJ-137) ist die Musterlösung in der Einheit über „Lösung zeigen“ sichtbar.
- [ ] „Lösungen ansehen“ und die Lösungsdatei (PROJ-136) enthalten die Musterlösung immer.
- [ ] Bei „Nach eigener Antwort“ gibt der Ausdruck der Einheit eine **nicht aufgedeckte** Musterlösung nicht mehr mit aus.
- [ ] Der Zustand gilt auch für offene Fragen innerhalb anderer Blöcke (z. B. Fragen im Video).

## Edge Cases
- **Schon verteilte Dateien:** bleiben, wie sie sind. Die Einstellung gilt erst für neu heruntergeladene Dateien; die App sagt das beim Umstellen.
- **Einheit ohne offene Fragen:** Die Wahl wird nicht angeboten.
- **„Erst nach Freigabe“ ohne Link:** Die Lehrkraft wird darauf hingewiesen, dass sie dann die Lösungsdatei verteilt.
- **Einheit aus dem Regal kopiert** („Kopie bearbeiten“): Die Einstellung wird mitkopiert und ist änderbar. Die Freigabe am Link wird nicht mitkopiert.
- **Weitere Typen mit aufklappbarer Lösung** (falls es sie gibt): In `/architecture` prüfen und hier ergänzen.

## Nicht Teil dieser Spec
- Echter Schutz für die selbst prüfenden Aufgabentypen (siehe „Ehrliche Grenze“ in PROJ-137).
- Prüfung, ob eine getippte Antwort sinnvoll ist.
