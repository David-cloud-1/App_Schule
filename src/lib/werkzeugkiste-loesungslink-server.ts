import { createHash } from 'node:crypto'
import { OEFFENTLICH_KOPF } from '@/lib/werkzeugkiste-links-server'

/**
 * Öffentliche Seite des Lösungslinks (PROJ-151): `/l/<code>` zeigt das Lösungsblatt aus PROJ-136
 * ohne Anmeldung.
 *
 * Das Blatt kommt vom Kern ohne Skripte. Hier kommt genau EIN festes Skript dazu, der Knopf
 * „Drucken“. Die Sicherheitsregel der Seite erlaubt nur dieses eine Skript (über seine
 * Prüfsumme). Text im Blatt kann es nicht verändern und kein eigenes Skript ausführen.
 * Dazu: Sandbox ohne `allow-same-origin` (fremde Herkunft, kein Zugriff auf die App),
 * kein Nachladen, keine Formulare, nur eingebettete Bilder.
 */

const DRUCK_SKRIPT =
  "document.getElementById('ll-drucken').addEventListener('click',function(){window.print()})"

const DRUCK_HASH = createHash('sha256').update(DRUCK_SKRIPT, 'utf8').digest('base64')

export const LOESUNGSLINK_CSP = [
  'sandbox allow-scripts allow-modals',
  "default-src 'none'",
  `script-src 'sha256-${DRUCK_HASH}'`,
  "style-src 'unsafe-inline'",
  'img-src data:',
  'font-src data:',
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
  "frame-ancestors 'none'",
].join('; ')

export const LOESUNGSLINK_KOPF: Record<string, string> = {
  ...OEFFENTLICH_KOPF,
  'Content-Security-Policy': LOESUNGSLINK_CSP,
}

const LEISTE_STIL = `<style>
.ll-leiste{position:sticky;top:0;z-index:10;display:flex;justify-content:flex-end;padding:.5rem 1rem;background:#fff;border-bottom:1px solid #ddd}
.ll-leiste button{min-height:44px;padding:0 1.25rem;border:1px solid #26640c;border-radius:.75rem;background:#26640c;color:#fff;font:600 1rem/1 system-ui,sans-serif;cursor:pointer}
.ll-leiste button:focus-visible{outline:3px solid #26640c;outline-offset:2px}
@media print{.ll-leiste{display:none}}
</style>`

const LEISTE = '<div class="ll-leiste"><button type="button" id="ll-drucken">Drucken</button></div>'

function maskieren(text: string): string {
  return text.replace(/[&<>"']/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[z] as string)
}

/**
 * Macht aus dem Blatt des Kerns die öffentliche Seite:
 *  • eigene Sicherheitsregeln im Dokument entfernen (es gilt die strengere Kopfzeile oben,
 *    sonst würde eine Regel im Blatt den Druck-Knopf sperren)
 *  • vorsorglich jedes Skript entfernen (der Kern liefert keine; die Kopfzeile verböte sie ohnehin)
 *  • Beschreibung, `og:`- und `twitter:`-Angaben sowie Weiterleitungen per meta entfernen
 *  • Seitentitel „Lösungen: <Titel>“ (auch die Vorschau-Karte in Messengern), `noindex`
 *  • Leiste mit „Drucken“ oben, beim Drucken ausgeblendet
 */
export function oeffentlichesLoesungsblatt(html: string, titel: string): string {
  let s = html
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script\b[^>]*>/gi, '')
    // BUG-2 (QA PROJ-151): Die Vorschau-Karte in Messengern zeigt nur den Titel, nie eine Beschreibung
    // aus dem Blatt (die könnte Lösungstext enthalten). Auch keine Weiterleitung per meta.
    .replace(/<meta\b[^>]*(?:name|property)\s*=\s*["']?(?:description|og:[\w:.-]*|twitter:[\w:.-]*)["']?[^>]*>/gi, '')
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?refresh["']?[^>]*>/gi, '')

  const kopf = `<title>${maskieren(`Lösungen: ${titel}`)}</title><meta name="robots" content="noindex, nofollow, noarchive">${LEISTE_STIL}`
  s = s.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi, '')
  if (/<head\b[^>]*>/i.test(s)) s = s.replace(/<head\b[^>]*>/i, (m) => `${m}${kopf}`)
  else s = `${kopf}${s}`

  const ende = `<script>${DRUCK_SKRIPT}</script>`
  if (/<body\b[^>]*>/i.test(s)) s = s.replace(/<body\b[^>]*>/i, (m) => `${m}${LEISTE}`)
  else s = `${LEISTE}${s}`
  if (/<\/body\s*>/i.test(s)) s = s.replace(/<\/body\s*>(?![\s\S]*<\/body\s*>)/i, `${ende}</body>`)
  else s = `${s}${ende}`
  return s
}

/** Der Kern ist gerade nicht erreichbar: ruhige Seite, kein technischer Text (503) */
export function loesungenGeradeNichtSeite(): Response {
  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Lösungen gerade nicht verfügbar</title>
<style>
:root{color-scheme:light dark}
body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.6 system-ui,sans-serif;background:#f4f5f7;color:#111827}
main{max-width:28rem;padding:1.5rem;text-align:center}
h1{font-size:1.25rem;margin:0 0 .5rem}
p{margin:0;color:#4b5563}
</style></head>
<body><main><h1>Die Lösungen können gerade nicht angezeigt werden.</h1><p>Bitte versuchen Sie es in ein paar Minuten noch einmal.</p></main></body></html>`
  return new Response(html, {
    status: 503,
    headers: {
      ...OEFFENTLICH_KOPF,
      'Retry-After': '120',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox; frame-ancestors 'none'",
    },
  })
}
