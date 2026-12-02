#!/usr/bin/env python3
"""PROJ-141: Inhaltsverzeichnis des Schulrechts für die Schnellsuche erzeugen.

Liest die Rechtsquellen aus dem Werkzeugkiste-Kern (schulrecht.py) und schreibt nur
Kürzel, Nummer und Überschrift nach src/lib/schulrecht-verzeichnis.json – keinen Wortlaut.
Nach jeder Pflege der Schulrecht-Aufbereitung neu erzeugen:

    npm run schulrecht:verzeichnis              # Kern unter ~/Schule/Werkzeugkiste
    KERN_PFAD=/pfad/zum/kern npm run schulrecht:verzeichnis
"""
import json
import os
import sys

kern = os.path.expanduser(os.environ.get("KERN_PFAD", "~/Schule/Werkzeugkiste"))
if not os.path.isfile(os.path.join(kern, "schulrecht.py")):
    sys.exit(f"Kern nicht gefunden: {kern} (KERN_PFAD setzen)")
sys.path.insert(0, kern)
from schulrecht import SCHULRECHT  # noqa: E402

quellen = []
normen = []
for kuerzel, v in SCHULRECHT.items():
    quellen.append({"kuerzel": v["kuerzel"], "titel": v["titel"]})
    for n in v["normen"]:
        normen.append([v["kuerzel"], str(n["nr"]).strip(), str(n.get("titel") or "").strip()])

ziel = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "lib", "schulrecht-verzeichnis.json")
with open(ziel, "w", encoding="utf-8") as f:
    json.dump({"quellen": quellen, "normen": normen}, f, ensure_ascii=False, separators=(",", ":"))
    f.write("\n")
print(f"{len(quellen)} Rechtsquellen, {len(normen)} Stellen → src/lib/schulrecht-verzeichnis.json")
