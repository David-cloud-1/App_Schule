import type { Loesungsblatt } from '@/lib/werkzeugkiste-loesungen'
import type { Ablauf, AblaufAuswahl, AblaufEinstellungen, AblaufTeil, DirektSperre, LaufInfo } from '@/lib/werkzeugkiste'
import type { AusgeblendeterHinweis, Block, EditorBefund, EditorDaten, MaterialBild, Struktur, Thema } from '@/lib/werkzeugkiste-editor'
import type { Gliederung, QuelleRef, UebernahmeAuswahl } from '@/lib/werkzeugkiste-uebernahme'
import type { HilfeAngebot, HilfeAngebotAntwort } from '@/lib/werkzeugkiste-hilfe-angebot'
import type { ModellPreis } from '@/lib/werkzeugkiste-kosten'
import type { LinkAdminListe, LinkArt, LinkStand } from '@/lib/werkzeugkiste-links'
import { SEITENGROESSE, type MaterialAbfrage, type MaterialListe } from '@/lib/werkzeugkiste-materialien'
import type {
  FreigabeEingabe,
  FreigabeOptionen,
  FreigabeStand,
  ModerationListe,
  RegalAbfrage,
  RegalListe,
} from '@/lib/werkzeugkiste-regal'

/**
 * Aufrufe der Werkzeugkiste aus dem Browser (PROJ-51). Alle Routen liegen
 * unter /api/admin/werkzeugkiste und prüfen serverseitig die Lehrer-Rolle;
 * den Python-Kern spricht nur der Server an.
 *
 *   GET    /optionen                       Auswahllisten (Niveaus, Bildungsgänge, Lernfelder, Umfang)
 *   POST   /ablaeufe                       neuer Ablauf + einmalige Hochlade-Adresse
 *   GET    /ablaeufe/:id                   Ablauf lesen
 *   PATCH  /ablaeufe/:id                   Werkzeug, Einstellungen, Auswahl, Schritt speichern
 *   DELETE /ablaeufe/:id                   Ablauf abbrechen (samt Dateien)
 *   POST   /ablaeufe/:id/einlesen          nach dem Hochladen: Kern liest das Skript
 *   POST   /ablaeufe/:id/prompt            Kern baut den Prompt
 *   POST   /ablaeufe/:id/pruefen           Kern prüft die KI-Antwort (Prüfstelle)
 *   POST   /ablaeufe/:id/bauen             Kern baut die Datei
 *   GET/POST /ablaeufe/:id/kapitel         Kapitel der Antwort · Prompt nur für ein Kapitel (PROJ-52, Paket 2)
 *   POST   /ablaeufe/:id/kapitel/einsetzen KI-Antwort zu einem Kapitel einsetzen
 *   GET    /ablaeufe/:id/download          Weiterleitung auf einen kurzlebigen Download-Link
 *   GET    /ablaeufe/:id/vorschau          Vorschau als HTML (abgeschottet angezeigt)
 *
 * Meine Materialien (PROJ-52, Paket 1):
 *   GET    /materialien?suche=&werkzeug=&seite=   Liste der eigenen Materialien und Entwürfe (schmale Zeilen)
 *   PATCH  /ablaeufe/:id  {titel}          Material umbenennen
 *   POST   /ablaeufe/:id/kopie             „Gleiches Skript, anderes Werkzeug“: neuer Ablauf mit kopiertem Skript, bei Schritt 2
 *   GET    /ablaeufe/:id/antwort           gespeicherte KI-Antwort als .yaml
 *
 * Regal des Kollegiums (PROJ-53, Paket 1):
 *   GET    /regal?suche=&fach=&werkzeug=&sortierung=&seite=   sichtbare Karten (schmale Felder) und Filterwerte
 *   GET    /regal/optionen                 Fachbereiche und Fächer für den Teilen-Dialog
 *   GET    /regal/lehrkraefte?suche=       Personensuche (nur Lehrer-Rollen, Name)
 *   GET    /regal/:id/download             fertige Datei aus dem Regal (zählt einmal je Person und Tag)
 *   GET/PUT/DELETE /ablaeufe/:id/freigabe  eigene Freigabe lesen · teilen · zurücknehmen
 *
 * Regal des Kollegiums (PROJ-53, Paket 2):
 *   POST   /regal/:id/anpassen             Kopie des Materials in „Meine Materialien“ (ohne Skript)
 *   GET    /regal/moderation?seite=        alle Freigaben (nur Super-Admin)
 *   POST   /regal/:id/entnehmen {grund}    aus dem Regal nehmen (nur Super-Admin)
 *   POST   /regal/:id/zulassen             Sperre aufheben (nur Super-Admin)
 *
 * Kostenloser Weg in Teilen (PROJ-69):
 *   DELETE /ablaeufe/:id/teile              Teil-Liste samt Teil-Antworten verwerfen
 *   POST   /ablaeufe/:id/teile/:nr/prompt   Prompt eines Teils (mit weiter: Weiterschreib-Prompt)
 *   POST   /ablaeufe/:id/teile/:nr/antwort  Teil-Antwort einfügen und prüfen
 *   POST   /ablaeufe/:id/zusammenfuegen     Teile zu einer Antwort zusammenfügen
 *   POST   /ablaeufe/:id/weiterschreiben    abgeschnittene Antwort (ohne Teile) kürzen + Weiterschreib-Prompt
 *   POST   /ablaeufe/:id/fortsetzung        Antwort auf den Weiterschreib-Prompt anhängen
 *
 * Lösungen ansehen (PROJ-136, nur lesend, nichts wird gespeichert):
 *   GET    /ablaeufe/:id/loesungen          Lösungsblatt eines eigenen Materials
 *   GET    /regal/:id/loesungen             Lösungsblatt eines Materials aus dem Regal
 *
 * Baukasten-Editor (PROJ-89, Paket 1):
 *   GET/PUT/DELETE /ablaeufe/:id/editor    öffnen · Entwurf speichern · Entwurf verwerfen
 *   POST   /ablaeufe/:id/editor/vorschau   Vorschau des Entwurfs bauen (+ Prüfstelle)
 *   POST   /ablaeufe/:id/editor/rohfassung ein Block ↔ YAML (über den Kern)
 *   POST   /ablaeufe/:id/editor/veroeffentlichen  Entwurf wird zur neuen Fassung
 *   POST   /ablaeufe/:id/als-seite      H5P-Material als neue Interaktive Seite kopieren (Paket 3)
 *
 * Öffentlicher Link „Link für alle“ (PROJ-67):
 *   GET/POST/DELETE /ablaeufe/:id/link    eigenen Link lesen · erzeugen · abschalten
 *   PATCH  /ablaeufe/:id/link             denselben Link wieder anschalten (PROJ-155, „Rückgängig“)
 *   GET/POST/DELETE /regal/:id/link       eigenen Link zu einem Regal-Eintrag (PROJ-150)
 *   GET    /links?seite=                   alle aktiven Links (nur Super-Admin)
 *   DELETE /links/:id                      fremden Link abschalten (nur Super-Admin)
 */

