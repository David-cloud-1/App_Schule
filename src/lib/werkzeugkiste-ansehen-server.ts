import { OEFFENTLICH_CSP } from '@/lib/werkzeugkiste-links-server'

/**
 * „Ansehen“ im Regal (PROJ-143). Die Oberfläche zeigt den Inhalt über `srcdoc`;
 * dort gelten die Antwort-Kopfzeilen nicht. Deshalb bekommt die Interaktive
 * Seite dieselben Sperren (kein Netz, keine Formulare) zusätzlich als
 * `<meta>` in den Kopf. `sandbox` und `frame-ancestors` gehen so nicht — die
 * Sandbox setzt der Rahmen selbst (nie mit `allow-same-origin`).
 */
export const ANSEHEN_META_CSP = OEFFENTLICH_CSP.split('; ')
  .filter((r) => !r.startsWith('sandbox') && !r.startsWith('frame-ancestors'))
  .join('; ')

const META = `<meta http-equiv="Content-Security-Policy" content="${ANSEHEN_META_CSP}">`
/** So weit wird nach `<head>` gesucht */
const SUCHGRENZE = 4096

/** Setzt die Sperre direkt hinter `<head>`; ohne `<head>` ganz an den Anfang */
export function mitSperre(anfang: string): string {
  const kopf = /<head(\s[^>]*)?>/i.exec(anfang)
  if (!kopf) return anfang.replace(/^(\s*<!doctype[^>]*>)?/i, (d) => d + META)
  const stelle = kopf.index + kopf[0].length
  return anfang.slice(0, stelle) + META + anfang.slice(stelle)
}

/** Reicht die Seite als Datenstrom durch (auch über 4,5 MB) und setzt dabei die Sperre ein */
export function seiteMitSperre(quelle: ReadableStream<Uint8Array>): ReadableStream<Uint8Array> {
  const teile: Uint8Array[] = []
  let laenge = 0
  let eingesetzt = false
  // Latin-1 bildet jedes Byte auf genau ein Zeichen ab: So bleiben Umlaute auch an Stückgrenzen unverändert
  function ausgeben(aus: TransformStreamDefaultController<Uint8Array>) {
    eingesetzt = true
    const roh = Buffer.concat(teile).toString('latin1')
    aus.enqueue(Buffer.from(mitSperre(roh), 'latin1'))
  }
  return quelle.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(stueck, aus) {
        if (eingesetzt) return aus.enqueue(stueck)
        teile.push(stueck)
        laenge += stueck.byteLength
        if (laenge >= SUCHGRENZE) ausgeben(aus)
      },
      flush(aus) {
        if (!eingesetzt) ausgeben(aus)
      },
    }),
  )
}