export const WK_API = '/api/admin/werkzeugkiste'

export interface WerkzeugOption {
  key: string
  label: string
}

export interface WerkzeugOptionen {
  niveaus: WerkzeugOption[]
  bildungsgaenge: WerkzeugOption[]
  /** Lernfelder je Bildungsgang-Schlüssel */
  lernfelder: Record<string, WerkzeugOption[]>
  umfaenge: WerkzeugOption[]
}

export interface HochladeAuftrag {
  url: string
  method: 'PUT' | 'POST'
  headers: Record<string, string>
}

/** Fehler mit verständlicher Meldung aus der Schnittstelle */
export class WerkzeugFehler extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly hinweis?: string,
    /** Maschinenlesbarer Grund bei Rückfragen (409), z. B. „teile_vorhanden“, „unvollstaendig“ */
    readonly code?: string,
  ) {
    super(message)
    this.name = 'WerkzeugFehler'
  }
}

const ALLGEMEINER_FEHLER = 'Das hat gerade nicht geklappt. Bitte versuche es gleich noch einmal.'

async function anfrage<T>(pfad: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${WK_API}${pfad}`, {
      ...init,
      headers: init?.body ? { 'Content-Type': 'application/json', ...init.headers } : init?.headers,
    })
  } catch {
    throw new WerkzeugFehler('Keine Verbindung. Bitte prüfe dein Internet und versuche es erneut.', 0)
  }
  const daten = (await res.json().catch(() => ({}))) as { error?: string; hint?: string; code?: string } & T
  if (!res.ok) throw new WerkzeugFehler(daten.error || ALLGEMEINER_FEHLER, res.status, daten.hint, daten.code)
  return daten
}

/** PROJ-87: Hat die Lehrkraft das Angebot „Neu hier?“ für dieses Werkzeug schon beantwortet? */
export function ladeHilfeAngebot(werkzeug: string) {
  return anfrage<HilfeAngebot>(`/hilfe-angebot?werkzeug=${encodeURIComponent(werkzeug)}`)
}

/** PROJ-87: Antwort auf das Angebot merken (Konto + Werkzeug, nur „ja“ oder „nein“) */
export function speichereHilfeAngebot(werkzeug: string, antwort: HilfeAngebotAntwort) {
  return anfrage<HilfeAngebot>('/hilfe-angebot', { method: 'PUT', body: JSON.stringify({ werkzeug, antwort }) })
}

export function ladeOptionen() {
  return anfrage<WerkzeugOptionen>('/optionen')
}

export function legeAblaufAn(werkzeug: string, datei: { name: string; groesse: number; typ: string }) {
  return anfrage<{ ablauf: Ablauf; upload: HochladeAuftrag }>('/ablaeufe', {
    method: 'POST',
    body: JSON.stringify({ werkzeug, datei }),
  })
}

/** Video-Fragen (PROJ-54, Paket D): Link und Transkript statt einer Datei; der Ablauf ist danach schon eingelesen */
export function legeVideoAblaufAn(werkzeug: string, video: { url: string; transkript: string }) {
  return anfrage<{ ablauf: Ablauf }>('/ablaeufe', {
    method: 'POST',
    body: JSON.stringify({ werkzeug, video }),
  })
}

/** Belege-Werkstatt (PROJ-164): ein kurz beschriebener Fall und die Einstellungen statt einer Datei */
export function legeFallAblaufAn(werkzeug: string, fall: string, einstellungen: Record<string, string>) {
  return anfrage<{ ablauf: Ablauf }>('/ablaeufe', {
    method: 'POST',
    body: JSON.stringify({ werkzeug, fall, einstellungen }),
  })
}

export function ladeAblauf(id: string) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}`)
}

export function speichereAblauf(
  id: string,
  aenderung: Partial<{
    werkzeug: string
    einstellungen: AblaufEinstellungen
    auswahl: AblaufAuswahl
    schritt: number
    weg: 'direkt' | 'kostenlos'
  }>,
) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(aenderung),
  })
}

export function loescheAblauf(id: string) {
  return anfrage<{ ok: true }>(`/ablaeufe/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export function lieseSkriptEin(id: string) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}/einlesen`, { method: 'POST' })
}

/** `hinweis`: z. B. „Die Seitenangabe war nicht lesbar – ganzes Skript verwendet“ */
export function erstellePrompt(id: string) {
  return anfrage<{ ablauf: Ablauf; hinweis?: string | null }>(`/ablaeufe/${encodeURIComponent(id)}/prompt`, { method: 'POST' })
}

export function pruefeAntwort(id: string, antwort: string) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}/pruefen`, {
    method: 'POST',
    body: JSON.stringify({ antwort }),
  })
}

/**
 * `stand`: Änderungszeitpunkt, den diese Seite gesehen hat (Zwei-Tabs-Regel, PROJ-52).
 * Antwortet der Server mit 409, wurde das Material inzwischen geändert; mit `ersetzen` gewinnt dann diese Fassung.
 */
export function baueMaterial(id: string, pruefung?: { stand: string; ersetzen?: boolean }) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}/bauen`, {
    method: 'POST',
    ...(pruefung ? { body: JSON.stringify(pruefung) } : {}),
  })
}

// ── Kostenloser Weg in Teilen (PROJ-69) ───────────────────────────────────

export interface TeilWarnung {
  art: 'doppelt' | 'falscher_teil'
  /** Der andere Teil, zu dem die Antwort schon gehört bzw. eher passt */
  teil: number
  satz: string
}

/** Antwort beim Einfügen: übernommen, oder nicht — dann mit Warnung (Lehrkraft entscheidet) oder Fehlersatz */
export type TeilAntwortErgebnis =
  | {
      uebernommen: true
      ablauf: Ablauf
      teil: AblaufTeil
      geretteteKapitel: number
      nachbesserungsPrompt: string | null
      tippKleiner: boolean
    }
  | { uebernommen: false; warnung?: TeilWarnung; fehler?: string }

export function ladeTeilPrompt(id: string, nr: number, weiter = false) {
  return anfrage<{ prompt: string; nr: number; von: number }>(`/ablaeufe/${encodeURIComponent(id)}/teile/${nr}/prompt`, {
    method: 'POST',
    body: JSON.stringify(weiter ? { weiter: true } : {}),
  })
}

export function sendeTeilAntwort(id: string, nr: number, eingabe: { antwort: string; weiter?: boolean; trotzdem?: boolean }) {
  return anfrage<TeilAntwortErgebnis>(`/ablaeufe/${encodeURIComponent(id)}/teile/${nr}/antwort`, {
    method: 'POST',
    body: JSON.stringify(eingabe),
  })
}

/** Fehler mit Status 409 und Code `unvollstaendig`: ein Teil ist abgeschnitten, Zustimmung nötig (`unvollstaendigOk`) */
export function fuegeTeileZusammen(id: string, unvollstaendigOk = false) {
  return anfrage<{ ablauf: Ablauf; hinweise: string[] }>(`/ablaeufe/${encodeURIComponent(id)}/zusammenfuegen`, {
    method: 'POST',
    body: JSON.stringify(unvollstaendigOk ? { unvollstaendigOk } : {}),
  })
}

export function verwirfTeile(id: string) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}/teile`, { method: 'DELETE' })
}

export function schreibeWeiter(id: string) {
  return anfrage<{ ablauf: Ablauf; prompt: string; kapitel: string[]; runde: number; tippKleiner: boolean }>(
    `/ablaeufe/${encodeURIComponent(id)}/weiterschreiben`,
    { method: 'POST' },
  )
}

export type FortsetzungErgebnis = { uebernommen: true; ablauf: Ablauf; tippKleiner: boolean } | { uebernommen: false; fehler: string }

export function setzeFort(id: string, antwort: string) {
  return anfrage<FortsetzungErgebnis>(`/ablaeufe/${encodeURIComponent(id)}/fortsetzung`, {
    method: 'POST',
    body: JSON.stringify({ antwort }),
  })
}

// ── Überarbeiten (PROJ-52, Paket 2) ───────────────────────────────────────

export function ladeKapitel(id: string) {
  return anfrage<{ kapitel: string[] }>(`/ablaeufe/${encodeURIComponent(id)}/kapitel`)
}

export function erstelleKapitelPrompt(id: string, index: number, wunsch: string) {
  return anfrage<{ prompt: string; titel: string }>(`/ablaeufe/${encodeURIComponent(id)}/kapitel`, {
    method: 'POST',
    body: JSON.stringify({ index, wunsch }),
  })
}

export function setzeKapitelEin(id: string, index: number, antwort: string) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}/kapitel/einsetzen`, {
    method: 'POST',
    body: JSON.stringify({ index, antwort }),
  })
}

// ── Direkt erstellen (PROJ-64) ────────────────────────────────────────────

export interface DirektStand {
  lauf: LaufInfo | null
  sperre: DirektSperre
  preis: ModellPreis
  usdEur: number
  /** Zeichen je Teil — nur mit `schaetzung` */
  teile: number[] | null
}

/** Stand der direkten Erstellung; repariert dabei hängende Teile. Für den Warte-Bildschirm alle paar Sekunden */
export function ladeDirektStand(id: string, schaetzung = false) {
  return anfrage<DirektStand>(`/ablaeufe/${encodeURIComponent(id)}/direkt${schaetzung ? '?schaetzung=1' : ''}`)
}

/**
 * Startet „Direkt erstellen“. Fehler mit Status 409 = teuer, Bestätigung nötig
 * (erneut mit `bestaetigt`); 403/429 = gesperrt (Guthaben bzw. Tageslimit).
 */
export function starteDirekt(id: string, werkzeug: string, einstellungen: AblaufEinstellungen, bestaetigt = false) {
  return anfrage<{ lauf: LaufInfo }>(`/ablaeufe/${encodeURIComponent(id)}/direkt`, {
    method: 'POST',
    body: JSON.stringify({ werkzeug, einstellungen, ...(bestaetigt ? { bestaetigt } : {}) }),
  })
}

export function brichDirektAb(id: string) {
  return anfrage<{ lauf: LaufInfo }>(`/ablaeufe/${encodeURIComponent(id)}/direkt`, { method: 'DELETE' })
}

// ── Meine Materialien (PROJ-52) ───────────────────────────────────────────

export function ladeMaterialien({ suche, werkzeug, seite, nurOeffentlich, herkunft }: MaterialAbfrage) {
  const params = new URLSearchParams({ seite: String(seite), je: String(SEITENGROESSE) })
  if (suche.trim()) params.set('suche', suche.trim())
  if (werkzeug) params.set('werkzeug', werkzeug)
  if (nurOeffentlich) params.set('oeffentlich', '1')
  if (herkunft && herkunft !== 'alle') params.set('herkunft', herkunft)
  return anfrage<MaterialListe>(`/materialien?${params.toString()}`)
}

export function benenneMaterialUm(id: string, titel: string) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ titel }),
  })
}

/** Legt einen neuen Ablauf mit dem Skript des Materials an; das Material bleibt unberührt */
export function kopiereFuerAnderesWerkzeug(id: string) {
  return anfrage<{ ablauf: Ablauf }>(`/ablaeufe/${encodeURIComponent(id)}/kopie`, { method: 'POST' })
}

// ── Regal des Kollegiums (PROJ-53) ────────────────────────────────────────

export function ladeRegal({ suche, fach, werkzeug, sortierung, von, link, seite, id }: RegalAbfrage) {
  const params = new URLSearchParams({ seite: String(seite), sortierung })
  if (von && von !== 'alle') params.set('von', von)
  if (link && link !== 'alle') params.set('link', link)
  if (suche.trim()) params.set('suche', suche.trim())
  if (fach) params.set('fach', fach)
  if (werkzeug) params.set('werkzeug', werkzeug)
  if (id) params.set('id', id)
  return anfrage<RegalListe>(`/regal?${params.toString()}`)
}

export function ladeFreigabeOptionen() {
  return anfrage<FreigabeOptionen>('/regal/optionen')
}

export async function sucheLehrkraefte(suche: string) {
  const { lehrkraefte } = await anfrage<{ lehrkraefte: { id: string; name: string }[] }>(
    `/regal/lehrkraefte?suche=${encodeURIComponent(suche)}`,
  )
  return lehrkraefte
}

/** `freigabe: null` heißt „Nur ich“ */
export function ladeFreigabe(ablaufId: string) {
  return anfrage<{ freigabe: FreigabeStand | null; titelNoetig?: boolean; titelVorschlag?: string }>(`/ablaeufe/${encodeURIComponent(ablaufId)}/freigabe`)
}

/** „Nur ich“ nimmt das Material aus dem Regal, alles andere teilt oder ändert die Freigabe */
export async function speichereFreigabe(ablaufId: string, eingabe: FreigabeEingabe): Promise<void> {
  const pfad = `/ablaeufe/${encodeURIComponent(ablaufId)}/freigabe`
  if (eingabe.stufe === 'privat') {
    await anfrage<{ ok: true }>(pfad, { method: 'DELETE' })
    return
  }
  await anfrage<{ ok: true }>(pfad, {
    method: 'PUT',
    body: JSON.stringify({
      stufe: eingabe.stufe,
      ...(eingabe.titel !== undefined ? { titel: eingabe.titel } : {}),
      fachId: eingabe.fachId,
      notiz: eingabe.notiz,
      bereiche: eingabe.stufe === 'fachbereich' ? eingabe.bereiche : [],
      personen: eingabe.stufe === 'ausgewaehlte' ? eingabe.personen : [],
    }),
  })
}

/** Datei aus dem Regal laden: erst prüfen, dann den kurzlebigen Link öffnen (wie bei den eigenen Materialien) */
export async function ladeRegalDatei(freigabeId: string): Promise<void> {
  const { url } = await anfrage<{ url: string }>(`/regal/${encodeURIComponent(freigabeId)}/download?pruefen=1`)
  window.location.assign(url)
}

/** Lösungsblatt (PROJ-136): eigenes Material oder Freigabe aus dem Regal */
export function ladeLoesungen(quelle: { art: 'eigen' | 'regal'; id: string }) {
  return anfrage<Loesungsblatt>(`/${quelle.art === 'regal' ? 'regal' : 'ablaeufe'}/${encodeURIComponent(quelle.id)}/loesungen`)
}

/** Legt eine Kopie des Regal-Materials an; die Kopie hat kein Skript und lässt sich überarbeiten */
export function passeAn(freigabeId: string, trotzdem = false) {
  return anfrage<{ ablauf: Ablauf }>(`/regal/${encodeURIComponent(freigabeId)}/anpassen`, {
    method: 'POST',
    // PROJ-100: Es gibt schon eine Kopie; „trotzdem“ legt bewusst eine weitere an
    ...(trotzdem ? { body: JSON.stringify({ trotzdem: true }) } : {}),
  })
}

/** Code der Rückfrage, wenn von diesem Regal-Material schon eine Kopie vorliegt (PROJ-100) */
export const CODE_SCHON_KOPIERT = 'schon_kopiert'

export function ladeModeration(seite: number) {
  return anfrage<ModerationListe>(`/regal/moderation?seite=${seite}`)
}

export function entnimmAusRegal(freigabeId: string, grund: string) {
  return anfrage<{ ok: true }>(`/regal/${encodeURIComponent(freigabeId)}/entnehmen`, {
    method: 'POST',
    body: JSON.stringify({ grund }),
  })
}

export function lasseWiederZu(freigabeId: string) {
  return anfrage<{ ok: true }>(`/regal/${encodeURIComponent(freigabeId)}/zulassen`, { method: 'POST' })
}

export function antwortHref(id: string) {
  return `${WK_API}/ablaeufe/${encodeURIComponent(id)}/antwort`
}

export function downloadHref(id: string) {
  return `${WK_API}/ablaeufe/${encodeURIComponent(id)}/download`
}

/**
 * Fertige Datei laden (PROJ-52, BUG-1): erst prüfen, ob sie da ist, dann den
 * kurzlebigen Link öffnen. Fehlt sie, wirft das einen `WerkzeugFehler` mit ruhigem Satz.
 */
export async function ladeDatei(id: string): Promise<void> {
  const { url } = await anfrage<{ url: string }>(`/ablaeufe/${encodeURIComponent(id)}/download?pruefen=1`)
  window.location.assign(url)
}

export function vorschauHref(id: string) {
  return `${WK_API}/ablaeufe/${encodeURIComponent(id)}/vorschau`
}

/** Vorschau-HTML laden — angezeigt per srcdoc, weil die App iframes per X-Frame-Options sperrt */
/** PROJ-143: Inhalt eines Regal-Materials zum Ansehen (HTML, abgeschottet zeigen) */
export async function ladeAnsehen(freigabeId: string): Promise<string> {
  const res = await fetch(`${WK_API}/regal/${encodeURIComponent(freigabeId)}/ansehen`).catch(() => null)
  if (!res) throw new WerkzeugFehler('Keine Verbindung. Bitte prüfe dein Internet und versuche es erneut.', 0)
  if (!res.ok) {
    const daten = (await res.json().catch(() => ({}))) as { error?: string }
    throw new WerkzeugFehler(daten.error || ALLGEMEINER_FEHLER, res.status)
  }
  return res.text()
}

export async function ladeVorschau(id: string): Promise<string> {
  const res = await fetch(vorschauHref(id)).catch(() => null)
  if (!res?.ok) throw new WerkzeugFehler('Die Vorschau konnte nicht geladen werden.', res?.status ?? 0)
  return res.text()
}

/**
 * Lädt die Datei direkt in den Speicher (nicht durch die App — so greift die
 * 4,5-MB-Grenze nicht) und meldet den Fortschritt in Prozent.
 */
export function ladeHoch(auftrag: HochladeAuftrag, datei: File, fortschritt: (prozent: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(auftrag.method, auftrag.url)
    for (const [name, wert] of Object.entries(auftrag.headers)) xhr.setRequestHeader(name, wert)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) fortschritt(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        fortschritt(100)
        resolve()
      } else {
        reject(new WerkzeugFehler('Das Hochladen hat nicht geklappt. Bitte versuche es erneut.', xhr.status))
      }
    }
    xhr.onerror = () =>
      reject(new WerkzeugFehler('Das Hochladen wurde unterbrochen. Bitte prüfe dein Internet und versuche es erneut.', 0))
    xhr.send(datei)
  })
}

// ── Öffentlicher Link (PROJ-67) ─────────────────────────────────────────────

/** PROJ-151: Art des Links; „azubis“ ist die Vorgabe und erscheint nicht in der Adresse */
const artZusatz = (art: LinkArt) => (art === 'azubis' ? '' : `?art=${art}`)

const linkPfad = (ablaufId: string, art: LinkArt = 'azubis') =>
  `/ablaeufe/${encodeURIComponent(ablaufId)}/link${artZusatz(art)}`

/** `link: null` heißt „kein aktiver Link“; `fremdeLinks` = aktive Links von Kolleg:innen aus dem Regal (PROJ-150) */
export function ladeLink(ablaufId: string, art: LinkArt = 'azubis') {
  return anfrage<{ link: LinkStand | null; fremdeLinks?: number }>(linkPfad(ablaufId, art))
}

/** Gibt es schon einen aktiven Link, kommt dieser zurück (kein zweiter) */
export function erzeugeLink(ablaufId: string, art: LinkArt = 'azubis') {
  return anfrage<{ link: LinkStand }>(linkPfad(ablaufId, art), { method: 'POST' })
}

export function schalteLinkAb(ablaufId: string, art: LinkArt = 'azubis') {
  return anfrage<{ ok: true }>(linkPfad(ablaufId, art), { method: 'DELETE' })
}

/** PROJ-155: „Rückgängig“ – denselben, gerade abgeschalteten Link wieder anschalten */
export function schalteLinkWiederAn(ablaufId: string, code: string, art: LinkArt = 'azubis') {
  return anfrage<{ link: LinkStand }>(linkPfad(ablaufId, art), { method: 'PATCH', body: JSON.stringify({ code }) })
}

/** PROJ-150: Link zu einem Regal-Eintrag (Kennung der Freigabe). `eigen` = mein eigenes Material */
export interface RegalLinkAntwort {
  eigen: boolean
  link: LinkStand | null
  /** Die Datei des Materials fehlt im Speicher: Der Link liefert nichts aus */
  dateiFehlt?: boolean
}

const regalLinkPfad = (freigabeId: string, art: LinkArt = 'azubis') =>
  `/regal/${encodeURIComponent(freigabeId)}/link${artZusatz(art)}`

export function ladeRegalLink(freigabeId: string, art: LinkArt = 'azubis') {
  return anfrage<RegalLinkAntwort>(regalLinkPfad(freigabeId, art))
}

/** Gibt es schon einen aktiven Link dieser Person, kommt dieser zurück (kein zweiter) */
export function erzeugeRegalLink(freigabeId: string, art: LinkArt = 'azubis') {
  return anfrage<RegalLinkAntwort & { link: LinkStand }>(regalLinkPfad(freigabeId, art), { method: 'POST' })
}

export function schalteRegalLinkAb(freigabeId: string, art: LinkArt = 'azubis') {
  return anfrage<{ ok: true }>(regalLinkPfad(freigabeId, art), { method: 'DELETE' })
}

export function ladeLinkUebersicht(seite: number) {
  return anfrage<LinkAdminListe>(`/links?seite=${seite}`)
}

export function schalteLinkAdminAb(linkId: string) {
  return anfrage<{ ok: true }>(`/links/${encodeURIComponent(linkId)}`, { method: 'DELETE' })
}

// ── Baukasten-Editor (PROJ-89) ────────────────────────────────────────────

export function ladeEditor(id: string) {
  return anfrage<EditorDaten>(`/ablaeufe/${id}/editor`)
}

/** Ganzer Entwurf; `stand` = zuletzt gesehener Speicherstand (null = noch kein Entwurf) */
export function speichereEntwurf(id: string, struktur: Struktur, stand: string | null) {
  // PROJ-156: `stand: null` = der Inhalt gleicht der übernommenen Fassung, es gibt keinen Entwurf (mehr)
  return anfrage<{ stand: string | null }>(`/ablaeufe/${id}/editor`, {
    method: 'PUT',
    body: JSON.stringify({ struktur, stand }),
  })
}

/** PROJ-156: „Passt so“ bei einem Verbesserungsvorschlag (oder zurücknehmen) */
export function setzeHinweisAusgeblendet(id: string, aktion: 'ausblenden' | 'einblenden', hinweis: AusgeblendeterHinweis) {
  return anfrage<{ ausgeblendet: AusgeblendeterHinweis[] }>(`/ablaeufe/${id}/editor/hinweise`, {
    method: 'PUT',
    body: JSON.stringify({ aktion, hinweis }),
  })
}

export function verwirfEntwurf(id: string) {
  return anfrage<{ ok: true }>(`/ablaeufe/${id}/editor`, { method: 'DELETE' })
}

export function baueEntwurfVorschau(id: string) {
  return anfrage<{ adresse: string; befunde: EditorBefund[]; groesse: number; stand: string | null }>(
    `/ablaeufe/${id}/editor/vorschau`,
    { method: 'POST', body: '{}' },
  )
}

/** Bilder des Materials für die Bildauswahl (PROJ-90) */
export function ladeMaterialBilder(id: string) {
  return anfrage<{ bilder: MaterialBild[]; mehr: boolean; skript?: boolean }>(`/ablaeufe/${id}/editor/bilder`, { method: 'POST', body: '{}' })
}

/**
 * PROJ-102: Bilder aus einem anderen eigenen Material in dieses übernehmen (eigene Kopie).
 * Zurück kommt die Zuordnung alter Name → neuer Name. `seitenGroesse` ist die aktuelle Größe der Seite
 * (für die 8-MB-Prüfung vor dem Kopieren).
 */
export function uebernehmeBilder(id: string, von: string, pfade: string[], seitenGroesse: number) {
  return anfrage<{ zuordnung: Record<string, string>; fehlend: string[] }>(`/ablaeufe/${id}/editor/bilder/uebernehmen`, {
    method: 'POST',
    body: JSON.stringify({ von, pfade, seitenGroesse }),
  })
}

// ── Aus Material übernehmen (PROJ-108) ────────────────────────────────────

/** Themen und Blöcke einer eigenen oder Regal-Quelle (nur Titel, Typ, Kurzzeile) */
export function ladeUebernahmeGliederung(zielId: string, quelle: QuelleRef) {
  const q = new URLSearchParams({ art: quelle.art, id: quelle.id })
  return anfrage<Gliederung>(`/ablaeufe/${encodeURIComponent(zielId)}/editor/uebernahme/gliederung?${q.toString()}`)
}

/** Mini-Seite aus dem Gewählten bauen; zurück kommt eine Leseadresse (Seite als Text über `ladeSeitenText`) */
export function baueUebernahmeVorschau(zielId: string, quelle: QuelleRef, auswahl: UebernahmeAuswahl) {
  return anfrage<{ adresse: string; groesse: number }>(`/ablaeufe/${encodeURIComponent(zielId)}/editor/uebernahme/vorschau`, {
    method: 'POST',
    body: JSON.stringify({ quelle, auswahl }),
  })
}

/** Die Seite hinter einer Leseadresse als Text (für die abgeschottete Vorschau per srcdoc) */
export async function ladeSeitenText(adresse: string): Promise<string> {
  const res = await fetch(adresse).catch(() => null)
  if (!res?.ok) throw new WerkzeugFehler('Die Vorschau konnte nicht geladen werden.', res?.status ?? 0)
  return res.text()
}

export interface UebernahmeErgebnis {
  themen: Thema[]
  bloecke: Block[]
  ausgelassen: number
  fehlend: number
  titel: string
  herkunft?: string
}

/** Gewähltes aus der Quelle holen: Der Server liest die Inhalte, kopiert die Bilder und gibt alles zurück */
export function holeUebernahme(zielId: string, quelle: QuelleRef, auswahl: UebernahmeAuswahl, seitenGroesse: number) {
  return anfrage<UebernahmeErgebnis>(`/ablaeufe/${encodeURIComponent(zielId)}/editor/uebernahme`, {
    method: 'POST',
    body: JSON.stringify({ quelle, auswahl, seitenGroesse }),
  })
}

/** Ein Bild des Materials in Arbeitsgröße (Bild-Block, Bildzuordnung) */
export function ladeMaterialBild(id: string, pfad: string) {
  return anfrage<{ pfad: string; bild: string; breite: number; hoehe: number }>(`/ablaeufe/${id}/editor/bilder`, {
    method: 'POST',
    body: JSON.stringify({ pfad }),
  })
}

/**
 * Ein im Browser vorbereitetes Bild (PROJ-92) im Ordner des Materials ablegen und den
 * Fortschritt in Prozent melden. Zurück kommt der Name für den Bild-Block samt Vorschaubild.
 */
export function ladeBildHoch(id: string, bild: Blob, fortschritt: (prozent: number) => void): Promise<MaterialBild> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `${WK_API}/ablaeufe/${id}/editor/bilder/hochladen`)
    xhr.setRequestHeader('Content-Type', bild.type || 'application/octet-stream')
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) fortschritt(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      let daten: { bild?: MaterialBild; error?: string; hint?: string } = {}
      try {
        daten = JSON.parse(xhr.responseText)
      } catch {
        // Antwort ohne JSON: unten als allgemeiner Fehler
      }
      if (xhr.status >= 200 && xhr.status < 300 && daten.bild) {
        fortschritt(100)
        resolve(daten.bild)
      } else {
        reject(new WerkzeugFehler(daten.error || ALLGEMEINER_FEHLER, xhr.status, daten.hint))
      }
    }
    xhr.onerror = () =>
      reject(new WerkzeugFehler('Das Hochladen wurde unterbrochen. Bitte prüfe dein Internet und versuche es erneut.', 0))
    xhr.send(bild)
  })
}

export function blockAlsRohfassung(id: string, block: Block) {
  return anfrage<{ text: string }>(`/ablaeufe/${id}/editor/rohfassung`, {
    method: 'POST',
    body: JSON.stringify({ richtung: 'schreiben', block }),
  })
}

export function rohfassungLesen(id: string, text: string) {
  return anfrage<{ block: Block }>(`/ablaeufe/${id}/editor/rohfassung`, {
    method: 'POST',
    body: JSON.stringify({ richtung: 'lesen', text }),
  })
}

export function veroeffentlicheEntwurf(id: string, stand: string | null) {
  return anfrage<{ befunde: EditorBefund[] }>(`/ablaeufe/${id}/editor/veroeffentlichen`, {
    method: 'POST',
    body: JSON.stringify({ stand }),
  })
}

/** Leere Seite anlegen (PROJ-94): Interaktive Seite ohne Skript, mit Grundgerüst; gibt die neue Material-ID zurück */
export function legeEigeneSeiteAn(titel: string, untertitel: string) {
  const u = untertitel.trim()
  return anfrage<{ id: string }>('/materialien', {
    method: 'POST',
    body: JSON.stringify(u ? { titel, untertitel: u } : { titel }),
  })
}

/** H5P-Material als neue Interaktive Seite kopieren (PROJ-89, E12); gibt die neue Material-ID zurück */
export function kopiereAlsSeite(id: string) {
  return anfrage<{ id: string }>(`/ablaeufe/${id}/als-seite`, { method: 'POST', body: '{}' })
}
